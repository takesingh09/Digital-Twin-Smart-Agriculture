import React from 'react';
import { 
  LayoutDashboard, 
  Sprout, 
  Sliders, 
  BarChart3, 
  Cpu, 
  Bell, 
  Download, 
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
  activeAlertCount,
  onOpenAlerts,
  onExportReport,
}) => {
  const tabs = [
    ['dashboard', 'Overview', LayoutDashboard],
    ['crops', 'Crops', Sprout],
    ['controls', 'Controls', Sliders],
    ['analytics', 'Analytics', BarChart3],
    ['hardware', 'Hardware', Cpu],
  ] as const;
  return (
    <header className="bg-[#103b33] text-white">
      <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-between gap-x-4 px-4 lg:px-8">
        <div className="flex items-center gap-2 py-4 text-xl font-bold tracking-tight">
          <Sprout className="rounded-xl bg-lime-300 p-1.5 text-emerald-950" size={36}/> AgriTwin
        </div>
        <nav aria-label="Main" className="order-last flex w-full overflow-x-auto lg:order-none lg:w-auto">
          {tabs.map(([id, label, Icon]) => (
            <button key={id} onClick={() => onTabChange(id)} aria-current={activeTab === id ? 'page' : undefined}
              className="flex cursor-pointer items-center gap-2 border-b-[3px] border-transparent px-3 py-3 text-sm font-semibold text-white/75 hover:text-white aria-[current=page]:border-lime-300 aria-[current=page]:text-lime-200 lg:py-6">
              <Icon size={16}/>{label}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-3 text-xs font-semibold">
          <span className="text-lime-200">Simulation</span>
          <button onClick={onOpenAlerts} aria-label={'Notifications, ' + activeAlertCount}
            className="relative cursor-pointer rounded-lg p-2 hover:bg-white/10">
            <Bell size={19}/>
            {!!activeAlertCount && <span className="absolute -top-1 right-0 rounded-full bg-amber-300 px-1 text-[10px] text-black">{activeAlertCount}</span>}
          </button>
          <button onClick={onExportReport} aria-label="Export CSV" className="flex cursor-pointer items-center gap-2 rounded-lg bg-white/10 p-2.5 hover:bg-white/20">
            <Download size={16}/><span className="hidden sm:inline">Export CSV</span>
          </button>
        </div>
      </div>
    </header>
  );
};
