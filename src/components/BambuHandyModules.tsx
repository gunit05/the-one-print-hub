import React, { useState, useEffect } from 'react';
import {
  X,
  AlertTriangle,
  CheckCircle2,
  Info,
  Wrench,
  Crosshair,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Home,
  Fan,
  Film,
  Download,
  Play,
  Bell,
  Flame,
  Ban,
  RotateCcw,
  FileCode,
  Printer,
  ShieldAlert,
  Sparkles,
  Trash2,
  Send,
  Loader2,
  ShoppingCart,
  Plus,
  Minus,
  Award,
  Truck,
  Wifi,
  Usb,
  Cable,
  Server,
} from 'lucide-react';
import {
  DynamicPrinter,
  HmsAlert,
  TimelapseClip,
  NotificationPrefs,
  PlateObject,
  DynamicPrintProfile,
  CartItem,
  computeDynamicPrintProfiles,
  generatePlateObjectsForModel,
  queryFreeAiHmsDiagnosis,
} from '../lib/dynamicStore';
import {
  PrinterProtocol,
  connectUsbSerialPrinter,
  fetchRealPrinterStatus,
  isWebSerialSupported,
} from '../lib/realPrinterClient';
import { Product } from '../types';

// ============================================================================
// 1. SKIP OBJECTS MODAL (Mid-Print Build Plate Object Skipping)
// ============================================================================
interface SkipObjectsModalProps {
  open: boolean;
  onClose: () => void;
  printer: DynamicPrinter;
  onToggleSkipObject: (objectId: string) => void;
}

