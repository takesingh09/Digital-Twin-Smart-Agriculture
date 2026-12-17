import React, { useState } from 'react';
import { 
  Users, 
  Phone, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  Plus, 
  ShieldCheck, 
  Send,
  MapPin
} from 'lucide-react';
import { WorkforceMember } from '../types/agritwin';
import { initialWorkforce } from '../data/mockData';

interface WorkforceViewProps {
  lang: 'en' | 'hi';
}

export const WorkforceView: React.FC<WorkforceViewProps> = ({ lang }) => {
  const [workers, setWorkers] = useState<WorkforceMember[]>(initialWorkforce);
  const [assignSuccess, setAssignSuccess] = useState<string | null>(null);

  const handleDispatchSms = (worker: WorkforceMember) => {
    setAssignSuccess(`SMS Task Alert dispatched to ${worker.name} (${worker.phone}) for ${worker.task}`);
    setTimeout(() => setAssignSuccess(null), 3500);
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Title */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            {lang === 'hi' ? 'कार्यबल प्रबंधन व कार्य आवंटन' : 'Workforce & Field Task Allocation'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {lang === 'hi'
              ? 'एहतियाती उपायों से जुड़े कार्य, जल चैनल निराई, जीवाणु उपचार और सुरक्षा'
              : 'Direct task delegation linked to precautionary measures (channel weeding, bio-dosing, cattle barrier).'}
          </p>
        </div>

        <button
          onClick={() => {
            setAssignSuccess('New field task created and broadcasted to mobile crew.');
            setTimeout(() => setAssignSuccess(null), 3000);
          }}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5"
        >
          <Plus size={15} />
          {lang === 'hi' ? 'नया कार्य सौंपें' : 'Assign New Task'}
        </button>
      </div>

      {assignSuccess && (
        <div className="p-3 bg-emerald-600 text-white rounded-xl text-xs font-semibold flex items-center justify-between shadow-sm animate-fadeIn">
          <span>{assignSuccess}</span>
          <button onClick={() => setAssignSuccess(null)} className="text-white/80 hover:text-white">✕</button>
        </div>
      )}

      {/* Field Operatives Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {workers.map((w) => (
          <div key={w.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-xs font-bold text-slate-500">{w.id}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  w.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {w.status === 'active' ? 'ON DUTY' : 'ON BREAK'}
                </span>
              </div>

              <h4 className="font-black text-slate-900 text-base">{w.name}</h4>
              <p className="text-xs font-semibold text-emerald-700 mb-2">{w.role}</p>

              <div className="p-2.5 bg-slate-50 rounded-xl space-y-1 text-xs mb-3">
                <div className="flex items-center gap-1.5 text-slate-600">
                  <MapPin size={13} className="text-slate-400" />
                  <span className="font-medium">{w.assignedPlot}</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-600">
                  <Clock size={13} className="text-slate-400" />
                  <span className="font-medium">{w.shift}</span>
                </div>
              </div>

              <div className="text-xs text-slate-700">
                <strong className="block text-slate-900 mb-0.5">Active Assignment:</strong>
                <p className="leading-relaxed text-slate-600">{w.task}</p>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                <Phone size={12} />
                {w.phone}
              </span>
              <button
                onClick={() => handleDispatchSms(w)}
                className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition flex items-center gap-1"
                title="Send SMS Task Alert"
              >
                <Send size={12} />
                Ping
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Safety and Shift Protocol */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
        <h3 className="font-bold text-slate-900 text-base mb-2">
          Daily Agri-Operations Checklist & Safety Compliance
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Monitors field team hydration, bio-agent PPE compliance, and wildlife perimeter inspections.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100">
            <h5 className="font-bold text-emerald-900 mb-1">Morning Bio-Dosing (Plot A)</h5>
            <p className="text-emerald-700 leading-relaxed">
              Assigned to Sunita Devi. Requires respirator and eye protection when pouring liquid Bacillus culture into the drip header tank.
            </p>
          </div>

          <div className="p-3 bg-amber-50 rounded-xl border border-amber-100">
            <h5 className="font-bold text-amber-900 mb-1">Weed Clearing Heat Alert</h5>
            <p className="text-amber-700 leading-relaxed">
              Assigned to Ramesh Singh. Surface temp projected to hit 34°C by 12:00 PM. Schedule channel clearance before 11:30 AM.
            </p>
          </div>

          <div className="p-3 bg-sky-50 rounded-xl border border-sky-100">
            <h5 className="font-bold text-sky-900 mb-1">Cattle Deterrent Fence Patrol</h5>
            <p className="text-sky-700 leading-relaxed">
              Assigned to Amit Kumar. Inspect solar fence energizer along eastern boundary adjoining Vikaspuri road to prevent crop grazing.
            </p>
          </div>
        </div>
      </div>

    </div>
  );
};
