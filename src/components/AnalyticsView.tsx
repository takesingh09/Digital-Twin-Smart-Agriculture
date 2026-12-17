import React, { useState } from 'react';
import { 
  BarChart3, 
  Calendar, 
  Download, 
  TrendingUp, 
  Thermometer, 
  Droplets, 
  Droplet, 
  Sun, 
  Wind,
  CheckCircle2
} from 'lucide-react';
import { hourly24hTelemetry, weeklyHistoricalAverages } from '../data/greenhouseData';

type MetricKey = 'tempC' | 'humidityPct' | 'soilMoisturePct' | 'lightPar' | 'co2Ppm' | 'vpdKpa';

export const AnalyticsView: React.FC = () => {
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>('tempC');
  const [timeframe, setTimeframe] = useState<'24h' | '7d'>('24h');
  const [downloadSuccess, setDownloadSuccess] = useState<boolean>(false);

  const metricMeta: Record<MetricKey, { label: string; unit: string; color: string; minIdeal: number; maxIdeal: number }> = {
    tempC: { label: 'Air Temperature', unit: '°C', color: '#f59e0b', minIdeal: 20, maxIdeal: 26 },
    humidityPct: { label: 'Relative Humidity', unit: '% RH', color: '#06b6d4', minIdeal: 55, maxIdeal: 75 },
    soilMoisturePct: { label: 'Substrate Moisture', unit: '% VWC', color: '#10b981', minIdeal: 60, maxIdeal: 75 },
    lightPar: { label: 'Solar PAR / Light', unit: 'µmol/m²/s', color: '#6366f1', minIdeal: 400, maxIdeal: 800 },
    co2Ppm: { label: 'Carbon Dioxide (CO₂)', unit: 'ppm', color: '#8b5cf6', minIdeal: 700, maxIdeal: 1000 },
    vpdKpa: { label: 'Vapor Pressure Deficit (VPD)', unit: 'kPa', color: '#ec4899', minIdeal: 0.8, maxIdeal: 1.2 },
  };

  const currentMeta = metricMeta[selectedMetric];

  // Calculate statistics
  const data = hourly24hTelemetry;
  const values = data.map(d => d[selectedMetric]);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const avgVal = (values.reduce((a, b) => a + b, 0) / values.length).toFixed(1);

  // SVG Chart Dimensions
  const chartW = 900;
  const chartH = 280;
  const padL = 40;
  const padR = 20;
  const padT = 20;
  const padB = 40;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const yRange = maxVal - minVal || 1;
  const yMin = Math.max(0, minVal - yRange * 0.15);
  const yMax = maxVal + yRange * 0.15;

  const points = data.map((d, i) => {
    const x = padL + (i / (data.length - 1)) * plotW;
    const y = padT + plotH - ((d[selectedMetric] - yMin) / (yMax - yMin)) * plotH;
    return { x, y, val: d[selectedMetric], time: d.timeLabel };
  });

  const pathD = points.reduce((acc, pt, i) => {
    return i === 0 ? `M ${pt.x},${pt.y}` : `${acc} L ${pt.x},${pt.y}`;
  }, '');

  const areaD = `${pathD} L ${points[points.length - 1].x},${padT + plotH} L ${points[0].x},${padT + plotH} Z`;

  const handleDownloadCsv = () => {
    const headers = ['Timestamp', 'Air Temp (C)', 'Humidity (%)', 'Substrate Moisture (%)', 'Light PAR', 'CO2 (ppm)', 'VPD (kPa)'];
    const rows = data.map(d => [
      d.timestamp,
      d.tempC,
      d.humidityPct,
      d.soilMoisturePct,
      d.lightPar,
      d.co2Ppm,
      d.vpdKpa,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `greenhouse_sensor_telemetry_${selectedMetric}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 3000);
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
      
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <BarChart3 size={24} className="text-emerald-600" />
            Historical Reports & Sensor Telemetry
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Diurnal curve analysis, microclimate trends, and calibrated sensor telemetry archives
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Timeframe Pill */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setTimeframe('24h')}
              className={`px-3 py-1.5 rounded-lg transition ${timeframe === '24h' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-600'}`}
            >
              24-Hour Diurnal
            </button>
            <button
              onClick={() => setTimeframe('7d')}
              className={`px-3 py-1.5 rounded-lg transition ${timeframe === '7d' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-600'}`}
            >
              7-Day Summary
            </button>
          </div>

          {/* Export CSV Button */}
          <button
            onClick={handleDownloadCsv}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition flex items-center gap-2 shadow-xs"
          >
            <Download size={14} />
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      {downloadSuccess && (
        <div className="bg-emerald-50 text-emerald-900 border border-emerald-200 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 size={16} className="text-emerald-600" />
          <span>CSV dataset downloaded successfully.</span>
        </div>
      )}

      {/* Metric Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {(Object.keys(metricMeta) as MetricKey[]).map((key) => {
          const isSelected = selectedMetric === key;
          const meta = metricMeta[key];

          return (
            <button
              key={key}
              onClick={() => setSelectedMetric(key)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition whitespace-nowrap border ${
                isSelected
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200/90 hover:bg-slate-50'
              }`}
            >
              {meta.label}
            </button>
          );
        })}
      </div>

      {/* Main Analytics Chart Card */}
      <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90 space-y-4">
        
        {/* Metric Header & Statistics Row */}
        <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-slate-100">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Telemetry Parameter</span>
            <h3 className="text-lg font-black text-slate-900">{currentMeta.label} ({currentMeta.unit})</h3>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold">
            <div className="p-2 bg-slate-50 rounded-xl border border-slate-100 text-center min-w-[80px]">
              <span className="text-[10px] text-slate-400 block uppercase">Minimum</span>
              <span className="font-black text-slate-900 text-sm">{minVal} {currentMeta.unit}</span>
            </div>
            <div className="p-2 bg-slate-50 rounded-xl border border-slate-100 text-center min-w-[80px]">
              <span className="text-[10px] text-slate-400 block uppercase">Average</span>
              <span className="font-black text-emerald-700 text-sm">{avgVal} {currentMeta.unit}</span>
            </div>
            <div className="p-2 bg-slate-50 rounded-xl border border-slate-100 text-center min-w-[80px]">
              <span className="text-[10px] text-slate-400 block uppercase">Maximum</span>
              <span className="font-black text-slate-900 text-sm">{maxVal} {currentMeta.unit}</span>
            </div>
            <div className="p-2 bg-slate-50 rounded-xl border border-slate-100 text-center min-w-[80px]">
              <span className="text-[10px] text-slate-400 block uppercase">Ideal Range</span>
              <span className="font-black text-slate-700 text-sm">{currentMeta.minIdeal}–{currentMeta.maxIdeal} {currentMeta.unit}</span>
            </div>
          </div>
        </div>

        {/* SVG Multi-Point Curve Visualization */}
        <div className="w-full overflow-x-auto">
          <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto max-h-[320px]">
            <defs>
              <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={currentMeta.color} stopOpacity="0.25" />
                <stop offset="100%" stopColor={currentMeta.color} stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Grid Lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => {
              const y = padT + pct * plotH;
              const val = (yMax - pct * (yMax - yMin)).toFixed(0);
              return (
                <g key={i}>
                  <line x1={padL} y1={y} x2={chartW - padR} y2={y} stroke="#f1f5f9" strokeWidth="1" />
                  <text x={padL - 8} y={y + 3} textAnchor="end" fontSize="10" fill="#94a3b8" fontWeight="600">
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Shaded Area */}
            <path d={areaD} fill="url(#chartGradient)" />

            {/* Curve Line */}
            <path d={pathD} fill="none" stroke={currentMeta.color} strokeWidth="3" strokeLinecap="round" />

            {/* Points & Labels */}
            {points.map((pt, i) => (
              <g key={i}>
                <circle cx={pt.x} cy={pt.y} r="4" fill="#ffffff" stroke={currentMeta.color} strokeWidth="2.5" />
                {i % 2 === 0 && (
                  <text x={pt.x} y={chartH - 12} textAnchor="middle" fontSize="10" fill="#64748b" fontWeight="bold">
                    {pt.time}
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>

      </div>

    </div>
  );
};
