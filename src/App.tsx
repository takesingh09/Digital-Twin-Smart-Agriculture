import React, { useState } from 'react';
import { Header, ActiveTab } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { CropsView } from './components/CropsView';
import { ControlsView } from './components/ControlsView';
import { AnalyticsView } from './components/AnalyticsView';
import { HardwareView } from './components/HardwareView';
import { AlertsModal } from './components/AlertsModal';
import { 
  initialComplexSummary, 
  greenhouseZonesData, 
  activeGreenhouseAlerts 
} from './data/greenhouseData';
import { GreenhouseZone, GreenhouseAlert } from './types/greenhouse';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('bay-2');
  const [summary, setSummary] = useState(initialComplexSummary);
  const [zones, setZones] = useState<GreenhouseZone[]>(greenhouseZonesData);
  const [alerts, setAlerts] = useState<GreenhouseAlert[]>(activeGreenhouseAlerts);
  const [isAlertsOpen, setIsAlertsOpen] = useState<boolean>(false);

  // Real-time hardware actuator closed-loop trigger
  const handleTriggerActuator = (zoneId: string, actuator: 'irrigation' | 'fan' | 'vent') => {
    setZones((prevZones) =>
      prevZones.map((zone) => {
        if (zone.id === zoneId) {
          const updatedTelemetry = { ...zone.telemetry };
          const updatedActuators = { ...zone.actuators };
          let updatedStatus = zone.status;
          let updatedAlerts = [...zone.activeAlerts];

          if (actuator === 'irrigation') {
            // Restore soil moisture to optimal 68% and turn on valve
            updatedTelemetry.soilMoisturePct = 68;
            updatedActuators.irrigationValveOpen = true;
            updatedAlerts = updatedAlerts.filter(a => !a.includes('Substrate moisture'));
            if (updatedAlerts.length === 0) updatedStatus = 'optimal';
          } else if (actuator === 'fan') {
            // Purge humidity from 79% down to optimal 64% and activate fan
            updatedTelemetry.humidityPct = 64;
            updatedActuators.exhaustFanRunning = true;
            updatedActuators.fanSpeedPct = 75;
            updatedAlerts = updatedAlerts.filter(a => !a.includes('humidity'));
            if (updatedAlerts.length === 0) updatedStatus = 'optimal';
          } else if (actuator === 'vent') {
            updatedActuators.roofVentOpenPct = 50;
          }

          return {
            ...zone,
            telemetry: updatedTelemetry,
            actuators: updatedActuators,
            status: updatedStatus,
            activeAlerts: updatedAlerts,
          };
        }
        return zone;
      })
    );

    // Also auto-resolve corresponding alert from active list if resolved
    if (actuator === 'irrigation' && zoneId === 'bay-2') {
      setAlerts((prev) => prev.filter((a) => a.id !== 'alt-01'));
    } else if (actuator === 'fan' && zoneId === 'bay-3') {
      setAlerts((prev) => prev.filter((a) => a.id !== 'alt-02'));
    }
  };

  const handleDismissAlert = (alertId: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== alertId));
  };

  const handleExportReport = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [
        'Greenhouse Zone,Crop,Health Score,Air Temp (C),Humidity (%),Soil Moisture (%),Solar PAR,CO2 (ppm)',
        ...zones.map(
          (z) =>
            `"${z.name}","${z.crop}",${z.healthScore},${z.telemetry.tempC},${z.telemetry.humidityPct},${z.telemetry.soilMoisturePct},${z.telemetry.lightPar},${z.telemetry.co2Ppm}`
        ),
      ].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'smart_greenhouse_audit_report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col font-sans">
      {/* Primary Top Header */}
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        summary={summary}
        activeAlertCount={alerts.length}
        onOpenAlerts={() => setIsAlertsOpen(true)}
        onExportReport={handleExportReport}
      />

      {/* Main Content Area Based on Active Navigation Tab */}
      <main className="flex-1 pb-12">
        {activeTab === 'dashboard' && (
          <DashboardView
            summary={summary}
            zones={zones}
            selectedZoneId={selectedZoneId}
            onSelectZone={setSelectedZoneId}
            alerts={alerts}
            onDismissAlert={handleDismissAlert}
            onTriggerActuator={handleTriggerActuator}
            onNavigateToTab={setActiveTab}
          />
        )}

        {activeTab === 'crops' && (
          <CropsView
            zones={zones}
            onSelectZone={setSelectedZoneId}
            onNavigateToDashboard={() => setActiveTab('dashboard')}
          />
        )}

        {activeTab === 'controls' && (
          <ControlsView
            zones={zones}
            onTriggerActuator={handleTriggerActuator}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView />
        )}

        {activeTab === 'hardware' && (
          <HardwareView />
        )}
      </main>

      {/* Alerts Modal Dialog */}
      <AlertsModal
        isOpen={isAlertsOpen}
        onClose={() => setIsAlertsOpen(false)}
        alerts={alerts}
        onDismissAlert={handleDismissAlert}
        onTriggerActuator={handleTriggerActuator}
      />

      {/* Global Bottom Status Bar */}
      <footer className="bg-white border-t border-slate-200 py-3 text-xs text-slate-500">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="font-semibold text-slate-700">
              {summary.name} • Physical Greenhouse Hardware Connected
            </span>
          </div>

          <div className="flex items-center gap-4 text-[11px] font-mono">
            <span>Gateway: {summary.gatewayStatus.gatewayId}</span>
            <span>LoRaWAN IN865</span>
            <span>PDR: 99.6%</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
