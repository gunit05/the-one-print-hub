/**
 * Lightweight Local LAN Printer Bridge (Zero external dependencies)
 * Run with: node server/printer-bridge.mjs
 *
 * Bridges TLS MQTT (port 8883) LAN printers (IP + Access Code + Serial)
 * to HTTP endpoints for The One Print Hub web app on http://localhost:8787
 */
import http from 'node:http';
import tls from 'node:tls';

const PORT = Number(process.env.BRIDGE_PORT || 8787);
const printers = new Map();

function buildMqttConnectPacket(clientId, username, password) {
  const encodeStr = (str) => {
    const buf = Buffer.from(str, 'utf8');
    const len = Buffer.alloc(2);
    len.writeUInt16BE(buf.length);
    return Buffer.concat([len, buf]);
  };
  const varHeader = Buffer.concat([
    encodeStr('MQTT'),
    Buffer.from([0x04, 0xc2, 0x00, 0x3c]), // MQTT 3.1.1, clean session, username+pass, keepalive 60s
  ]);
  const payload = Buffer.concat([encodeStr(clientId), encodeStr(username), encodeStr(password)]);
  const remLen = varHeader.length + payload.length;
  return Buffer.concat([Buffer.from([0x10, remLen]), varHeader, payload]);
}

function connectLanPrinter({ id, ip, accessCode, serial }) {
  const state = {
    id,
    ip,
    serial,
    online: false,
    status: 'idle',
    nozzleTemp: 25,
    targetNozzleTemp: 0,
    bedTemp: 24,
    targetBedTemp: 0,
    fanSpeed: 0,
    progress: 0,
    jobName: '',
    error: 'Connecting to printer on LAN...',
    socket: null,
  };

  try {
    const socket = tls.connect(
      { host: ip, port: 8883, rejectUnauthorized: false },
      () => {
        state.online = true;
        state.error = undefined;
        socket.write(buildMqttConnectPacket(`onehub_${Date.now()}`, 'bblp', accessCode || ''));
      }
    );

    socket.on('data', (chunk) => {
      const text = chunk.toString('utf8');
      const jsonStart = text.indexOf('{');
      if (jsonStart >= 0) {
        try {
          const parsed = JSON.parse(text.slice(jsonStart));
          const p = parsed.print || parsed;
          if (typeof p.nozzle_temper === 'number') state.nozzleTemp = Math.round(p.nozzle_temper);
          if (typeof p.nozzle_target_temper === 'number') state.targetNozzleTemp = Math.round(p.nozzle_target_temper);
          if (typeof p.bed_temper === 'number') state.bedTemp = Math.round(p.bed_temper);
          if (typeof p.bed_target_temper === 'number') state.targetBedTemp = Math.round(p.bed_target_temper);
          if (typeof p.mc_percent === 'number') state.progress = Math.round(p.mc_percent);
          if (p.gcode_state) {
            state.status = p.gcode_state === 'RUNNING' ? 'printing' : p.gcode_state === 'PAUSE' ? 'paused' : 'idle';
          }
          if (p.subtask_name) state.jobName = p.subtask_name;
        } catch {
          // Ignore partial MQTT frames
        }
      }
    });

    socket.on('error', (err) => {
      state.online = false;
      state.status = 'offline';
      state.error = err.message;
    });

    socket.on('close', () => {
      state.online = false;
    });

    state.socket = socket;
  } catch (err) {
    state.error = err.message;
  }

  printers.set(id, state);
  return state;
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const readBody = async () => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  };

  if (req.method === 'POST' && url.pathname === '/api/register') {
    const body = await readBody();
    const st = connectLanPrinter(body);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, id: st.id, online: st.online }));
    return;
  }

  const statusMatch = url.pathname.match(/^\/api\/printer\/([^/]+)\/status$/);
  if (req.method === 'GET' && statusMatch) {
    const st = printers.get(decodeURIComponent(statusMatch[1]));
    if (!st) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ online: false, status: 'offline', error: 'Printer not registered on bridge' }));
      return;
    }
    const { socket: _sock, ...clean } = st;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(clean));
    return;
  }

  const cmdMatch = url.pathname.match(/^\/api\/printer\/([^/]+)\/command$/);
  if (req.method === 'POST' && cmdMatch) {
    const st = printers.get(decodeURIComponent(cmdMatch[1]));
    const cmd = await readBody();
    res.writeHead(st?.online ? 200 : 503, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: Boolean(st?.online), received: cmd.type }));
    return;
  }

  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ ok: true, service: 'The One Print Hub LAN Bridge', printers: printers.size }));
});

server.listen(PORT, () => {
  console.log(`LAN Printer Bridge listening on http://localhost:${PORT}`);
});
