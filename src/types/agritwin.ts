export type CropType = 'Paddy' | 'Corn' | 'Barley' | 'Sugarcane';

export interface PlotData {
  id: string; // 'A' | 'B' | 'C' | 'D'
  name: string;
  crop: CropType;
  areaAcres: number;
  healthScore: number; // 0-100
  soilMoisture: number; // percentage
  fertilityRate: number; // percentage
  pestThreatRate: number; // percentage
  predictedYield: number; // percentage of baseline
  unmitigatedYield: number; // yield if pest not treated
  growthStage: string;
  daysAfterTransplant: number;
  lastIrrigated: string;
  color: string;
  notes: string;
}

export interface SensorNode {
  id: string;
  name: string;
  plotId: string;
  type: 'microclimate' | 'soil_nutrient' | 'drone_camera' | 'light_par';
  battery: number;
  pdr: number; // Packet Delivery Ratio, e.g. 98.4%
  latencyMs: number;
  lastSeenSec: number;
  status: 'online' | 'degraded' | 'offline';
  values: {
    temperatureC?: number;
    humidity?: number;
    soilMoisture?: number;
    ec?: number; // mS/cm
    pH?: number;
    par?: number; // µmol m^-2 s^-1
    co2?: number; // ppm
    nitrogen?: number;
  };
}

export interface PrecautionaryMeasure {
  id: string;
  type: 'warning' | 'biological' | 'info';
  title: string;
  description: string;
  plotId: string;
  deadline: string;
  completed: boolean;
  assignedWorker?: string;
}

export interface AutomationRule {
  id: string;
  name: string;
  trigger: string;
  condition: string;
  action: string;
  targetPlot: string;
  requiresApproval: boolean;
  status: 'active' | 'paused' | 'pending_approval';
  lastFired?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'Bio-Agent' | 'Fertilizer' | 'Pesticide' | 'Seeds' | 'Equipment' | 'Water';
  currentStock: number;
  unit: string;
  reorderLevel: number;
  status: 'optimal' | 'low' | 'critical';
  costPerUnit: number;
}

export interface WorkforceMember {
  id: string;
  name: string;
  role: string;
  assignedPlot: string;
  task: string;
  shift: string;
  status: 'active' | 'break' | 'off_duty';
  phone: string;
}

export interface FarmOverview {
  name: string;
  location: string;
  region: string;
  totalAcres: number;
  farmlandAcres: number;
  warehouseAcres: number;
  otherAcres: number;
  weather: {
    tempC: number;
    condition: string;
    description: string;
    humidity: number;
    windSpeedKmh: number;
    rainProbability: number;
  };
  twinSync: {
    status: 'live' | 'delayed' | 'offline';
    lastSyncedAgo: string;
    pdr: number;
    avgLatencyMs: number;
    edgeGateway: string;
  };
  kpis: {
    soilMoisture: number;
    fertilityRate: number;
    predictedYield: number;
    unmitigatedYield: number;
    pestThreatRate: number;
  };
}
