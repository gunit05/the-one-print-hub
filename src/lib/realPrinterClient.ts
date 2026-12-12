import { DynamicPrinter } from './dynamicStore';

export type PrinterProtocol =
  | 'simulated'
  | 'moonraker'
  | 'octoprint'
  | 'usb_serial'
  | 'lan_bridge';

export interface RealPrinterTelemetry {
  online: boolean;
  status: 'printing' | 'idle' | 'paused' | 'offline';
  nozzleTemp: number;
  targetNozzleTemp: number;
  bedTemp: number;
  targetBedTemp: number;
  fanSpeed?: number;
  jobName?: string;
  progress?: number;
  elapsedSeconds?: number;
  error?: string;
}

export type RealPrinterCommand =
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'stop' }
  | { type: 'set_nozzle'; temp: number }
  | { type: 'set_bed'; temp: number }
  | { type: 'set_fan'; speedPct: number }
  | { type: 'home' }
  | { type: 'jog'; axis: 'x' | 'y' | 'z'; delta: number }
  | { type: 'gcode'; script: string };

// ============================================================================
// WEB SERIAL (USB DIRECT) CONNECTION MANAGER
// ============================================================================
interface SerialSession {
  port: any;
  writer: WritableStreamDefaultWriter<Uint8Array>;
  lastNozzle: number;
  lastTargetNozzle: number;
  lastBed: number;
  lastTargetBed: number;
}

const serialSessions = new Map<string, SerialSession>();

export function isWebSerialSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serial' in navigator;
}

export async function connectUsbSerialPrinter(
  printerId: string,
  baudRate = 115200
): Promise<{ ok: boolean; error?: string }> {
  if (!isWebSerialSupported()) {
    return {
      ok: false,
      error: 'Web Serial is supported in Chrome, Edge, or Opera on desktop.',
    };
  }
  try {
    const port = await (navigator as any).serial.requestPort();
    await port.open({ baudRate });
    const writer = port.writable.getWriter();

    const session: SerialSession = {
      port,
      writer,
      lastNozzle: 25,
      lastTargetNozzle: 0,
      lastBed: 24,
      lastTargetBed: 0,
    };
    serialSessions.set(printerId, session);

    // Background reader loop for M105 temperature responses
    const decoder = new TextDecoderStream();
    port.readable.pipeTo(decoder.writable).catch(() => {});
    const reader = decoder.readable.getReader();

    (async () => {
      let buffer = '';
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += value;
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          for (const line of lines) {
            // Parse Marlin temp format: T:210.5 /210.0 B:60.1 /60.0
            const tMatch = line.match(/T:([\d.]+)\s*\/([\d.]+)/);
            const bMatch = line.match(/B:([\d.]+)\s*\/([\d.]+)/);
            if (tMatch) {
              session.lastNozzle = Math.round(parseFloat(tMatch[1]));
              session.lastTargetNozzle = Math.round(parseFloat(tMatch[2]));
            }
            if (bMatch) {
              session.lastBed = Math.round(parseFloat(bMatch[1]));
              session.lastTargetBed = Math.round(parseFloat(bMatch[2]));
            }
          }
        }
      } catch {
        // Port closed
      }
    })();

    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'USB connection cancelled.' };
  }
}

async function sendUsbGcode(printerId: string, gcode: string): Promise<boolean> {
  const session = serialSessions.get(printerId);
  if (!session) return false;
  try {
    const encoder = new TextEncoder();
    await session.writer.write(encoder.encode(gcode.trim() + '\n'));
    return true;
  } catch {
    return false;
  }
}

// ============================================================================
// UNIFIED REAL PRINTER TELEMETRY POLLER
// ============================================================================
function normalizeBaseUrl(url?: string, defaultPort?: number): string {
  if (!url) return '';
  let clean = url.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(clean)) {
    clean = `http://${clean}`;
  }
  if (defaultPort && !/:\d+$/.test(clean)) {
    clean = `${clean}:${defaultPort}`;
  }
  return clean;
}

