/**
 * Smart Greenhouse Digital Twin Data Types
 */

export interface GreenhouseZone {
  id: string; // 'bay-1' | 'bay-2' | 'bay-3' | 'bay-4' | 'bay-5' | 'nursery' | 'water-tower'
  name: string;
  code: string; // 'Bay 1', 'Bay 2', etc.
  crop: string;
  cropVariety: string;
  cropStage: string;
  plantCount: number;
  areaSqMeters: number;
  plantedDate: string;
  targetHarvestDate: string;
  healthScore: number; // 0-100
  color: string;
  
  // Real-time sensor readings from connected hardware
  telemetry: {
    tempC: number;
    humidityPct: number;
    vpdKpa: number; // Vapor Pressure Deficit
    soilMoisturePct: number;
    lightPar: number; // µmol/m²/s
    co2Ppm: number;
    ecMsCm: number; // Electrical Conductivity
    ph: number;
    waterFlowLpm: number;
  };

  // Threshold limits for anomaly detection
  thresholds: {
    tempMin: number;
    tempMax: number;
    humidityMin: number;
    humidityMax: number;
    soilMoistureMin: number;
    soilMoistureMax: number;
    co2Min: number;
  };

  // Connected physical hardware actuators
  actuators: {
    roofVentOpenPct: number; // 0-100
    exhaustFanRunning: boolean;
    fanSpeedPct: number;
    irrigationValveOpen: boolean;
    mistingFoggerActive: boolean;
    growLightsActive: boolean;
  };

  // Abnormal alerts specific to this zone
  status: 'optimal' | 'warning' | 'critical';
  activeAlerts: string[];
}

export interface GreenhouseSensorNode {
  id: string;
  hardwareModel: string;
  zoneId: string;
  locationLabel: string;
  macAddress: string;
  firmwareVersion: string;
  batteryPct: number;
  signalRssiDbm: number;
  pdrPct: number; // Packet Delivery Ratio e.g. 99.4%
  lastHeartbeatSec: number;
  status: 'online' | 'degraded' | 'offline';
  sensorsEquipped: string[];
}

export interface GreenhouseAlert {
  id: string;
  zoneId: string;
  zoneName: string;
  severity: 'warning' | 'critical' | 'info';
  title: string;
  message: string;
  metric: 'temperature' | 'humidity' | 'soil_moisture' | 'vpd' | 'co2' | 'irrigation';
  currentValue: string;
  thresholdValue: string;
  timestamp: string;
  recommendedAction: string;
  acknowledged: boolean;
}

export interface HistoricalDataPoint {
  timestamp: string;
  timeLabel: string;
  tempC: number;
  humidityPct: number;
  soilMoisturePct: number;
  lightPar: number;
  co2Ppm: number;
  vpdKpa: number;
}

export interface GreenhouseComplexSummary {
  name: string;
  facility: string;
  location: string;
  totalBays: number;
  totalGrowingAreaSqMeters: number;
  activeCropsCount: number;
  overallHealthScore: number;
  
  // Aggregate real-time averages
  avgTemperatureC: number;
  avgHumidityPct: number;
  avgSoilMoisturePct: number;
  avgLightPar: number;
  avgCo2Ppm: number;
  avgVpdKpa: number;
  waterReservoirLevelPct: number;
  dailyWaterUsageLiters: number;
  
  gatewayStatus: {
    gatewayId: string;
    connectionType: 'LoRaWAN + 4G LTE' | 'Ethernet MQTT' | 'WiFi Mesh';
    status: 'online' | 'delayed' | 'offline';
    lastSyncAgo: string;
    nodesOnline: number;
    totalNodes: number;
    avgLatencyMs: number;
  };
}
