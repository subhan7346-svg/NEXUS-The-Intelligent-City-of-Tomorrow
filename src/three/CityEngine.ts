import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  BuildingRecord,
  CityOverlayMode,
  CityState,
  DistrictId,
  EmergencyIncident,
} from '../types/city';
import { createProceduralTextures, ProceduralTextureSet } from './textures';

// Pre-allocated math helpers for zero-GC animation loops
const _vec3 = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();
const _color = new THREE.Color();
const _skyColor = new THREE.Color();

export type CameraPreset = 'overview' | 'commercial' | 'residential' | 'energy' | 'healthcare' | 'transport' | 'industrial' | 'bridge';

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  overview: { pos: [74, 52, 78], target: [0, 4, 2] },
  commercial: { pos: [24, 28, -2], target: [0, 10, -22] },
  residential: { pos: [-14, 24, -2], target: [-36, 6, -22] },
  energy: { pos: [58, 24, -2], target: [36, 6, -22] },
  healthcare: { pos: [-14, 24, 42], target: [-36, 5, 22] },
  transport: { pos: [24, 24, 44], target: [0, 5, 22] },
  industrial: { pos: [58, 25, 42], target: [36, 5, 22] },
  bridge: { pos: [34, 18, 82], target: [0, 4, 58] },
};

interface VehicleAgent {
  axis: 'x' | 'z';
  coord: number;
  laneOffset: number;
  dir: 1 | -1;
  pos: number;
  baseSpeed: number;
  corridorId: string;
  colorHex: number;
}

interface PedestrianAgent {
  cx: number;
  cz: number;
  radius: number;
  angle: number;
  speed: number;
}

export interface CityEngineCallbacks {
  onSelectBuilding: (buildingId: string | null) => void;
  onWebglLost?: () => void;
}

export class CityEngine {
  private container: HTMLElement;
  private callbacks: CityEngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: ProceduralTextureSet;
  private envRenderTarget: THREE.WebGLRenderTarget;

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  private buildingsGroup = new THREE.Group();
  private buildingMeshes = new Map<string, THREE.Group>();
  private buildingAuras = new Map<string, THREE.Mesh>();
  private raycastTargets: THREE.Object3D[] = [];
  private windRotors: THREE.Object3D[] = [];

  private corridorStrips = new Map<string, THREE.Mesh>();
  private incidentsGroup = new THREE.Group();
  private incidentMeshes: THREE.Mesh[] = [];

  private vehicleMesh: THREE.InstancedMesh;
  private vehicles: VehicleAgent[] = [];
  private pedestrianMesh: THREE.InstancedMesh;
  private pedestrians: PedestrianAgent[] = [];

  private rainPoints: THREE.Points;
  private rainPositions: Float32Array;
  private waterMesh: THREE.Mesh;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  private currentState: CityState | null = null;
  private overlayMode: CityOverlayMode = 'standard';
  private selectedBuildingId: string | null = null;
  private reducedMotion = false;

  private camTransitionActive = false;
  private camTargetPos = new THREE.Vector3(74, 52, 78);
  private camTargetLook = new THREE.Vector3(0, 4, 2);

