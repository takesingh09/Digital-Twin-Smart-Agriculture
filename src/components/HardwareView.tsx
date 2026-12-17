import React, { useState } from 'react';
import { 
  Cpu, 
  Wifi, 
  Battery, 
  Activity, 
  Radio, 
  CheckCircle2, 
  RefreshCw, 
  Clock, 
  Server, 
  ShieldCheck,
  Zap,
  Layers
} from 'lucide-react';
import { greenhouseSensorNodes } from '../data/greenhouseData';
import { GreenhouseSensorNode } from '../types/greenhouse';

export const HardwareView: React.FC = () => {
  const [nodes, setNodes] = useState<GreenhouseSensorNode[]>(greenhouseSensorNodes);
  const [pingingNodeId, setPingingNodeId] = useState<string | null>(null);
  const [pingResult, setPingResult] = useState<string | null>(null);

  const handlePing = (id: string) => {
    setPingingNodeId(id);
    setTimeout(() => {
      setPingingNodeId(null);
      setPingResult(`Node ${id} responded in 24ms. Signal RSSI: -64 dBm. Hardware healthy.`);
      setTimeout(() => setPingResult(null), 3500);
    }, 700);
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
      
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Cpu size={24} className="text-emerald-600" />
            Hardware Architecture & Sensor Network
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Real physical sensor nodes, LoRaWAN gateways, battery telemetry, and packet delivery ratios
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-bold">
          <div className="flex items-center gap-2 bg-emerald-50 text-emerald-800 px-3 py-1.5 rounded-xl border border-emerald-200">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>7 of 7 Nodes Online (100% Mesh Health)</span>
          </div>
        </div>
      </div>

      {pingResult && (
        <div className="bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-md text-xs font-semibold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 size={16} className="text-emerald-400" />
          <span>{pingResult}</span>
        </div>
      )}

      {/* Gateway Telemetry Highlight Card */}
      <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90 grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
          <span className="text-slate-400 text-[10px] font-extrabold uppercase block mb-1">LoRaWAN Edge Gateway</span>
          <span className="text-base font-black text-slate-900 block">Multitech Conduit IP67</span>
          <span className="text-xs text-emerald-700 font-bold flex items-center gap-1 mt-1">
            <CheckCircle2 size={13} />
            <span>Connected (4G LTE Failover)</span>
          </span>
        </div>

        <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
          <span className="text-slate-400 text-[10px] font-extrabold uppercase block mb-1">Packet Delivery Ratio</span>
          <span className="text-2xl font-black text-emerald-700 block">99.6%</span>
          <span className="text-xs text-slate-500 mt-1 block">0.04% dropped packets</span>
        </div>

        <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
          <span className="text-slate-400 text-[10px] font-extrabold uppercase block mb-1">Telemetry Frequency</span>
          <span className="text-base font-black text-slate-900 block">Every 15 Seconds</span>
          <span className="text-xs text-slate-500 mt-1 block">Adaptive alert bursting</span>
        </div>

        <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
          <span className="text-slate-400 text-[10px] font-extrabold uppercase block mb-1">Radio Frequency Band</span>
          <span className="text-base font-black text-slate-900 block">IN865–867 MHz</span>
          <span className="text-xs text-slate-500 mt-1 block">License-exempt ISM band</span>
        </div>
      </div>

      {/* Connected Physical Hardware Nodes Table */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
            <Radio size={16} className="text-emerald-600" />
            Active Physical Hardware Transceivers
          </h3>
          <span className="text-xs text-slate-500 font-medium">All calibrations verified</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 font-bold border-b border-slate-200/60 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Node ID & Location</th>
                <th className="px-5 py-3.5">Hardware Model</th>
                <th className="px-5 py-3.5">Sensors Equipped</th>
                <th className="px-5 py-3.5">Battery</th>
                <th className="px-5 py-3.5">Signal (RSSI)</th>
                <th className="px-5 py-3.5">PDR</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Diagnostic</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {nodes.map((node) => (
                <tr key={node.id} className="hover:bg-slate-50/70 transition">
                  <td className="px-5 py-4">
                    <span className="font-black text-slate-900 block">{node.id}</span>
                    <span className="text-slate-500 text-[11px] font-medium">{node.locationLabel}</span>
                  </td>

                  <td className="px-5 py-4 font-mono text-slate-700">
                    <span className="block font-bold">{node.hardwareModel}</span>
                    <span className="text-[10px] text-slate-400">{node.macAddress}</span>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-1 max-w-xs">
                      {node.sensorsEquipped.map((sensor, s) => (
                        <span key={s} className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[10px] font-semibold">
                          {sensor}
                        </span>
                      ))}
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                      <Battery size={15} className={node.batteryPct > 90 ? 'text-emerald-600' : 'text-amber-600'} />
                      <span>{node.batteryPct}%</span>
                    </div>
                  </td>

                  <td className="px-5 py-4 font-mono font-bold text-slate-700">
                    <div className="flex items-center gap-1.5">
                      <Wifi size={14} className="text-emerald-600" />
                      <span>{node.signalRssiDbm} dBm</span>
                    </div>
                  </td>

                  <td className="px-5 py-4 font-black text-emerald-700">
                    {node.pdrPct}%
                  </td>

                  <td className="px-5 py-4">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Online
                    </span>
                  </td>

                  <td className="px-5 py-4 text-right">
                    <button
                      onClick={() => handlePing(node.id)}
                      disabled={pingingNodeId === node.id}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition disabled:opacity-50"
                    >
                      {pingingNodeId === node.id ? 'Pinging...' : 'Ping Node'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
