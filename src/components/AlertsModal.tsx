import React from 'react';
import { 
  X, 
  AlertTriangle, 
  CheckCircle2, 
  Droplet, 
  Wind, 
  Thermometer, 
  Clock, 
  Bell 
} from 'lucide-react';
import { GreenhouseAlert } from '../types/greenhouse';

interface AlertsModalProps {
  isOpen: boolean;
  onClose: () => void;
  alerts: GreenhouseAlert[];
  onDismissAlert: (id: string) => void;
  onTriggerActuator: (zoneId: string, actuator: 'irrigation' | 'fan' | 'vent') => void;
}

export const AlertsModal: React.FC<AlertsModalProps> = ({
  isOpen,
  onClose,
  alerts,
  onDismissAlert,
  onTriggerActuator,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Bell size={20} />
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-lg">Greenhouse Alerts & Anomalies</h3>
              <p className="text-xs text-slate-500 font-medium">Automatic hardware rule notifications</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Alerts List */}
        <div className="p-5 overflow-y-auto space-y-3.5 flex-1">
          {alerts.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-sm">
              <CheckCircle2 size={36} className="text-emerald-500 mx-auto mb-2" />
              <p className="font-bold text-slate-800">No active abnormal conditions</p>
              <p className="text-xs text-slate-400 mt-1">All greenhouse bays are operating within optimal agronomic thresholds.</p>
            </div>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.id}
                className="p-4 rounded-2xl border border-amber-200 bg-amber-50/40 text-xs space-y-2.5 hover:bg-amber-50/70 transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <span className="font-black text-slate-900 text-sm">{alert.title}</span>
                  </div>
                  <span className="font-mono font-bold text-rose-600 bg-white px-2 py-0.5 rounded-md border border-rose-200">
                    {alert.currentValue}
                  </span>
                </div>

                <div className="text-slate-600 text-xs leading-relaxed">
                  {alert.message}
                </div>

                <div className="p-2.5 bg-white rounded-xl border border-amber-200/80 text-[11px] text-slate-700">
                  <strong className="text-amber-800 block mb-0.5">Recommended Hardware Action:</strong>
                  {alert.recommendedAction}
                </div>

                <div className="pt-2 border-t border-amber-200/60 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 flex items-center gap-1">
                    <Clock size={12} />
                    {alert.timestamp}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onDismissAlert(alert.id)}
                      className="px-3 py-1.5 rounded-xl text-slate-600 hover:bg-slate-200/70 font-bold transition"
                    >
                      Acknowledge
                    </button>

                    {alert.metric === 'soil_moisture' && (
                      <button
                        onClick={() => {
                          onTriggerActuator('bay-2', 'irrigation');
                          onDismissAlert(alert.id);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition shadow-xs flex items-center gap-1.5"
                      >
                        <Droplet size={13} />
                        <span>Run Drip Irrigation</span>
                      </button>
                    )}

                    {alert.metric === 'humidity' && (
                      <button
                        onClick={() => {
                          onTriggerActuator('bay-3', 'fan');
                          onDismissAlert(alert.id);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white font-bold transition shadow-xs flex items-center gap-1.5"
                      >
                        <Wind size={13} />
                        <span>Run Exhaust Fan</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