  constructor(container: HTMLElement, callbacks: CityEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || 1200, container.clientHeight || 720);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060b18);
    this.scene.fog = new THREE.FogExp2(0x060b18, 0.0042);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    pmrem.dispose();

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    const aspect = (container.clientWidth || 1200) / Math.max(1, container.clientHeight || 720);
    this.camera = new THREE.PerspectiveCamera(46, aspect, 0.5, 450);
    this.camera.position.set(74, 52, 78);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.06;
    this.controls.minDistance = 18;
    this.controls.maxDistance = 165;
    this.controls.target.set(0, 4, 2);
    this.controls.addEventListener('start', () => {
      this.camTransitionActive = false;
    });

    // Lighting rig (<= 3 shadow casters: 1 directional key light)
    this.hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x0f172a, 0.7);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffe7c2, 1.8);
    this.keyLight.position.set(55, 78, 45);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 10;
    this.keyLight.shadow.camera.far = 220;
    const d = 75;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x6366f1, 0.65);
    this.rimLight.position.set(-60, 35, -55);
    this.scene.add(this.rimLight);

    this.waterMesh = this.buildEnvironmentAndInfrastructure();
    this.scene.add(this.buildingsGroup);
    this.scene.add(this.incidentsGroup);

    // Instanced Vehicles (96)
    const carGeo = new THREE.BoxGeometry(1.1, 0.52, 2.3);
    const carMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.25,
      metalness: 0.6,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.45,
    });
    this.vehicleMesh = new THREE.InstancedMesh(carGeo, carMat, 96);
    this.vehicleMesh.frustumCulled = false;
    this.initVehicles();
    this.scene.add(this.vehicleMesh);

    // Instanced Pedestrians (60)
    const pedGeo = new THREE.CapsuleGeometry(0.18, 0.5, 4, 6);
    const pedMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.6,
      metalness: 0.1,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.25,
    });
    this.pedestrianMesh = new THREE.InstancedMesh(pedGeo, pedMat, 60);
    this.pedestrianMesh.frustumCulled = false;
    this.initPedestrians();
    this.scene.add(this.pedestrianMesh);

    // Weather Rain Particles
    const rainCount = 700;
    this.rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 140;
      this.rainPositions[i * 3 + 1] = Math.random() * 55;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 140;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0x7dd3fc,
      size: 0.35,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    this.rainPoints = new THREE.Points(rainGeo, rainMat);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.tick();
  }

  private buildEnvironmentAndInfrastructure(): THREE.Mesh {
    // Extended terrain ground
    const groundGeo = new THREE.PlaneGeometry(340, 340);
    const groundMat = new THREE.MeshStandardMaterial({
      map: this.textures.groundMap,
      roughness: 0.9,
      metalness: 0.1,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.04;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Waterfront Canal (z = 48..76)
    const waterGeo = new THREE.PlaneGeometry(340, 28);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x082f49,
      roughness: 0.14,
      metalness: 0.75,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.25,
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, 0.01, 62);
    water.receiveShadow = true;
    this.scene.add(water);

    // Harbor seawall embankments
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, metalness: 0.2 });
    const wallNorth = new THREE.Mesh(new THREE.BoxGeometry(150, 0.8, 1.2), wallMat);
    wallNorth.position.set(0, 0.35, 48);
    this.scene.add(wallNorth);
    const wallSouth = new THREE.Mesh(new THREE.BoxGeometry(150, 0.8, 1.2), wallMat);
    wallSouth.position.set(0, 0.35, 76);
    this.scene.add(wallSouth);

    // District Sector Ground Pads (6 distinct zones)
    const sectors: { id: DistrictId; x: number; z: number; tint: number }[] = [
      { id: 'residential', x: -36, z: -22, tint: 0x172554 },
      { id: 'commercial', x: 0, z: -22, tint: 0x083344 },
      { id: 'energy', x: 36, z: -22, tint: 0x064e3b },
      { id: 'healthcare', x: -36, z: 22, tint: 0x2e1065 },
      { id: 'transport', x: 0, z: 22, tint: 0x451a03 },
      { id: 'industrial', x: 36, z: 22, tint: 0x4c0519 },
    ];
    for (const s of sectors) {
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(30, 0.12, 34),
        new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          roughness: 0.82,
          metalness: 0.15,
          emissive: s.tint,
          emissiveIntensity: 0.25,
        })
      );
      pad.position.set(s.x, 0.04, s.z);
      pad.receiveShadow = true;
      this.scene.add(pad);
    }

    // Road Network (Avenues & Intersections)
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.textures.roadMap,
      roughness: 0.72,
      metalness: 0.1,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    const makeRoad = (w: number, l: number, x: number, z: number, rotY = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), roadMat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = rotY;
      m.position.set(x, 0.08, z);
      m.receiveShadow = true;
      this.scene.add(m);
    };

    // East-West avenues: z = -42, 0, 42
    makeRoad(5.5, 118, 0, -42, Math.PI / 2);
    makeRoad(6.2, 118, 0, 0, Math.PI / 2);
    makeRoad(5.8, 118, 0, 42, Math.PI / 2);
    // North-South avenues: x = -54, -18, 18, 54
    makeRoad(5.2, 92, -54, 0, 0);
    makeRoad(6.0, 92, -18, 0, 0);
    makeRoad(6.0, 92, 18, 0, 0);
    makeRoad(5.2, 92, 54, 0, 0);

    // Corridor telemetry strips (used for Traffic/Overlay highlight)
    const addCorridorStrip = (id: string, axis: 'x' | 'z', coord: number, x: number, z: number, len: number) => {
      const geo = new THREE.BoxGeometry(axis === 'z' ? len : 0.45, 0.06, axis === 'x' ? len : 0.45);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.85,
        roughness: 0.3,
      });
      const strip = new THREE.Mesh(geo, mat);
      strip.position.set(x, 0.13, z);
      this.scene.add(strip);
      this.corridorStrips.set(id, strip);
    };

    addCorridorStrip('cor-spine-west', 'z', 0, -36, 0, 34);
    addCorridorStrip('cor-spine-east', 'z', 0, 18, 0, 68);
    addCorridorStrip('cor-meridian-west', 'x', -18, -18, 0, 82);
    addCorridorStrip('cor-meridian-east', 'x', 18, 18, 0, 82);
    addCorridorStrip('cor-north-ring', 'z', -42, 0, -42, 108);
    addCorridorStrip('cor-waterfront', 'z', 42, 0, 42, 108);

    // Cable-Stayed Bridge across Waterfront Canal at x = 0 (z = 44..82)
    this.buildCableStayedBridge(0, 62);
    this.buildCableStayedBridge(-36, 62);

    // Instanced Smart Streetlamps along major avenues
    const lampPositions: [number, number][] = [];
    for (let x = -48; x <= 48; x += 12) {
      lampPositions.push([x, 3.6], [x, -3.6], [x, 38.6], [x, -38.6]);
    }
    for (let z = -34; z <= 34; z += 14) {
      lampPositions.push([-21.5, z], [-14.5, z], [14.5, z], [21.5, z]);
    }
    const poleGeo = new THREE.CylinderGeometry(0.1, 0.14, 3.4, 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);

    const bulbGeo = new THREE.SphereGeometry(0.22, 8, 8);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.4,
    });
    const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, lampPositions.length);

    lampPositions.forEach(([lx, lz], i) => {
      _vec3.set(lx, 1.7, lz);
      _scale.set(1, 1, 1);
      _quat.identity();
      _mat4.compose(_vec3, _quat, _scale);
      poles.setMatrixAt(i, _mat4);

      _vec3.set(lx, 3.45, lz);
      _mat4.compose(_vec3, _quat, _scale);
      bulbs.setMatrixAt(i, _mat4);
    });
    poles.computeBoundingSphere();
    bulbs.computeBoundingSphere();
    this.scene.add(poles, bulbs);

    // Outer perimeter subtle mountain/skyline silhouettes so horizon blends naturally
    const rimGeo = new THREE.BoxGeometry(10, 8, 10);
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x0b1324, roughness: 0.9, metalness: 0.2 });
    const rimCount = 24;
    const rimMesh = new THREE.InstancedMesh(rimGeo, rimMat, rimCount);
    for (let i = 0; i < rimCount; i++) {
      const ang = (i / rimCount) * Math.PI * 2;
      const dist = 96 + (i % 3) * 12;
      _vec3.set(Math.cos(ang) * dist, 4 + (i % 4) * 3, Math.sin(ang) * dist);
      _scale.set(1 + (i % 2) * 0.6, 1 + (i % 5) * 0.7, 1 + (i % 3) * 0.4);
      _quat.setFromEuler(_euler.set(0, ang, 0));
      _mat4.compose(_vec3, _quat, _scale);
      rimMesh.setMatrixAt(i, _mat4);
    }
    rimMesh.computeBoundingSphere();
    this.scene.add(rimMesh);

    return water;
  }

  private buildCableStayedBridge(bx: number, bz: number): void {
    const bridge = new THREE.Group();
    bridge.position.set(bx, 0, bz);

    const deckMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.4 });
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.85 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.2,
    });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.7, 36), deckMat);
    deck.position.set(0, 2.2, 0);
    bridge.add(deck);

    // Glowing deck edge strips
    for (const sx of [-3.1, 3.1]) {
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 36), glowMat);
      edge.position.set(sx, 2.6, 0);
      bridge.add(edge);
    }

    // Twin pylons + cable stays
    for (const pz of [-9, 9]) {
      for (const px of [-2.8, 2.8]) {
        const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 13, 8), towerMat);
        pylon.position.set(px, 7.2, pz);
        bridge.add(pylon);
      }
      const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.5, 0.6), towerMat);
      crossBeam.position.set(0, 12.2, pz);
      bridge.add(crossBeam);

      // Stay cables
      const cableMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 });
      const cableOffsets = [-7, -4, 4, 7];
      for (const dz of cableOffsets) {
        const pts = [
          new THREE.Vector3(-2.8, 12.5, pz),
          new THREE.Vector3(-2.9, 2.5, pz + dz),
          new THREE.Vector3(2.8, 12.5, pz),
          new THREE.Vector3(2.9, 2.5, pz + dz),
        ];
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        bridge.add(new THREE.LineSegments(geo, cableMat));
      }
    }

    this.scene.add(bridge);
  }

  private initVehicles(): void {
    const corridors = [
      { id: 'cor-spine-west', axis: 'z' as const, coord: 0 },
      { id: 'cor-spine-east', axis: 'z' as const, coord: 0 },
      { id: 'cor-meridian-west', axis: 'x' as const, coord: -18 },
      { id: 'cor-meridian-east', axis: 'x' as const, coord: 18 },
      { id: 'cor-north-ring', axis: 'z' as const, coord: -42 },
      { id: 'cor-waterfront', axis: 'z' as const, coord: 42 },
    ];
    const palette = [0x38bdf8, 0x818cf8, 0xfbbf24, 0x22d3ee, 0xf472b6];

    for (let i = 0; i < 96; i++) {
      const cor = corridors[i % corridors.length];
      const dir = i % 2 === 0 ? (1 as const) : (-1 as const);
      this.vehicles.push({
        axis: cor.axis,
        coord: cor.coord,
        laneOffset: dir * 1.45,
        dir,
        pos: -52 + ((i * 11) % 104),
        baseSpeed: 9 + (i % 5) * 1.8,
        corridorId: cor.id,
        colorHex: palette[i % palette.length],
      });
      _color.setHex(palette[i % palette.length]);
      this.vehicleMesh.setColorAt(i, _color);
    }
    if (this.vehicleMesh.instanceColor) {
      this.vehicleMesh.instanceColor.needsUpdate = true;
    }
  }

  private initPedestrians(): void {
    const hubs: [number, number][] = [
      [0, -11],
      [-37, -21],
      [-29, 30],
      [-10, 30],
      [0, -22],
      [-36, 20],
    ];
    for (let i = 0; i < 60; i++) {
      const [cx, cz] = hubs[i % hubs.length];
      this.pedestrians.push({
        cx,
        cz,
        radius: 2.2 + (i % 5) * 0.7,
        angle: (i / 60) * Math.PI * 2,
        speed: 0.4 + (i % 4) * 0.15,
      });
    }
  }

  private buildProceduralBuildingGroup(b: BuildingRecord): THREE.Group {
    const group = new THREE.Group();
    group.position.set(b.x, 0, b.z);
    group.userData.buildingId = b.id;

    const glassMat = new THREE.MeshStandardMaterial({
      map: this.textures.facadeMap,
      emissiveMap: this.textures.facadeEmissiveMap,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.85,
      roughness: 0.18,
      metalness: 0.75,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.32,
      metalness: 0.82,
    });
    const accentColor =
      b.districtId === 'commercial'
        ? 0x06b6d4
        : b.districtId === 'residential'
          ? 0x3b82f6
          : b.districtId === 'energy'
            ? 0x10b981
            : b.districtId === 'healthcare'
              ? 0x8b5cf6
              : b.districtId === 'transport'
                ? 0xf59e0b
                : 0xec4899;

    const glowTrimMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 1.15,
      roughness: 0.25,
    });

    if (b.category === 'skyscraper') {
      // 5-part skyscraper: Podium + Shaft + Setback + Crown Ring + Spire
      const podium = new THREE.Mesh(new THREE.BoxGeometry(b.width, 2.4, b.depth), metalMat);
      podium.position.y = 1.2;
      podium.castShadow = true;
      podium.receiveShadow = true;
      group.add(podium);

      const shaftH = Math.max(8, b.height * 0.72);
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(b.width * 0.82, shaftH, b.depth * 0.82), glassMat);
      shaft.position.y = 2.4 + shaftH / 2;
      shaft.castShadow = true;
      group.add(shaft);

      const upperH = Math.max(3, b.height * 0.22);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(b.width * 0.56, upperH, b.depth * 0.56), glassMat);
      upper.position.y = 2.4 + shaftH + upperH / 2;
      group.add(upper);

      const crown = new THREE.Mesh(new THREE.BoxGeometry(b.width * 0.6, 0.45, b.depth * 0.6), glowTrimMat);
      crown.position.y = 2.4 + shaftH + upperH + 0.22;
      group.add(crown);

      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 4.2, 6), metalMat);
      spire.position.y = 2.4 + shaftH + upperH + 2.3;
      group.add(spire);
    } else if (b.category === 'residential_tower') {
      // 4-part terraced residential tower + rooftop garden
      const base = new THREE.Mesh(new THREE.BoxGeometry(b.width, 2.2, b.depth), metalMat);
      base.position.y = 1.1;
      group.add(base);

      const bodyH = Math.max(6, b.height * 0.78);
      const body = new THREE.Mesh(new THREE.BoxGeometry(b.width * 0.86, bodyH, b.depth * 0.78), glassMat);
      body.position.y = 2.2 + bodyH / 2;
      body.castShadow = true;
      group.add(body);

      const terrace = new THREE.Mesh(
        new THREE.BoxGeometry(b.width * 0.78, 0.5, b.depth * 0.72),
        new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.78, metalness: 0.05 })
      );
      terrace.position.y = 2.2 + bodyH + 0.25;
      group.add(terrace);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(b.width * 0.88, 0.25, b.depth * 0.8), glowTrimMat);
      trim.position.y = 2.3;
      group.add(trim);
    } else if (b.category === 'solar_array') {
      // 4-part photovoltaic array
      const pad = new THREE.Mesh(new THREE.BoxGeometry(b.width, 0.25, b.depth), metalMat);
      pad.position.y = 0.125;
      group.add(pad);

      const panelMat = new THREE.MeshStandardMaterial({
        map: this.textures.solarMap,
        roughness: 0.16,
        metalness: 0.7,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
      });
      for (const rz of [-1.8, 0, 1.8]) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(b.width * 0.86, 0.14, 1.35), panelMat);
        panel.position.set(0, 1.05, rz);
        panel.rotation.x = 0.38;
        group.add(panel);
      }
      const inverter = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, 0.9), glowTrimMat);
      inverter.position.set(-b.width * 0.35, 0.6, b.depth * 0.35);
      group.add(inverter);
    } else if (b.category === 'wind_turbine') {
      // 4-part wind turbine with animated 3-blade rotor
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, 0.6, 12), metalMat);
      base.position.y = 0.3;
      group.add(base);

      const mastMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.65 });
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.55, b.height, 12), mastMat);
      mast.position.y = b.height / 2 + 0.5;
      mast.castShadow = true;
      group.add(mast);

      const nacelle = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.95, 2.2), mastMat);
      nacelle.position.set(0, b.height + 0.6, 0.2);
      group.add(nacelle);

      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(0, b.height + 0.6, 1.35);
      const hub = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), glowTrimMat);
      rotorGroup.add(hub);
      for (let k = 0; k < 3; k++) {
        const bladePivot = new THREE.Group();
        bladePivot.rotation.z = (k * Math.PI * 2) / 3;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 6.2, 0.1), mastMat);
        blade.position.y = 3.1;
        bladePivot.add(blade);
        rotorGroup.add(bladePivot);
      }
      group.add(rotorGroup);
      this.windRotors.push(rotorGroup);
    } else if (b.category === 'hospital' || b.category === 'smart_clinic') {
      // 4-part hospital / clinic with helipad
      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(b.width, b.height * 0.65, b.depth),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.3 })
      );
      wing.position.y = (b.height * 0.65) / 2;
      wing.castShadow = true;
      group.add(wing);

      const glassTop = new THREE.Mesh(new THREE.BoxGeometry(b.width * 0.72, b.height * 0.3, b.depth * 0.72), glassMat);
      glassTop.position.y = b.height * 0.65 + (b.height * 0.3) / 2;
      group.add(glassTop);

      const heliMat = new THREE.MeshStandardMaterial({ map: this.textures.helipadMap, roughness: 0.6 });
      const helipad = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.25, 20), heliMat);
      helipad.position.y = b.height * 0.95 + 0.15;
      group.add(helipad);

      const beacon = new THREE.Mesh(new THREE.BoxGeometry(b.width * 0.9, 0.28, 0.28), glowTrimMat);
      beacon.position.set(0, b.height * 0.55, b.depth / 2 + 0.12);
      group.add(beacon);
    } else if (b.category === 'park') {
      // Turf plinth + procedural multi-tier trees
      const turf = new THREE.Mesh(
        new THREE.BoxGeometry(b.width, 0.35, b.depth),
        new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.88, metalness: 0.02 })
      );
      turf.position.y = 0.175;
      group.add(turf);

      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.75 });
      const spots: [number, number][] = [
        [-1.6, -1.4],
        [1.6, -1.4],
        [-1.5, 1.5],
        [1.5, 1.5],
        [0, 0],
      ];
      spots.forEach(([tx, tz], idx) => {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.1, 6), trunkMat);
        trunk.position.set(tx, 0.85, tz);
        const crown = new THREE.Mesh(new THREE.ConeGeometry(0.85 + (idx % 2) * 0.25, 1.9, 7), leafMat);
        crown.position.set(tx, 2.1, tz);
        group.add(trunk, crown);
      });
    } else if (b.category === 'transit_hub') {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(b.width, 2.8, b.depth), metalMat);
      deck.position.y = 1.4;
      group.add(deck);

      const vault = new THREE.Mesh(new THREE.CylinderGeometry(b.depth * 0.45, b.depth * 0.48, b.width * 0.92, 16, 1, false, 0, Math.PI), glassMat);
      vault.rotation.z = Math.PI / 2;
      vault.position.y = 2.8;
      group.add(vault);

      const strip = new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.6, 0.35, 0.5), glowTrimMat);
      strip.position.set(0, 2.9, b.depth * 0.48);
      group.add(strip);
    } else if (b.category === 'water_plant') {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(b.width, 2.4, b.depth), metalMat);
      deck.position.y = 1.2;
      group.add(deck);

      const basinWaterMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        emissive: 0x0369a1,
        emissiveIntensity: 0.5,
        roughness: 0.15,
        metalness: 0.7,
      });
      for (const bx of [-1.8, 1.8]) {
        const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.1, 18), basinWaterMat);
        basin.position.set(bx, 2.5, 0);
        group.add(basin);
      }
      const tower = new THREE.Mesh(new THREE.BoxGeometry(2.0, b.height * 0.65, 2.0), glassMat);
      tower.position.set(0, 2.4 + b.height * 0.32, -1.6);
      group.add(tower);
    } else {
      // Industrial plant or Substation
      const hall = new THREE.Mesh(new THREE.BoxGeometry(b.width, b.height * 0.6, b.depth), metalMat);
      hall.position.y = (b.height * 0.6) / 2;
      hall.castShadow = true;
      group.add(hall);

      const siloMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.78 });
      for (const sx of [-b.width * 0.26, b.width * 0.26]) {
        const silo = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, b.height * 0.85, 12), siloMat);
        silo.position.set(sx, (b.height * 0.85) / 2, -b.depth * 0.15);
        group.add(silo);
      }
      const busbar = new THREE.Mesh(new THREE.BoxGeometry(b.width * 0.9, 0.3, 0.4), glowTrimMat);
      busbar.position.set(0, b.height * 0.62, b.depth * 0.42);
      group.add(busbar);
    }

    // Selection / Telemetry Aura Ring at ground level
    const radius = Math.max(b.width, b.depth) * 0.68;
    const auraGeo = new THREE.RingGeometry(radius, radius + 0.45, 28);
    const auraMat = new THREE.MeshBasicMaterial({
      color: accentColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const aura = new THREE.Mesh(auraGeo, auraMat);
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.16;
    group.add(aura);
    this.buildingAuras.set(b.id, aura);

    // Invisible raycast collision box for snappy 100% reliable picking
    const hitGeo = new THREE.BoxGeometry(b.width + 0.8, Math.max(4, b.height + 1), b.depth + 0.8);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitBox = new THREE.Mesh(hitGeo, hitMat);
    hitBox.position.y = Math.max(2, b.height / 2);
    hitBox.userData.buildingId = b.id;
    group.add(hitBox);
    this.raycastTargets.push(hitBox);

    return group;
  }

  public syncState(state: CityState): void {
    this.currentState = state;

    // 1. Add new buildings or update existing heights/levels
    const activeIds = new Set(state.buildings.map((b) => b.id));
    for (const [id, mesh] of this.buildingMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.buildingsGroup.remove(mesh);
        this.buildingMeshes.delete(id);
        this.buildingAuras.delete(id);
      }
    }

    for (const b of state.buildings) {
      const existing = this.buildingMeshes.get(b.id);
      if (!existing) {
        const group = this.buildProceduralBuildingGroup(b);
        group.userData.level = b.level;
        this.buildingsGroup.add(group);
        this.buildingMeshes.set(b.id, group);
      } else if (existing.userData.level !== b.level) {
        // Rebuild upgraded structure cleanly
        this.buildingsGroup.remove(existing);
        const rebuilt = this.buildProceduralBuildingGroup(b);
        rebuilt.userData.level = b.level;
        this.buildingsGroup.add(rebuilt);
        this.buildingMeshes.set(b.id, rebuilt);
      }
    }

    // 2. Sync emergency beacons
    this.syncIncidents(state.incidents);

    // 3. Apply lighting, weather, and overlay colors
    this.applyAtmosphere(state);
    this.applyOverlayColors();
  }

  private syncIncidents(incidents: EmergencyIncident[]): void {
    while (this.incidentsGroup.children.length > 0) {
      const child = this.incidentsGroup.children[0];
      this.incidentsGroup.remove(child);
    }
    this.incidentMeshes = [];

    for (const inc of incidents) {
      if (inc.status === 'resolved') continue;
      const color = inc.severity === 'critical' || inc.type === 'fire' ? 0xef4444 : 0xf59e0b;
      const cone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 1.8, 22, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      cone.position.set(inc.x, 11, inc.z);
      this.incidentsGroup.add(cone);
      this.incidentMeshes.push(cone);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(2.2, 3.0, 24),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(inc.x, 0.25, inc.z);
      this.incidentsGroup.add(ring);
    }
  }

  private applyAtmosphere(state: CityState): void {
    const h = state.controls.timeOfDayHours;
    const weather = state.controls.weather;

    // Compute daylight intensity 0..1
    const sunElev = Math.sin(((h - 6) / 12) * Math.PI);
    const dayFactor = THREE.MathUtils.clamp((sunElev + 0.15) / 1.15, 0, 1);

    // Sky color interpolation: deep midnight -> dawn/dusk amber-indigo -> crisp daylight azure
    const nightCol = new THREE.Color(0x050914);
    const duskCol = new THREE.Color(0x141b38);
    const dayCol = new THREE.Color(0x1e3a5f);
    if (dayFactor < 0.35) {
      _skyColor.copy(nightCol).lerp(duskCol, dayFactor / 0.35);
    } else {
      _skyColor.copy(duskCol).lerp(dayCol, (dayFactor - 0.35) / 0.65);
    }
    if (weather === 'storm') _skyColor.lerp(new THREE.Color(0x090d16), 0.55);
    if (weather === 'fog') _skyColor.lerp(new THREE.Color(0x1e293b), 0.45);

    this.scene.background = _skyColor.clone();
    const fogDensity =
      weather === 'fog' ? 0.011 : weather === 'storm' ? 0.0075 : weather === 'rain' ? 0.0058 : 0.0038;
    this.scene.fog = new THREE.FogExp2(_skyColor.getHex(), fogDensity);

    // Key light sun arc
    const angle = ((h - 6) / 12) * Math.PI;
    this.keyLight.position.set(Math.cos(angle) * 75, Math.max(18, Math.sin(angle) * 85), 42);
    this.keyLight.intensity = 0.55 + dayFactor * 1.95 * (weather === 'storm' ? 0.55 : 1);
    this.keyLight.color.setHex(dayFactor < 0.25 ? 0x93c5fd : dayFactor < 0.5 ? 0xfdba74 : 0xfff5e4);
    this.hemiLight.intensity = 0.45 + dayFactor * 0.55;

    // Rain visibility
    this.rainPoints.visible = !this.reducedMotion && (weather === 'rain' || weather === 'storm');
  }

  public setOverlayMode(mode: CityOverlayMode): void {
    this.overlayMode = mode;
    this.applyOverlayColors();
  }

  public setSelectedBuilding(buildingId: string | null): void {
    this.selectedBuildingId = buildingId;
    this.applyOverlayColors();
  }

  public setReducedMotion(val: boolean): void {
    this.reducedMotion = val;
    if (this.currentState) this.applyAtmosphere(this.currentState);
  }

  public flyToPreset(preset: CameraPreset): void {
    const p = CAMERA_PRESETS[preset];
    this.camTargetPos.set(...p.pos);
    this.camTargetLook.set(...p.target);
    this.camTransitionActive = true;
  }

  public flyToPosition(x: number, z: number): void {
    this.camTargetPos.set(x + 22, 24, z + 24);
    this.camTargetLook.set(x, 6, z);
    this.camTransitionActive = true;
  }

  private applyOverlayColors(): void {
    if (!this.currentState) return;

    // Update road corridor telemetry strips
    for (const cor of this.currentState.corridors) {
      const strip = this.corridorStrips.get(cor.id);
      if (!strip) continue;
      const mat = strip.material as THREE.MeshStandardMaterial;
      if (this.overlayMode === 'traffic' || cor.incidentActive) {
        const hex =
          cor.incidentActive || cor.congestionPct >= 75
            ? 0xef4444
            : cor.congestionPct >= 50
              ? 0xf59e0b
              : 0x10b981;
        mat.color.setHex(hex);
        mat.emissive.setHex(hex);
        mat.emissiveIntensity = 1.4;
      } else {
        mat.color.setHex(0x06b6d4);
        mat.emissive.setHex(0x06b6d4);
        mat.emissiveIntensity = 0.7;
      }
    }

    // Update building base aura rings
    for (const b of this.currentState.buildings) {
      const aura = this.buildingAuras.get(b.id);
      if (!aura) continue;
      const mat = aura.material as THREE.MeshBasicMaterial;
      const isSelected = b.id === this.selectedBuildingId;

      if (isSelected) {
        mat.color.setHex(0xffffff);
        mat.opacity = 0.95;
        continue;
      }

      if (this.overlayMode === 'energy') {
        const net = b.energyProducedMw - b.energyMw;
        mat.color.setHex(b.status === 'outage' ? 0xef4444 : net >= 0 ? 0x10b981 : 0xf59e0b);
        mat.opacity = 0.78;
      } else if (this.overlayMode === 'environment') {
        mat.color.setHex(b.aqiLocal <= 35 ? 0x10b981 : b.aqiLocal <= 60 ? 0xf59e0b : 0xef4444);
        mat.opacity = 0.78;
      } else if (this.overlayMode === 'emergency') {
        mat.color.setHex(b.status === 'alert' ? 0xef4444 : b.category === 'hospital' || b.category === 'smart_clinic' ? 0x8b5cf6 : 0x334155);
        mat.opacity = b.status === 'alert' || b.category === 'hospital' ? 0.85 : 0.25;
      } else {
        mat.color.setHex(b.status === 'outage' ? 0xef4444 : 0x06b6d4);
        mat.opacity = b.status === 'outage' ? 0.8 : 0.24;
      }
    }
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    const onResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || 1200;
      const h = Math.max(1, this.container.clientHeight || 720);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const onPointerDown = (e: PointerEvent) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (moved > 6) return; // Ignore drags

      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.raycastTargets, false);
      if (hits.length > 0) {
        const bId = hits[0].object.userData.buildingId as string | undefined;
        if (bId) {
          this.setSelectedBuilding(bId);
          this.callbacks.onSelectBuilding(bId);
          return;
        }
      }
      this.setSelectedBuilding(null);
      this.callbacks.onSelectBuilding(null);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      this.callbacks.onWebglLost?.();
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('webglcontextlost', onContextLost);

    this.cleanupEvents = () => {
      window.removeEventListener('resize', onResize);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('webglcontextlost', onContextLost);
    };
  }

  private cleanupEvents: () => void = () => {};

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const dt = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.elapsedTime;

    // 1. Smooth damped camera transition
    if (this.camTransitionActive) {
      const k = 4.2;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.camTargetPos.x, k, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.camTargetPos.y, k, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.camTargetPos.z, k, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.camTargetLook.x, k, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.camTargetLook.y, k, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.camTargetLook.z, k, dt);

      if (this.camera.position.distanceTo(this.camTargetPos) < 0.25) {
        this.camTransitionActive = false;
      }
    }
    this.controls.update();

    if (!this.reducedMotion) {
      // 2. Spin wind turbine rotors
      const windSpeed = this.currentState?.controls.weather === 'storm' ? 3.8 : 2.1;
      for (const rotor of this.windRotors) {
        rotor.rotation.z -= dt * windSpeed;
      }

      // 3. Advance instanced vehicles along corridors
      const corridors = this.currentState?.corridors ?? [];
      for (let i = 0; i < this.vehicles.length; i++) {
        const v = this.vehicles[i];
        const cor = corridors.find((c) => c.id === v.corridorId);
        const speedFactor = cor ? Math.max(0.2, cor.avgSpeedKmh / 48) : 1;
        v.pos += v.dir * v.baseSpeed * speedFactor * dt;
        if (v.pos > 55) v.pos = -55;
        if (v.pos < -55) v.pos = 55;

        if (v.axis === 'z') {
          _vec3.set(v.pos, 0.42, v.coord + v.laneOffset);
          _euler.set(0, v.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
        } else {
          _vec3.set(v.coord + v.laneOffset, 0.42, v.pos);
          _euler.set(0, v.dir > 0 ? 0 : Math.PI, 0);
        }
        _quat.setFromEuler(_euler);
        _scale.set(1, 1, 1);
        _mat4.compose(_vec3, _quat, _scale);
        this.vehicleMesh.setMatrixAt(i, _mat4);
      }
      this.vehicleMesh.instanceMatrix.needsUpdate = true;

      // 4. Advance instanced pedestrians
      for (let i = 0; i < this.pedestrians.length; i++) {
        const p = this.pedestrians[i];
        p.angle += p.speed * dt;
        _vec3.set(p.cx + Math.cos(p.angle) * p.radius, 0.48, p.cz + Math.sin(p.angle) * p.radius);
        _quat.identity();
        _scale.set(1, 1, 1);
        _mat4.compose(_vec3, _quat, _scale);
        this.pedestrianMesh.setMatrixAt(i, _mat4);
      }
      this.pedestrianMesh.instanceMatrix.needsUpdate = true;

      // 5. Animate rain particles when active
      if (this.rainPoints.visible) {
        const dropSpeed = this.currentState?.controls.weather === 'storm' ? 42 : 28;
        for (let i = 0; i < this.rainPositions.length; i += 3) {
          this.rainPositions[i + 1] -= dropSpeed * dt;
          if (this.rainPositions[i + 1] < 0) {
            this.rainPositions[i + 1] = 55;
          }
        }
        this.rainPoints.geometry.attributes.position.needsUpdate = true;
      }

      // 6. Subtle water shimmer & emergency beacon rotation
      const wMat = this.waterMesh.material as THREE.MeshStandardMaterial;
      wMat.emissiveIntensity = 0.22 + Math.sin(elapsed * 1.4) * 0.05;
      for (const cone of this.incidentMeshes) {
        cone.rotation.y += dt * 1.5;
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupEvents();
    this.controls.dispose();
    this.textures.dispose();
    this.envRenderTarget.dispose();

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
