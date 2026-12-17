import React from 'react';
import { 
  LayoutDashboard, 
  Sprout, 
  Sliders, 
  BarChart3, 
  Cpu, 
  Bell, 
  RefreshCw, 
  Download, 
  ShieldCheck,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { GreenhouseComplexSummary } from '../types/greenhouse';

export type ActiveTab = 'dashboard' | 'crops' | 'controls' | 'analytics' | 'hardware';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  summary: GreenhouseComplexSummary;
  activeAlertCount: number;
  onOpenAlerts: () => void;
  onExportReport: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  summary,
  activeAlertCount,
  onOpenAlerts,
  onExportReport,
}) => {
  return (
    <header className="bg-white border-b border-slate-200/90 sticky top-0 z-30 shadow-xs">
      {/* Top Banner Bar */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-18 gap-3">
          
          {/* Brand Logo & Visual Identity */}
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center p-1 bg-gradient-to-b from-white to-emerald-50/80 rounded-2xl border border-emerald-200/90 shadow-xs hover:scale-105 transition">
              <img 
                src="/assets/aistudio/greenhouse_logo_transparent.png" 
                alt="Greenhouse Logo" 
                className="h-10 sm:h-11 w-auto object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-['Cinzel'] font-black text-slate-900 text-lg sm:text-xl tracking-wider leading-none bg-gradient-to-r from-emerald-800 via-green-700 to-teal-800 bg-clip-text text-transparent">
                  GREENHOUSE
                </span>
                <span className="hidden sm:inline-flex text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100/80 text-emerald-800 border border-emerald-300/60 tracking-wider">
                  Smart Twin
                </span>
              </div>
              <span className="text-[11px] text-emerald-800/80 font-medium tracking-wide block mt-0.5">
                We Grow Crops • Real-Time Hardware Connected
              </span>
            </div>
          </div>

          {/* Primary Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-100/80 p-1 rounded-2xl border border-slate-200/60">
            <button
              onClick={() => onTabChange('dashboard')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === 'dashboard'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <LayoutDashboard size={15} />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => onTabChange('crops')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === 'crops'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <Sprout size={15} />
              <span>Crop Zones</span>
            </button>

            <button
              onClick={() => onTabChange('controls')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === 'controls'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <Sliders size={15} />
              <span>Climate & Irrigation</span>
            </button>

            <button
              onClick={() => onTabChange('analytics')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === 'analytics'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <BarChart3 size={15} />
              <span>Historical Trends</span>
            </button>

            <button
              onClick={() => onTabChange('hardware')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === 'hardware'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <Cpu size={15} />
              <span>Hardware & Sensors</span>
            </button>
          </nav>

          {/* Right Action Icons & Hardware Live Heartbeat */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Live Gateway Telemetry Pill */}
            <div className="hidden lg:flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-200 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
              <span className="font-bold text-slate-800">
                {summary.gatewayStatus.nodesOnline}/{summary.gatewayStatus.totalNodes} Nodes Online
              </span>
              <span className="text-[10px] text-slate-500 font-mono">
                {summary.gatewayStatus.avgLatencyMs}ms
              </span>
            </div>

            {/* Alerts Button */}
            <button
              onClick={onOpenAlerts}
              className={`relative p-2.5 rounded-xl border transition flex items-center justify-center ${
                activeAlertCount > 0
                  ? 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
              title="View Greenhouse Alerts"
            >
              <Bell size={18} />
              {activeAlertCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-500 text-white text-[10px] font-black flex items-center justify-center shadow-xs">
                  {activeAlertCount}
                </span>
              )}
            </button>

            {/* Export CSV / Report Button */}
            <button
              onClick={onExportReport}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
              title="Download Sensor Report"
            >
              <Download size={14} />
              <span className="hidden sm:inline">Export Report</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Row */}
        <div className="md:hidden flex items-center justify-between overflow-x-auto py-2 border-t border-slate-100 gap-2 scrollbar-none text-xs">
          <button
            onClick={() => onTabChange('dashboard')}
            className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap ${
              activeTab === 'dashboard' ? 'bg-slate-900 text-white' : 'text-slate-600'
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => onTabChange('crops')}
            className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap ${
              activeTab === 'crops' ? 'bg-slate-900 text-white' : 'text-slate-600'
            }`}
          >
            Crops
          </button>
          <button
            onClick={() => onTabChange('controls')}
            className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap ${
              activeTab === 'controls' ? 'bg-slate-900 text-white' : 'text-slate-600'
            }`}
          >
            Controls
          </button>
          <button
            onClick={() => onTabChange('analytics')}
            className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap ${
              activeTab === 'analytics' ? 'bg-slate-900 text-white' : 'text-slate-600'
            }`}
          >
            Analytics
          </button>
          <button
            onClick={() => onTabChange('hardware')}
            className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap ${
              activeTab === 'hardware' ? 'bg-slate-900 text-white' : 'text-slate-600'
            }`}
          >
            Hardware
          </button>
        </div>
      </div>
    </header>
  );
};
