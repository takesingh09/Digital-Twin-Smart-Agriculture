import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PlotData } from '../types/agritwin';
import { 
  Layers, 
  ZoomIn, 
  ZoomOut, 
  Droplets, 
  Activity, 
  Bug, 
  Mountain, 
  Trees, 
  Sun, 
  Play, 
  Pause, 
  Clock, 
  Sparkles,
  ChevronDown,
  ChevronUp,
  Info,
  Thermometer,
  Radio,
  Cpu,
  X,
  Battery,
  Wifi,
  Gauge,
  Video,
  Eye,
  Compass,
  Zap,
  TrendingUp
} from 'lucide-react';

export type MapLayer = 'natural' | 'moisture' | 'ndvi' | 'pest' | 'thermal' | 'strata' | 'yield';

export interface IoTBeaconInfo {
  id: string;
  name: string;
  type: 'soil' | 'weather' | 'gateway' | 'actuator';
  plot: string;
  pos: [number, number]; // [x, z]
  colorHex: number;
  batteryPct: number;
  rssi: number;
  snr: number;
  pdr: number;
  depths?: { d10: number; d30: number; d60: number; ec: number };
  weatherMetrics?: { temp: number; rh: number; par: number; wind: number };
  actuatorMetrics?: { status: string; flowRateLpm: number; pressureBar: number };
}

export const initialIoTBeacons: IoTBeaconInfo[] = [
  {
    id: 'SN-01',
    name: 'Multi-Depth Soil Probe A',
    type: 'soil',
    plot: 'Plot A (Paddy Core)',
    pos: [-2.8, 1.2],
    colorHex: 0x10b981,
    batteryPct: 96,
    rssi: -78,
    snr: 9.8,
    pdr: 99.4,
    depths: { d10: 42, d30: 68, d60: 74, ec: 1.42 },
  },
  {
    id: 'SN-02',
    name: 'Canal Microclimate Tower',
    type: 'weather',
    plot: 'Canal Buffer Zone',
    pos: [-0.4, 2.8],
    colorHex: 0x0284c7,
    batteryPct: 92,
    rssi: -82,
    snr: 8.5,
    pdr: 98.9,
    weatherMetrics: { temp: 32.1, rh: 48, par: 887, wind: 12 },
  },
  {
    id: 'SN-03',
    name: 'Central LoRaWAN Gateway',
    type: 'gateway',
    plot: 'Warehouse Ridge',
    pos: [5.5, -3.2],
    colorHex: 0x8b5cf6,
    batteryPct: 100, // Solar + backup
    rssi: -64,
    snr: 12.4,
    pdr: 99.8,
  },
  {
    id: 'SN-04',
    name: 'Smart Drip Solenoid Actuator',
    type: 'actuator',
    plot: 'Plot A Feeder Line 1',
    pos: [1.2, -0.6],
    colorHex: 0xf59e0b,
    batteryPct: 88,
    rssi: -86,
    snr: 7.9,
    pdr: 99.1,
    actuatorMetrics: { status: 'Armed & Synced', flowRateLpm: 0, pressureBar: 2.1 },
  },
];

interface ThreeFarmMapProps {
  plots: PlotData[];
  selectedPlotId: string;
  onSelectPlot: (plotId: string) => void;
  activeLayer: MapLayer;
  onChangeLayer: (layer: MapLayer) => void;
  lang: 'en' | 'hi';
}

// Terrain elevation function matching the rolling hills in reference image
export function getTerrainHeight(x: number, z: number): number {
  const nx = x / 9; // -1 to 1
  const nz = z / 7; // -1 to 1
  
  // High rolling hill at back-left (pasture peak)
  const hillBackLeft = Math.exp(-((nx + 0.45) ** 2 + (nz + 0.6) ** 2) / 0.42) * 2.8;
  
  // Gentle plateau slope at back-right (forest grove)
  const hillBackRight = Math.exp(-((nx - 0.48) ** 2 + (nz + 0.52) ** 2) / 0.55) * 1.7;
  
  // Natural rolling agricultural contours
  const undulation = Math.sin(x * 0.35 + 0.5) * Math.cos(z * 0.4) * 0.35;
  
  // Overall gentle tilt towards front right
  const generalSlope = (-nz * 0.6) + (-nx * 0.2);
  
  return Math.max(0.15, hillBackLeft + hillBackRight + undulation + generalSlope);
}

// Convert decimal time (e.g. 10.5) into formatted 12-hour string (e.g. "10:30 AM")
function formatHour(val: number): string {
  const hours = Math.floor(val);
  const mins = Math.floor((val - hours) * 60);
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours;
  return `${displayHour}:${mins.toString().padStart(2, '0')} ${period}`;
}

