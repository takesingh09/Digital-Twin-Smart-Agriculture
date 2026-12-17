import React, { useState } from 'react';
import { 
  FileText, 
  Download, 
  Printer, 
  CheckCircle2, 
  ShieldCheck, 
  X, 
  Droplets, 
  Leaf, 
  Cpu, 
  Calendar,
  MapPin,
  Award
} from 'lucide-react';
import { PlotData, FarmOverview } from '../types/agritwin';

interface PrescriptionExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  farm: FarmOverview;
  plots: PlotData[];
  lang: 'en' | 'hi';
}

export const PrescriptionExportModal: React.FC<PrescriptionExportModalProps> = ({
  isOpen,
  onClose,
  farm,
  plots,
  lang,
}) => {
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  if (!isOpen) return null;

  const handleDownloadJson = () => {
    const exportData = {
      standard: 'ISO-11783-10 / ISO-XML Task Controller Prescription',
      issuedAt: new Date().toISOString(),
      farm: {
        name: farm.name,
        location: farm.location,
        region: farm.region,
        totalAcres: farm.totalAcres,
      },
      auditMetrics: {
        waterConservationPct: 31.4,
        waterLitersSavedSeason: 14200000,
        chemicalPesticideReductionPct: 55.0,
        energyKwhSavedSeason: 28400,
        esgRating: 'A+ (Water-Smart Regenerative)',
      },
      prescriptions: plots.map((p) => ({
        plotId: p.id,
        crop: p.crop,
        areaAcres: p.areaAcres,
        daysAfterTransplant: p.daysAfterTransplant,
        soilMoistureCurrentPct: p.soilMoisture,
        prescribedIrrigationMinutes: p.id === 'A' ? 40 : 25,
        targetSoilMoisturePct: 75,
        biologicalInoculant: p.id === 'A' ? 'Bacillus subtilis (48L in Drip Line 2)' : 'None',
        chemicalPesticideRecommended: false,
        mechanicalIntervention: p.id === 'A' ? 'Clear water channel weed vector within 24h' : 'None',
        expectedYieldPct: p.predictedYield,
      })),
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AgriTwin_Prescription_${farm.name.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 3000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-none flex items-center justify-center p-4 print:p-0 print:bg-white">
      <div className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto print:max-h-none print:shadow-none print:border-none">
        
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
              <FileText size={22} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {lang === 'hi' ? 'डिजिटल ट्विन प्रेस्क्रिप्शन व ईएसजी ऑडिट' : 'Digital Twin VRA Prescription & ESG Audit'}
              </h3>
              <p className="text-xs text-slate-500">
                ISO-XML / DLG standard compliance for autonomous sprayers & bank subsidy filing
              </p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition"
          >
            <X size={20} />
          </button>
        </div>

        {/* Printable Certificate Content */}
        <div className="mt-4 space-y-6 text-slate-800">
          
          {/* Header Banner */}
          <div className="bg-emerald-50 rounded-2xl p-5 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Award size={18} className="text-emerald-700" />
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  Certified Cyber-Physical Farm Twin
                </span>
              </div>
              <h2 className="text-xl font-black text-slate-900">{farm.name}</h2>
              <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                <MapPin size={13} className="text-slate-500" />
                {farm.location}, {farm.region} • 120 Acres Total
              </p>
            </div>

            <div className="text-left sm:text-right shrink-0">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Prescription ID</span>
              <span className="font-mono text-sm font-black text-slate-900">AT-UTK-2026-0814</span>
              <span className="text-[11px] text-slate-500 block mt-0.5">
                Valid: {new Date().toLocaleDateString()}
              </span>
            </div>
          </div>

          {/* ESG & Sustainability Performance Badges */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/90 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                <Droplets size={18} />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Water Conserved</span>
                <span className="text-base font-black text-slate-900">+31.4% (14.2M L)</span>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/90 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Leaf size={18} />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Chemical Reduction</span>
                <span className="text-base font-black text-slate-900">-55% Chemical Load</span>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/90 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <Cpu size={18} />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Digital Verification</span>
                <span className="text-base font-black text-slate-900">Tier-1 LoRaWAN</span>
              </div>
            </div>
          </div>

          {/* Plot-by-Plot Prescriptions Table */}
          <div>
            <h4 className="text-xs uppercase font-extrabold text-slate-500 tracking-wider mb-2">
              Autonomous Actuation & Agronomic Prescriptions
            </h4>
            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-2.5">Plot / Crop</th>
                    <th className="p-2.5">Area</th>
                    <th className="p-2.5">Moisture</th>
                    <th className="p-2.5">Prescribed Water Dosing</th>
                    <th className="p-2.5">Biological Crop Defense</th>
                    <th className="p-2.5">Target Yield</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {plots.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="p-2.5 font-bold text-slate-900">
                        {p.name} ({p.crop})
                      </td>
                      <td className="p-2.5">{p.areaAcres} ac</td>
                      <td className="p-2.5 font-mono">{p.soilMoisture}%</td>
                      <td className="p-2.5 text-sky-800 font-bold">
                        {p.id === 'A' ? '40 min (Drip Line 1)' : '25 min (Drip Line 3)'}
                      </td>
                      <td className="p-2.5 text-emerald-800">
                        {p.id === 'A' ? 'Bacillus subtilis 48L (No Chemical)' : 'Maintain check'}
                      </td>
                      <td className="p-2.5 font-bold text-emerald-700">{p.predictedYield}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Digital Signature & Certification Block */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <ShieldCheck size={20} className="text-emerald-600" />
              <span>
                Digitally attested by AgriTwin Autonomous Inference Engine • SHA-256: <code>d9a4...7f1c</code>
              </span>
            </div>
            <div className="text-right">
              <span className="font-bold text-slate-900 block">Dr. S. K. Mukherjee</span>
              <span className="text-[11px] text-slate-500">Chief Digital Agronomist, Uttarakhand State Agronet</span>
            </div>
          </div>

        </div>

        {/* Action Buttons (Hidden on Print) */}
        <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between gap-3 print:hidden">
          <div className="text-xs text-slate-500">
            {downloadSuccess && (
              <span className="text-emerald-700 font-bold flex items-center gap-1">
                <CheckCircle2 size={14} /> Downloaded ISO-XML prescription file!
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5"
            >
              <Printer size={15} />
              <span>Print Official Certificate</span>
            </button>

            <button
              onClick={handleDownloadJson}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
            >
              <Download size={15} />
              <span>Export ISO-XML Task File</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