export const SkipObjectsModal: React.FC<SkipObjectsModalProps> = ({
  open,
  onClose,
  printer,
  onToggleSkipObject,
}) => {
  if (!open || !printer.currentJob) return null;

  const objects: PlateObject[] =
    printer.currentJob.plateObjects && printer.currentJob.plateObjects.length > 0
      ? printer.currentJob.plateObjects
      : generatePlateObjectsForModel(printer.currentJob.name);

  const skippedCount = objects.filter((o) => o.skipped).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center">
              <Ban className="w-4 h-4 text-amber-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Skip Objects (Build Plate)</h3>
              <p className="text-[11px] text-slate-500">Tap a failed part to skip it mid-print</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 256x256mm Textured PEI Build Plate Simulation */}
        <div className="relative aspect-square w-full bg-slate-900 rounded-2xl border-4 border-slate-700 overflow-hidden shadow-inner">
          {/* Grid lines */}
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          />
          <span className="absolute top-2 left-2.5 text-[10px] font-mono text-slate-400">
            Print Bed View • {printer.name}
          </span>

          {objects.map((obj) => (
            <button
              key={obj.id}
              onClick={() => onToggleSkipObject(obj.id)}
              style={{
                left: `${obj.x}%`,
                top: `${obj.y}%`,
                width: `${obj.size}px`,
                height: `${obj.size}px`,
                transform: 'translate(-50%, -50%)',
              }}
              className={`absolute rounded-xl border-2 flex flex-col items-center justify-center p-1 transition-all cursor-pointer ${
                obj.skipped
                  ? 'bg-red-500/20 border-red-500 text-red-300 opacity-75'
                  : 'bg-emerald-500/25 border-emerald-400 text-emerald-100 hover:bg-emerald-500/40 shadow-lg'
              }`}
            >
              {obj.skipped ? (
                <Ban className="w-4 h-4 text-red-400" />
              ) : (
                <span className="text-[10px] font-bold leading-tight text-center line-clamp-2">
                  {obj.name.split(' ')[0]}
                </span>
              )}
              <span className="text-[9px] font-mono mt-0.5">
                {obj.skipped ? 'SKIPPED' : 'ACTIVE'}
              </span>
            </button>
          ))}
        </div>

        {/* Object List */}
        <div className="space-y-1.5 max-h-36 overflow-y-auto">
          {objects.map((obj) => (
            <div
              key={obj.id}
              onClick={() => onToggleSkipObject(obj.id)}
              className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs cursor-pointer transition ${
                obj.skipped
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-emerald-300'
              }`}
            >
              <span className="font-semibold">{obj.name}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  obj.skipped ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {obj.skipped ? 'Skipped (Tap to Restore)' : 'Printing'}
              </span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
          <span>{skippedCount} of {objects.length} objects skipped</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. HMS (HEALTH MANAGEMENT SYSTEM) DIAGNOSTICS MODAL
// ============================================================================
interface HmsDiagnosticsModalProps {
  open: boolean;
  onClose: () => void;
  printer: DynamicPrinter;
  alerts: HmsAlert[];
  onResolveAlert: (id: string) => void;
  onScanTelemetry: () => void;
  onAddAiAlert: (alert: HmsAlert) => void;
}

export const HmsDiagnosticsModal: React.FC<HmsDiagnosticsModalProps> = ({
  open,
  onClose,
  printer,
  alerts,
  onResolveAlert,
  onScanTelemetry,
  onAddAiAlert,
}) => {
  const [symptomInput, setSymptomInput] = useState('');
  const [isDiagnosing, setIsDiagnosing] = useState(false);

  if (!open) return null;

  const activeAlerts = alerts.filter((a) => !a.resolved);
  const resolvedAlerts = alerts.filter((a) => a.resolved);

  const handleAskFreeAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!symptomInput.trim() || isDiagnosing) return;
    setIsDiagnosing(true);
    const result = await queryFreeAiHmsDiagnosis(symptomInput.trim(), printer);
    onAddAiAlert({
      id: 'hms-ai-' + Date.now(),
      code: 'HEALTH_' + String(Date.now()).slice(-4),
      title: result.title,
      description: `Smart check for "${symptomInput.trim()}" on ${printer.name}`,
      severity: 'info',
      steps: result.steps,
      timestamp: 'Just now',
      resolved: false,
    });
    setSymptomInput('');
    setIsDiagnosing(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 space-y-4 max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5 text-rose-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Printer Health & Alerts</h3>
              <p className="text-[11px] text-slate-500">Live printer checks & step-by-step fixes</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <div className="text-xs">
            <span className="font-bold text-slate-800 block">
              {activeAlerts.length === 0 ? 'All Systems Healthy' : `${activeAlerts.length} Active Alert(s)`}
            </span>
            <span className="text-[11px] text-slate-500">
              Live sensors, filament & temperature monitored
            </span>
          </div>
          <button
            onClick={onScanTelemetry}
            className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl text-[11px] font-bold text-slate-700 cursor-pointer transition"
          >
            Check Status
          </button>
        </div>

        {/* Smart Issue Troubleshooter */}
        <form onSubmit={handleAskFreeAi} className="flex items-center gap-2">
          <div className="relative flex-1">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={symptomInput}
              onChange={(e) => setSymptomInput(e.target.value)}
              placeholder="Describe any print issue (e.g. uneven layers, stringing)..."
              className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="submit"
            disabled={isDiagnosing || !symptomInput.trim()}
            className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            {isDiagnosing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            Diagnose
          </button>
        </form>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {activeAlerts.map((alert) => (
            <div
              key={alert.id}
              className={`rounded-2xl border p-3.5 space-y-2.5 ${
                alert.severity === 'error'
                  ? 'bg-red-50/70 border-red-200'
                  : alert.severity === 'warning'
                  ? 'bg-amber-50/70 border-amber-200'
                  : 'bg-blue-50/70 border-blue-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {alert.severity === 'error' ? (
                    <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
                  ) : alert.severity === 'warning' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                  ) : (
                    <Info className="w-4 h-4 text-blue-600 flex-shrink-0" />
                  )}
                  <div>
                    <span className="text-[10px] font-mono font-bold text-slate-500 block">
                      {alert.code} • {alert.timestamp}
                    </span>
                    <h4 className="font-bold text-xs text-slate-900">{alert.title}</h4>
                  </div>
                </div>
                <button
                  onClick={() => onResolveAlert(alert.id)}
                  className="px-2.5 py-1 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-[10px] font-bold cursor-pointer flex-shrink-0"
                >
                  Mark Fixed
                </button>
              </div>
              <p className="text-[11px] text-slate-600">{alert.description}</p>
              <div className="bg-white/80 rounded-xl p-2.5 border border-slate-200/70 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Troubleshooting Steps
                </span>
                {alert.steps.map((step, idx) => (
                  <div key={idx} className="text-[11px] text-slate-700 flex items-start gap-1.5">
                    <span className="font-bold text-emerald-600">{idx + 1}.</span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {resolvedAlerts.length > 0 && (
            <div className="pt-2 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Resolved History ({resolvedAlerts.length})
              </span>
              {resolvedAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="font-medium text-slate-700">{alert.title}</span>
                  </div>
                  <span className="text-[10px] font-mono">{alert.code}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. AXIS, EXTRUDER & 3-CHANNEL FAN CONTROL PANEL
// ============================================================================
interface AxisExtruderControlPanelProps {
  printer: DynamicPrinter;
  onJogAxis: (axis: 'x' | 'y' | 'z', delta: number) => void;
  onHomeAll: () => void;
  onExtrudeAction: (action: 'extrude' | 'retract' | 'load' | 'unload') => void;
  onFanChange: (channel: 'part' | 'aux' | 'chamber', value: number) => void;
}

export const AxisExtruderControlPanel: React.FC<AxisExtruderControlPanelProps> = ({
  printer,
  onJogAxis,
  onHomeAll,
  onExtrudeAction,
  onFanChange,
}) => {
  const [stepSize, setStepSize] = useState<1 | 10>(10);
  const pos = printer.axisPosition || { x: 128, y: 128, z: 0, homed: true };
  const isPrinting = printer.status === 'printing';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Crosshair className="w-4 h-4 text-emerald-600" />
          <h4 className="font-bold text-sm text-slate-900">Motion, Extruder & Fans</h4>
        </div>
        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold">
          <button
            onClick={() => setStepSize(1)}
            className={`px-2 py-0.5 rounded-md cursor-pointer transition ${
              stepSize === 1 ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-500'
            }`}
          >
            1mm
          </button>
          <button
            onClick={() => setStepSize(10)}
            className={`px-2 py-0.5 rounded-md cursor-pointer transition ${
              stepSize === 10 ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-500'
            }`}
          >
            10mm
          </button>
        </div>
      </div>

      {/* Coordinates Bar */}
      <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 rounded-xl p-2 border border-slate-100 text-xs font-mono">
        <div>
          <span className="text-[10px] text-slate-400 block">X AXIS</span>
          <span className="font-bold text-slate-800">{pos.x} mm</span>
        </div>
        <div>
          <span className="text-[10px] text-slate-400 block">Y AXIS</span>
          <span className="font-bold text-slate-800">{pos.y} mm</span>
        </div>
        <div>
          <span className="text-[10px] text-slate-400 block">Z BED</span>
          <span className="font-bold text-slate-800">{pos.z} mm</span>
        </div>
      </div>

      {/* XY + Z Jogging & Extruder */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* XY & Z Pad */}
        <div className="flex items-center justify-around bg-slate-50 rounded-2xl p-3 border border-slate-200/80">
          {/* XY D-Pad */}
          <div className="grid grid-cols-3 gap-1.5 w-28">
            <div />
            <button
              disabled={isPrinting}
              onClick={() => onJogAxis('y', stepSize)}
              className="p-2 bg-white hover:bg-emerald-50 disabled:opacity-40 border border-slate-200 rounded-xl flex items-center justify-center cursor-pointer"
              title="Y+"
            >
              <ArrowUp className="w-3.5 h-3.5 text-slate-700" />
            </button>
            <div />
            <button
              disabled={isPrinting}
              onClick={() => onJogAxis('x', -stepSize)}
              className="p-2 bg-white hover:bg-emerald-50 disabled:opacity-40 border border-slate-200 rounded-xl flex items-center justify-center cursor-pointer"
              title="X-"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-700" />
            </button>
            <button
              disabled={isPrinting}
              onClick={onHomeAll}
              className="p-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white rounded-xl flex items-center justify-center cursor-pointer"
              title="Home All Axes"
            >
              <Home className="w-3.5 h-3.5" />
            </button>
            <button
              disabled={isPrinting}
              onClick={() => onJogAxis('x', stepSize)}
              className="p-2 bg-white hover:bg-emerald-50 disabled:opacity-40 border border-slate-200 rounded-xl flex items-center justify-center cursor-pointer"
              title="X+"
            >
              <ArrowRight className="w-3.5 h-3.5 text-slate-700" />
            </button>
            <div />
            <button
              disabled={isPrinting}
              onClick={() => onJogAxis('y', -stepSize)}
              className="p-2 bg-white hover:bg-emerald-50 disabled:opacity-40 border border-slate-200 rounded-xl flex items-center justify-center cursor-pointer"
              title="Y-"
            >
              <ArrowDown className="w-3.5 h-3.5 text-slate-700" />
            </button>
            <div />
          </div>

          {/* Z Axis */}
          <div className="flex flex-col items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-400">Z BED</span>
            <button
              disabled={isPrinting}
              onClick={() => onJogAxis('z', -stepSize)}
              className="px-3 py-2 bg-white hover:bg-emerald-50 disabled:opacity-40 border border-slate-200 rounded-xl text-[10px] font-bold text-slate-700 cursor-pointer flex items-center gap-1"
            >
              <ArrowUp className="w-3 h-3" /> Up
            </button>
            <button
              disabled={isPrinting}
              onClick={() => onJogAxis('z', stepSize)}
              className="px-3 py-2 bg-white hover:bg-emerald-50 disabled:opacity-40 border border-slate-200 rounded-xl text-[10px] font-bold text-slate-700 cursor-pointer flex items-center gap-1"
            >
              <ArrowDown className="w-3 h-3" /> Down
            </button>
          </div>
        </div>

        {/* Extruder & Filament Load/Unload */}
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200/80 flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-orange-500" /> Extruder Control
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              {printer.nozzleTemp}°C {printer.nozzleTemp < 170 ? '(Cold)' : '(Ready)'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              disabled={isPrinting}
              onClick={() => onExtrudeAction('extrude')}
              className="py-2 px-2 bg-white hover:bg-orange-50 disabled:opacity-40 border border-slate-200 rounded-xl text-[11px] font-bold text-slate-700 cursor-pointer"
            >
              Extrude ▼
            </button>
            <button
              disabled={isPrinting}
              onClick={() => onExtrudeAction('retract')}
              className="py-2 px-2 bg-white hover:bg-orange-50 disabled:opacity-40 border border-slate-200 rounded-xl text-[11px] font-bold text-slate-700 cursor-pointer"
            >
              Retract ▲
            </button>
            <button
              disabled={isPrinting}
              onClick={() => onExtrudeAction('load')}
              className="py-2 px-2 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-40 border border-emerald-200 rounded-xl text-[11px] font-bold text-emerald-700 cursor-pointer"
            >
              Load Filament
            </button>
            <button
              disabled={isPrinting}
              onClick={() => onExtrudeAction('unload')}
              className="py-2 px-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 border border-slate-200 rounded-xl text-[11px] font-bold text-slate-700 cursor-pointer"
            >
              Unload
            </button>
          </div>
        </div>
      </div>

      {/* 3-Channel Cooling Fans */}
      <div className="space-y-2.5 pt-1 border-t border-slate-100">
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
          Cooling Fans
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { key: 'part' as const, label: 'Part Cooling', val: printer.fanSpeed },
            { key: 'aux' as const, label: 'Aux Part Fan', val: printer.auxFanSpeed ?? 0 },
            { key: 'chamber' as const, label: 'Chamber Fan', val: printer.chamberFanSpeed ?? 30 },
          ].map((fan) => (
            <div key={fan.key} className="bg-slate-50 rounded-xl p-2.5 border border-slate-200/80 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 flex items-center gap-1">
                  <Fan className={`w-3 h-3 text-blue-500 ${fan.val > 0 ? 'animate-spin' : ''}`} />
                  {fan.label}
                </span>
                <span className="font-mono font-bold text-blue-600">{fan.val}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={10}
                value={fan.val}
                onChange={(e) => onFanChange(fan.key, Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer h-1.5"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. TIMELAPSE & SD CARD FILES MODAL
// ============================================================================
interface TimelapseSdCardModalProps {
  open: boolean;
  onClose: () => void;
  clips: TimelapseClip[];
  onReprintFile: (clip: TimelapseClip) => void;
  onDeleteClip: (id: string) => void;
}

export const TimelapseSdCardModal: React.FC<TimelapseSdCardModalProps> = ({
  open,
  onClose,
  clips,
  onReprintFile,
  onDeleteClip,
}) => {
  const [playingId, setPlayingId] = useState<string | null>(null);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 space-y-4 max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center">
              <Film className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Timelapses & Saved Prints</h3>
              <p className="text-[11px] text-slate-500">Watch print videos or 1-tap reprint</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {clips.length === 0 && (
            <div className="text-center py-8 px-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <Film className="w-8 h-8 text-purple-400 mx-auto" />
              <p className="text-xs font-bold text-slate-700">No timelapses recorded yet</p>
              <p className="text-[11px] text-slate-500">
                Start any print with Timelapse ON — your completed print video will appear here automatically.
              </p>
            </div>
          )}
          {clips.map((clip) => (
            <div
              key={clip.id}
              className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50"
            >
              <div className="relative h-36 bg-slate-900 flex items-center justify-center overflow-hidden">
                <img
                  src={clip.thumbnailUrl}
                  alt={clip.modelName}
                  className={`w-full h-full object-cover transition-transform duration-700 ${
                    playingId === clip.id ? 'scale-110 brightness-110' : 'opacity-80'
                  }`}
                />
                <button
                  onClick={() => setPlayingId(playingId === clip.id ? null : clip.id)}
                  className="absolute inset-0 flex items-center justify-center bg-black/30 hover:bg-black/40 transition cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-full bg-white/90 flex items-center justify-center shadow-lg">
                    <Play className="w-5 h-5 text-emerald-600 ml-0.5" />
                  </div>
                </button>
                <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-white text-[10px] font-mono">
                  {playingId === clip.id ? 'PLAYING TIMELAPSE...' : `${clip.duration} • ${clip.resolution}`}
                </span>
              </div>
              <div className="p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-xs text-slate-900">{clip.modelName}</h4>
                    <p className="text-[11px] text-slate-500">
                      {clip.printerName} • {clip.createdAt}
                    </p>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">{clip.fileSize}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onReprintFile(clip)}
                    className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Reprint Model
                  </button>
                  <a
                    href={clip.thumbnailUrl}
                    download={`${clip.modelName.replace(/\s+/g, '_')}_timelapse.jpg`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-[11px] font-bold text-slate-700 flex items-center gap-1"
                  >
                    <Download className="w-3 h-3" /> Save
                  </a>
                  <button
                    onClick={() => onDeleteClip(clip.id)}
                    className="p-1.5 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl text-red-600 cursor-pointer"
                    title="Delete Timelapse"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 5. CALIBRATION & MAINTENANCE SUITE MODAL
// ============================================================================
interface CalibrationModalProps {
  open: boolean;
  onClose: () => void;
  printer: DynamicPrinter;
  onCalibrationComplete: (type: string) => void;
}

export const CalibrationModal: React.FC<CalibrationModalProps> = ({
  open,
  onClose,
  printer,
  onCalibrationComplete,
}) => {
  const [runningTask, setRunningTask] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!runningTask) return;
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          const finished = runningTask;
          setRunningTask(null);
          onCalibrationComplete(finished);
          return 0;
        }
        return prev + 20;
      });
    }, 450);
    return () => clearInterval(timer);
  }, [runningTask, onCalibrationComplete]);

  if (!open) return null;

  const tasks = [
    {
      id: 'Auto Bed Leveling',
      desc: 'Checks the print bed surface so your first layer sticks evenly',
      time: '~4 min',
    },
    {
      id: 'Vibration Smoothing',
      desc: 'Smooths out printer vibrations for sharper edges and clean walls',
      time: '~3 min',
    },
    {
      id: 'Flow Tuning',
      desc: 'Automatically balances filament flow for crisp corners',
      time: '~2 min',
    },
    {
      id: 'Quiet Mode Tuning',
      desc: 'Reduces motor sound for quieter overnight printing',
      time: '~2 min',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center">
              <Wrench className="w-4 h-4 text-indigo-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Calibration & Tuning</h3>
              <p className="text-[11px] text-slate-500">{printer.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {runningTask && (
          <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-indigo-800">
              <span>Running {runningTask}...</span>
              <span>{progress}%</span>
            </div>
            <div className="w-full bg-indigo-200/70 rounded-full h-2 overflow-hidden">
              <div
                className="bg-indigo-600 h-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <div className="space-y-2">
          {tasks.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between p-3 rounded-2xl border border-slate-200 bg-slate-50"
            >
              <div className="pr-2">
                <h4 className="font-bold text-xs text-slate-900">{t.id}</h4>
                <p className="text-[11px] text-slate-500">{t.desc}</p>
              </div>
              <button
                disabled={!!runningTask || printer.status === 'printing'}
                onClick={() => {
                  setProgress(10);
                  setRunningTask(t.id);
                }}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-xl text-[11px] font-bold flex-shrink-0 cursor-pointer"
              >
                Calibrate
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 6. PUSH NOTIFICATION PREFERENCES MODAL
// ============================================================================
interface NotificationPrefsModalProps {
  open: boolean;
  onClose: () => void;
  prefs: NotificationPrefs;
  onChangePrefs: (next: NotificationPrefs) => void;
}

export const NotificationPrefsModal: React.FC<NotificationPrefsModalProps> = ({
  open,
  onClose,
  prefs,
  onChangePrefs,
}) => {
  if (!open) return null;

  const items: { key: keyof NotificationPrefs; label: string; desc: string }[] = [
    { key: 'printComplete', label: 'Print Completed Alerts', desc: 'Notify when your print finishes' },
    { key: 'hmsErrors', label: 'Printer Safety Alerts', desc: 'Instant alert if a print issue is detected' },
    { key: 'filamentRunout', label: 'Filament Low Alerts', desc: 'Alert when a spool is running low or switches' },
    { key: 'layerMilestones', label: 'Progress Milestones (50% / 90%)', desc: 'Updates during long prints' },
    { key: 'timelapseReady', label: 'Timelapse Video Ready', desc: 'Notify when your print video is saved' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
              <Bell className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Push Notifications</h3>
              <p className="text-[11px] text-slate-500">Real-time print & printer alerts</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          {items.map((item) => {
            const active = prefs[item.key];
            return (
              <div
                key={item.key}
                onClick={() => onChangePrefs({ ...prefs, [item.key]: !active })}
                className="flex items-center justify-between p-3 rounded-2xl border border-slate-200 bg-slate-50 cursor-pointer hover:border-emerald-300 transition"
              >
                <div>
                  <span className="font-bold text-xs text-slate-800 block">{item.label}</span>
                  <span className="text-[11px] text-slate-500">{item.desc}</span>
                </div>
                <div
                  className={`w-10 h-5 rounded-full p-0.5 transition-colors ${
                    active ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                      active ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 7. MAKERWORLD 1-TAP PRINT PROFILE & AMS MAPPING MODAL
// ============================================================================
interface MakerPrintProfileModalProps {
  product: Product | null;
  printer: DynamicPrinter;
  onClose: () => void;
  onStartPrint: (profile: DynamicPrintProfile, amsSlot: number, enableTimelapse: boolean) => void;
}

export const MakerPrintProfileModal: React.FC<MakerPrintProfileModalProps> = ({
  product,
  printer,
  onClose,
  onStartPrint,
}) => {
  const [selectedProfileLabel, setSelectedProfileLabel] = useState('0.20mm Standard');
  const [selectedSlot, setSelectedSlot] = useState(1);
  const [enableTimelapse, setEnableTimelapse] = useState(true);

  if (!product) return null;

  const profiles = computeDynamicPrintProfiles(product);
  const activeProfile =
    profiles.find((p) => p.label === selectedProfileLabel) || profiles[0];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
              <FileCode className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm line-clamp-1">{product.name}</h3>
              <p className="text-[11px] text-slate-500">1-Tap Print Profile • {printer.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Print Profiles */}
        <div className="space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Select Print Profile
          </span>
          <div className="grid grid-cols-2 gap-2">
            {profiles.map((prof) => (
              <button
                key={prof.label}
                onClick={() => setSelectedProfileLabel(prof.label)}
                className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                  activeProfile.label === prof.label
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">{prof.label}</span>
                </div>
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  {prof.timeFormatted} • {prof.weightGrams}g • {prof.badge}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* AMS Slot Mapping */}
        <div className="space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            AMS Filament Mapping
          </span>
          <div className="grid grid-cols-4 gap-2">
            {printer.ams.map((slot) => (
              <button
                key={slot.slot}
                onClick={() => setSelectedSlot(slot.slot)}
                className={`p-2 rounded-xl border text-center transition cursor-pointer ${
                  selectedSlot === slot.slot
                    ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div
                  className="w-5 h-5 rounded-full mx-auto border border-slate-300 mb-1"
                  style={{ backgroundColor: slot.colorHex }}
                />
                <span className="text-[10px] font-bold block text-slate-800">A{slot.slot}</span>
                <span className="text-[9px] text-slate-500 block truncate">{slot.material}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Options */}
        <div
          onClick={() => setEnableTimelapse(!enableTimelapse)}
          className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer"
        >
          <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <Film className="w-3.5 h-3.5 text-purple-600" /> Record Auto-Timelapse
          </span>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              enableTimelapse ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
            }`}
          >
            {enableTimelapse ? 'ON' : 'OFF'}
          </span>
        </div>

        <button
          onClick={() => onStartPrint(activeProfile, selectedSlot, enableTimelapse)}
          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-md cursor-pointer transition"
        >
          <Printer className="w-4 h-4" />
          Send to {printer.name} & Start Print
        </button>
      </div>
    </div>
  );
};

// ============================================================================
// 8. FULL SHOPPING CART & REWARDS CHECKOUT MODAL
// ============================================================================
interface ShoppingCartModalProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  makerPoints: number;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onCheckoutCart: (details: {
    fullName: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
    paymentMethod: 'UPI' | 'COD';
    useRewards: boolean;
    discountInr: number;
    pointsUsed: number;
  }) => void;
}

export const ShoppingCartModal: React.FC<ShoppingCartModalProps> = ({
  open,
  onClose,
  cart,
  makerPoints,
  onUpdateQty,
  onRemoveItem,
  onCheckoutCart,
}) => {
  const [step, setStep] = useState<'cart' | 'shipping'>('cart');
  const [useRewards, setUseRewards] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'COD'>('UPI');

  if (!open) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.price_inr * item.quantity, 0);
  const maxRedeemablePts = Math.floor(makerPoints / 100) * 100;
  const maxDiscount = Math.min(Math.floor(subtotal * 0.25), (maxRedeemablePts / 100) * 50);
  const discountInr = useRewards ? maxDiscount : 0;
  const pointsUsed = useRewards ? Math.ceil((discountInr / 50) * 100) : 0;
  const shippingFee = subtotal >= 999 || subtotal === 0 ? 0 : 79;
  const finalTotal = Math.max(0, subtotal - discountInr + shippingFee);

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !address.trim()) return;
    onCheckoutCart({
      fullName,
      phone,
      address,
      city: city || 'Mumbai',
      state: stateName || 'Maharashtra',
      pincode: pincode || '400001',
      paymentMethod,
      useRewards,
      discountInr,
      pointsUsed,
    });
    setStep('cart');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
              <ShoppingCart className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                {step === 'cart' ? `Shopping Cart (${cart.reduce((s, i) => s + i.quantity, 0)})` : 'Delivery & Payment'}
              </h3>
              <p className="text-[11px] text-slate-500">
                Free shipping on orders above ₹999
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="text-center py-10 space-y-2">
            <ShoppingCart className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">Your cart is empty</p>
            <p className="text-xs text-slate-500">
              Add filaments, 3D printers, accessories, or custom 3D prints from the Shop tab.
            </p>
          </div>
        ) : step === 'cart' ? (
          <>
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-2.5 rounded-2xl border border-slate-200 bg-slate-50"
                >
                  <img
                    src={item.image_url}
                    alt={item.name}
                    className="w-14 h-14 rounded-xl object-cover border border-slate-200 flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-xs text-slate-900 truncate">{item.name}</h4>
                    <span className="text-[10px] text-slate-500 block">{item.variant}</span>
                    <span className="text-xs font-extrabold text-emerald-700">₹{item.price_inr}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onUpdateQty(item.id, -1)}
                      className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                    >
                      <Minus className="w-3 h-3 text-slate-700" />
                    </button>
                    <span className="text-xs font-bold w-5 text-center">{item.quantity}</span>
                    <button
                      onClick={() => onUpdateQty(item.id, 1)}
                      className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                    >
                      <Plus className="w-3 h-3 text-slate-700" />
                    </button>
                    <button
                      onClick={() => onRemoveItem(item.id)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer ml-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Redeem Creator Rewards */}
            {makerPoints >= 100 && (
              <div
                onClick={() => setUseRewards(!useRewards)}
                className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition ${
                  useRewards ? 'bg-amber-50 border-amber-300' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-600" />
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">
                      Redeem Creator Rewards ({makerPoints} pts)
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Save ₹{maxDiscount} on this order
                    </span>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                    useRewards ? 'bg-amber-600 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {useRewards ? 'Applied' : 'Apply'}
                </span>
              </div>
            )}

            {/* Price Summary */}
            <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200 space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              {discountInr > 0 && (
                <div className="flex justify-between text-amber-700 font-semibold">
                  <span>Rewards Discount ({pointsUsed} pts)</span>
                  <span>-₹{discountInr}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span className="flex items-center gap-1">
                  <Truck className="w-3 h-3" /> Delivery
                </span>
                <span>{shippingFee === 0 ? 'FREE' : `₹${shippingFee}`}</span>
              </div>
              <div className="flex justify-between font-black text-sm text-slate-900 pt-1.5 border-t border-slate-200">
                <span>Total</span>
                <span className="text-emerald-700">₹{finalTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <button
              onClick={() => setStep('shipping')}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-xs cursor-pointer shadow-md transition"
            >
              Proceed to Checkout • ₹{finalTotal.toLocaleString('en-IN')}
            </button>
          </>
        ) : (
          <form onSubmit={handlePlaceOrder} className="space-y-2.5 overflow-y-auto pr-1">
            <input
              required
              placeholder="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <input
              required
              placeholder="Phone Number (e.g. +91 98765 43210)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <input
              required
              placeholder="Street Address / Flat / Landmark"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                placeholder="City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
              <input
                placeholder="State"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
              <input
                placeholder="Pincode"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              {(['UPI', 'COD'] as const).map((pm) => (
                <button
                  type="button"
                  key={pm}
                  onClick={() => setPaymentMethod(pm)}
                  className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                    paymentMethod === pm
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  {pm === 'UPI' ? 'UPI / Instant Pay' : 'Cash on Delivery'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStep('cart')}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-md"
              >
                Place Order • ₹{finalTotal.toLocaleString('en-IN')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 9. CONNECT REAL 3D PRINTER MODAL (Klipper / OctoPrint / USB / LAN Bridge)
// ============================================================================
interface RealPrinterConnectModalProps {
  open: boolean;
  onClose: () => void;
  onAddPrinter: (printer: DynamicPrinter) => void;
}

export const RealPrinterConnectModal: React.FC<RealPrinterConnectModalProps> = ({
  open,
  onClose,
  onAddPrinter,
}) => {
  const [protocol, setProtocol] = useState<PrinterProtocol>('moonraker');
  const [name, setName] = useState('');
  const [ipOrUrl, setIpOrUrl] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [webcamUrl, setWebcamUrl] = useState('');
  const [baudRate, setBaudRate] = useState(115200);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  if (!open) return null;

  const buildCandidate = (id: string): DynamicPrinter => ({
    id,
    name:
      name.trim() ||
      (protocol === 'usb_serial'
        ? 'USB Direct Printer'
        : protocol === 'octoprint'
        ? 'OctoPrint Printer'
        : protocol === 'lan_bridge'
        ? 'LAN CoreXY Printer'
        : 'Klipper Printer'),
    model:
      protocol === 'usb_serial'
        ? 'USB Serial 3D Printer'
        : protocol === 'octoprint'
        ? 'OctoPrint Connected'
        : protocol === 'lan_bridge'
        ? 'LAN CoreXY Connected'
        : 'Klipper / Moonraker',
    ipAddress: ipOrUrl.trim() || 'localhost',
    protocol,
    endpointUrl: ipOrUrl.trim(),
    accessCode: accessCode.trim() || undefined,
    serialNumber: serialNumber.trim() || undefined,
    webcamUrl: webcamUrl.trim() || undefined,
    isRealHardware: true,
    status: 'idle',
    nozzleTemp: 25,
    targetNozzleTemp: 0,
    bedTemp: 24,
    targetBedTemp: 0,
    chamberTemp: 25,
    fanSpeed: 0,
    auxFanSpeed: 0,
    chamberFanSpeed: 0,
    speedMode: 'standard',
    chamberLight: true,
    amsHumidity: 18,
    amsAutoRefill: true,
    timelapseEnabled: true,
    connectionMode: 'lan',
    cameraQuality: 'HD',
    axisPosition: { x: 0, y: 0, z: 0, homed: false },
    ams: [
      { slot: 1, material: 'PLA', colorName: 'Slot 1', colorHex: '#F8FAFC', percentage: 100, brand: 'Loaded' },
      { slot: 2, material: 'PETG', colorName: 'Slot 2', colorHex: '#10B981', percentage: 100, brand: 'Loaded' },
      { slot: 3, material: 'PLA', colorName: 'Slot 3', colorHex: '#1E293B', percentage: 100, brand: 'Loaded' },
      { slot: 4, material: 'TPU', colorName: 'Slot 4', colorHex: '#F59E0B', percentage: 100, brand: 'Loaded' },
    ],
  });

  const handleTestAndConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setTesting(true);
    setTestResult(null);
    const newId = `real-${Date.now()}`;

    if (protocol === 'usb_serial') {
      const usbRes = await connectUsbSerialPrinter(newId, baudRate);
      setTesting(false);
      if (!usbRes.ok) {
        setTestResult({ ok: false, msg: usbRes.error || 'USB connection failed' });
        return;
      }
      onAddPrinter(buildCandidate(newId));
      onClose();
      return;
    }

    if (protocol === 'lan_bridge') {
      const bridgeBase = (ipOrUrl.trim() || 'http://localhost:8787').replace(/\/+$/, '');
      try {
        await fetch(`${bridgeBase}/api/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: newId,
            ip: serialNumber ? ipOrUrl.trim() : ipOrUrl.trim(),
            accessCode: accessCode.trim(),
            serial: serialNumber.trim(),
          }),
        });
      } catch {
        // Handled by status check below
      }
    }

    const candidate = buildCandidate(newId);
    const live = await fetchRealPrinterStatus(candidate);
    setTesting(false);

    if (live.online) {
      onAddPrinter({
        ...candidate,
        status: live.status,
        nozzleTemp: live.nozzleTemp,
        targetNozzleTemp: live.targetNozzleTemp,
        bedTemp: live.bedTemp,
        targetBedTemp: live.targetBedTemp,
      });
      onClose();
    } else {
      setTestResult({
        ok: false,
        msg: live.error || 'Could not reach printer. Check IP/URL & CORS or save offline to retry.',
      });
    }
  };

  const handleSaveOffline = () => {
    const newId = `real-${Date.now()}`;
    onAddPrinter({
      ...buildCandidate(newId),
      status: 'offline',
      lastConnectionError: 'Waiting for printer connection',
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
              <Cable className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Connect Real 3D Printer</h3>
              <p className="text-[11px] text-slate-500">
                Link physical hardware via Wi-Fi, USB Cable, or Local Bridge
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Protocol Picker */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { id: 'moonraker' as const, label: 'Klipper', sub: 'Moonraker', icon: Wifi },
            { id: 'octoprint' as const, label: 'OctoPrint', sub: 'REST API', icon: Server },
            { id: 'usb_serial' as const, label: 'USB Cable', sub: 'Direct Serial', icon: Usb },
            { id: 'lan_bridge' as const, label: 'LAN Bridge', sub: 'CoreXY MQTT', icon: Cable },
          ].map((p) => {
            const Icon = p.icon;
            return (
              <button
                type="button"
                key={p.id}
                onClick={() => {
                  setProtocol(p.id);
                  setTestResult(null);
                }}
                className={`p-2.5 rounded-2xl border text-center transition cursor-pointer ${
                  protocol === p.id
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                <Icon className="w-4 h-4 mx-auto mb-1 text-emerald-600" />
                <span className="text-xs font-bold block">{p.label}</span>
                <span className="text-[10px] text-slate-500">{p.sub}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleTestAndConnect} className="space-y-3">
          <div>
            <label className="text-[11px] font-bold text-slate-700 block mb-1">Printer Name</label>
            <input
              placeholder="e.g. My Workshop CoreXY"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>

          {protocol === 'usb_serial' ? (
            <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200 space-y-2">
              <p className="text-[11px] text-slate-600">
                Plug your 3D printer into your computer via USB cable.
                {!isWebSerialSupported() && (
                  <span className="text-red-600 font-bold block mt-1">
                    Note: Use Chrome or Edge desktop for USB serial access.
                  </span>
                )}
              </p>
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">Baud Rate</label>
                <select
                  value={baudRate}
                  onChange={(e) => setBaudRate(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value={115200}>115200 (Standard)</option>
                  <option value={250000}>250000 (High-Speed Marlin)</option>
                </select>
              </div>
            </div>
          ) : (
            <>
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  {protocol === 'lan_bridge'
                    ? 'Bridge URL (run: node server/printer-bridge.mjs)'
                    : 'Printer IP or URL'}
                </label>
                <input
                  required
                  placeholder={
                    protocol === 'moonraker'
                      ? 'http://192.168.1.50:7125'
                      : protocol === 'octoprint'
                      ? 'http://192.168.1.55:5000'
                      : 'http://localhost:8787'
                  }
                  value={ipOrUrl}
                  onChange={(e) => setIpOrUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              {(protocol === 'octoprint' || protocol === 'lan_bridge') && (
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    {protocol === 'octoprint' ? 'OctoPrint Access Key' : 'Printer LAN Access Code'}
                  </label>
                  <input
                    placeholder={protocol === 'octoprint' ? 'Paste OctoPrint Key' : '8-digit LAN Access Code'}
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              )}

              {protocol === 'lan_bridge' && (
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Printer Serial Number
                  </label>
                  <input
                    placeholder="e.g. 01P00A3B..."
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              )}

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Live Camera Stream URL (Optional)
                </label>
                <input
                  placeholder="e.g. http://192.168.1.50/webcam/?action=stream"
                  value={webcamUrl}
                  onChange={(e) => setWebcamUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </>
          )}

          {testResult && (
            <div
              className={`p-3 rounded-xl text-xs border ${
                testResult.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              {testResult.msg}
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            {testResult && !testResult.ok && (
              <button
                type="button"
                onClick={handleSaveOffline}
                className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                Save Anyway
              </button>
            )}
            <button
              type="submit"
              disabled={testing}
              className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md"
            >
              {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cable className="w-4 h-4" />}
              {protocol === 'usb_serial' ? 'Select USB Port & Connect' : 'Test & Connect Printer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