export const ThreeFarmMap: React.FC<ThreeFarmMapProps> = ({
  plots,
  selectedPlotId,
  onSelectPlot,
  activeLayer,
  onChangeLayer,
  lang,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [hoveredPlot, setHoveredPlot] = useState<PlotData | null>(null);
  const [activeCameraView, setActiveCameraView] = useState<'isometric' | 'top' | 'close' | 'drone'>('isometric');

  // Time of Day (Sun Position) state: 06:00 to 18:30 (Daylight hours)
  const [timeOfDay, setTimeOfDay] = useState<number>(10.5); // 10:30 AM default
  const [isPlayingCycle, setIsPlayingCycle] = useState<boolean>(false);

  // 4D Temporal Season Replay: Day 1 to Day 120
  const [seasonDay, setSeasonDay] = useState<number>(38); // Day 38 (Current Tillering stage)
  const [isPlayingSeason, setIsPlayingSeason] = useState<boolean>(false);

  // 3D Autonomous Agricultural Drone Patrol
  const [isDroneFlying, setIsDroneFlying] = useState<boolean>(true);
  const [droneTelemetry, setDroneTelemetry] = useState({
    altitude: 27.5,
    speed: 14.4,
    heading: 138,
    ndvi: 0.84,
    battery: 89,
    waypoint: 'Plot A (Paddy Core)',
  });
  const isDroneFlyingRef = useRef<boolean>(true);
  isDroneFlyingRef.current = isDroneFlying;

  // Smart Solenoid Drip Actuator Real-Time State
  const [isValveActuated, setIsValveActuated] = useState<boolean>(false);
  const isValveActuatedRef = useRef<boolean>(false);
  isValveActuatedRef.current = isValveActuated;

  // 3D Physical IoT Sensor Beacons
  const [selectedSensor, setSelectedSensor] = useState<IoTBeaconInfo | null>(null);
  const [showSensors, setShowSensors] = useState<boolean>(true);

  // Unified Floating Dock Tabs
  const [activeDockTab, setActiveDockTab] = useState<'sun' | 'season' | 'layers' | 'sensors' | 'drone'>('sun');
  const [isDockCollapsed, setIsDockCollapsed] = useState<boolean>(false);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const sunKeyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);

  const onSelectPlotRef = useRef(onSelectPlot);
  onSelectPlotRef.current = onSelectPlot;

  const activeLayerRef = useRef(activeLayer);
  activeLayerRef.current = activeLayer;

  const activeCameraViewRef = useRef(activeCameraView);
  activeCameraViewRef.current = activeCameraView;

  const selectedPlotIdRef = useRef(selectedPlotId);
  selectedPlotIdRef.current = selectedPlotId;

  const timeOfDayRef = useRef<number>(timeOfDay);
  timeOfDayRef.current = timeOfDay;

  const isPlayingRef = useRef<boolean>(isPlayingCycle);
  isPlayingRef.current = isPlayingCycle;

  const seasonDayRef = useRef<number>(seasonDay);
  seasonDayRef.current = seasonDay;

  const isPlayingSeasonRef = useRef<boolean>(isPlayingSeason);
  isPlayingSeasonRef.current = isPlayingSeason;

  // Materials references
  const terrainMaterialRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const strataMaterialRef = useRef<THREE.MeshStandardMaterial | null>(null);

  // Dynamic sun trajectory & lighting calculation
  const updateSunLight = (
    time: number,
    sunLight: THREE.DirectionalLight,
    hemi: THREE.HemisphereLight,
    scn: THREE.Scene
  ) => {
    const clampedTime = Math.max(6.0, Math.min(18.5, time));
    const alpha = (clampedTime - 6.0) / (18.5 - 6.0); // 0 (dawn) to 1 (dusk)

    // Solar elevation angle: 8 deg at dawn -> 72 deg at noon -> 8 deg at dusk
    const elevationRad = Math.sin(alpha * Math.PI) * 1.15 + 0.14;
    // Solar azimuth angle: sweeps from East across South to West
    const azimuthRad = (1 - alpha) * Math.PI - 0.22;

    const R = 30.0;
    const sx = R * Math.cos(azimuthRad) * Math.cos(elevationRad);
    const sy = Math.max(3.5, R * Math.sin(elevationRad));
    const sz = R * Math.sin(azimuthRad) * Math.cos(elevationRad);

    sunLight.position.set(sx, sy, sz);

    // Color and intensity transitions across daylight hours
    if (alpha < 0.22) {
      // Dawn (06:00 - 08:45)
      const t = alpha / 0.22;
      sunLight.color.setHex(0xffaa5e); // Warm apricot
      sunLight.intensity = 1.7 + t * 0.8;
      hemi.color.setHex(0xffedd5);
      hemi.groundColor.setHex(0x451a03);
      scn.background = new THREE.Color(0xfef3c7);
      if (scn.fog) scn.fog.color.setHex(0xfef3c7);
    } else if (alpha > 0.78) {
      // Golden Hour / Sunset (15:45 - 18:30)
      const t = (alpha - 0.78) / 0.22;
      sunLight.color.setHex(0xff8c38); // Deep amber
      sunLight.intensity = 2.5 - t * 0.9;
      hemi.color.setHex(0xfed7aa);
      hemi.groundColor.setHex(0x3b1d07);
      scn.background = new THREE.Color(0xffedd5);
      if (scn.fog) scn.fog.color.setHex(0xffedd5);
    } else {
      // Midday / Crisp Sun (08:45 - 15:45)
      sunLight.color.setHex(0xfffaec);
      sunLight.intensity = 2.4 + Math.sin(alpha * Math.PI) * 0.45;
      hemi.color.setHex(0xe0f2fe);
      hemi.groundColor.setHex(0x14532d);
      scn.background = new THREE.Color(0xf8fafc);
      if (scn.fog) scn.fog.color.setHex(0xf8fafc);
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL per Three.js skill
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 540;

    // 1. Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf8fafc);
    scene.fog = new THREE.Fog(0xf8fafc, 32, 75);
    sceneRef.current = scene;

    // 2. Camera setup - Isometric perspective matching reference photo
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(-16, 17, 22);
    cameraRef.current = camera;

    // 3. Renderer setup
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // 4. Studio Environment map (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 5. Studio Lighting Rig with dynamic sun key light
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x14532d, 1.1);
    scene.add(hemiLight);
    hemiLightRef.current = hemiLight;

    const sunKeyLight = new THREE.DirectionalLight(0xfff5e6, 2.6);
    sunKeyLight.castShadow = !isSoftwareGl;
    if (sunKeyLight.shadow) {
      sunKeyLight.shadow.mapSize.width = 2048;
      sunKeyLight.shadow.mapSize.height = 2048;
      sunKeyLight.shadow.camera.near = 5;
      sunKeyLight.shadow.camera.far = 60;
      sunKeyLight.shadow.camera.left = -16;
      sunKeyLight.shadow.camera.right = 16;
      sunKeyLight.shadow.camera.top = 16;
      sunKeyLight.shadow.camera.bottom = -16;
      sunKeyLight.shadow.bias = -0.0004;
    }
    scene.add(sunKeyLight);
    sunKeyLightRef.current = sunKeyLight;

    const fillLight = new THREE.DirectionalLight(0xbfdbfe, 0.7);
    fillLight.position.set(15, 12, -15);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfef08a, 0.5);
    rimLight.position.set(-15, 8, -12);
    scene.add(rimLight);

    // 6. OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.1;
    controls.minDistance = 10;
    controls.maxDistance = 45;
    controls.target.set(0, 0.5, 0);
    controlsRef.current = controls;

    // 7. Procedural Land Chunk Geometry (Top Surface + Cutaway Geological Walls)
    const landRoot = new THREE.Group();
    scene.add(landRoot);

    const HALF_W = 9.0;
    const HALF_D = 7.0;
    const BASE_Y = -3.2; // Subterranean depth slice
    const GRID_X = 60;
    const GRID_Z = 50;

    // 7a. Top Surface Geometry with exact elevation
    const topPositions: number[] = [];
    const topUvs: number[] = [];
    const topIndices: number[] = [];

    for (let iz = 0; iz <= GRID_Z; iz++) {
      const v = iz / GRID_Z;
      const z = -HALF_D + v * (2 * HALF_D);
      for (let ix = 0; ix <= GRID_X; ix++) {
        const u = ix / GRID_X;
        const x = -HALF_W + u * (2 * HALF_W);
        const y = getTerrainHeight(x, z);

        topPositions.push(x, y, z);
        topUvs.push(u, 1 - v);
      }
    }

    for (let iz = 0; iz < GRID_Z; iz++) {
      for (let ix = 0; ix < GRID_X; ix++) {
        const row1 = iz * (GRID_X + 1);
        const row2 = (iz + 1) * (GRID_X + 1);
        const a = row1 + ix;
        const b = row1 + ix + 1;
        const c = row2 + ix;
        const d = row2 + ix + 1;

        topIndices.push(a, c, b);
        topIndices.push(b, c, d);
      }
    }

    const topGeo = new THREE.BufferGeometry();
    topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topPositions, 3));
    topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(topUvs, 2));
    topGeo.setIndex(topIndices);
    topGeo.computeVertexNormals();

    // 7b. Procedural Textures matching user's real replica photo
    const createNaturalTerrainTexture = () => {
      const cvs = document.createElement('canvas');
      cvs.width = 2048;
      cvs.height = 2048;
      const ctx = cvs.getContext('2d')!;

      ctx.fillStyle = '#2d5a27';
      ctx.fillRect(0, 0, 2048, 2048);

      // Back-Left Rolling Green Pasture
      const pastureGrad = ctx.createLinearGradient(0, 0, 800, 1000);
      pastureGrad.addColorStop(0, '#3a7d2c');
      pastureGrad.addColorStop(0.5, '#4e9b38');
      pastureGrad.addColorStop(1, '#5cae42');
      ctx.fillStyle = pastureGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(1100, 0);
      ctx.lineTo(850, 850);
      ctx.lineTo(0, 950);
      ctx.closePath();
      ctx.fill();

      // Golden Wheat / Paddy Furrow Basin (Plot A)
      const wheatGrad = ctx.createLinearGradient(400, 850, 1200, 1900);
      wheatGrad.addColorStop(0, '#d4af37');
      wheatGrad.addColorStop(0.4, '#e6c86e');
      wheatGrad.addColorStop(0.8, '#c99b28');
      wheatGrad.addColorStop(1, '#dfba4a');
      ctx.fillStyle = wheatGrad;
      ctx.beginPath();
      ctx.moveTo(0, 950);
      ctx.lineTo(850, 850);
      ctx.lineTo(1200, 1350);
      ctx.lineTo(880, 2048);
      ctx.lineTo(0, 2048);
      ctx.closePath();
      ctx.fill();

      // Furrow lines for wheat field
      ctx.strokeStyle = 'rgba(168, 120, 30, 0.45)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 2048; i += 24) {
        ctx.beginPath();
        ctx.moveTo(i * 0.7, 950 + i * 0.5);
        ctx.lineTo(i * 0.7 + 350, 1500 + i * 0.5);
        ctx.stroke();
      }

      // Center-Right Lime Green Crop Field (Plot C Corn)
      const cropGrad = ctx.createLinearGradient(850, 850, 1600, 1350);
      cropGrad.addColorStop(0, '#74a82e');
      cropGrad.addColorStop(0.6, '#8dc63f');
      cropGrad.addColorStop(1, '#6b9e26');
      ctx.fillStyle = cropGrad;
      ctx.beginPath();
      ctx.moveTo(850, 850);
      ctx.lineTo(1650, 500);
      ctx.lineTo(2048, 850);
      ctx.lineTo(1550, 1450);
      ctx.lineTo(1200, 1350);
      ctx.closePath();
      ctx.fill();

      // Plowed Loam Earth Field (Plot D Sugarcane / Harvested)
      const plowGrad = ctx.createLinearGradient(1200, 1350, 2048, 2048);
      plowGrad.addColorStop(0, '#7c5835');
      plowGrad.addColorStop(0.5, '#966d43');
      plowGrad.addColorStop(1, '#664522');
      ctx.fillStyle = plowGrad;
      ctx.beginPath();
      ctx.moveTo(1200, 1350);
      ctx.lineTo(1550, 1450);
      ctx.lineTo(2048, 850);
      ctx.lineTo(2048, 2048);
      ctx.lineTo(880, 2048);
      ctx.closePath();
      ctx.fill();

      // Plow furrows
      ctx.strokeStyle = 'rgba(60, 38, 18, 0.4)';
      ctx.lineWidth = 5;
      for (let p = 900; p < 2100; p += 32) {
        ctx.beginPath();
        ctx.moveTo(p - 300, 1400);
        ctx.lineTo(p + 300, 2048);
        ctx.stroke();
      }

      // Back-Right Forest Plateau
      const forestGrad = ctx.createRadialGradient(1700, 300, 50, 1700, 300, 600);
      forestGrad.addColorStop(0, '#3d2e1e');
      forestGrad.addColorStop(0.6, '#54402a');
      forestGrad.addColorStop(1, '#2c4220');
      ctx.fillStyle = forestGrad;
      ctx.beginPath();
      ctx.moveTo(1100, 0);
      ctx.lineTo(2048, 0);
      ctx.lineTo(2048, 850);
      ctx.lineTo(1650, 500);
      ctx.closePath();
      ctx.fill();

      // Field boundary farm road / water channel
      ctx.strokeStyle = '#99876a';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(0, 950);
      ctx.lineTo(850, 850);
      ctx.lineTo(1200, 1350);
      ctx.stroke();

      const tex = new THREE.CanvasTexture(cvs);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    // Moisture Heatmap Texture
    const createMoistureTexture = () => {
      const cvs = document.createElement('canvas');
      cvs.width = 1024;
      cvs.height = 1024;
      const ctx = cvs.getContext('2d')!;

      ctx.fillStyle = '#0f766e';
      ctx.fillRect(0, 0, 1024, 1024);

      const mGrad = ctx.createLinearGradient(0, 0, 1024, 1024);
      mGrad.addColorStop(0, '#0284c7');
      mGrad.addColorStop(0.4, '#38bdf8');
      mGrad.addColorStop(0.7, '#10b981');
      mGrad.addColorStop(1, '#f59e0b');
      ctx.fillStyle = mGrad;
      ctx.fillRect(0, 0, 1024, 1024);

      const tex = new THREE.CanvasTexture(cvs);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    // NDVI Crop Health Texture
    const createNdviTexture = () => {
      const cvs = document.createElement('canvas');
      cvs.width = 1024;
      cvs.height = 1024;
      const ctx = cvs.getContext('2d')!;

      const pGrad = ctx.createLinearGradient(0, 0, 1024, 1024);
      pGrad.addColorStop(0, '#166534');
      pGrad.addColorStop(0.5, '#22c55e');
      pGrad.addColorStop(0.85, '#84cc16');
      pGrad.addColorStop(1, '#eab308');
      ctx.fillStyle = pGrad;
      ctx.fillRect(0, 0, 1024, 1024);

      const tex = new THREE.CanvasTexture(cvs);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    // Pest Risk Heatmap Texture
    const createPestTexture = () => {
      const cvs = document.createElement('canvas');
      cvs.width = 1024;
      cvs.height = 1024;
      const ctx = cvs.getContext('2d')!;

      ctx.fillStyle = '#16a34a';
      ctx.fillRect(0, 0, 1024, 1024);

      const pGrad = ctx.createRadialGradient(420, 680, 30, 420, 680, 240);
      pGrad.addColorStop(0, 'rgba(220, 38, 38, 0.95)');
      pGrad.addColorStop(0.5, 'rgba(249, 115, 22, 0.7)');
      pGrad.addColorStop(1, 'rgba(22, 163, 74, 0)');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(420, 680, 240, 0, Math.PI * 2);
      ctx.fill();

      const tex = new THREE.CanvasTexture(cvs);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    // Thermal Water Stress Texture (Tc - Ta Differential)
    const createThermalTexture = () => {
      const cvs = document.createElement('canvas');
      cvs.width = 1024;
      cvs.height = 1024;
      const ctx = cvs.getContext('2d')!;

      // Deep cool canopy in irrigated zones transitioning to hot dry crests
      const tGrad = ctx.createLinearGradient(0, 0, 1024, 1024);
      tGrad.addColorStop(0, '#1e1b4b'); // 23°C Cool (Indigo)
      tGrad.addColorStop(0.3, '#0284c7'); // 25°C Transpiring (Sky)
      tGrad.addColorStop(0.6, '#0d9488'); // 27°C Optimal (Teal)
      tGrad.addColorStop(0.85, '#eab308'); // 31°C Moderate Stress (Amber)
      tGrad.addColorStop(1, '#dc2626'); // 35°C Severe Heat (Crimson)
      ctx.fillStyle = tGrad;
      ctx.fillRect(0, 0, 1024, 1024);

      // Irrigation canal buffer zone (Cold water channel)
      ctx.fillStyle = '#172554';
      ctx.fillRect(380, 0, 80, 1024);

      const tex = new THREE.CanvasTexture(cvs);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    // Geological Soil Strata Texture for cutaway walls
    const createStrataTexture = () => {
      const cvs = document.createElement('canvas');
      cvs.width = 1024;
      cvs.height = 512;
      const ctx = cvs.getContext('2d')!;

      // Layer 1: Topsoil / Humus
      ctx.fillStyle = '#382516';
      ctx.fillRect(0, 0, 1024, 80);

      // Layer 2: Subsoil Loam / Clay
      const subGrad = ctx.createLinearGradient(0, 80, 0, 280);
      subGrad.addColorStop(0, '#5c3e24');
      subGrad.addColorStop(0.5, '#734e2e');
      subGrad.addColorStop(1, '#4d331c');
      ctx.fillStyle = subGrad;
      ctx.fillRect(0, 80, 1024, 200);

      ctx.strokeStyle = 'rgba(40, 24, 12, 0.4)';
      ctx.lineWidth = 3;
      for (let y = 90; y < 270; y += 18) {
        ctx.beginPath();
        ctx.moveTo(0, y + Math.sin(y) * 4);
        ctx.lineTo(1024, y + Math.cos(y) * 4);
        ctx.stroke();
      }

      // Layer 3: Weathered Bedrock / Shale Base
      const rockGrad = ctx.createLinearGradient(0, 280, 0, 512);
      rockGrad.addColorStop(0, '#262626');
      rockGrad.addColorStop(0.5, '#334155');
      rockGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = rockGrad;
      ctx.fillRect(0, 280, 1024, 232);

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
      ctx.lineWidth = 4;
      for (let y = 300; y < 500; y += 28) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(1024, y);
        ctx.stroke();
      }

      const tex = new THREE.CanvasTexture(cvs);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.repeat.set(4, 1);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    // 7g. Predicted Yield Heatmap Texture (Visualizing data from plots collection)
    const createYieldTexture = () => {
      const cvs = document.createElement('canvas');
      cvs.width = 2048;
      cvs.height = 2048;
      const ctx = cvs.getContext('2d')!;

      // Extract real plot values from the plots collection prop
      const plotA = plots.find((p) => p.id === 'A') || { predictedYield: 91, name: 'Plot A', crop: 'Paddy' };
      const plotB = plots.find((p) => p.id === 'B') || { predictedYield: 95, name: 'Plot B', crop: 'Barley' };
      const plotC = plots.find((p) => p.id === 'C') || { predictedYield: 93, name: 'Plot C', crop: 'Corn' };
      const plotD = plots.find((p) => p.id === 'D') || { predictedYield: 89, name: 'Plot D', crop: 'Sugarcane' };

      // Helper: returns vibrant agronomic yield color based on yield percentage
      const getYieldColor = (val: number, alpha = 1.0) => {
        if (val >= 94) return `rgba(16, 185, 129, ${alpha})`; // Emerald (Peak Yield >= 94%)
        if (val >= 91) return `rgba(34, 197, 94, ${alpha})`; // Green (High Yield 91-93%)
        if (val >= 88) return `rgba(234, 179, 8, ${alpha})`; // Amber-Gold (Moderate Yield 88-90%)
        return `rgba(249, 115, 22, ${alpha})`; // Orange (Sub-optimal / At-Risk < 88%)
      };

      // Base deep fertile agronomic substrate
      const baseGrad = ctx.createLinearGradient(0, 0, 2048, 2048);
      baseGrad.addColorStop(0, '#064e3b');
      baseGrad.addColorStop(0.5, '#065f46');
      baseGrad.addColorStop(1, '#022c22');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, 2048, 2048);

      // Plot B (Barley / Top-Left Pasture Peak) -> Highest Yield ~95%
      const gradB = ctx.createRadialGradient(480, 480, 60, 480, 480, 720);
      gradB.addColorStop(0, getYieldColor(plotB.predictedYield, 0.98));
      gradB.addColorStop(0.5, getYieldColor(plotB.predictedYield, 0.8));
      gradB.addColorStop(0.85, 'rgba(16, 185, 129, 0.4)');
      gradB.addColorStop(1, 'rgba(6, 78, 59, 0.15)');
      ctx.fillStyle = gradB;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(1100, 0);
      ctx.lineTo(850, 850);
      ctx.lineTo(0, 950);
      ctx.closePath();
      ctx.fill();

      // Plot A (Paddy / Bottom-Left Lowland Basin) -> Yield ~91%
      const gradA = ctx.createRadialGradient(500, 1500, 80, 500, 1500, 780);
      gradA.addColorStop(0, getYieldColor(plotA.predictedYield, 0.96));
      gradA.addColorStop(0.5, getYieldColor(plotA.predictedYield, 0.78));
      gradA.addColorStop(0.85, 'rgba(34, 197, 94, 0.4)');
      gradA.addColorStop(1, 'rgba(2, 44, 34, 0.2)');
      ctx.fillStyle = gradA;
      ctx.beginPath();
      ctx.moveTo(0, 950);
      ctx.lineTo(850, 850);
      ctx.lineTo(1200, 1350);
      ctx.lineTo(880, 2048);
      ctx.lineTo(0, 2048);
      ctx.closePath();
      ctx.fill();

      // Plot C (Corn / Center-Right High Yield Ridge) -> Yield ~93%
      const gradC = ctx.createRadialGradient(1450, 950, 80, 1450, 950, 680);
      gradC.addColorStop(0, getYieldColor(plotC.predictedYield, 0.96));
      gradC.addColorStop(0.55, getYieldColor(plotC.predictedYield, 0.78));
      gradC.addColorStop(0.85, 'rgba(34, 197, 94, 0.35)');
      gradC.addColorStop(1, 'rgba(6, 78, 59, 0.15)');
      ctx.fillStyle = gradC;
      ctx.beginPath();
      ctx.moveTo(850, 850);
      ctx.lineTo(1650, 500);
      ctx.lineTo(2048, 850);
      ctx.lineTo(1550, 1450);
      ctx.lineTo(1200, 1350);
      ctx.closePath();
      ctx.fill();

      // Plot D (Sugarcane / Bottom-Right Formative Growth) -> Yield ~89%
      const gradD = ctx.createRadialGradient(1620, 1680, 80, 1620, 1680, 680);
      gradD.addColorStop(0, getYieldColor(plotD.predictedYield, 0.96));
      gradD.addColorStop(0.55, getYieldColor(plotD.predictedYield, 0.76));
      gradD.addColorStop(0.85, 'rgba(234, 179, 8, 0.35)');
      gradD.addColorStop(1, 'rgba(4, 47, 46, 0.2)');
      ctx.fillStyle = gradD;
      ctx.beginPath();
      ctx.moveTo(1200, 1350);
      ctx.lineTo(1550, 1450);
      ctx.lineTo(2048, 850);
      ctx.lineTo(2048, 2048);
      ctx.lineTo(880, 2048);
      ctx.closePath();
      ctx.fill();

      // Isobar Yield Contour Waves (Contour overlay lines)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.lineWidth = 2.5;
      [180, 340, 500, 660, 820, 980, 1140, 1300].forEach((rad) => {
        ctx.beginPath();
        ctx.arc(480, 480, rad * 0.48, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(500, 1500, rad * 0.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(1450, 950, rad * 0.44, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(1620, 1680, rad * 0.42, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Field boundary paths / water canal buffer line
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(0, 950);
      ctx.lineTo(850, 850);
      ctx.lineTo(1200, 1350);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(850, 850);
      ctx.lineTo(1650, 500);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(1200, 1350);
      ctx.lineTo(1550, 1450);
      ctx.stroke();

      // Stamp informative visual yield badges directly on the 3D canvas texture
      const renderPlotBadge = (x: number, y: number, plotName: string, crop: string, yieldVal: number) => {
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
        ctx.shadowBlur = 14;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        const w = 340;
        const h = 135;
        const r = 24;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x - w / 2, y - h / 2, w, h, r) : ctx.rect(x - w / 2, y - h / 2, w, h);
        ctx.fill();

        ctx.strokeStyle = yieldVal >= 94 ? '#34d399' : yieldVal >= 91 ? '#4ade80' : '#facc15';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 36px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${plotName} (${crop})`, x, y - 10);

        ctx.fillStyle = yieldVal >= 94 ? '#34d399' : yieldVal >= 91 ? '#4ade80' : '#facc15';
        ctx.font = 'bold 44px sans-serif';
        ctx.fillText(`Yield: ${yieldVal}%`, x, y + 38);
        ctx.restore();
      };

      renderPlotBadge(480, 480, 'Plot B', 'Barley', plotB.predictedYield);
      renderPlotBadge(500, 1480, 'Plot A', 'Paddy', plotA.predictedYield);
      renderPlotBadge(1450, 950, 'Plot C', 'Corn', plotC.predictedYield);
      renderPlotBadge(1620, 1680, 'Plot D', 'Sugarcane', plotD.predictedYield);

      const tex = new THREE.CanvasTexture(cvs);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const naturalTex = createNaturalTerrainTexture();
    const moistureTex = createMoistureTexture();
    const ndviTex = createNdviTexture();
    const pestTex = createPestTexture();
    const thermalTex = createThermalTexture();
    const yieldTex = createYieldTexture();
    const strataTex = createStrataTexture();

    // Top Surface Material
    const topMat = new THREE.MeshStandardMaterial({
      map: naturalTex,
      roughness: 0.72,
      metalness: 0.05,
    });
    terrainMaterialRef.current = topMat;

    const topMesh = new THREE.Mesh(topGeo, topMat);
    topMesh.receiveShadow = !isSoftwareGl;
    topMesh.castShadow = !isSoftwareGl;
    landRoot.add(topMesh);

    // 7c. Cutaway Geological Skirt Walls
    const wallPositions: number[] = [];
    const wallUvs: number[] = [];
    const wallIndices: number[] = [];
    let wallVOffset = 0;

    const addWallSegment = (x1: number, z1: number, x2: number, z2: number, u1: number, u2: number) => {
      const y1Top = getTerrainHeight(x1, z1);
      const y2Top = getTerrainHeight(x2, z2);

      wallPositions.push(x1, y1Top, z1);
      wallPositions.push(x2, y2Top, z2);
      wallPositions.push(x1, BASE_Y, z1);
      wallPositions.push(x2, BASE_Y, z2);

      wallUvs.push(u1, 0);
      wallUvs.push(u2, 0);
      wallUvs.push(u1, 1);
      wallUvs.push(u2, 1);

      const i = wallVOffset;
      wallIndices.push(i, i + 2, i + 1);
      wallIndices.push(i + 1, i + 2, i + 3);
      wallVOffset += 4;
    };

    // Front edge
    for (let ix = 0; ix < GRID_X; ix++) {
      const u1 = ix / GRID_X;
      const u2 = (ix + 1) / GRID_X;
      const x1 = -HALF_W + u1 * (2 * HALF_W);
      const x2 = -HALF_W + u2 * (2 * HALF_W);
      addWallSegment(x1, HALF_D, x2, HALF_D, u1, u2);
    }
    // Right edge
    for (let iz = 0; iz < GRID_Z; iz++) {
      const u1 = iz / GRID_Z;
      const u2 = (iz + 1) / GRID_Z;
      const z1 = HALF_D - u1 * (2 * HALF_D);
      const z2 = HALF_D - u2 * (2 * HALF_D);
      addWallSegment(HALF_W, z1, HALF_W, z2, u1, u2);
    }
    // Back edge
    for (let ix = 0; ix < GRID_X; ix++) {
      const u1 = ix / GRID_X;
      const u2 = (ix + 1) / GRID_X;
      const x1 = HALF_W - u1 * (2 * HALF_W);
      const x2 = HALF_W - u2 * (2 * HALF_W);
      addWallSegment(x1, -HALF_D, x2, -HALF_D, u1, u2);
    }
    // Left edge
    for (let iz = 0; iz < GRID_Z; iz++) {
      const u1 = iz / GRID_Z;
      const u2 = (iz + 1) / GRID_Z;
      const z1 = -HALF_D + u1 * (2 * HALF_D);
      const z2 = -HALF_D + u2 * (2 * HALF_D);
      addWallSegment(-HALF_W, z1, -HALF_W, z2, u1, u2);
    }

    const wallsGeo = new THREE.BufferGeometry();
    wallsGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallPositions, 3));
    wallsGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wallUvs, 2));
    wallsGeo.setIndex(wallIndices);
    wallsGeo.computeVertexNormals();

    const wallsMat = new THREE.MeshStandardMaterial({
      map: strataTex,
      roughness: 0.85,
      metalness: 0.08,
    });
    strataMaterialRef.current = wallsMat;

    const wallsMesh = new THREE.Mesh(wallsGeo, wallsMat);
    wallsMesh.receiveShadow = !isSoftwareGl;
    landRoot.add(wallsMesh);

    // Flat bottom base capping the chunk
    const bottomGeo = new THREE.PlaneGeometry(HALF_W * 2, HALF_D * 2);
    bottomGeo.rotateX(Math.PI / 2);
    const bottomMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
    const bottomMesh = new THREE.Mesh(bottomGeo, bottomMat);
    bottomMesh.position.y = BASE_Y;
    landRoot.add(bottomMesh);

    // Soft ambient contact shadow underneath
    const shadowGeo = new THREE.PlaneGeometry(25, 20);
    const shadowCvs = document.createElement('canvas');
    shadowCvs.width = 128;
    shadowCvs.height = 128;
    const sCtx = shadowCvs.getContext('2d')!;
    const grad = sCtx.createRadialGradient(64, 64, 15, 64, 64, 64);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
    grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.12)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 128, 128);
    const shadowTex = new THREE.CanvasTexture(shadowCvs);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = BASE_Y - 0.05;
    landRoot.add(shadowMesh);

    // 8. Procedural 3D Forest Grove & Hedgerow Trees
    const treesGroup = new THREE.Group();
    landRoot.add(treesGroup);

    const trunkGeo = new THREE.CylinderGeometry(0.06, 0.1, 0.5, 6);
    trunkGeo.translate(0, 0.25, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a3d28, roughness: 0.9 });

    const canopyGeo1 = new THREE.DodecahedronGeometry(0.35, 1);
    const canopyGeo2 = new THREE.SphereGeometry(0.32, 7, 6);
    const canopyGeo3 = new THREE.ConeGeometry(0.28, 0.7, 6);

    const leafMats = [
      new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: 0x40916c, roughness: 0.65 }),
      new THREE.MeshStandardMaterial({ color: 0x748e54, roughness: 0.75 }),
      new THREE.MeshStandardMaterial({ color: 0x936639, roughness: 0.8 }),
    ];

    const spawnTree = (x: number, z: number, scale = 1.0, isPine = false) => {
      const groundY = getTerrainHeight(x, z);
      const tree = new THREE.Group();
      tree.position.set(x, groundY, z);

      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.castShadow = !isSoftwareGl;
      tree.add(trunk);

      const mat = leafMats[Math.floor(Math.random() * leafMats.length)];
      const cGeo = isPine ? canopyGeo3 : Math.random() > 0.5 ? canopyGeo1 : canopyGeo2;
      const canopy = new THREE.Mesh(cGeo, mat);
      canopy.position.y = isPine ? 0.65 : 0.6;
      canopy.scale.set(1.0, 1.15, 1.0);
      canopy.rotation.y = Math.random() * Math.PI;
      canopy.castShadow = !isSoftwareGl;
      canopy.receiveShadow = !isSoftwareGl;
      tree.add(canopy);

      if (!isPine && Math.random() > 0.3) {
        const subCanopy = new THREE.Mesh(canopyGeo2, mat);
        subCanopy.position.set(
          (Math.random() - 0.5) * 0.18,
          0.75,
          (Math.random() - 0.5) * 0.18
        );
        subCanopy.scale.setScalar(0.7);
        subCanopy.castShadow = !isSoftwareGl;
        tree.add(subCanopy);
      }

      tree.scale.setScalar(scale);
      treesGroup.add(tree);
    };

    // Forest Grove Coordinates
    const forestTreeCoords: [number, number, number][] = [
      [4.2, -4.8, 1.2], [4.8, -4.5, 1.0], [5.5, -4.9, 1.15], [6.2, -4.4, 0.95], [6.8, -4.8, 1.1],
      [3.8, -3.8, 1.05], [4.5, -3.9, 1.3], [5.2, -3.7, 1.1], [5.9, -3.9, 1.25], [6.6, -3.6, 1.0],
      [7.2, -4.1, 0.9], [4.0, -3.0, 0.95], [4.7, -3.1, 1.15], [5.4, -2.9, 1.35], [6.1, -3.1, 1.05],
      [6.9, -2.8, 1.2], [7.5, -3.2, 0.85], [4.4, -2.3, 1.0], [5.1, -2.2, 1.2], [5.8, -2.1, 1.1],
      [6.5, -2.0, 1.3], [7.2, -2.3, 0.95], [5.4, -1.4, 1.15], [6.2, -1.3, 1.05], [7.0, -1.5, 1.0],
      [7.6, -1.8, 0.85], [5.9, -0.6, 0.95], [6.7, -0.7, 1.1], [7.4, -0.9, 0.9], [6.3, 0.1, 0.9],
      [7.1, 0.0, 1.05], [7.7, -0.2, 0.8]
    ];

    forestTreeCoords.forEach(([tx, tz, s]) => {
      spawnTree(tx, tz, s * (0.85 + Math.random() * 0.3));
    });

    // Hedgerow Trees along boundary roads
    const hedgerowCoords: [number, number, number][] = [
      [-0.8, -0.5, 0.8], [-0.2, 0.3, 0.9], [0.5, 1.2, 0.85], [1.2, 2.1, 0.95], [1.9, 3.0, 0.8],
      [2.6, 3.9, 0.9], [3.3, 4.8, 0.85], [4.0, 5.6, 0.75],
      [-4.0, -2.8, 0.9], [-3.2, -2.9, 0.75], [-2.3, -3.0, 0.85], [-1.5, -3.2, 0.9],
      [-1.8, -4.2, 1.3], [-0.9, -4.5, 1.4]
    ];

    hedgerowCoords.forEach(([hx, hz, s]) => {
      spawnTree(hx, hz, s * 0.85);
    });

    // 8b. Procedural 3D Crop Tufts (Phenological Season Scaled)
    const cropsGroup = new THREE.Group();
    landRoot.add(cropsGroup);

    const cropTuftGeo = new THREE.ConeGeometry(0.08, 0.45, 5);
    cropTuftGeo.translate(0, 0.22, 0);
    const paddyCropMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.65 });
    const barleyCropMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 });

    // Spawn crop tufts across Plot A (Paddy)
    for (let i = 0; i < 45; i++) {
      const cx = -4.2 + Math.random() * 3.2;
      const cz = 0.6 + Math.random() * 3.2;
      const cy = getTerrainHeight(cx, cz);
      const tuft = new THREE.Mesh(cropTuftGeo, paddyCropMat);
      tuft.position.set(cx, cy, cz);
      tuft.scale.set(0.7 + Math.random() * 0.4, 0.8 + Math.random() * 0.4, 0.7 + Math.random() * 0.4);
      cropsGroup.add(tuft);
    }

    // Spawn golden barley crop tufts across Plot B
    for (let i = 0; i < 35; i++) {
      const bx = -5.4 + Math.random() * 2.8;
      const bz = -4.2 + Math.random() * 2.5;
      const by = getTerrainHeight(bx, bz);
      const tuft = new THREE.Mesh(cropTuftGeo, barleyCropMat);
      tuft.position.set(bx, by, bz);
      tuft.scale.set(0.7 + Math.random() * 0.4, 0.8 + Math.random() * 0.4, 0.7 + Math.random() * 0.4);
      cropsGroup.add(tuft);
    }

    // 8c. Smart Drip Irrigation Tube & Flow Particles
    const dripTubeGeo = new THREE.CylinderGeometry(0.025, 0.025, 4.2, 8);
    dripTubeGeo.rotateZ(Math.PI / 2);
    const dripTubeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
    const dripTube = new THREE.Mesh(dripTubeGeo, dripTubeMat);
    dripTube.position.set(-0.8, getTerrainHeight(-0.8, 0.3) + 0.05, 0.3);
    dripTube.rotation.y = -0.4;
    landRoot.add(dripTube);

    // Dynamic water droplets for irrigation actuation
    const waterDropGeo = new THREE.SphereGeometry(0.045, 8, 8);
    const waterDropMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
    const waterDropsGroup = new THREE.Group();
    landRoot.add(waterDropsGroup);

    const waterDropMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < 18; i++) {
      const drop = new THREE.Mesh(waterDropGeo, waterDropMat);
      drop.visible = false;
      waterDropsGroup.add(drop);
      waterDropMeshes.push(drop);
    }

    // 8d. Autonomous Agricultural Quadcopter Drone
    const droneGroup = new THREE.Group();
    scene.add(droneGroup);
    droneGroup.position.set(-2.8, 5.0, 1.8);

    // Center Chassis
    const chassisGeo = new THREE.BoxGeometry(0.42, 0.12, 0.42);
    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.8, roughness: 0.2 });
    const chassis = new THREE.Mesh(chassisGeo, chassisMat);
    droneGroup.add(chassis);

    // Drone Top Shell Accent (Emerald Carbon)
    const topShellGeo = new THREE.BoxGeometry(0.25, 0.05, 0.25);
    const topShellMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.3 });
    const topShell = new THREE.Mesh(topShellGeo, topShellMat);
    topShell.position.y = 0.08;
    droneGroup.add(topShell);

    // 4 Carbon Arms & Motors
    const armGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.55, 6);
    armGeo.rotateZ(Math.PI / 2);
    const armMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.9, roughness: 0.2 });

    const motorGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.08, 8);
    const motorMat = new THREE.MeshStandardMaterial({ color: 0x09090b, metalness: 0.9, roughness: 0.1 });

    const propGeo = new THREE.BoxGeometry(0.42, 0.008, 0.038);
    const propMat = new THREE.MeshStandardMaterial({ color: 0xe4e4e7, metalness: 0.4, roughness: 0.3 });

    const propMeshes: THREE.Mesh[] = [];
    const armOffsets: [number, number, number][] = [
      [-0.32, 0, -0.32],
      [0.32, 0, -0.32],
      [-0.32, 0, 0.32],
      [0.32, 0, 0.32]
    ];

    armOffsets.forEach(([ox, oy, oz]) => {
      const arm = new THREE.Mesh(armGeo, armMat);
      arm.position.set(ox * 0.5, oy, oz * 0.5);
      arm.lookAt(ox, oy, oz);
      droneGroup.add(arm);

      const motor = new THREE.Mesh(motorGeo, motorMat);
      motor.position.set(ox, oy + 0.04, oz);
      droneGroup.add(motor);

      const prop = new THREE.Mesh(propGeo, propMat);
      prop.position.set(ox, oy + 0.09, oz);
      droneGroup.add(prop);
      propMeshes.push(prop);
    });

    // Navigation LEDs (Red Front-Left, Green Front-Right)
    const ledRedGeo = new THREE.SphereGeometry(0.035, 8, 8);
    const ledRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const ledRed = new THREE.Mesh(ledRedGeo, ledRedMat);
    ledRed.position.set(-0.32, 0.02, 0.32);
    droneGroup.add(ledRed);

    const ledGreenGeo = new THREE.SphereGeometry(0.035, 8, 8);
    const ledGreenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const ledGreen = new THREE.Mesh(ledGreenGeo, ledGreenMat);
    ledGreen.position.set(0.32, 0.02, 0.32);
    droneGroup.add(ledGreen);

    // Downward Multi-Spectral Lidar Scanning Cone (Frustum)
    const scanConeGeo = new THREE.ConeGeometry(1.6, 4.0, 16, 1, true);
    scanConeGeo.rotateX(Math.PI);
    scanConeGeo.translate(0, -2.0, 0);
    const scanConeMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const scanCone = new THREE.Mesh(scanConeGeo, scanConeMat);
    droneGroup.add(scanCone);

    // Terrain Ground Laser Target Ring
    const groundScanRingGeo = new THREE.RingGeometry(0.6, 0.75, 32);
    groundScanRingGeo.rotateX(-Math.PI / 2);
    const groundScanRingMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide
    });
    const groundScanRing = new THREE.Mesh(groundScanRingGeo, groundScanRingMat);
    landRoot.add(groundScanRing);

    // 9. Interactive 3D Plot Markers
    const markersGroup = new THREE.Group();
    landRoot.add(markersGroup);

    const plotMarkersConfig = [
      { id: 'A', name: 'Plot A\nPaddy (Wheat)', pos: [-2.4, 1.8], color: 0x22c55e },
      { id: 'B', name: 'Plot B\nBarley (Pasture)', pos: [-4.6, -2.8], color: 0xf97316 },
      { id: 'C', name: 'Plot C\nCorn (Crop)', pos: [1.6, 0.6], color: 0xa855f7 },
      { id: 'D', name: 'Plot D\nSugarcane (Plowed)', pos: [4.2, 3.2], color: 0x06b6d4 },
    ];

    const markerHitMeshes: THREE.Object3D[] = [];

    plotMarkersConfig.forEach((pm) => {
      const gy = getTerrainHeight(pm.pos[0], pm.pos[1]) + 0.35;
      const mGroup = new THREE.Group();
      mGroup.position.set(pm.pos[0], gy, pm.pos[1]);
      mGroup.name = `marker-${pm.id}`;
      (mGroup as any).plotId = pm.id;

      // Stem pin
      const pinStemGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8);
      pinStemGeo.translate(0, 0.3, 0);
      const pinStemMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const pinStem = new THREE.Mesh(pinStemGeo, pinStemMat);
      mGroup.add(pinStem);

      // Target ring
      const ringGeo = new THREE.RingGeometry(0.38, 0.48, 32);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({ color: pm.color, side: THREE.DoubleSide });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.y = 0.62;
      mGroup.add(ringMesh);

      // Center disc
      const discGeo = new THREE.CircleGeometry(0.24, 32);
      discGeo.rotateX(-Math.PI / 2);
      const discMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
      const discMesh = new THREE.Mesh(discGeo, discMat);
      discMesh.position.y = 0.63;
      mGroup.add(discMesh);

      // Color pip
      const pipGeo = new THREE.CircleGeometry(0.12, 32);
      pipGeo.rotateX(-Math.PI / 2);
      const pipMat = new THREE.MeshBasicMaterial({ color: pm.color, side: THREE.DoubleSide });
      const pipMesh = new THREE.Mesh(pipGeo, pipMat);
      pipMesh.position.y = 0.64;
      mGroup.add(pipMesh);

      // Hit cylinder
      const hitGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.9, 12);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.y = 0.45;
      (hitMesh as any).plotId = pm.id;
      mGroup.add(hitMesh);

      markersGroup.add(mGroup);
      markerHitMeshes.push(hitMesh);
    });

    // 10. Physical 3D IoT Sensor Beacons
    const sensorsGroup = new THREE.Group();
    landRoot.add(sensorsGroup);
    const sensorHitMeshes: THREE.Object3D[] = [];

    initialIoTBeacons.forEach((b) => {
      const gy = getTerrainHeight(b.pos[0], b.pos[1]);
      const sGroup = new THREE.Group();
      sGroup.position.set(b.pos[0], gy, b.pos[1]);
      sGroup.name = `sensor-${b.id}`;
      (sGroup as any).sensorId = b.id;

      // Antenna Pole
      const poleGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.9, 8);
      poleGeo.translate(0, 0.45, 0);
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
      const pole = new THREE.Mesh(poleGeo, poleMat);
      sGroup.add(pole);

      // Sensor Head Beacon (Glowing sphere)
      const headGeo = new THREE.SphereGeometry(0.14, 16, 16);
      const headMat = new THREE.MeshBasicMaterial({ color: b.colorHex });
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.y = 0.95;
      sGroup.add(head);

      // Ground Pulsing Signal Ring
      const waveGeo = new THREE.RingGeometry(0.25, 0.38, 24);
      waveGeo.rotateX(-Math.PI / 2);
      const waveMat = new THREE.MeshBasicMaterial({ 
        color: b.colorHex, 
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.7 
      });
      const waveMesh = new THREE.Mesh(waveGeo, waveMat);
      waveMesh.position.y = 0.08;
      waveMesh.name = 'pulseWave';
      sGroup.add(waveMesh);

      // Hit Target
      const hitGeo = new THREE.CylinderGeometry(0.65, 0.65, 1.2, 8);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.y = 0.6;
      (hitMesh as any).sensorId = b.id;
      sGroup.add(hitMesh);

      sensorsGroup.add(sGroup);
      sensorHitMeshes.push(hitMesh);
    });

    // 11. Raycasting & Mouse Interaction
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const onPointerDown = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);

      // Check sensor beacons first
      const sensorIntersects = raycaster.intersectObjects(sensorHitMeshes);
      if (sensorIntersects.length > 0) {
        const sId = (sensorIntersects[0].object as any).sensorId;
        const beacon = initialIoTBeacons.find((b) => b.id === sId) || null;
        if (beacon) {
          setSelectedSensor(beacon);
          return;
        }
      }

      // Check plot markers
      const plotIntersects = raycaster.intersectObjects(markerHitMeshes);
      if (plotIntersects.length > 0) {
        const plotId = (plotIntersects[0].object as any).plotId;
        if (plotId) {
          onSelectPlotRef.current(plotId);
          setSelectedSensor(null);
        }
      }
    };

    const onPointerMove = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);

      const allIntersects = raycaster.intersectObjects([...markerHitMeshes, ...sensorHitMeshes]);
      if (allIntersects.length > 0) {
        renderer.domElement.style.cursor = 'pointer';
        const hitObj = allIntersects[0].object as any;
        if (hitObj.plotId) {
          const found = plots.find((p) => p.id === hitObj.plotId) || null;
          setHoveredPlot(found);
        }
      } else {
        renderer.domElement.style.cursor = 'default';
        setHoveredPlot(null);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    // 12. Render Loop with real-time solar tracking and shadow recalculation
    let frameId = 0;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      const delta = clock.getDelta();
      const time = clock.getElapsedTime();

      // If Auto-Play Solar Cycle is active, advance time smoothly
      if (isPlayingRef.current) {
        let next = timeOfDayRef.current + delta * 0.65; // ~1 hour every 1.5 seconds
        if (next > 18.5) next = 6.0;
        timeOfDayRef.current = next;
        setTimeOfDay(parseFloat(next.toFixed(2)));
      }

      // If Auto-Play Season Timeline is active, advance season smoothly
      if (isPlayingSeasonRef.current) {
        let nextS = seasonDayRef.current + delta * 3.5; // ~3.5 days per second
        if (nextS > 120) nextS = 1;
        seasonDayRef.current = nextS;
        setSeasonDay(Math.round(nextS));
      }

      // Update sun direction and cast shadows
      if (sunKeyLightRef.current && hemiLightRef.current) {
        updateSunLight(timeOfDayRef.current, sunKeyLightRef.current, hemiLightRef.current, scene);
      }

      // Marker pulse animation
      markersGroup.children.forEach((mg) => {
        const pId = (mg as any).plotId;
        const isSelected = pId === selectedPlotIdRef.current;
        const ring = mg.children[1] as THREE.Mesh;
        if (ring) {
          if (isSelected) {
            const scale = 1.0 + Math.sin(time * 3.5) * 0.18;
            ring.scale.set(scale, scale, scale);
          } else {
            ring.scale.set(1, 1, 1);
          }
        }
      });

      // Animate sensor beacon pulsing radar rings
      sensorsGroup.children.forEach((sg) => {
        const wave = sg.getObjectByName('pulseWave') as THREE.Mesh;
        if (wave) {
          const s = 1.0 + (Math.sin(time * 3.0 + (sg as any).position.x) * 0.35 + 0.35);
          wave.scale.set(s, s, s);
          (wave.material as THREE.MeshBasicMaterial).opacity = Math.max(0.2, 0.9 - s * 0.4);
        }
      });

      // Update texture based on selected layer
      const curLayer = activeLayerRef.current;
      if (terrainMaterialRef.current) {
        if (curLayer === 'natural' || curLayer === 'strata') {
          terrainMaterialRef.current.map = naturalTex;
          terrainMaterialRef.current.roughness = 0.72;
        } else if (curLayer === 'moisture') {
          terrainMaterialRef.current.map = moistureTex;
          terrainMaterialRef.current.roughness = 0.55;
        } else if (curLayer === 'ndvi') {
          terrainMaterialRef.current.map = ndviTex;
          terrainMaterialRef.current.roughness = 0.6;
        } else if (curLayer === 'pest') {
          terrainMaterialRef.current.map = pestTex;
          terrainMaterialRef.current.roughness = 0.65;
        } else if (curLayer === 'thermal') {
          terrainMaterialRef.current.map = thermalTex;
          terrainMaterialRef.current.roughness = 0.58;
        } else if (curLayer === 'yield') {
          terrainMaterialRef.current.map = yieldTex;
          terrainMaterialRef.current.roughness = 0.52;
        }
        terrainMaterialRef.current.needsUpdate = true;
      }

      // Animate Autonomous Drone Patrol Flight
      if (isDroneFlyingRef.current) {
        const droneSpeed = 0.14;
        const droneTime = time * droneSpeed;
        const flightRadiusX = 4.4;
        const flightRadiusZ = 3.8;

        const dx = Math.sin(droneTime) * flightRadiusX - 0.2;
        const dz = Math.cos(droneTime * 0.8) * flightRadiusZ + 0.3;
        const targetGroundY = getTerrainHeight(dx, dz);
        const dy = targetGroundY + 3.8 + Math.sin(droneTime * 2.0) * 0.2;

        const nextDx = Math.sin(droneTime + 0.04) * flightRadiusX - 0.2;
        const nextDz = Math.cos((droneTime + 0.04) * 0.8) * flightRadiusZ + 0.3;
        const moveDir = new THREE.Vector3(nextDx - dx, 0, nextDz - dz).normalize();

        droneGroup.position.set(dx, dy, dz);
        droneGroup.rotation.y = Math.atan2(moveDir.x, moveDir.z);
        droneGroup.rotation.z = -moveDir.x * 0.2; // banking into turn
        droneGroup.rotation.x = moveDir.z * 0.12; // tilt forward

        // Ground scanner ring tracking
        groundScanRing.position.set(dx, targetGroundY + 0.06, dz);
        groundScanRing.scale.setScalar(1.0 + Math.sin(time * 4.0) * 0.15);

        // Spin drone rotor blades
        propMeshes.forEach((p, idx) => {
          p.rotation.y += (idx % 2 === 0 ? 1 : -1) * 0.85;
        });

        // Determine current waypoint and NDVI scan value
        let currentWp = 'Plot A (Paddy Core)';
        let currentNdvi = 0.84;
        if (dx < -1.5 && dz > 0) {
          currentWp = 'Plot A (Paddy Core)';
          currentNdvi = 0.84;
        } else if (dx < -1.5 && dz <= 0) {
          currentWp = 'Plot B (Barley Pasture)';
          currentNdvi = 0.68;
        } else if (dx >= -1.5 && dx < 2.5 && dz <= 1.0) {
          currentWp = 'Plot C (Corn Basin)';
          currentNdvi = 0.79;
        } else if (dx >= 2.0) {
          currentWp = 'Plot D (Sugarcane)';
          currentNdvi = 0.54;
        } else {
          currentWp = 'Canal Microclimate Buffer';
          currentNdvi = 0.91;
        }

        // Throttle React state updates to ~3 times per second
        if (Math.floor(time * 3) !== (tick as any).lastSec) {
          (tick as any).lastSec = Math.floor(time * 3);
          const hdg = Math.round(((Math.atan2(moveDir.x, moveDir.z) * 180) / Math.PI + 360) % 360);
          setDroneTelemetry({
            altitude: parseFloat((dy * 5.6).toFixed(1)),
            speed: parseFloat((14.2 + Math.sin(time) * 1.5).toFixed(1)),
            heading: hdg,
            ndvi: currentNdvi,
            battery: Math.max(78, Math.round(92 - (time % 360) * 0.04)),
            waypoint: currentWp,
          });
        }
      }

      // If Drone FPV View is active, bind camera directly to Drone Gimbal
      if (activeCameraViewRef.current === 'drone') {
        const dronePos = droneGroup.position;
        camera.position.set(dronePos.x, dronePos.y + 0.12, dronePos.z);
        const forwardVector = new THREE.Vector3(0, -0.65, 1).applyEuler(droneGroup.rotation);
        camera.lookAt(dronePos.x + forwardVector.x * 6, dronePos.y + forwardVector.y * 6, dronePos.z + forwardVector.z * 6);
      }

      // Dynamic 3D Drip Irrigation Water Particles
      if (isValveActuatedRef.current) {
        waterDropMeshes.forEach((drop, idx) => {
          drop.visible = true;
          const progress = ((time * 1.4 + (idx / waterDropMeshes.length)) % 1);
          const px = 1.2 + (-2.8 - 1.2) * progress;
          const pz = -0.6 + (1.2 - (-0.6)) * progress;
          const py = getTerrainHeight(px, pz) + 0.08 + Math.sin(progress * Math.PI) * 0.04;
          drop.position.set(px, py, pz);
        });
      } else {
        waterDropMeshes.forEach((drop) => {
          drop.visible = false;
        });
      }

      // Scale 3D crop tufts according to Season Replay Day
      const cropScaleY = Math.max(0.18, Math.min(1.35, seasonDayRef.current / 42));
      cropsGroup.scale.y = cropScaleY;

      if (activeCameraViewRef.current !== 'drone') {
        controls.update();
      }
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    // 13. Resize handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      if (isSoftwareGl) clearTimeout(frameId);
      else cancelAnimationFrame(frameId);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [plots]);

  const handleResetCamera = (view: 'isometric' | 'top' | 'close' | 'drone') => {
    setActiveCameraView(view);
    activeCameraViewRef.current = view;
    if (cameraRef.current && controlsRef.current) {
      if (view === 'drone') {
        controlsRef.current.enabled = false;
      } else {
        controlsRef.current.enabled = true;
        if (view === 'isometric') {
          cameraRef.current.position.set(-16, 17, 22);
          controlsRef.current.target.set(0, 0.5, 0);
        } else if (view === 'top') {
          cameraRef.current.position.set(0, 32, 0.1);
          controlsRef.current.target.set(0, 0, 0);
        } else if (view === 'close') {
          cameraRef.current.position.set(-8, 9, 12);
          controlsRef.current.target.set(-1, 1.2, 0);
        }
        controlsRef.current.update();
      }
    }
  };

  const handleZoom = (delta: number) => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.y += delta;
      cameraRef.current.position.z += delta * 1.2;
      controlsRef.current.update();
    }
  };

  // Instant Sun Position jump
  const setSunTime = (time: number) => {
    setIsPlayingCycle(false);
    setTimeOfDay(time);
    timeOfDayRef.current = time;
  };

  // Instant Season jump
  const setSeason = (day: number) => {
    setIsPlayingSeason(false);
    setSeasonDay(day);
    seasonDayRef.current = day;
  };

  // Calculate PAR flux
  const alphaTime = (timeOfDay - 6.0) / (18.5 - 6.0);
  const calculatedPar = Math.max(90, Math.round(Math.sin(Math.max(0, Math.min(1, alphaTime)) * Math.PI) * 980));

  // 4D Phenological Season calculation
  const getSeasonMetrics = () => {
    if (seasonDay <= 15) {
      return {
        stageName: lang === 'hi' ? 'अंकुरण व प्रारंभिक जमाव (Day 1-15)' : 'Germination & Early Emergence (Day 1-15)',
        gdd: Math.round(seasonDay * 12.5),
        kc: 0.35,
        biomassTha: (seasonDay * 0.04).toFixed(1),
        canopyCoverPct: Math.round(seasonDay * 1.8),
        irrigationDemand: 'Light Mist (15 min)',
        nitrogenNeed: 'Low',
        badgeColor: 'bg-amber-100 text-amber-800',
      };
    } else if (seasonDay <= 45) {
      return {
        stageName: lang === 'hi' ? 'सक्रिय कल्ले फूटना (Tillering — Current)' : 'Active Tillering & Canopy Expansion (Current)',
        gdd: Math.round(180 + (seasonDay - 15) * 15.4),
        kc: 1.05,
        biomassTha: (0.6 + (seasonDay - 15) * 0.14).toFixed(1),
        canopyCoverPct: Math.min(85, Math.round(27 + (seasonDay - 15) * 1.9)),
        irrigationDemand: 'High (40 min, 64% soil moisture floor)',
        nitrogenNeed: 'Peak (Stem Borer buffer zone critical)',
        badgeColor: 'bg-emerald-100 text-emerald-800',
      };
    } else if (seasonDay <= 85) {
      return {
        stageName: lang === 'hi' ? 'बालियां निकलना व परागण (Flowering)' : 'Panicle Initiation & Anthesis (Flowering)',
        gdd: Math.round(642 + (seasonDay - 45) * 18.2),
        kc: 1.20,
        biomassTha: (4.8 + (seasonDay - 45) * 0.16).toFixed(1),
        canopyCoverPct: 94,
        irrigationDemand: 'Maximum (Avoid moisture stress)',
        nitrogenNeed: 'Foliar Booster Dosing',
        badgeColor: 'bg-sky-100 text-sky-800',
      };
    } else {
      return {
        stageName: lang === 'hi' ? 'दाना भराव व स्वर्णिम कटाई (Ripening)' : 'Grain Ripening & Harvest Readiness',
        gdd: Math.round(1370 + (seasonDay - 85) * 14.0),
        kc: 0.65,
        biomassTha: (11.2 + (seasonDay - 85) * 0.08).toFixed(1),
        canopyCoverPct: 98,
        irrigationDemand: 'Taper off (Ground drying for harvester)',
        nitrogenNeed: 'Zero (Protect from cattle grazing)',
        badgeColor: 'bg-orange-100 text-orange-800',
      };
    }
  };

  const seasonMetrics = getSeasonMetrics();

  const getShadowAgronomicInsight = () => {
    if (timeOfDay < 8.0) {
      return {
        title: lang === 'hi' ? 'भोर की लंबी छाया (कम वाष्पीकरण)' : 'Dawn Oblique Shadows (Low Evapotranspiration)',
        description: lang === 'hi'
          ? 'पूर्वी जंगल और पहाड़ी की छाया प्लॉट A पर फैली है। मिट्टी में नमी संचित है; पर्ण छिड़काव के लिए सर्वोत्तम समय।'
          : 'Low-angle sun casts long westerly shadows across Plot A (Paddy). Soil moisture preserved with minimum evaporation stress.',
        badge: lang === 'hi' ? 'छिड़काव अनुकूल' : 'Optimal Spray Window',
        badgeColor: 'bg-emerald-100 text-emerald-800',
      };
    } else if (timeOfDay <= 11.5) {
      return {
        title: lang === 'hi' ? 'सक्रिय प्रकाश संश्लेषण (छाया घट रही है)' : 'Active Photosynthesis (Retracting Shadows)',
        description: lang === 'hi'
          ? 'सूर्य ऊपर उठ रहा है। सभी प्लॉट्स पर उच्च प्रकाश संश्लेषण। छाया का प्रभाव नगण्य है।'
          : 'Sun ascends south-east. Shadows shorten rapidly; peak light saturation on cereal crops with optimal PAR assimilation.',
        badge: lang === 'hi' ? 'उच्च प्रकाश' : 'High PAR Assimilation',
        badgeColor: 'bg-sky-100 text-sky-800',
      };
    } else if (timeOfDay <= 14.0) {
      return {
        title: lang === 'hi' ? 'दोपहर का चरम सूर्य (न्यूनतम छाया)' : 'Solar Zenith / Peak Sun (Minimal Shadow Footprint)',
        description: lang === 'hi'
          ? 'छायाएं पेड़ों के ठीक नीचे सिकुड़ी हैं। तीव्र धूप से पत्ती का तापमान 34°C पार कर सकता है।'
          : 'High overhead sun. Minimum shade across entire farm. Peak canopy thermal load (PAR ~980 µmol); avoid foliar application.',
        badge: lang === 'hi' ? 'गर्मी तनाव सतर्कता' : 'Thermal Load Alert',
        badgeColor: 'bg-amber-100 text-amber-800',
      };
    } else if (timeOfDay <= 16.5) {
      return {
        title: lang === 'hi' ? 'अपराह्न कोण (पश्चिमी ढलान धूप)' : 'Afternoon Incline (Western Slope Illumination)',
        description: lang === 'hi'
          ? 'सूर्य पश्चिम की ओर झुक रहा है। पश्चिमी चरागाह पहाड़ी अब पूर्वी खाइयों और चैनल पर छाया डालने लगी है।'
          : 'Sun tilts west. Hedgerows and back pasture ridge begin casting eastern shadows over Plot C (Corn) and Plot D.',
        badge: lang === 'hi' ? 'तापमान गिर रहा है' : 'Cooling Phase',
        badgeColor: 'bg-indigo-100 text-indigo-800',
      };
    } else {
      return {
        title: lang === 'hi' ? 'गोल्डन आवर / गोधूलि छाया' : 'Golden Hour / Evening Shadows',
        description: lang === 'hi'
          ? 'सुदूर पूर्व तक फैली लंबी नाटकीय छायाएं। ड्रिप सिंचाई चलाने के लिए सबसे कुशल समय (शून्य वाष्पीकरण हानि)।'
          : 'Long dramatic shadows blanket the farm. Zero solar heat stress; ideal window for automated drip irrigation cycle.',
        badge: lang === 'hi' ? 'सिंचाई खिड़की' : 'Ideal Irrigation Window',
        badgeColor: 'bg-emerald-100 text-emerald-800',
      };
    }
  };

  const shadowInsight = getShadowAgronomicInsight();

  return (
    <div className="relative w-full h-[520px] md:h-[570px] lg:h-[610px] rounded-3xl overflow-hidden bg-slate-100 border border-slate-200/90 shadow-md">
      {/* 3D Canvas Mount Point */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Floating Realistic Twin Badge (Top-Left) */}
      <div className="absolute top-4 left-4 z-20 pointer-events-none flex items-center gap-2 bg-white/95 px-3 py-1.5 rounded-xl shadow-md border border-slate-200 text-xs text-slate-800">
        <Mountain size={14} className="text-emerald-600" />
        <span className="font-bold tracking-tight">Geological Cutaway Digital Twin</span>
        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-extrabold px-1.5 py-0.5 rounded">1:1 Replica</span>
      </div>

      {/* Plot Hover Card */}
      {hoveredPlot && (
        <div className="absolute top-14 left-4 z-20 pointer-events-none bg-slate-900/95 text-white px-3.5 py-2.5 rounded-2xl shadow-xl text-xs border border-slate-700/80 animate-fadeIn">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: hoveredPlot.color }} />
            <span className="font-bold text-sm">{hoveredPlot.name} ({hoveredPlot.crop})</span>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-slate-300">
            <span>{lang === 'hi' ? 'क्षेत्रफल' : 'Area'}: {hoveredPlot.areaAcres} ac</span>
            <span>{lang === 'hi' ? 'स्वास्थ्य' : 'Health'}: {hoveredPlot.healthScore}%</span>
            <span>{lang === 'hi' ? 'नमी' : 'Moisture'}: {hoveredPlot.soilMoisture}%</span>
            <span className={hoveredPlot.pestThreatRate > 70 ? 'text-red-400 font-bold' : ''}>
              {lang === 'hi' ? 'कीट जोखिम' : 'Pest Risk'}: {hoveredPlot.pestThreatRate}%
            </span>
          </div>
          <p className="mt-1 text-[11px] text-emerald-400 font-mono italic">{hoveredPlot.growthStage}</p>
        </div>
      )}

      {/* Live 3D IoT Sensor Node Telemetry HUD Popover */}
      {selectedSensor && (
        <div className="absolute top-14 left-4 z-30 bg-slate-950/95 text-white p-4 rounded-2xl shadow-2xl border border-slate-700 w-80 animate-fadeIn backdrop-blur-sm">
          <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <div>
                <h5 className="font-extrabold text-xs text-white">{selectedSensor.name}</h5>
                <span className="text-[10px] text-slate-400 font-mono">{selectedSensor.id} • {selectedSensor.plot}</span>
              </div>
            </div>
            <button 
              onClick={() => setSelectedSensor(null)}
              className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white"
            >
              <X size={14} />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-[10px] text-slate-300 mb-3 bg-slate-900/80 p-2 rounded-xl border border-slate-800">
            <div>
              <span className="text-slate-500 block">Battery</span>
              <span className="font-bold text-emerald-400 flex items-center gap-0.5">
                <Battery size={11} /> {selectedSensor.batteryPct}%
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Signal RSSI</span>
              <span className="font-mono font-bold text-slate-200">{selectedSensor.rssi} dBm</span>
            </div>
            <div>
              <span className="text-slate-500 block">PDR Rate</span>
              <span className="font-mono font-bold text-emerald-400">{selectedSensor.pdr}%</span>
            </div>
          </div>

          {selectedSensor.depths && (
            <div className="space-y-1.5 text-xs">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                Multi-Depth Volumetric Water Content:
              </span>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">10cm (Evaporative Layer):</span>
                  <span className="font-mono font-bold text-sky-400">{selectedSensor.depths.d10}%</span>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-sky-400 h-full" style={{ width: `${selectedSensor.depths.d10}%` }} />
                </div>

                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">30cm (Root Absorption Core):</span>
                  <span className="font-mono font-bold text-emerald-400">{selectedSensor.depths.d30}%</span>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-emerald-500 h-full" style={{ width: `${selectedSensor.depths.d30}%` }} />
                </div>

                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">60cm (Subsoil Reservoir):</span>
                  <span className="font-mono font-bold text-indigo-400">{selectedSensor.depths.d60}%</span>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-indigo-500 h-full" style={{ width: `${selectedSensor.depths.d60}%` }} />
                </div>
              </div>
              <div className="pt-2 mt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
                <span>Pore-Water EC:</span>
                <span className="font-mono font-bold text-slate-200">{selectedSensor.depths.ec} dS/m (Optimal)</span>
              </div>
            </div>
          )}

          {selectedSensor.weatherMetrics && (
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 bg-slate-900 rounded-xl">
                <span className="text-[10px] text-slate-400 block">PAR Flux:</span>
                <span className="font-mono font-bold text-amber-400">{selectedSensor.weatherMetrics.par} µmol</span>
              </div>
              <div className="p-2 bg-slate-900 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Air Temp:</span>
                <span className="font-mono font-bold text-slate-200">{selectedSensor.weatherMetrics.temp}°C</span>
              </div>
            </div>
          )}

          {selectedSensor.actuatorMetrics && (
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Actuator State:</span>
                <span className={`font-bold ${isValveActuated ? 'text-emerald-400 animate-pulse' : 'text-amber-400'}`}>
                  {isValveActuated ? '● FLOWING (240 LPM)' : '○ ARMED & CLOSED'}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Line Pressure:</span>
                <span className="font-mono font-bold text-slate-200">
                  {isValveActuated ? '2.4 bar' : '2.1 bar'}
                </span>
              </div>
              <button
                onClick={() => {
                  const nextState = !isValveActuated;
                  setIsValveActuated(nextState);
                  isValveActuatedRef.current = nextState;
                }}
                className={`w-full py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm ${
                  isValveActuated
                    ? 'bg-rose-600 hover:bg-rose-500 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
              >
                <Zap size={14} />
                <span>
                  {isValveActuated
                    ? (lang === 'hi' ? 'वाल्व बंद करें (Stop Flow)' : 'Shut Off Valve')
                    : (lang === 'hi' ? 'वाल्व चालू करें (Actuate Drip 240 LPM)' : '⚡ Actuate Valve (240 LPM)')}
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Camera View Presets (Top Right) */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 bg-white/95 p-1.5 rounded-2xl shadow-md border border-slate-200">
        <button
          onClick={() => handleResetCamera('isometric')}
          title="Isometric View"
          className={`px-2 py-1 text-xs font-bold rounded-lg transition ${
            activeCameraView === 'isometric' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          3D Angle
        </button>
        <button
          onClick={() => handleResetCamera('top')}
          title="Top-Down Satellite View"
          className={`px-2 py-1 text-xs font-bold rounded-lg transition ${
            activeCameraView === 'top' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Top Down
        </button>
        <button
          onClick={() => handleResetCamera('drone')}
          title="Autonomous Drone FPV Camera"
          className={`px-2.5 py-1 text-xs font-bold rounded-lg transition flex items-center gap-1 ${
            activeCameraView === 'drone' ? 'bg-purple-600 text-white shadow-xs' : 'text-purple-700 bg-purple-50 hover:bg-purple-100'
          }`}
        >
          <Video size={13} />
          <span>Drone FPV</span>
        </button>
        <button
          onClick={() => handleZoom(-3)}
          title="Zoom In"
          className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition"
        >
          <ZoomIn size={15} />
        </button>
        <button
          onClick={() => handleZoom(3)}
          title="Zoom Out"
          className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition"
        >
          <ZoomOut size={15} />
        </button>
      </div>

      {/* Autonomous Drone FPV Cockpit HUD Overlay */}
      {activeCameraView === 'drone' && (
        <div className="absolute inset-0 pointer-events-none z-15 flex flex-col justify-between p-4 sm:p-6 bg-slate-950/20">
          {/* Top Flight Tape */}
          <div className="flex items-center justify-between text-xs font-mono font-bold text-emerald-400 bg-slate-950/80 backdrop-blur-xs p-2.5 rounded-xl border border-emerald-500/40 pointer-events-auto shadow-xl">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 text-white">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                REC [4K 60FPS]
              </span>
              <span>ALT: {droneTelemetry.altitude.toFixed(1)}m</span>
              <span>SPD: {droneTelemetry.speed.toFixed(1)} km/h</span>
              <span>HDG: {droneTelemetry.heading}°</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sky-300 hidden sm:inline">TARGET: {droneTelemetry.waypoint}</span>
              <span className="text-amber-300">LIVE NDVI: {droneTelemetry.ndvi.toFixed(2)}</span>
              <span className="text-emerald-300">BAT: {droneTelemetry.battery}%</span>
            </div>
          </div>

          {/* Center Drone Crosshair Reticle */}
          <div className="self-center flex flex-col items-center justify-center">
            <div className="w-20 h-20 sm:w-28 sm:h-28 border-2 border-emerald-400/50 rounded-full flex items-center justify-center relative">
              <div className="w-1 h-3.5 bg-emerald-400/80 absolute top-0" />
              <div className="w-1 h-3.5 bg-emerald-400/80 absolute bottom-0" />
              <div className="h-1 w-3.5 bg-emerald-400/80 absolute left-0" />
              <div className="h-1 w-3.5 bg-emerald-400/80 absolute right-0" />
              <div className="w-2 h-2 rounded-full bg-emerald-400" />
            </div>
            <span className="text-[10px] font-mono font-bold text-emerald-300 mt-2 bg-slate-950/80 px-2 py-0.5 rounded border border-emerald-500/30">
              LIDAR CANOPY SCANNER: LOCKED
            </span>
          </div>

          {/* Bottom Drone Control Overlay */}
          <div className="flex items-center justify-between pointer-events-auto">
            <button
              onClick={() => handleResetCamera('isometric')}
              className="px-3 py-1.5 bg-slate-900/90 hover:bg-slate-800 text-white font-bold text-xs rounded-xl border border-slate-700 shadow-xl flex items-center gap-1.5 transition"
            >
              <Eye size={14} />
              <span>{lang === 'hi' ? '3D दृश्य पर लौटें' : 'Exit Drone FPV'}</span>
            </button>
            <div className="text-[11px] font-mono text-emerald-400 bg-slate-950/80 px-3 py-1 rounded-lg border border-emerald-500/30 hidden sm:block">
              UAV MISSION: AUTONOMOUS MULTISPECTRAL SURVEY (Uttarakhand Sector 4)
            </div>
          </div>
        </div>
      )}

      {/* Predicted Yield Heatmap Floating Overlay Legend */}
      {activeLayer === 'yield' && (
        <div className="absolute top-16 left-4 z-20 flex flex-col gap-1.5 bg-white/95 p-3 rounded-2xl shadow-xl border border-emerald-300 text-xs text-slate-800 animate-fadeIn backdrop-blur-xs max-w-[290px]">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-xs text-emerald-900 flex items-center gap-1.5">
              <TrendingUp size={14} className="text-emerald-600" />
              {lang === 'hi' ? 'अनुमानित उपज हीटमैप' : 'Predicted Yield Heatmap'}
            </span>
            <span className="text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-200">
              Avg 92%
            </span>
          </div>
          <p className="text-[10px] text-slate-500 leading-snug">
            {lang === 'hi' 
              ? 'प्रत्येक प्लॉट के सेंसर डेटा व एग्रोनोमिक मॉडलों से व्युत्पन्न ग्रेडिएंट ओवरले:'
              : 'Gradient overlay derived from plot telemetry & phenology models:'}
          </p>
          {/* Gradient Color Bar */}
          <div className="space-y-1 pt-0.5">
            <div className="h-2.5 w-full rounded-full bg-gradient-to-r from-orange-500 via-amber-400 via-green-500 to-emerald-500 shadow-inner" />
            <div className="flex justify-between text-[10px] font-mono text-slate-500 font-semibold">
              <span>85% (Risk)</span>
              <span>90% (Nominal)</span>
              <span>95%+ (Peak)</span>
            </div>
          </div>
          {/* Real Plot Telemetry Values from plots collection */}
          <div className="grid grid-cols-2 gap-1.5 text-[11px] pt-1.5 border-t border-slate-100">
            {plots.map((p) => (
              <div 
                key={p.id}
                onClick={() => onSelectPlot(p.id)}
                className={`flex items-center justify-between p-1.5 rounded-lg cursor-pointer transition border ${
                  selectedPlotId === p.id 
                    ? 'bg-emerald-100/80 border-emerald-400 font-bold' 
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-1 truncate">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
                  <span className="text-slate-800 text-[10px] truncate">{p.name} ({p.crop})</span>
                </div>
                <span className={`font-mono text-[10px] font-bold ${
                  p.predictedYield >= 94 ? 'text-emerald-700' : p.predictedYield >= 91 ? 'text-green-700' : 'text-amber-700'
                }`}>
                  {p.predictedYield}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Geological Soil Strata Depth Legend (Right Flank Pill) */}
      <div className="absolute top-16 right-4 z-20 hidden md:flex flex-col gap-1 bg-white/95 p-2 rounded-2xl shadow-md border border-slate-200 text-[10px] text-slate-700 font-mono">
        <span className="font-bold text-[11px] text-slate-900 mb-0.5 flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-amber-700" />
          Soil Strata Profile:
        </span>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-2 bg-[#382516] rounded-xs" />
          <span>Topsoil (0 - 30cm)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-2 bg-[#734e2e] rounded-xs" />
          <span>Subsoil Loam (30 - 80cm)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-2 bg-[#334155] rounded-xs" />
          <span>Bedrock Stratum (&gt;80cm)</span>
        </div>
      </div>

      {/* ================= UNIFIED ERGONOMIC FLOATING CONTROL DOCK ================= */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 w-[96%] max-w-[780px]">
        <div className="bg-white/95 rounded-2xl shadow-xl border border-slate-200/90 p-3 transition-all backdrop-blur-none">
          
          {/* Top Bar: 4-Tab Switcher & Status */}
          <div className="flex items-center justify-between gap-1.5 overflow-x-auto">
            <div className="flex items-center gap-1.5 shrink-0">
              
              {/* Tab 1: Sun & Shadows */}
              <button
                onClick={() => {
                  setActiveDockTab('sun');
                  setIsDockCollapsed(false);
                }}
                className={`px-2.5 py-1.5 text-xs font-bold rounded-xl flex items-center gap-1.5 transition ${
                  activeDockTab === 'sun' && !isDockCollapsed
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Sun size={14} className={activeDockTab === 'sun' ? 'animate-spin-slow' : ''} />
                <span>{lang === 'hi' ? 'सूर्य स्थिति व छाया' : 'Sun & Shadows'}</span>
                <span className="font-mono text-[10px] bg-black/15 px-1.5 py-0.2 rounded">
                  {formatHour(timeOfDay)}
                </span>
              </button>

              {/* Tab 2: 4D Season Growth Replay */}
              <button
                onClick={() => {
                  setActiveDockTab('season');
                  setIsDockCollapsed(false);
                }}
                className={`px-2.5 py-1.5 text-xs font-bold rounded-xl flex items-center gap-1.5 transition ${
                  activeDockTab === 'season' && !isDockCollapsed
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Clock size={14} />
                <span>{lang === 'hi' ? '4D फसल काल (Season)' : 'Season 4D Replay'}</span>
                <span className="font-mono text-[10px] bg-black/15 px-1.5 py-0.2 rounded">
                  Day {seasonDay}
                </span>
              </button>

              {/* Tab 3: Twin Layers */}
              <button
                onClick={() => {
                  setActiveDockTab('layers');
                  setIsDockCollapsed(false);
                }}
                className={`px-2.5 py-1.5 text-xs font-bold rounded-xl flex items-center gap-1.5 transition ${
                  activeDockTab === 'layers' && !isDockCollapsed
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Layers size={14} />
                <span>{lang === 'hi' ? 'ट्विन परतें' : 'Twin Layers'}</span>
              </button>

              {/* Tab 4: 3D IoT Probes */}
              <button
                onClick={() => {
                  setActiveDockTab('sensors');
                  setIsDockCollapsed(false);
                }}
                className={`px-2.5 py-1.5 text-xs font-bold rounded-xl flex items-center gap-1.5 transition ${
                  activeDockTab === 'sensors' && !isDockCollapsed
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Radio size={14} />
                <span>{lang === 'hi' ? '3D सेंसर प्रोब' : 'IoT Probes (3D)'}</span>
              </button>

              {/* Tab 5: Drone Autonomous Survey */}
              <button
                onClick={() => {
                  setActiveDockTab('drone');
                  setIsDockCollapsed(false);
                }}
                className={`px-2.5 py-1.5 text-xs font-bold rounded-xl flex items-center gap-1.5 transition ${
                  activeDockTab === 'drone' && !isDockCollapsed
                    ? 'bg-purple-700 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Video size={14} />
                <span>{lang === 'hi' ? 'ड्रोन गश्त' : 'Drone Patrol'}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] font-mono font-semibold text-slate-500 hidden sm:inline-block">
                PAR: {calculatedPar} µmol
              </span>
              <button
                onClick={() => setIsDockCollapsed(!isDockCollapsed)}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-500 transition text-xs font-semibold flex items-center gap-0.5"
                title={isDockCollapsed ? 'Show Controls' : 'Hide Controls'}
              >
                {isDockCollapsed ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
            </div>
          </div>

          {/* Expanded Dock Body */}
          {!isDockCollapsed && (
            <div className="pt-2.5 mt-2 border-t border-slate-100">
              
              {/* TAB 1: Daylight Sun Position & Real-Time Shadow Simulation */}
              {activeDockTab === 'sun' && (
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setIsPlayingCycle(!isPlayingCycle)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 ${
                        isPlayingCycle
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                      title={isPlayingCycle ? 'Pause Solar Timelapse' : 'Play Solar Cycle Timelapse'}
                    >
                      {isPlayingCycle ? <Pause size={13} /> : <Play size={13} />}
                      <span>{isPlayingCycle ? 'Pause' : 'Time-lapse'}</span>
                    </button>

                    <div className="flex-1 flex flex-col justify-center">
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 mb-1">
                        <span>06:00 AM (Dawn)</span>
                        <span className="text-amber-800 font-extrabold font-mono text-xs">{formatHour(timeOfDay)}</span>
                        <span>06:30 PM (Dusk)</span>
                      </div>
                      <input
                        type="range"
                        min="6.0"
                        max="18.5"
                        step="0.1"
                        value={timeOfDay}
                        onChange={(e) => {
                          setIsPlayingCycle(false);
                          const val = parseFloat(e.target.value);
                          setTimeOfDay(val);
                          timeOfDayRef.current = val;
                        }}
                        className="w-full accent-amber-500 h-2 bg-gradient-to-r from-amber-300 via-sky-300 to-orange-400 rounded-lg cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Preset Time Buttons */}
                  <div className="flex items-center justify-between gap-1 overflow-x-auto text-[10px] font-bold text-slate-600 pt-0.5">
                    <button
                      onClick={() => setSunTime(6.5)}
                      className={`px-2 py-0.5 rounded-md transition ${
                        Math.abs(timeOfDay - 6.5) < 0.4 ? 'bg-amber-500 text-white' : 'hover:bg-slate-100'
                      }`}
                    >
                      06:30 AM
                    </button>
                    <button
                      onClick={() => setSunTime(9.5)}
                      className={`px-2 py-0.5 rounded-md transition ${
                        Math.abs(timeOfDay - 9.5) < 0.4 ? 'bg-amber-500 text-white' : 'hover:bg-slate-100'
                      }`}
                    >
                      09:30 AM
                    </button>
                    <button
                      onClick={() => setSunTime(12.5)}
                      className={`px-2 py-0.5 rounded-md transition ${
                        Math.abs(timeOfDay - 12.5) < 0.4 ? 'bg-amber-500 text-white' : 'hover:bg-slate-100'
                      }`}
                    >
                      12:30 PM (Zenith)
                    </button>
                    <button
                      onClick={() => setSunTime(15.5)}
                      className={`px-2 py-0.5 rounded-md transition ${
                        Math.abs(timeOfDay - 15.5) < 0.4 ? 'bg-amber-500 text-white' : 'hover:bg-slate-100'
                      }`}
                    >
                      03:30 PM
                    </button>
                    <button
                      onClick={() => setSunTime(18.0)}
                      className={`px-2 py-0.5 rounded-md transition ${
                        Math.abs(timeOfDay - 18.0) < 0.4 ? 'bg-amber-500 text-white' : 'hover:bg-slate-100'
                      }`}
                    >
                      06:00 PM (Sunset)
                    </button>
                  </div>

                  {/* Agronomic Shadow Callout */}
                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/80 text-[11px] flex items-start gap-2">
                    <Sparkles size={14} className="text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="font-bold text-slate-900">{shadowInsight.title}</span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${shadowInsight.badgeColor}`}>
                          {shadowInsight.badge}
                        </span>
                      </div>
                      <p className="text-slate-600 leading-tight">{shadowInsight.description}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: 4D Temporal Season Growth Replay (Day 1 to Day 120) */}
              {activeDockTab === 'season' && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setIsPlayingSeason(!isPlayingSeason)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 ${
                        isPlayingSeason
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                      title={isPlayingSeason ? 'Pause Season Timelapse' : 'Play Season Growth Timelapse'}
                    >
                      {isPlayingSeason ? <Pause size={13} /> : <Play size={13} />}
                      <span>{isPlayingSeason ? 'Pause' : 'Season Play'}</span>
                    </button>

                    <div className="flex-1 flex flex-col justify-center">
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 mb-1">
                        <span>Day 1 (Transplant)</span>
                        <span className="text-emerald-700 font-extrabold font-mono text-xs">
                          Day {seasonDay} of 120
                        </span>
                        <span>Day 120 (Harvest)</span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="120"
                        step="1"
                        value={seasonDay}
                        onChange={(e) => {
                          setIsPlayingSeason(false);
                          const val = parseInt(e.target.value, 10);
                          setSeasonDay(val);
                          seasonDayRef.current = val;
                        }}
                        className="w-full accent-emerald-600 h-2 bg-gradient-to-r from-emerald-200 via-green-400 to-amber-300 rounded-lg cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Season Preset Buttons */}
                  <div className="flex items-center justify-between gap-1 overflow-x-auto text-[10px] font-bold text-slate-600 pt-0.5">
                    <button
                      onClick={() => setSeason(10)}
                      className={`px-2 py-0.5 rounded-md transition ${
                        seasonDay === 10 ? 'bg-emerald-600 text-white' : 'hover:bg-slate-100'
                      }`}
                    >
                      Day 10 (Seedling)
                    </button>
                    <button
                      onClick={() => setSeason(38)}
                      className={`px-2 py-0.5 rounded-md transition ${
                        seasonDay === 38 ? 'bg-emerald-600 text-white' : 'hover:bg-slate-100'
                      }`}
                    >
                      Day 38 (Current Tillering)
                    </button>
                    <button
                      onClick={() => setSeason(65)}
                      className={`px-2 py-0.5 rounded-md transition ${
                        seasonDay === 65 ? 'bg-emerald-600 text-white' : 'hover:bg-slate-100'
                      }`}
                    >
                      Day 65 (Panicle / Flowering)
                    </button>
                    <button
                      onClick={() => setSeason(95)}
                      className={`px-2 py-0.5 rounded-md transition ${
                        seasonDay === 95 ? 'bg-emerald-600 text-white' : 'hover:bg-slate-100'
                      }`}
                    >
                      Day 95 (Dough / Ripening)
                    </button>
                    <button
                      onClick={() => setSeason(115)}
                      className={`px-2 py-0.5 rounded-md transition ${
                        seasonDay === 115 ? 'bg-emerald-600 text-white' : 'hover:bg-slate-100'
                      }`}
                    >
                      Day 115 (Harvest Ready)
                    </button>
                  </div>

                  {/* Phenological Stage & Agronomic Growth Metrics */}
                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/80 text-[11px] grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Growth Stage:</span>
                      <span className="font-bold text-slate-900 leading-tight block truncate">
                        {seasonMetrics.stageName}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">GDD (Heat Units):</span>
                      <span className="font-mono font-bold text-slate-900">
                        {seasonMetrics.gdd} °C-days
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Crop Factor (Kc):</span>
                      <span className="font-mono font-bold text-sky-700">
                        Kc = {seasonMetrics.kc}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Biomass Accumulation:</span>
                      <span className="font-mono font-bold text-emerald-700">
                        {seasonMetrics.biomassTha} t/ha
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: Multi-Spectral & Physical Twin Layers */}
              {activeDockTab === 'layers' && (
                <div className="flex items-center gap-1.5 overflow-x-auto py-1">
                  <button
                    onClick={() => onChangeLayer('natural')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-xl flex items-center gap-1.5 transition shrink-0 ${
                      activeLayer === 'natural'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Trees size={13} />
                    <span>{lang === 'hi' ? 'वास्तविक भूमि (Real Replica)' : 'Real Replica'}</span>
                  </button>

                  <button
                    onClick={() => onChangeLayer('moisture')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-xl flex items-center gap-1.5 transition shrink-0 ${
                      activeLayer === 'moisture'
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Droplets size={13} />
                    <span>{lang === 'hi' ? 'नमी हीटमैप' : 'Moisture Heatmap'}</span>
                  </button>

                  <button
                    onClick={() => onChangeLayer('ndvi')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-xl flex items-center gap-1.5 transition shrink-0 ${
                      activeLayer === 'ndvi'
                        ? 'bg-green-700 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Activity size={13} />
                    <span>{lang === 'hi' ? 'वनस्पति स्वास्थ्य (NDVI)' : 'NDVI Crop Health'}</span>
                  </button>

                  <button
                    onClick={() => onChangeLayer('pest')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-xl flex items-center gap-1.5 transition shrink-0 ${
                      activeLayer === 'pest'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Bug size={13} />
                    <span>{lang === 'hi' ? 'कीट प्रकोप' : 'Pest Risk'}</span>
                  </button>

                  {/* 5th Breakthrough Layer: Thermal Water Stress */}
                  <button
                    onClick={() => onChangeLayer('thermal')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-xl flex items-center gap-1.5 transition shrink-0 ${
                      activeLayer === 'thermal'
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                    title="Canopy Thermal Infrared Stress (Tc - Ta)"
                  >
                    <Thermometer size={13} />
                    <span>{lang === 'hi' ? 'थर्मल जल तनाव (Thermal Stress)' : 'Thermal Water Stress'}</span>
                  </button>

                  {/* Predicted Yield Heatmap Layer (Visualizing data from plots collection) */}
                  <button
                    onClick={() => onChangeLayer('yield')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-xl flex items-center gap-1.5 transition shrink-0 ${
                      activeLayer === 'yield'
                        ? 'bg-emerald-600 text-white shadow-xs ring-2 ring-emerald-300'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                    }`}
                    title="Predicted Yield Heatmap (Visualizing Plot Telemetry & Projected Yields)"
                  >
                    <TrendingUp size={13} />
                    <span>{lang === 'hi' ? 'अनुमानित उपज हीटमैप' : 'Predicted Yield Heatmap'}</span>
                  </button>
                </div>
              )}

              {/* TAB 4: Physical 3D IoT Sensor Probes */}
              {activeDockTab === 'sensors' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span className="font-bold flex items-center gap-1.5">
                      <Radio size={14} className="text-purple-600" />
                      Physical LoRaWAN Beacons (Click beacon on 3D map or select below):
                    </span>
                    <span className="text-[11px] font-mono text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full">
                      PDR: 99.4% • 165ms
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {initialIoTBeacons.map((b) => {
                      const isSelected = selectedSensor?.id === b.id;
                      return (
                        <button
                          key={b.id}
                          onClick={() => setSelectedSensor(b)}
                          className={`p-2 rounded-xl text-left border transition text-xs ${
                            isSelected
                              ? 'bg-purple-50 border-purple-400 text-purple-900 shadow-xs'
                              : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-mono font-bold text-[11px]">{b.id}</span>
                            <span className="text-[10px] text-emerald-600 font-bold">{b.batteryPct}%</span>
                          </div>
                          <span className="font-semibold block truncate text-[11px]">{b.name}</span>
                          <span className="text-[10px] text-slate-500 font-mono block mt-0.5">{b.rssi} dBm</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 5: Autonomous Multi-Spectral Drone Patrol */}
              {activeDockTab === 'drone' && (
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Video size={14} className="text-purple-600" />
                        Autonomous Multi-Spectral Drone Patrol (UAV)
                      </span>
                      <span className="text-[10px] font-mono font-bold bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full border border-purple-200">
                        {isDroneFlying ? 'PATROLLING' : 'HOLDING POSITION'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          const next = !isDroneFlying;
                          setIsDroneFlying(next);
                          isDroneFlyingRef.current = next;
                        }}
                        className={`px-2.5 py-1 rounded-lg font-bold text-xs flex items-center gap-1 transition ${
                          isDroneFlying
                            ? 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                            : 'bg-purple-600 hover:bg-purple-500 text-white'
                        }`}
                      >
                        {isDroneFlying ? <Pause size={12} /> : <Play size={12} />}
                        <span>{isDroneFlying ? 'Pause Flight' : 'Resume Flight'}</span>
                      </button>

                      <button
                        onClick={() => handleResetCamera(activeCameraView === 'drone' ? 'isometric' : 'drone')}
                        className={`px-2.5 py-1 rounded-lg font-bold text-xs flex items-center gap-1 transition ${
                          activeCameraView === 'drone'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-300'
                        }`}
                      >
                        <Eye size={12} />
                        <span>{activeCameraView === 'drone' ? 'Exit FPV' : 'Open FPV Cockpit'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 text-[11px]">
                    <div>
                      <span className="text-slate-500 block text-[10px]">Altitude (AGL):</span>
                      <span className="font-mono font-bold text-slate-900">{droneTelemetry.altitude.toFixed(1)} meters</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Ground Speed:</span>
                      <span className="font-mono font-bold text-slate-900">{droneTelemetry.speed.toFixed(1)} km/h</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Current Target:</span>
                      <span className="font-bold text-purple-800 truncate block">{droneTelemetry.waypoint}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Canopy Multi-Spectral:</span>
                      <span className="font-mono font-bold text-emerald-700">NDVI {droneTelemetry.ndvi.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}

        </div>
      </div>
    </div>
  );
};