export async function fetchRealPrinterStatus(
  printer: DynamicPrinter
): Promise<RealPrinterTelemetry> {
  const protocol = printer.protocol || 'simulated';

  if (protocol === 'usb_serial') {
    const session = serialSessions.get(printer.id);
    if (!session) {
      return {
        online: false,
        status: 'offline',
        nozzleTemp: printer.nozzleTemp,
        targetNozzleTemp: printer.targetNozzleTemp,
        bedTemp: printer.bedTemp,
        targetBedTemp: printer.targetBedTemp,
        error: 'USB cable disconnected. Click Reconnect USB.',
      };
    }
    await sendUsbGcode(printer.id, 'M105');
    return {
      online: true,
      status: printer.status === 'offline' ? 'idle' : printer.status,
      nozzleTemp: session.lastNozzle,
      targetNozzleTemp: session.lastTargetNozzle,
      bedTemp: session.lastBed,
      targetBedTemp: session.lastTargetBed,
    };
  }

  if (protocol === 'moonraker') {
    const base = normalizeBaseUrl(printer.endpointUrl || printer.ipAddress, 7125);
    try {
      const res = await fetch(
        `${base}/printer/objects/query?extruder&heater_bed&print_stats&display_status&fan`,
        { signal: AbortSignal.timeout(3500) }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const s = json?.result?.status || {};
      const state = s.print_stats?.state || 'standby';
      const mappedStatus: RealPrinterTelemetry['status'] =
        state === 'printing' ? 'printing' : state === 'paused' ? 'paused' : 'idle';

      return {
        online: true,
        status: mappedStatus,
        nozzleTemp: Math.round(s.extruder?.temperature ?? 25),
        targetNozzleTemp: Math.round(s.extruder?.target ?? 0),
        bedTemp: Math.round(s.heater_bed?.temperature ?? 24),
        targetBedTemp: Math.round(s.heater_bed?.target ?? 0),
        fanSpeed: Math.round((s.fan?.speed ?? 0) * 100),
        jobName: s.print_stats?.filename || undefined,
        progress:
          typeof s.display_status?.progress === 'number'
            ? Math.round(s.display_status.progress * 100)
            : undefined,
        elapsedSeconds: Math.round(s.print_stats?.print_duration ?? 0),
      };
    } catch (err: any) {
      return {
        online: false,
        status: 'offline',
        nozzleTemp: printer.nozzleTemp,
        targetNozzleTemp: printer.targetNozzleTemp,
        bedTemp: printer.bedTemp,
        targetBedTemp: printer.targetBedTemp,
        error: err?.message || 'Cannot reach Klipper/Moonraker endpoint',
      };
    }
  }

  if (protocol === 'octoprint') {
    const base = normalizeBaseUrl(printer.endpointUrl || printer.ipAddress, 5000);
    const headers: Record<string, string> = {};
    if (printer.accessCode) headers['X-Api-Key'] = printer.accessCode;

    try {
      const [printerRes, jobRes] = await Promise.all([
        fetch(`${base}/api/printer`, { headers, signal: AbortSignal.timeout(3500) }),
        fetch(`${base}/api/job`, { headers, signal: AbortSignal.timeout(3500) }),
      ]);
      if (!printerRes.ok) throw new Error(`HTTP ${printerRes.status}`);
      const pData = await printerRes.json();
      const jData = jobRes.ok ? await jobRes.json() : {};
      const flags = pData?.state?.flags || {};
      const mappedStatus: RealPrinterTelemetry['status'] = flags.printing
        ? 'printing'
        : flags.paused
        ? 'paused'
        : 'idle';

      return {
        online: true,
        status: mappedStatus,
        nozzleTemp: Math.round(pData?.temperature?.tool0?.actual ?? 25),
        targetNozzleTemp: Math.round(pData?.temperature?.tool0?.target ?? 0),
        bedTemp: Math.round(pData?.temperature?.bed?.actual ?? 24),
        targetBedTemp: Math.round(pData?.temperature?.bed?.target ?? 0),
        jobName: jData?.job?.file?.name || undefined,
        progress:
          typeof jData?.progress?.completion === 'number'
            ? Math.round(jData.progress.completion)
            : undefined,
        elapsedSeconds: Math.round(jData?.progress?.printTime ?? 0),
      };
    } catch (err: any) {
      return {
        online: false,
        status: 'offline',
        nozzleTemp: printer.nozzleTemp,
        targetNozzleTemp: printer.targetNozzleTemp,
        bedTemp: printer.bedTemp,
        targetBedTemp: printer.targetBedTemp,
        error: err?.message || 'Cannot reach OctoPrint server',
      };
    }
  }

  if (protocol === 'lan_bridge') {
    const base = normalizeBaseUrl(printer.endpointUrl || 'http://localhost:8787');
    try {
      const res = await fetch(`${base}/api/printer/${encodeURIComponent(printer.id)}/status`, {
        signal: AbortSignal.timeout(3500),
      });
      if (!res.ok) throw new Error(`Bridge HTTP ${res.status}`);
      return await res.json();
    } catch (err: any) {
      return {
        online: false,
        status: 'offline',
        nozzleTemp: printer.nozzleTemp,
        targetNozzleTemp: printer.targetNozzleTemp,
        bedTemp: printer.bedTemp,
        targetBedTemp: printer.targetBedTemp,
        error: err?.message || 'Local LAN Bridge not running (run node server/printer-bridge.mjs)',
      };
    }
  }

  return {
    online: true,
    status: printer.status,
    nozzleTemp: printer.nozzleTemp,
    targetNozzleTemp: printer.targetNozzleTemp,
    bedTemp: printer.bedTemp,
    targetBedTemp: printer.targetBedTemp,
  };
}

// ============================================================================
// UNIFIED REAL PRINTER COMMAND DISPATCHER
// ============================================================================
export async function sendRealPrinterCommand(
  printer: DynamicPrinter,
  cmd: RealPrinterCommand
): Promise<{ ok: boolean; message?: string }> {
  const protocol = printer.protocol || 'simulated';
  if (protocol === 'simulated') return { ok: true };

  // Convert command to G-code for USB & Moonraker
  const toGcode = (c: RealPrinterCommand): string => {
    switch (c.type) {
      case 'set_nozzle':
        return `M104 S${c.temp}`;
      case 'set_bed':
        return `M140 S${c.temp}`;
      case 'set_fan':
        return `M106 S${Math.round((c.speedPct / 100) * 255)}`;
      case 'home':
        return 'G28';
      case 'jog':
        return `G91\nG1 ${c.axis.toUpperCase()}${c.delta} F3000\nG90`;
      case 'gcode':
        return c.script;
      case 'pause':
        return 'M25';
      case 'resume':
        return 'M24';
      case 'stop':
        return 'M112';
    }
  };

  if (protocol === 'usb_serial') {
    const ok = await sendUsbGcode(printer.id, toGcode(cmd));
    return { ok, message: ok ? 'Sent via USB' : 'USB port not connected' };
  }

  if (protocol === 'moonraker') {
    const base = normalizeBaseUrl(printer.endpointUrl || printer.ipAddress, 7125);
    try {
      if (cmd.type === 'pause') {
        await fetch(`${base}/printer/print/pause`, { method: 'POST' });
      } else if (cmd.type === 'resume') {
        await fetch(`${base}/printer/print/resume`, { method: 'POST' });
      } else if (cmd.type === 'stop') {
        await fetch(`${base}/printer/print/cancel`, { method: 'POST' });
      } else {
        const script = encodeURIComponent(toGcode(cmd));
        await fetch(`${base}/printer/gcode/script?script=${script}`, { method: 'POST' });
      }
      return { ok: true };
    } catch (err: any) {
      return { ok: false, message: err?.message || 'Moonraker command failed' };
    }
  }

  if (protocol === 'octoprint') {
    const base = normalizeBaseUrl(printer.endpointUrl || printer.ipAddress, 5000);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (printer.accessCode) headers['X-Api-Key'] = printer.accessCode;

    try {
      if (cmd.type === 'pause' || cmd.type === 'resume') {
        await fetch(`${base}/api/job`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ command: 'pause', action: cmd.type }),
        });
      } else if (cmd.type === 'stop') {
        await fetch(`${base}/api/job`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ command: 'cancel' }),
        });
      } else if (cmd.type === 'set_nozzle') {
        await fetch(`${base}/api/printer/tool`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ command: 'target', targets: { tool0: cmd.temp } }),
        });
      } else if (cmd.type === 'set_bed') {
        await fetch(`${base}/api/printer/bed`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ command: 'target', target: cmd.temp }),
        });
      } else if (cmd.type === 'home') {
        await fetch(`${base}/api/printer/printhead`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ command: 'home', axes: ['x', 'y', 'z'] }),
        });
      } else if (cmd.type === 'jog') {
        await fetch(`${base}/api/printer/printhead`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ command: 'jog', [cmd.axis]: cmd.delta }),
        });
      } else {
        await fetch(`${base}/api/printer/command`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ command: toGcode(cmd) }),
        });
      }
      return { ok: true };
    } catch (err: any) {
      return { ok: false, message: err?.message || 'OctoPrint command failed' };
    }
  }

  if (protocol === 'lan_bridge') {
    const base = normalizeBaseUrl(printer.endpointUrl || 'http://localhost:8787');
    try {
      const res = await fetch(`${base}/api/printer/${encodeURIComponent(printer.id)}/command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cmd),
      });
      return { ok: res.ok };
    } catch (err: any) {
      return { ok: false, message: err?.message || 'LAN Bridge unreachable' };
    }
  }

  return { ok: false, message: 'Unsupported protocol' };
}
