import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GreenhouseZone } from '../types/greenhouse';
import { 
  Compass, 
  Eye, 
  Sun, 
  Moon,
  Droplets, 
  Thermometer, 
  Radio, 
  Wind,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Play,
  RotateCcw,
  Sliders,
  CheckCircle2,
  Clock,
  Zap,
  Layers,
  ArrowRight
} from 'lucide-react';

export type GreenhouseOverlayMode = 'natural' | 'thermal' | 'humidity' | 'moisture' | 'sensors' | 'irrigation';
export type GreenhouseRoofMode = 'translucent' | 'cutaway' | 'solid' | 'frame';

interface ThreeGreenhouseProps {
  zones: GreenhouseZone[];
  selectedZoneId: string;
  onSelectZone: (zoneId: string) => void;
  overlayMode: GreenhouseOverlayMode;
  onChangeOverlayMode: (mode: GreenhouseOverlayMode) => void;
  roofMode: GreenhouseRoofMode;
  onChangeRoofMode: (mode: GreenhouseRoofMode) => void;
  onTriggerActuator?: (zoneId: string, actuator: 'irrigation' | 'fan' | 'vent') => void;
}

export const ThreeGreenhouse: React.FC<ThreeGreenhouseProps> = ({
  zones,
  selectedZoneId,
  onSelectZone,
  overlayMode,
  onChangeOverlayMode,
  roofMode,
  onChangeRoofMode,
  onTriggerActuator,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [hoveredZoneId, setHoveredZoneId] = useState<string | null>(null);
  const [isControlsCollapsed, setIsControlsCollapsed] = useState<boolean>(false);
  const [cameraView, setCameraView] = useState<'overview' | 'gate' | 'inside' | 'tower' | 'nursery' | 'top'>('overview');
  const [timeOfDay, setTimeOfDay] = useState<number>(11.5); // 11:30 AM default
  const [isTimeLapsePlaying, setIsTimeLapsePlaying] = useState<boolean>(false);

  // References for smooth animation & state synchronization
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const targetCameraPosRef = useRef<THREE.Vector3>(new THREE.Vector3(-6, 30, -50));
  const targetLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(2, 2.5, 2));
  const isTransitioningRef = useRef<boolean>(false);

  // Dynamic mesh registries
  const bayRoofsRef = useRef<Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]>>(new Map());
  const bayFloorsRef = useRef<Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.Material>>>(new Map());
  const interactiveHitboxesRef = useRef<Map<string, THREE.Object3D>>(new Map());
  const sensorBeaconsRef = useRef<Map<string, THREE.Group>>(new Map());
  const fanBladesRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const mistSystemsRef = useRef<Map<string, THREE.Points>>(new Map());
  const waterFlowPipesRef = useRef<THREE.Mesh[]>([]);

  // Camera transition helper
  const setSmoothCamera = useCallback((pos: THREE.Vector3, lookAt: THREE.Vector3, viewName?: typeof cameraView) => {
    targetCameraPosRef.current.copy(pos);
    targetLookAtRef.current.copy(lookAt);
    isTransitioningRef.current = true;
    if (viewName) setCameraView(viewName);
  }, []);

  // Coordinate mapping for each bay and feature in the complex (matching user reference image)
  const getBayCenterPosition = useCallback((id: string): { x: number; z: number } => {
    switch (id) {
      case 'bay-1': return { x: -8, z: -14 }; // Back Left Quonset Tunnel
      case 'bay-2': return { x: -8, z: 2 };   // Front Left Quonset Tunnel
      case 'bay-3': return { x: 8, z: -16 };  // Back Right Quonset Tunnel
      case 'bay-4': return { x: 8, z: 0 };    // Center Right Quonset Tunnel
      case 'bay-5': return { x: 8, z: 16 };   // Front Right Quonset Tunnel
      case 'nursery': return { x: 22, z: 8 }; // Open Gable Nursery Shed
      case 'water-tower': return { x: -6, z: -6 }; // Elevated Water Tower & Manifold
      default: return { x: 0, z: 0 };
    }
  }, []);

  // Handle camera presets
  const handleCameraPreset = (preset: typeof cameraView) => {
    if (preset === 'overview') {
      setSmoothCamera(new THREE.Vector3(-6, 30, -50), new THREE.Vector3(2, 2.5, 2), 'overview');
    } else if (preset === 'gate') {
      setSmoothCamera(new THREE.Vector3(-20, 5, -38), new THREE.Vector3(-14, 3, -14), 'gate');
    } else if (preset === 'inside') {
      const selected = zones.find(z => z.id === selectedZoneId) || zones[0];
      const bayPos = getBayCenterPosition(selected.id);
      setSmoothCamera(
        new THREE.Vector3(bayPos.x, 1.7, bayPos.z + 6.0),
        new THREE.Vector3(bayPos.x, 1.7, bayPos.z - 6.0),
        'inside'
      );
    } else if (preset === 'tower') {
      setSmoothCamera(new THREE.Vector3(-6, 17, -18), new THREE.Vector3(-6, 9, -6), 'tower');
    } else if (preset === 'nursery') {
      setSmoothCamera(new THREE.Vector3(22, 10, -6), new THREE.Vector3(22, 3, 8), 'nursery');
    } else if (preset === 'top') {
      setSmoothCamera(new THREE.Vector3(0, 62, 0.1), new THREE.Vector3(0, 0, 0), 'top');
    }
  };

  // Sync camera when user changes selected zone while in "inside" camera mode
  useEffect(() => {
    if (cameraView === 'inside') {
      const bayPos = getBayCenterPosition(selectedZoneId);
      setSmoothCamera(
        new THREE.Vector3(bayPos.x, 1.7, bayPos.z + 6.0),
        new THREE.Vector3(bayPos.x, 1.7, bayPos.z - 6.0),
        'inside'
      );
    }
  }, [selectedZoneId, cameraView, getBayCenterPosition, setSmoothCamera]);

  // Main Three.js Scene Initialization
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 560;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xbfe0f7); // Crisp daylight azure sky
    scene.fog = new THREE.FogExp2(0xcfe6f8, 0.0075);
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.5, 300);
    camera.position.set(-6, 30, -50);
    cameraRef.current = camera;

    // WebGL Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    container.replaceChildren(renderer.domElement);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 4;
    controls.maxDistance = 140;
    controls.target.set(2, 2.5, 2);
    controlsRef.current = controls;

    // Studio Environment reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x94a3b8, 0.75);
    hemiLight.position.set(0, 50, 0);
    scene.add(hemiLight);
    hemiLightRef.current = hemiLight;

    const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.85);
    sunLight.position.set(35, 45, 25);
    sunLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      sunLight.shadow.mapSize.width = 2048;
      sunLight.shadow.mapSize.height = 2048;
      sunLight.shadow.camera.near = 10;
      sunLight.shadow.camera.far = 135;
      const d = 42;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0004;
    }
    scene.add(sunLight);
    sunLightRef.current = sunLight;

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.45);
    fillLight.position.set(-30, 20, -30);
    scene.add(fillLight);

    // Master Complex Group
    const complexGroup = new THREE.Group();
    scene.add(complexGroup);

    // =========================================================================
    // PROCEDURAL TEXTURES (Fluted Polycarbonate, Grass, Brick, Asphalt)
    // =========================================================================
    // 1. Procedural Fluted Polycarbonate Roof Texture
    const polycarbCanvas = document.createElement('canvas');
    polycarbCanvas.width = 512;
    polycarbCanvas.height = 512;
    const pctx = polycarbCanvas.getContext('2d')!;
    pctx.fillStyle = '#ffffff';
    pctx.fillRect(0, 0, 512, 512);
    // Vertical extruded ribs / fluting
    for (let x = 0; x < 512; x += 16) {
      pctx.fillStyle = 'rgba(235, 245, 255, 0.65)';
      pctx.fillRect(x, 0, 8, 512);
      pctx.fillStyle = 'rgba(210, 230, 250, 0.85)';
      pctx.fillRect(x + 7, 0, 2, 512);
    }
    const polycarbTex = new THREE.CanvasTexture(polycarbCanvas);
    polycarbTex.wrapS = THREE.RepeatWrapping;
    polycarbTex.wrapT = THREE.RepeatWrapping;
    polycarbTex.repeat.set(16, 2);
    polycarbTex.colorSpace = THREE.SRGBColorSpace;

    // 2. Procedural Asphalt Roadway Texture with Crushed Aggregate
    const roadCanvas = document.createElement('canvas');
    roadCanvas.width = 512;
    roadCanvas.height = 512;
    const rctx = roadCanvas.getContext('2d')!;
    rctx.fillStyle = '#474d54';
    rctx.fillRect(0, 0, 512, 512);
    // Micro speckles for realistic asphalt
    for (let i = 0; i < 4000; i++) {
      const rx = Math.random() * 512;
      const ry = Math.random() * 512;
      const val = 70 + Math.random() * 40;
      rctx.fillStyle = `rgb(${val},${val},${val})`;
      rctx.fillRect(rx, ry, 1.5, 1.5);
    }
    const roadTex = new THREE.CanvasTexture(roadCanvas);
    roadTex.wrapS = THREE.RepeatWrapping;
    roadTex.wrapT = THREE.RepeatWrapping;
    roadTex.repeat.set(6, 6);
    roadTex.colorSpace = THREE.SRGBColorSpace;

    // =========================================================================
    // PBR MATERIALS DEFINITIONS
    // =========================================================================
    const grassMat = new THREE.MeshStandardMaterial({
      color: 0x5d9236,
      roughness: 0.88,
      metalness: 0.04,
    });

    const pathMat = new THREE.MeshStandardMaterial({
      map: roadTex,
      roughness: 0.75,
      metalness: 0.12,
    });

    const curbMat = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      roughness: 0.78,
    });

    const concreteWallMat = new THREE.MeshStandardMaterial({
      color: 0xa4c6db, // Light sky-blue plastered base
      roughness: 0.65,
    });

    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0xd95d39, // Terracotta brick
      roughness: 0.6,
    });

    const wireFenceMat = new THREE.MeshStandardMaterial({
      color: 0x27272a,
      roughness: 0.5,
      wireframe: true,
    });

    const steelTrussMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.82,
      roughness: 0.28,
    });

    const glassTranslucentMat = new THREE.MeshPhysicalMaterial({
      map: polycarbTex,
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.58,
      roughness: 0.16,
      metalness: 0.1,
      transmission: isSoftwareGl ? 0 : 0.86,
      ior: 1.48,
      depthWrite: false,
    });

    const glassSolidMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      roughness: 0.4,
      metalness: 0.2,
      transparent: false,
    });

    const glassCutawayMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.1,
      roughness: 0.1,
      wireframe: true,
      depthWrite: false,
    });

    // =========================================================================
    // 1. COMPOUND FOUNDATION & MANICURED GROUNDS
    // =========================================================================
    const groundGeo = new THREE.PlaneGeometry(88, 76);
    const groundMesh = new THREE.Mesh(groundGeo, grassMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = !isSoftwareGl;
    complexGroup.add(groundMesh);

    // 3D Architectural Base Plinth Slab
    const slabGeo = new THREE.BoxGeometry(88.4, 1.2, 76.4);
    const slabMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 });
    const slabMesh = new THREE.Mesh(slabGeo, slabMat);
    slabMesh.position.y = -0.6;
    complexGroup.add(slabMesh);

    // =========================================================================
    // 2. CIRCULATION PATHWAYS & ROAD NETWORK (Matching image)
    // =========================================================================
    const pathsGroup = new THREE.Group();
    // Central North-South arterial roadway
    const mainRoadGeo = new THREE.PlaneGeometry(5.6, 64);
    const mainRoad = new THREE.Mesh(mainRoadGeo, pathMat);
    mainRoad.rotation.x = -Math.PI / 2;
    mainRoad.position.set(0, 0.02, 0);
    mainRoad.receiveShadow = !isSoftwareGl;
    pathsGroup.add(mainRoad);

    // West cross street leading to Bay 1, Bay 2, Service Hub & Water Tower
    const westCrossGeo = new THREE.PlaneGeometry(28, 4.6);
    const westCross = new THREE.Mesh(westCrossGeo, pathMat);
    westCross.rotation.x = -Math.PI / 2;
    westCross.position.set(-14, 0.02, -6);
    pathsGroup.add(westCross);

    // East cross street leading to Bay 3, Bay 4, Bay 5, and Nursery Shed
    const eastCrossGeo = new THREE.PlaneGeometry(33, 4.6);
    const eastCross = new THREE.Mesh(eastCrossGeo, pathMat);
    eastCross.rotation.x = -Math.PI / 2;
    eastCross.position.set(16.5, 0.02, 0);
    pathsGroup.add(eastCross);

    // Front Entrance Access Road connecting from South Gate
    const gateRoadGeo = new THREE.PlaneGeometry(5.6, 16);
    const gateRoad = new THREE.Mesh(gateRoadGeo, pathMat);
    gateRoad.rotation.x = -Math.PI / 2;
    gateRoad.position.set(-20, 0.02, -26);
    pathsGroup.add(gateRoad);

    complexGroup.add(pathsGroup);

    // =========================================================================
    // 3. PERIMETER BOUNDARY WALL & ENTRANCE GATES
    // =========================================================================
    const perimeterGroup = new THREE.Group();
    const halfW = 42;
    const halfH = 36.5;

    function buildFenceWall(x1: number, z1: number, x2: number, z2: number, leaveGate = false) {
      const length = Math.hypot(x2 - x1, z2 - z1);
      const angle = Math.atan2(z2 - z1, x2 - x1);
      const segmentGroup = new THREE.Group();
      segmentGroup.position.set(x1, 0, z1);
      segmentGroup.rotation.y = -angle;

      const numPillars = Math.max(3, Math.floor(length / 6));
      for (let i = 0; i <= numPillars; i++) {
        const px = (i / numPillars) * length;
        if (leaveGate && px > 12 && px < 24) continue; // Entrance gateway opening

        // Terracotta Brick Pillar
        const pillarGeo = new THREE.BoxGeometry(0.85, 2.5, 0.85);
        const pillar = new THREE.Mesh(pillarGeo, pillarMat);
        pillar.position.set(px, 1.25, 0);
        pillar.castShadow = !isSoftwareGl;
        segmentGroup.add(pillar);

        // White Stone Pyramid Cap
        const capGeo = new THREE.ConeGeometry(0.65, 0.35, 4);
        const capMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 });
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.rotation.y = Math.PI / 4;
        cap.position.set(px, 2.68, 0);
        segmentGroup.add(cap);

        if (i < numPillars) {
          const nextPx = ((i + 1) / numPillars) * length;
          const spanLen = nextPx - px;
          if (leaveGate && px >= 12 && nextPx <= 24) continue;

          // Sky-Blue Plastered Concrete Knee Wall
          const kneeWallGeo = new THREE.BoxGeometry(spanLen - 0.7, 0.95, 0.4);
          const kneeWall = new THREE.Mesh(kneeWallGeo, concreteWallMat);
          kneeWall.position.set(px + spanLen / 2, 0.475, 0);
          kneeWall.castShadow = !isSoftwareGl;
          segmentGroup.add(kneeWall);

          // Dark Iron Metal Railing & Mesh Panel
          const wireGeo = new THREE.BoxGeometry(spanLen - 0.7, 1.25, 0.06);
          const wire = new THREE.Mesh(wireGeo, wireFenceMat);
          wire.position.set(px + spanLen / 2, 1.55, 0);
          segmentGroup.add(wire);
        }
      }
      perimeterGroup.add(segmentGroup);
    }

    buildFenceWall(-halfW, -halfH, halfW, -halfH, true); // South Gate Wall
    buildFenceWall(halfW, -halfH, halfW, halfH);         // East Wall
    buildFenceWall(halfW, halfH, -halfW, halfH);         // North Wall
    buildFenceWall(-halfW, halfH, -halfW, -halfH);       // West Wall
    complexGroup.add(perimeterGroup);

    // Entrance Gate Leaves (Open double iron gates)
    const gateGroup = new THREE.Group();
    gateGroup.position.set(-20, 0, -halfH);
    for (const side of [-1, 1]) {
      const leafGeo = new THREE.BoxGeometry(2.6, 2.2, 0.1);
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3, wireframe: true });
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set(side * 2.8, 1.1, side * 1.2);
      leaf.rotation.y = side * (Math.PI / 3); // Opened 60 degrees
      gateGroup.add(leaf);
    }
    complexGroup.add(gateGroup);

    // =========================================================================
    // 4. MAIN ENTRANCE BILLBOARD WITH OFFICIAL GREENHOUSE LOGO
    // =========================================================================
    const signGroup = new THREE.Group();
    signGroup.position.set(-20, 0, -32);

    const post1 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.6, 0.4), pillarMat);
    post1.position.set(-4.6, 2.3, 0);
    const post2 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.6, 0.4), pillarMat);
    post2.position.set(4.6, 2.3, 0);
    signGroup.add(post1, post2);

    const boardCanvas = document.createElement('canvas');
    boardCanvas.width = 1024;
    boardCanvas.height = 380;
    const ctx = boardCanvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 1024, 380);
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#588c1f';
    ctx.strokeRect(10, 10, 1004, 360);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1e3a12';
    ctx.font = 'bold 74px "Cinzel", "Playfair Display", serif';
    ctx.fillText('GREENHOUSE', 430, 145);
    ctx.fillStyle = '#588c1f';
    ctx.font = 'bold 44px "Cinzel", "Playfair Display", serif';
    ctx.fillText('HERB & AGRI CENTER', 430, 210);
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('WE GROW CROPS • IOT DIGITAL TWIN', 430, 275);

    const signTex = new THREE.CanvasTexture(boardCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;

    // Load actual logo image onto the billboard
    const logoImg = new Image();
    logoImg.src = '/assets/aistudio/greenhouse_logo_transparent.png';
    logoImg.onload = () => {
      ctx.drawImage(logoImg, 35, 30, 360, 290);
      signTex.needsUpdate = true;
    };

    const signBoardGeo = new THREE.BoxGeometry(10.2, 3.5, 0.3);
    const signBoardMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.3 });
    const signBoardMesh = new THREE.Mesh(signBoardGeo, signBoardMat);
    signBoardMesh.position.set(0, 3.65, 0);
    signBoardMesh.castShadow = !isSoftwareGl;
    signGroup.add(signBoardMesh);
    complexGroup.add(signGroup);

    // =========================================================================
    // 5. SERVICE BUILDING & CONTROL HUB
    // =========================================================================
    const hubGroup = new THREE.Group();
    hubGroup.position.set(-26, 0, -14);
    
    // Main Stucco Walls (Warm terracotta)
    const hubWallsGeo = new THREE.BoxGeometry(10.5, 5.2, 8.5);
    const hubWallsMat = new THREE.MeshStandardMaterial({ color: 0xdf8a48, roughness: 0.72 });
    const hubWalls = new THREE.Mesh(hubWallsGeo, hubWallsMat);
    hubWalls.position.y = 2.6;
    hubWalls.castShadow = !isSoftwareGl;
    hubWalls.receiveShadow = !isSoftwareGl;
    hubGroup.add(hubWalls);

    // Green Gable Standing-Seam Roof
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-5.7, 0);
    roofShape.lineTo(0, 2.7);
    roofShape.lineTo(5.7, 0);
    roofShape.closePath();
    const roofExtrude = new THREE.ExtrudeGeometry(roofShape, { depth: 9.5, bevelEnabled: false });
    const hubRoofMat = new THREE.MeshStandardMaterial({ color: 0x3d702d, roughness: 0.45, metalness: 0.2 });
    const hubRoof = new THREE.Mesh(roofExtrude, hubRoofMat);
    hubRoof.rotation.y = Math.PI / 2;
    hubRoof.position.set(-4.75, 5.2, -5.2);
    hubRoof.castShadow = !isSoftwareGl;
    hubGroup.add(hubRoof);

    // Rollup Garage Service Bay Door
    const garageDoorGeo = new THREE.BoxGeometry(4.8, 3.6, 0.1);
    const garageDoorMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
    const garageDoor = new THREE.Mesh(garageDoorGeo, garageDoorMat);
    garageDoor.position.set(2, 1.8, 4.3);
    hubGroup.add(garageDoor);

    // Personnel Door & Windows
    const pDoor = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.8, 0.1), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    pDoor.position.set(-2.8, 1.4, 4.3);
    hubGroup.add(pDoor);

    // Roof-Mounted Weather Station (Anemometer, solar sensor, LoRaWAN antenna)
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.2, 8), steelTrussMat);
    mast.position.set(0, 7.8, 0);
    hubGroup.add(mast);

    complexGroup.add(hubGroup);

    // =========================================================================
    // 6. CENTRAL ELEVATED WATER TOWER & IRRIGATION MANIFOLD
    // =========================================================================
    const towerGroup = new THREE.Group();
    towerGroup.position.set(-6, 0, -6);

    // 4 Galvanized Lattice Truss Legs
    const legGeo = new THREE.CylinderGeometry(0.2, 0.24, 11.5, 8);
    const legPositions: [number, number][] = [[-1.9, -1.9], [1.9, -1.9], [1.9, 1.9], [-1.9, 1.9]];
    legPositions.forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, steelTrussMat);
      leg.position.set(lx, 5.75, lz);
      leg.castShadow = !isSoftwareGl;
      towerGroup.add(leg);
    });

    // Horizontal & Diagonal Bracing Tiers
    for (let h = 2.8; h <= 10.5; h += 3.8) {
      const braceFrame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 4.2), steelTrussMat);
      braceFrame.position.y = h;
      towerGroup.add(braceFrame);
    }

    // Upper Service Platform with Safety Railing
    const platform = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.35, 4.8), steelTrussMat);
    platform.position.y = 11.6;
    platform.castShadow = !isSoftwareGl;
    towerGroup.add(platform);

    const railing = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.1, 4.8), new THREE.MeshStandardMaterial({ wireframe: true, color: 0x475569 }));
    railing.position.y = 12.2;
    towerGroup.add(railing);

    // Black 15,000L Polyethylene Water Tank
    const tankGeo = new THREE.CylinderGeometry(1.9, 1.9, 4.5, 24);
    const tankMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.32, metalness: 0.45 });
    const tankMesh = new THREE.Mesh(tankGeo, tankMat);
    tankMesh.position.y = 14.1;
    tankMesh.castShadow = !isSoftwareGl;
    towerGroup.add(tankMesh);

    // Tank Roof Cone
    const tankRoofGeo = new THREE.ConeGeometry(2.1, 0.8, 24);
    const tankRoof = new THREE.Mesh(tankRoofGeo, tankMat);
    tankRoof.position.y = 16.7;
    towerGroup.add(tankRoof);

    // Water Level Glass Sight Tube
    const sightTubeGeo = new THREE.CylinderGeometry(0.09, 0.09, 4.0, 8);
    const sightTubeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const sightTube = new THREE.Mesh(sightTubeGeo, sightTubeMat);
    sightTube.position.set(1.95, 14.1, 0);
    towerGroup.add(sightTube);

    // Vertical Access Ladder
    const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.65, 11.6, 0.1), steelTrussMat);
    ladder.position.set(0, 5.8, 2.15);
    towerGroup.add(ladder);

    // Ground-Level Booster Pump & Fertigation Manifold
    const pumpGeo = new THREE.BoxGeometry(1.4, 0.8, 1.1);
    const pumpMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.6, roughness: 0.3 });
    const pump = new THREE.Mesh(pumpGeo, pumpMat);
    pump.position.set(0, 0.4, 0);
    towerGroup.add(pump);

    // Water Tower Hitbox for raycasting
    const towerHitbox = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.6, 17, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    towerHitbox.position.y = 8.5;
    towerHitbox.userData = { zoneId: 'water-tower' };
    towerGroup.add(towerHitbox);
    interactiveHitboxesRef.current.set('water-tower', towerHitbox);

    complexGroup.add(towerGroup);

    // =========================================================================
    // 7. 3D WATER PLUMBING NETWORK (Feeder pipes running from tower to bays)
    // =========================================================================
    const plumbingGroup = new THREE.Group();
    const pipeColor = 0x0284c7;
    const pipeMat = new THREE.MeshStandardMaterial({
      color: pipeColor,
      metalness: 0.7,
      roughness: 0.25,
      transparent: true,
      opacity: 0.85,
    });

    // Vertical main downpipe from tank
    const mainDownpipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 11.5, 8), pipeMat);
    mainDownpipe.position.set(-6, 5.75, -6);
    plumbingGroup.add(mainDownpipe);

    // Horizontal feeder pipes branching to Bay 1, 2, 3, 4, 5
    const bayCoords = [
      { id: 'bay-1', x: -8, z: -14 },
      { id: 'bay-2', x: -8, z: 2 },
      { id: 'bay-3', x: 8, z: -16 },
      { id: 'bay-4', x: 8, z: 0 },
      { id: 'bay-5', x: 8, z: 16 },
    ];

    bayCoords.forEach((b) => {
      const len = Math.hypot(b.x - (-6), b.z - (-6));
      const angle = Math.atan2(b.z - (-6), b.x - (-6));
      const branchGeo = new THREE.CylinderGeometry(0.06, 0.06, len, 6);
      const branchPipe = new THREE.Mesh(branchGeo, pipeMat);
      branchPipe.rotation.z = Math.PI / 2;
      branchPipe.rotation.y = -angle;
      branchPipe.position.set((-6 + b.x) / 2, 0.12, (-6 + b.z) / 2);
      plumbingGroup.add(branchPipe);
      waterFlowPipesRef.current.push(branchPipe);
    });

    complexGroup.add(plumbingGroup);

    // =========================================================================
    // 8. OPEN-AIR NURSERY SHADEHOUSES & SUNKEN GERMINATION BEDS
    // =========================================================================
    // Nursery Shadehouse Structure (Front Right)
    const nurseryGroup = new THREE.Group();
    nurseryGroup.position.set(22, 0, 8);

    // 8 Support Columns
    for (let x = -6.5; x <= 6.5; x += 4.3) {
      for (let z = -5.5; z <= 5.5; z += 5.5) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.8, 8), steelTrussMat);
        post.position.set(x, 2.4, z);
        post.castShadow = !isSoftwareGl;
        nurseryGroup.add(post);
      }
    }

    // Double-sloped green gable roof
    const nurseryRoofShape = new THREE.Shape();
    nurseryRoofShape.moveTo(-7.2, 0);
    nurseryRoofShape.lineTo(0, 2.4);
    nurseryRoofShape.lineTo(7.2, 0);
    nurseryRoofShape.closePath();
    const nurseryRoofExtrude = new THREE.ExtrudeGeometry(nurseryRoofShape, { depth: 13, bevelEnabled: false });
    const nurseryRoof = new THREE.Mesh(nurseryRoofExtrude, hubRoofMat);
    nurseryRoof.rotation.y = Math.PI / 2;
    nurseryRoof.position.set(-6.5, 4.8, -6.5);
    nurseryRoof.castShadow = !isSoftwareGl;
    nurseryGroup.add(nurseryRoof);

    // Nursery Raised Growing Mesh Benches with Seedling Trays
    for (let t = -4.5; t <= 4.5; t += 3.2) {
      const benchGeo = new THREE.BoxGeometry(2.3, 0.9, 9.5);
      const benchMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65 });
      const benchMesh = new THREE.Mesh(benchGeo, benchMat);
      benchMesh.position.set(t, 0.45, 0);
      nurseryGroup.add(benchMesh);

      // Potted green plants on tables
      const plantsGeo = new THREE.BoxGeometry(2.1, 0.4, 9.1);
      const nurseryPlantsMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.85 });
      const plantsMesh = new THREE.Mesh(plantsGeo, nurseryPlantsMat);
      plantsMesh.position.set(t, 1.05, 0);
      nurseryGroup.add(plantsMesh);
    }

    // Nursery Hitbox
    const nurseryHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(15, 6.5, 14),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    nurseryHitbox.position.y = 3.2;
    nurseryHitbox.userData = { zoneId: 'nursery' };
    nurseryGroup.add(nurseryHitbox);
    interactiveHitboxesRef.current.set('nursery', nurseryHitbox);

    complexGroup.add(nurseryGroup);

    // Far-Right Sunken Concrete Germination Beds (Matching image)
    const sunkenBedGeo = new THREE.BoxGeometry(9, 0.4, 6);
    const sunkenBed = new THREE.Mesh(sunkenBedGeo, curbMat);
    sunkenBed.position.set(22, 0.2, 24);
    complexGroup.add(sunkenBed);

    const sunkenSoil = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.3, 5.4), new THREE.MeshStandardMaterial({ color: 0x2b1d0c, roughness: 0.95 }));
    sunkenSoil.position.set(22, 0.25, 24);
    complexGroup.add(sunkenSoil);

    // Outdoor Raised Herb Planting Beds on the front-left lawn
    for (let b = 0; b < 2; b++) {
      const bedBorderGeo = new THREE.BoxGeometry(6.5, 0.38, 4.8);
      const bedBorder = new THREE.Mesh(bedBorderGeo, curbMat);
      bedBorder.position.set(-16, 0.19, -20 + b * 7);
      complexGroup.add(bedBorder);

      const bedSoil = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.28, 4.4), new THREE.MeshStandardMaterial({ color: 0x382818, roughness: 0.9 }));
      bedSoil.position.set(-16, 0.22, -20 + b * 7);
      complexGroup.add(bedSoil);

      const herbRows = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.35, 4.0), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 }));
      herbRows.position.set(-16, 0.4, -20 + b * 7);
      complexGroup.add(herbRows);
    }

    // =========================================================================
    // 8B. PERIMETER TREES & LANDSCAPING (Matching SketchUp Campus Model)
    // =========================================================================
    function createTree(x: number, z: number, scale = 1, foliageHex = 0x15803d) {
      const treeGroup = new THREE.Group();
      treeGroup.position.set(x, 0, z);

      // Mulch ring
      const mulch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9 * scale, 1.05 * scale, 0.08, 12),
        new THREE.MeshStandardMaterial({ color: 0x382818, roughness: 0.95 })
      );
      mulch.position.y = 0.04;
      treeGroup.add(mulch);

      // Trunk
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16 * scale, 0.26 * scale, 2.2 * scale, 8),
        new THREE.MeshStandardMaterial({ color: 0x4a2e18, roughness: 0.9 })
      );
      trunk.position.y = 1.1 * scale;
      trunk.castShadow = !isSoftwareGl;
      treeGroup.add(trunk);

      // Organic canopy crown
      const crownMat = new THREE.MeshStandardMaterial({ color: foliageHex, roughness: 0.82 });
      const crown1 = new THREE.Mesh(new THREE.SphereGeometry(1.35 * scale, 8, 8), crownMat);
      crown1.position.y = 2.4 * scale;
      crown1.castShadow = !isSoftwareGl;
      treeGroup.add(crown1);

      const crown2 = new THREE.Mesh(new THREE.SphereGeometry(0.95 * scale, 8, 8), crownMat);
      crown2.position.set(0.15 * scale, 3.25 * scale, 0.1 * scale);
      crown2.castShadow = !isSoftwareGl;
      treeGroup.add(crown2);

      complexGroup.add(treeGroup);
    }

    // Place trees around the campus boundary matching the SketchUp 3D model
    createTree(-14, -28, 1.05, 0x166534);
    createTree(-26, -28, 0.95, 0x15803d);
    createTree(-35, -16, 1.2, 0x14532d);
    createTree(-35, -4, 1.1, 0x166534);
    createTree(-35, 12, 1.15, 0x15803d);
    createTree(-14, 28, 1.25, 0x14532d);
    createTree(-2, 28, 1.15, 0x166534);
    createTree(10, 28, 1.2, 0x15803d);
    createTree(22, 28, 1.1, 0x14532d);
    createTree(35, 20, 1.15, 0x166534);
    createTree(35, 4, 1.2, 0x15803d);
    createTree(35, -12, 1.05, 0x14532d);
    createTree(16, -28, 0.95, 0x166534);
    createTree(6, -28, 1.0, 0x15803d);

    // =========================================================================
    // 9. THE 5 ARCHED GOTHIC QUONSET GREENHOUSES (Bay 1 to Bay 5)
    // =========================================================================
    function createArchedGreenhouseBay(
      zone: GreenhouseZone, 
      posX: number, 
      posZ: number
    ) {
      const bayGroup = new THREE.Group();
      bayGroup.position.set(posX, 0, posZ);

      const tunnelLen = 14.2;
      const tunnelRadius = 4.2;
      const kneeWallHeight = 1.2; // Vertical knee wall before arch curve
      const totalPeakHeight = kneeWallHeight + tunnelRadius; // 5.4m height

      // Concrete Foundation Curb Perimeter
      const curbGeo = new THREE.BoxGeometry(tunnelRadius * 2 + 0.5, 0.45, tunnelLen + 0.5);
      const curb = new THREE.Mesh(curbGeo, curbMat);
      curb.position.y = 0.22;
      bayGroup.add(curb);

      // Floor Slab
      const floorGeo = new THREE.BoxGeometry(tunnelRadius * 2 - 0.2, 0.12, tunnelLen - 0.2);
      const floorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.position.y = 0.28;
      floor.receiveShadow = !isSoftwareGl;
      bayGroup.add(floor);
      bayFloorsRef.current.set(zone.id, floor);

      // Central Concrete Aisle Walkway
      const walkwayGeo = new THREE.BoxGeometry(1.2, 0.04, tunnelLen - 0.6);
      const walkway = new THREE.Mesh(walkwayGeo, curbMat);
      walkway.position.set(0, 0.35, 0);
      walkway.receiveShadow = !isSoftwareGl;
      bayGroup.add(walkway);

      // Hinged Ridge Ventilation Louvers
      const ventOpenAngle = (zone.actuators.roofVentOpenPct / 100) * (Math.PI / 6);
      const ventGeo = new THREE.BoxGeometry(0.7, 0.04, tunnelLen - 2.0);
      const ventMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4 });
      const ventMesh = new THREE.Mesh(ventGeo, ventMat);
      ventMesh.position.set(0.35, totalPeakHeight + 0.22, 0);
      ventMesh.rotation.z = ventOpenAngle;
      bayGroup.add(ventMesh);

      // Vertical Polycarbonate Knee Walls
      for (const side of [-1, 1]) {
        const wallGeo = new THREE.BoxGeometry(0.08, kneeWallHeight, tunnelLen);
        const wallMesh = new THREE.Mesh(wallGeo, glassTranslucentMat);
        wallMesh.position.set(side * tunnelRadius, kneeWallHeight / 2 + 0.2, 0);
        bayGroup.add(wallMesh);
      }

      // Arched Roof Geometry (Curved quonset vault)
      const archGeo = new THREE.CylinderGeometry(
        tunnelRadius,
        tunnelRadius,
        tunnelLen,
        32,
        8,
        true,
        0,
        Math.PI
      );

      let initialRoofMat: THREE.Material = glassTranslucentMat;
      if (roofMode === 'solid') initialRoofMat = glassSolidMat;
      if (roofMode === 'cutaway') initialRoofMat = glassCutawayMat;

      const archMesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(archGeo, initialRoofMat);
      archMesh.rotation.z = Math.PI / 2;
      archMesh.rotation.x = Math.PI / 2;
      archMesh.position.y = kneeWallHeight + 0.2;
      archMesh.castShadow = !isSoftwareGl;
      bayGroup.add(archMesh);

      const existingRoofs = bayRoofsRef.current.get(zone.id) || [];
      existingRoofs.push(archMesh);
      bayRoofsRef.current.set(zone.id, existingRoofs);

      // 7 Galvanized Steel Tubular Hoops / Ribs
      const numRibs = 7;
      for (let r = 0; r < numRibs; r++) {
        const ribZ = -tunnelLen / 2 + (r / (numRibs - 1)) * tunnelLen;
        
        // Curved hoop
        const ribTorusGeo = new THREE.TorusGeometry(tunnelRadius, 0.08, 8, 24, Math.PI);
        const ribMesh = new THREE.Mesh(ribTorusGeo, steelTrussMat);
        ribMesh.rotation.y = Math.PI / 2;
        ribMesh.position.set(0, kneeWallHeight + 0.2, ribZ);
        bayGroup.add(ribMesh);

        // Vertical leg columns
        for (const sx of [-tunnelRadius, tunnelRadius]) {
          const colGeo = new THREE.CylinderGeometry(0.08, 0.08, kneeWallHeight, 8);
          const colMesh = new THREE.Mesh(colGeo, steelTrussMat);
          colMesh.position.set(sx, kneeWallHeight / 2 + 0.2, ribZ);
          bayGroup.add(colMesh);
        }
      }

      // Longitudinal Purlin Tubes (Ridge and shoulders)
      for (const py of [totalPeakHeight + 0.2, kneeWallHeight + 3.0]) {
        for (const px of py === totalPeakHeight + 0.2 ? [0] : [-tunnelRadius * 0.7, tunnelRadius * 0.7]) {
          const purlinGeo = new THREE.CylinderGeometry(0.05, 0.05, tunnelLen, 6);
          const purlin = new THREE.Mesh(purlinGeo, steelTrussMat);
          purlin.rotation.x = Math.PI / 2;
          purlin.position.set(px, py, 0);
          bayGroup.add(purlin);
        }
      }

      // Front & Back Gable End Walls
      for (const endZ of [-tunnelLen / 2, tunnelLen / 2]) {
        const gableGroup = new THREE.Group();
        gableGroup.position.set(0, 0, endZ);

        // Arch shape
        const endWallShape = new THREE.Shape();
        endWallShape.absarc(0, 0, tunnelRadius, 0, Math.PI, false);
        endWallShape.lineTo(-tunnelRadius, -kneeWallHeight);
        endWallShape.lineTo(tunnelRadius, -kneeWallHeight);
        endWallShape.closePath();

        const endWallGeo = new THREE.ShapeGeometry(endWallShape);
        const endWallMat = new THREE.MeshStandardMaterial({
          color: 0xf8fafc,
          roughness: 0.35,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
        });
        const endWall = new THREE.Mesh(endWallGeo, endWallMat);
        endWall.position.y = kneeWallHeight + 0.2;
        gableGroup.add(endWall);

        // Front End: Green Double Doors with glass transom
        if (endZ === tunnelLen / 2) {
          const doorGeo = new THREE.BoxGeometry(1.8, 2.7, 0.1);
          const doorMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.45 });
          const door = new THREE.Mesh(doorGeo, doorMat);
          door.position.set(0, 1.55, 0.06);
          gableGroup.add(door);

          // Transom window
          const transomGeo = new THREE.BoxGeometry(1.8, 0.9, 0.08);
          const transomMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, transparent: true, opacity: 0.5 });
          const transom = new THREE.Mesh(transomGeo, transomMat);
          transom.position.set(0, 3.3, 0.06);
          gableGroup.add(transom);
        } else {
          // Rear End: Motorized Industrial Exhaust Fan Housing & 4-Blade Impeller
          const fanHousing = new THREE.Mesh(
            new THREE.CylinderGeometry(0.85, 0.85, 0.25, 16),
            new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 })
          );
          fanHousing.rotation.x = Math.PI / 2;
          fanHousing.position.set(0, 2.8, -0.12);
          gableGroup.add(fanHousing);

          // 4-blade spinning fan impeller
          const bladesGroup = new THREE.Group();
          for (let b = 0; b < 4; b++) {
            const bladeGeo = new THREE.BoxGeometry(0.32, 0.75, 0.03);
            const bladeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 });
            const blade = new THREE.Mesh(bladeGeo, bladeMat);
            blade.position.y = 0.35;
            blade.rotation.z = (b * Math.PI) / 2;
            bladesGroup.add(blade);
          }
          bladesGroup.position.set(0, 2.8, -0.15);
          gableGroup.add(bladesGroup);
          fanBladesRef.current.set(zone.id, bladesGroup as unknown as THREE.Mesh);
        }

        bayGroup.add(gableGroup);
      }

      // =======================================================================
      // INTERIOR CROPS, GROWING BENCHES & DROP HYDROPONICS
      // =======================================================================
      for (const side of [-1, 1]) {
        const benchX = side * 2.15;
        const benchGeo = new THREE.BoxGeometry(1.9, 0.75, tunnelLen - 2.4);
        const benchMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75 });
        const bench = new THREE.Mesh(benchGeo, benchMat);
        bench.position.set(benchX, 0.58, 0);
        bayGroup.add(bench);

        // Polyethylene Drip Line running along the bench
        const dripTubeGeo = new THREE.CylinderGeometry(0.02, 0.02, tunnelLen - 2.4, 6);
        const dripTubeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
        const dripTube = new THREE.Mesh(dripTubeGeo, dripTubeMat);
        dripTube.rotation.x = Math.PI / 2;
        dripTube.position.set(benchX + (side > 0 ? 0.75 : -0.75), 0.98, 0);
        bayGroup.add(dripTube);

        // Specific procedural crop models per bay
        if (zone.crop.includes('Tomato')) {
          // Bay 2: High-wire vine tomatoes with stakes and red tomato clusters
          for (let z = -tunnelLen / 2 + 2; z <= tunnelLen / 2 - 2; z += 1.25) {
            // Support wire stake
            const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.8, 6), new THREE.MeshStandardMaterial({ color: 0x854d0e }));
            stake.position.set(benchX, 2.0, z);
            bayGroup.add(stake);

            // Foliage clump
            const vine = new THREE.Mesh(new THREE.ConeGeometry(0.48, 2.2, 7), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }));
            vine.position.set(benchX, 1.9, z);
            bayGroup.add(vine);

            // Clusters of cherry tomatoes
            for (let c = 0; c < 3; c++) {
              const berry = new THREE.Mesh(
                new THREE.SphereGeometry(0.12, 6, 6),
                new THREE.MeshStandardMaterial({ color: c === 0 ? 0xdc2626 : 0xf97316, roughness: 0.3 })
              );
              berry.position.set(benchX + (Math.random() - 0.5) * 0.45, 1.2 + c * 0.4, z + (Math.random() - 0.5) * 0.45);
              bayGroup.add(berry);
            }
          }
        } else if (zone.crop.includes('Lettuce')) {
          // Bay 3: Hydroponic NFT Gullies with butterhead lettuce heads
          for (let g = -0.65; g <= 0.65; g += 0.42) {
            const gully = new THREE.Mesh(
              new THREE.BoxGeometry(0.26, 0.1, tunnelLen - 2.6),
              new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
            );
            gully.position.set(benchX + g, 1.0, 0);
            bayGroup.add(gully);

            // Lettuce rosettes
            for (let z = -tunnelLen / 2 + 2; z <= tunnelLen / 2 - 2; z += 0.85) {
              const lettuceGeo = new THREE.SphereGeometry(0.24, 7, 7);
              lettuceGeo.scale(1, 0.55, 1);
              const lettuce = new THREE.Mesh(lettuceGeo, new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.8 }));
              lettuce.position.set(benchX + g, 1.2, z);
              bayGroup.add(lettuce);
            }
          }
        } else if (zone.crop.includes('Basil') || zone.crop.includes('Herb')) {
          // Bay 1: Lush culinary basil herb bed
          const herbs = new THREE.Mesh(
            new THREE.BoxGeometry(1.65, 0.48, tunnelLen - 2.6),
            new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.88 })
          );
          herbs.position.set(benchX, 1.18, 0);
          bayGroup.add(herbs);
        } else if (zone.crop.includes('Pepper')) {
          // Bay 4: Bell peppers with colorful orange and red fruits
          for (let z = -tunnelLen / 2 + 2; z <= tunnelLen / 2 - 2; z += 1.2) {
            const bush = new THREE.Mesh(new THREE.SphereGeometry(0.44, 8, 8), new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.8 }));
            bush.position.set(benchX, 1.45, z);
            bayGroup.add(bush);

            const fruit = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.25, 0.18), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 }));
            fruit.position.set(benchX + 0.2, 1.3, z);
            bayGroup.add(fruit);
          }
        } else {
          // Bay 5: Multi-tier seedling racks & purple grow lights
          const trays = new THREE.Mesh(
            new THREE.BoxGeometry(1.65, 0.32, tunnelLen - 2.6),
            new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 })
          );
          trays.position.set(benchX, 1.1, 0);
          bayGroup.add(trays);

          // Purple LED grow light fixture
          const led = new THREE.Mesh(
            new THREE.BoxGeometry(0.12, 0.06, tunnelLen - 3.2),
            new THREE.MeshBasicMaterial({ color: 0xd946ef })
          );
          led.position.set(benchX, 2.7, 0);
          bayGroup.add(led);
        }
      }

      // Overhead Misting Pipe & Fogging Nozzles
      const mistPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, tunnelLen - 2, 8), steelTrussMat);
      mistPipe.rotation.x = Math.PI / 2;
      mistPipe.position.set(0, 3.8, 0);
      bayGroup.add(mistPipe);

      // Fine Mist Particles for active foggers
      const particleCount = 120;
      const partGeo = new THREE.BufferGeometry();
      const posArray = new Float32Array(particleCount * 3);
      for (let p = 0; p < particleCount; p++) {
        posArray[p * 3] = (Math.random() - 0.5) * 4;
        posArray[p * 3 + 1] = 1.5 + Math.random() * 2.2;
        posArray[p * 3 + 2] = (Math.random() - 0.5) * (tunnelLen - 3);
      }
      partGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
      const partMat = new THREE.PointsMaterial({
        color: 0xbae6fd,
        size: 0.18,
        transparent: true,
        opacity: zone.actuators.mistingFoggerActive ? 0.45 : 0.0,
      });
      const mistPoints = new THREE.Points(partGeo, partMat);
      bayGroup.add(mistPoints);
      mistSystemsRef.current.set(zone.id, mistPoints);

      // =======================================================================
      // 3D FLOATING SENSOR BEACON (Above each bay)
      // =======================================================================
      const beaconGroup = new THREE.Group();
      beaconGroup.position.set(0, totalPeakHeight + 1.2, 0);

      // Mast
      const beaconPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 6), steelTrussMat);
      beaconPole.position.y = -0.65;
      beaconGroup.add(beaconPole);

      // Status Orb
      const hasAlert = zone.activeAlerts.length > 0;
      const orbColor = hasAlert ? 0xf59e0b : 0x10b981;
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 16, 16),
        new THREE.MeshStandardMaterial({
          color: orbColor,
          emissive: orbColor,
          emissiveIntensity: 0.65,
          roughness: 0.2,
        })
      );
      beaconGroup.add(orb);

      // Pulsing Halo if Alert Active
      if (hasAlert) {
        const halo = new THREE.Mesh(
          new THREE.RingGeometry(0.55, 0.78, 16),
          new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
        );
        halo.rotation.x = -Math.PI / 2;
        beaconGroup.add(halo);
      }

      bayGroup.add(beaconGroup);
      sensorBeaconsRef.current.set(zone.id, beaconGroup);

      // Invisible Raycasting Hitbox covering the entire bay
      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(tunnelRadius * 2 + 0.8, totalPeakHeight + 2, tunnelLen + 0.8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = totalPeakHeight / 2;
      hitbox.userData = { zoneId: zone.id };
      bayGroup.add(hitbox);
      interactiveHitboxesRef.current.set(zone.id, hitbox);

      complexGroup.add(bayGroup);
    }

    // Build the 5 Quonset Tunnels
    const bayConfigs = [
      { id: 'bay-1', x: -8, z: -14 },
      { id: 'bay-2', x: -8, z: 2 },
      { id: 'bay-3', x: 8, z: -16 },
      { id: 'bay-4', x: 8, z: 0 },
      { id: 'bay-5', x: 8, z: 16 },
    ];

    bayConfigs.forEach((cfg) => {
      const zone = zones.find(z => z.id === cfg.id);
      if (zone) createArchedGreenhouseBay(zone, cfg.x, cfg.z);
    });

    // =========================================================================
    // RAYCASTING & CLICK INTERACTION
    // =========================================================================
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handlePointerMove = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const hitboxes = Array.from(interactiveHitboxesRef.current.values());
      const intersects = raycaster.intersectObjects(hitboxes, false);

      if (intersects.length > 0) {
        const hitZoneId = intersects[0].object.userData.zoneId as string;
        setHoveredZoneId(hitZoneId);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredZoneId(null);
        renderer.domElement.style.cursor = 'default';
      }
    };

    const handleClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const hitboxes = Array.from(interactiveHitboxesRef.current.values());
      const intersects = raycaster.intersectObjects(hitboxes, false);

      if (intersects.length > 0) {
        const hitZoneId = intersects[0].object.userData.zoneId as string;
        onSelectZone(hitZoneId);
      }
    };

    const domElement = renderer.domElement;
    domElement.addEventListener('pointermove', handlePointerMove);
    domElement.addEventListener('click', handleClick);

    // =========================================================================
    // ANIMATION TICK LOOP
    // =========================================================================
    let frameId = 0;
    let lastTime = performance.now();
    const startTime = performance.now();

    function tick() {
      const now = performance.now();
      const delta = Math.min((now - lastTime) / 1000, 0.1);
      const elapsed = (now - startTime) / 1000;
      lastTime = now;

      // Smooth camera transition when user toggles view presets
      if (isTransitioningRef.current) {
        camera.position.lerp(targetCameraPosRef.current, 0.06);
        controls.target.lerp(targetLookAtRef.current, 0.06);

        if (camera.position.distanceTo(targetCameraPosRef.current) < 0.2 &&
            controls.target.distanceTo(targetLookAtRef.current) < 0.2) {
          isTransitioningRef.current = false;
        }
      }

      // Gentle floating bobbing on sensor beacons
      sensorBeaconsRef.current.forEach((b, id) => {
        const offset = id.charCodeAt(id.length - 1) * 0.5;
        b.position.y = 5.8 + Math.sin(elapsed * 2.5 + offset) * 0.12;
      });

      // Spin motorized exhaust fans on active bays
      fanBladesRef.current.forEach((bladeMesh, bayId) => {
        const zone = zones.find(z => z.id === bayId);
        if (zone?.actuators.exhaustFanRunning) {
          bladeMesh.rotation.z += delta * 18;
        } else {
          bladeMesh.rotation.z += delta * 0.5; // Idle lazy drift
        }
      });

      // Animated water pulse in plumbing pipes
      waterFlowPipesRef.current.forEach((p, idx) => {
        const wave = Math.sin(elapsed * 4.0 + idx * 1.5) * 0.5 + 0.5;
        (p.material as THREE.MeshStandardMaterial).opacity = 0.55 + wave * 0.4;
      });

      controls.update();
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(tick);
    }

    tick();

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
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      domElement.removeEventListener('pointermove', handlePointerMove);
      domElement.removeEventListener('click', handleClick);
      controls.dispose();
      renderer.dispose();
    };
  }, []); // Run once on mount

  // ===========================================================================
  // DYNAMIC DIGITAL TWIN OVERLAY MODES (Thermal, Moisture, Humidity, Natural)
  // ===========================================================================
  useEffect(() => {
    bayRoofsRef.current.forEach((meshes, zoneId) => {
      const zone = zones.find(z => z.id === zoneId);
      if (!zone) return;

      meshes.forEach((mesh) => {
        if (overlayMode === 'thermal') {
          // Color based on temperature: 21-25 nominal (emerald), 25-27 warm (amber), >27 hot (red), <21 cool (cyan)
          let thermalHex = 0x10b981;
          if (zone.telemetry.tempC > 27) thermalHex = 0xef4444;
          else if (zone.telemetry.tempC > 25) thermalHex = 0xf59e0b;
          else if (zone.telemetry.tempC < 21) thermalHex = 0x06b6d4;

          mesh.material = new THREE.MeshStandardMaterial({
            color: thermalHex,
            transparent: true,
            opacity: 0.72,
            roughness: 0.3,
          });
        } else if (overlayMode === 'humidity') {
          // Color based on humidity: >75% alert (cyan/blue with high opacity), normal (green)
          const humColor = zone.telemetry.humidityPct > 75 ? 0x06b6d4 : 0x10b981;
          mesh.material = new THREE.MeshStandardMaterial({
            color: humColor,
            transparent: true,
            opacity: zone.telemetry.humidityPct > 75 ? 0.85 : 0.45,
            roughness: 0.3,
          });
        } else if (overlayMode === 'moisture') {
          // Color based on soil moisture: <50% dry warning (amber/rose), >60% hydrated (emerald)
          const moistColor = zone.telemetry.soilMoisturePct < 50 ? 0xf43f5e : 0x10b981;
          mesh.material = new THREE.MeshStandardMaterial({
            color: moistColor,
            transparent: true,
            opacity: 0.75,
            roughness: 0.3,
          });
        } else if (roofMode === 'solid') {
          mesh.material = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.2 });
        } else if (roofMode === 'cutaway') {
          mesh.material = new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.08,
            wireframe: true,
            depthWrite: false,
          });
        } else {
          // Natural Translucent Polycarbonate default
          mesh.material = new THREE.MeshPhysicalMaterial({
            color: 0xf8fafc,
            transparent: true,
            opacity: 0.58,
            roughness: 0.16,
            metalness: 0.1,
            depthWrite: false,
          });
        }
      });
    });
  }, [overlayMode, roofMode, zones]);

  // ===========================================================================
  // DAYLIGHT & SUN POSITION SIMULATOR (Hour 06:00 to 21:00)
  // ===========================================================================
  useEffect(() => {
    if (!sunLightRef.current || !sceneRef.current || !hemiLightRef.current) return;

    // Normalize hour (6 to 21) into sun angle
    const sunProgress = (timeOfDay - 6) / 15; // 0 (dawn) to 1 (dusk)
    const angle = sunProgress * Math.PI; // 0 to PI

    const sunX = Math.cos(angle) * 45;
    const sunY = Math.sin(angle) * 45 + 5;
    const sunZ = Math.sin(angle) * 25 + 10;

    sunLightRef.current.position.set(sunX, sunY, sunZ);

    if (timeOfDay < 7 || timeOfDay > 19) {
      // Twilight / Night
      sunLightRef.current.intensity = 0.3;
      sunLightRef.current.color.setHex(0x94a3b8);
      hemiLightRef.current.intensity = 0.4;
      sceneRef.current.background = new THREE.Color(0x0f172a); // Slate 900
      sceneRef.current.fog = new THREE.FogExp2(0x0f172a, 0.009);
    } else if (timeOfDay < 9 || timeOfDay > 17) {
      // Golden Hour Dawn / Dusk
      sunLightRef.current.intensity = 1.4;
      sunLightRef.current.color.setHex(0xfde68a); // Warm amber
      hemiLightRef.current.intensity = 0.65;
      sceneRef.current.background = new THREE.Color(0xfef3c7); // Warm sky
      sceneRef.current.fog = new THREE.FogExp2(0xfef3c7, 0.0075);
    } else {
      // Full Solar Zenith Midday
      sunLightRef.current.intensity = 1.85;
      sunLightRef.current.color.setHex(0xfff7ed);
      hemiLightRef.current.intensity = 0.8;
      sceneRef.current.background = new THREE.Color(0xbfe0f7);
      sceneRef.current.fog = new THREE.FogExp2(0xcfe6f8, 0.0075);
    }
  }, [timeOfDay]);

  // Time-lapse loop
  useEffect(() => {
    if (!isTimeLapsePlaying) return;
    const interval = setInterval(() => {
      setTimeOfDay(prev => (prev >= 20 ? 6.5 : Number((prev + 0.25).toFixed(2))));
    }, 150);
    return () => clearInterval(interval);
  }, [isTimeLapsePlaying]);

  const selectedZone = zones.find(z => z.id === selectedZoneId) || zones[0];
  const hoveredZone = hoveredZoneId ? zones.find(z => z.id === hoveredZoneId) : null;

  return (
    <div className="relative w-full h-[560px] sm:h-[620px] lg:h-[680px] bg-slate-900 rounded-3xl overflow-hidden shadow-xl border border-slate-200/80">
      
      {/* WebGL Canvas Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* ================= TOP CONTROLS & HUD OVERLAYS ================= */}
      {/* Top-Left: Digital Twin Title & Facility Synchronizer */}
      <div className="absolute top-4 left-4 z-10 flex items-center gap-2 pointer-events-none">
        <div className="bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <div>
            <span className="text-xs font-black text-slate-900 tracking-tight block">
              1:1 Physical Greenhouse Digital Twin
            </span>
            <span className="text-[10px] text-slate-500 font-medium">
              Synchronized with 7 LoRaWAN Nodes (MQTT 38ms)
            </span>
          </div>
        </div>
      </div>

      {/* Top-Right: Camera Navigation View Presets */}
      <div className="absolute top-4 right-4 z-10 flex items-center gap-1 bg-white/95 backdrop-blur-md p-1.5 rounded-2xl shadow-sm border border-slate-200">
        <button
          onClick={() => handleCameraPreset('overview')}
          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
            cameraView === 'overview' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
          title="Isometric Complex Aerial View"
        >
          <Compass size={13} />
          <span>Overview</span>
        </button>

        <button
          onClick={() => handleCameraPreset('gate')}
          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
            cameraView === 'gate' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
          title="Entrance Gate View"
        >
          <span>Gate View</span>
        </button>

        <button
          onClick={() => handleCameraPreset('inside')}
          className={`px-2.5 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 ${
            cameraView === 'inside' ? 'bg-emerald-600 text-white shadow-xs' : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
          }`}
          title="Walk Inside Aisle View"
        >
          <Eye size={13} />
          <span>Walk-Inside</span>
        </button>

        <button
          onClick={() => handleCameraPreset('tower')}
          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
            cameraView === 'tower' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
          title="Elevated Water Tower & Irrigation Manifold"
        >
          <span>Water Tower</span>
        </button>

        <button
          onClick={() => handleCameraPreset('nursery')}
          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
            cameraView === 'nursery' ? 'bg-lime-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
          title="Nursery Seedling Tables"
        >
          <span>Nursery</span>
        </button>
      </div>

      {/* ================= IN-SCENE FLOATING 3D SENSOR BADGES ================= */}
      {/* Hover Tooltip / Quick Telemetry Pill */}
      {hoveredZone && (
        <div className="absolute top-18 left-4 z-10 bg-slate-900/90 text-white px-3.5 py-2 rounded-xl shadow-lg border border-slate-700 pointer-events-none text-xs backdrop-blur-xs flex items-center gap-3 animate-fadeIn">
          <div>
            <span className="font-bold text-white block">{hoveredZone.name}</span>
            <span className="text-[11px] text-slate-300">{hoveredZone.crop}</span>
          </div>
          <div className="flex items-center gap-2 pl-3 border-l border-slate-700 text-[11px]">
            <span className="text-emerald-400 font-bold">{hoveredZone.telemetry.tempC}°C</span>
            <span className="text-cyan-400 font-bold">{hoveredZone.telemetry.humidityPct}% RH</span>
            <span className="text-amber-400 font-bold">{hoveredZone.telemetry.soilMoisturePct}% Moist</span>
          </div>
        </div>
      )}

      {/* ================= ACTIVE OVERLAY LEGEND ================= */}
      {overlayMode !== 'natural' && (
        <div className="absolute top-18 right-4 z-10 bg-white/95 backdrop-blur-md rounded-2xl p-3 shadow-md border border-slate-200 text-xs w-64 animate-fadeIn">
          <div className="flex items-center justify-between font-extrabold text-slate-900 mb-1">
            <span className="capitalize">{overlayMode} Heatmap Overlay</span>
            <button
              onClick={() => onChangeOverlayMode('natural')}
              className="text-slate-400 hover:text-slate-700 text-[10px]"
            >
              Close
            </button>
          </div>

          {overlayMode === 'thermal' && (
            <div>
              <p className="text-[10px] text-slate-500 mb-2">Microclimate temperature gradient from live canopy probes:</p>
              <div className="h-2 rounded-full bg-gradient-to-r from-cyan-400 via-emerald-400 via-amber-400 to-rose-500 mb-1" />
              <div className="flex justify-between text-[10px] text-slate-500 font-bold">
                <span>&lt;21°C (Cool)</span>
                <span>23°C (Nominal)</span>
                <span>&gt;27°C (Hot)</span>
              </div>
            </div>
          )}

          {overlayMode === 'humidity' && (
            <div>
              <p className="text-[10px] text-slate-500 mb-2">Dew point & relative humidity saturation:</p>
              <div className="h-2 rounded-full bg-gradient-to-r from-slate-200 via-emerald-400 to-cyan-500 mb-1" />
              <div className="flex justify-between text-[10px] text-slate-500 font-bold">
                <span>50% (Dry)</span>
                <span>65% (Optimal)</span>
                <span>79% (Dew Risk)</span>
              </div>
            </div>
          )}

          {overlayMode === 'moisture' && (
            <div>
              <p className="text-[10px] text-slate-500 mb-2">Substrate Volumetric Water Content (VWC):</p>
              <div className="h-2 rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-500 mb-1" />
              <div className="flex justify-between text-[10px] text-slate-500 font-bold">
                <span>43% (Needs Drip)</span>
                <span>60%</span>
                <span>75% (Hydrated)</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= FLOATING SELECTED ZONE TELEMETRY DRAWER ================= */}
      <div className="absolute bottom-24 left-4 z-10 max-w-sm w-full bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: selectedZone.color }} />
            <h4 className="font-black text-slate-900 text-sm">{selectedZone.name}</h4>
          </div>
          <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
            selectedZone.status === 'optimal' 
              ? 'bg-emerald-100 text-emerald-800' 
              : 'bg-amber-100 text-amber-800 animate-pulse'
          }`}>
            {selectedZone.status === 'optimal' ? '● Optimal' : '⚠️ Alert Active'}
          </span>
        </div>

        <p className="text-xs text-slate-600 font-medium mb-3">
          {selectedZone.crop} • {selectedZone.cropStage}
        </p>

        {/* Real-Time Sensor Metrics */}
        <div className="grid grid-cols-4 gap-2 text-center text-xs mb-3">
          <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
            <span className="text-[10px] text-slate-500 block">Air Temp</span>
            <span className="font-black text-slate-900 text-sm">{selectedZone.telemetry.tempC}°C</span>
          </div>
          <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
            <span className="text-[10px] text-slate-500 block">Humidity</span>
            <span className={`font-black text-sm ${selectedZone.telemetry.humidityPct > 75 ? 'text-amber-600' : 'text-slate-900'}`}>
              {selectedZone.telemetry.humidityPct}%
            </span>
          </div>
          <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
            <span className="text-[10px] text-slate-500 block">Substrate</span>
            <span className={`font-black text-sm ${selectedZone.telemetry.soilMoisturePct < 50 ? 'text-rose-600' : 'text-slate-900'}`}>
              {selectedZone.telemetry.soilMoisturePct}%
            </span>
          </div>
          <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
            <span className="text-[10px] text-slate-500 block">Light PAR</span>
            <span className="font-black text-emerald-700 text-sm">{selectedZone.telemetry.lightPar}</span>
          </div>
        </div>

        {/* 1-Click Interactive Actuator Controls Directly on 3D Map */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
          {onTriggerActuator && (
            <>
              {selectedZone.id === 'bay-2' && (
                <button
                  onClick={() => onTriggerActuator('bay-2', 'irrigation')}
                  className="w-full py-1.5 px-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs transition flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <Play size={12} fill="white" />
                  <span>Start 10m Pulse Drip</span>
                </button>
              )}

              {selectedZone.id === 'bay-3' && (
                <button
                  onClick={() => onTriggerActuator('bay-3', 'fan')}
                  className="w-full py-1.5 px-2 bg-cyan-700 hover:bg-cyan-800 text-white rounded-xl font-bold text-xs transition flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <Wind size={13} />
                  <span>Purge Moisture with Fan</span>
                </button>
              )}

              {selectedZone.id !== 'bay-2' && selectedZone.id !== 'bay-3' && (
                <button
                  onClick={() => onTriggerActuator(selectedZone.id, 'vent')}
                  className="w-full py-1.5 px-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs transition flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <Sliders size={12} />
                  <span>Adjust Ridge Vents (50%)</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* ================= UNIFIED COLLAPSIBLE BOTTOM DOCK ================= */}
      <div className={`absolute bottom-3 left-1/2 -translate-x-1/2 z-20 transition-all duration-300 w-[96%] max-w-4xl ${
        isControlsCollapsed ? 'translate-y-[85%]' : 'translate-y-0'
      }`}>
        {/* Toggle Collapse Pill */}
        <div className="flex justify-center mb-1">
          <button
            onClick={() => setIsControlsCollapsed(!isControlsCollapsed)}
            className="bg-slate-900/90 hover:bg-slate-900 text-white text-[11px] font-bold px-3.5 py-1 rounded-full shadow-md backdrop-blur-xs flex items-center gap-1.5 transition"
          >
            {isControlsCollapsed ? (
              <>
                <ChevronUp size={13} />
                <span>Show 3D Twin Controls & Sun Slider</span>
              </>
            ) : (
              <>
                <ChevronDown size={13} />
                <span>Hide Controls</span>
              </>
            )}
          </button>
        </div>

        {/* Dock Bar */}
        <div className="bg-white/95 backdrop-blur-md rounded-2xl p-3 shadow-xl border border-slate-200/90 space-y-2.5 text-xs">
          
          {/* Row 1: Bay Selector & Roof Mode */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            
            {/* Bay Pills */}
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none py-0.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1">
                Bays:
              </span>
              {zones.map((zone) => (
                <button
                  key={zone.id}
                  onClick={() => onSelectZone(zone.id)}
                  className={`px-2.5 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                    selectedZoneId === zone.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: zone.color }} />
                  <span>{zone.code}</span>
                </button>
              ))}
            </div>

            {/* Roof Mode Buttons */}
            <div className="flex items-center gap-1 border-l border-slate-200 pl-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1">
                Roof:
              </span>
              <button
                onClick={() => onChangeRoofMode('translucent')}
                className={`px-2.5 py-1 rounded-xl font-semibold transition ${
                  roofMode === 'translucent' ? 'bg-emerald-600 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Translucent Glass
              </button>
              <button
                onClick={() => onChangeRoofMode('cutaway')}
                className={`px-2.5 py-1 rounded-xl font-semibold transition ${
                  roofMode === 'cutaway' ? 'bg-emerald-600 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Cutaway Inside
              </button>
            </div>
          </div>

          {/* Row 2: Overlay Mode Toolbar & Daylight Sun Angle Slider */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between flex-wrap gap-3">
            
            {/* Overlay Selector */}
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1">
                Overlays:
              </span>

              <button
                onClick={() => onChangeOverlayMode('natural')}
                className={`px-2.5 py-1 rounded-xl font-bold text-xs transition ${
                  overlayMode === 'natural' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                🏛️ 3D Replica
              </button>

              <button
                onClick={() => onChangeOverlayMode('thermal')}
                className={`px-2.5 py-1 rounded-xl font-bold text-xs transition flex items-center gap-1 ${
                  overlayMode === 'thermal' ? 'bg-amber-600 text-white' : 'text-amber-700 bg-amber-50 hover:bg-amber-100'
                }`}
              >
                <Thermometer size={12} />
                <span>Thermal Heatmap</span>
              </button>

              <button
                onClick={() => onChangeOverlayMode('moisture')}
                className={`px-2.5 py-1 rounded-xl font-bold text-xs transition flex items-center gap-1 ${
                  overlayMode === 'moisture' ? 'bg-emerald-600 text-white' : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                }`}
              >
                <Droplets size={12} />
                <span>Moisture Map</span>
              </button>

              <button
                onClick={() => onChangeOverlayMode('humidity')}
                className={`px-2.5 py-1 rounded-xl font-bold text-xs transition flex items-center gap-1 ${
                  overlayMode === 'humidity' ? 'bg-cyan-600 text-white' : 'text-cyan-700 bg-cyan-50 hover:bg-cyan-100'
                }`}
              >
                <Wind size={12} />
                <span>Humidity Risk</span>
              </button>
            </div>

            {/* Daylight Sun Simulator Slider */}
            <div className="flex items-center gap-2 bg-slate-50 px-3 py-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setIsTimeLapsePlaying(!isTimeLapsePlaying)}
                className={`p-1 rounded-lg text-xs transition ${
                  isTimeLapsePlaying ? 'bg-amber-500 text-white' : 'text-slate-600 hover:bg-slate-200'
                }`}
                title={isTimeLapsePlaying ? 'Pause Time-lapse' : 'Play Solar Day Cycle'}
              >
                {isTimeLapsePlaying ? <Clock size={13} className="animate-spin" /> : <Play size={13} />}
              </button>

              <Sun size={13} className="text-amber-500 shrink-0" />
              <span className="text-[11px] font-black text-slate-800 font-mono min-w-[55px]">
                {Math.floor(timeOfDay).toString().padStart(2, '0')}:
                {Math.round((timeOfDay % 1) * 60).toString().padStart(2, '0')} {timeOfDay >= 12 ? 'PM' : 'AM'}
              </span>

              <input
                type="range"
                min="6"
                max="20"
                step="0.5"
                value={timeOfDay}
                onChange={(e) => {
                  setTimeOfDay(Number(e.target.value));
                  setIsTimeLapsePlaying(false);
                }}
                className="w-24 sm:w-32 accent-amber-500 h-1.5 cursor-pointer"
              />
            </div>

          </div>

        </div>
      </div>

    </div>
  );
};
