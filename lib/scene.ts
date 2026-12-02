/**
 * three.js engine for the Build & Assess scroll experience.
 * Owns renderer, scene, GLB load, animation mixer and the baked camera.
 * Progress is scrubbed externally (0..1) — React drives, this renders.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export interface SceneHandle {
  /** Scrub the build + camera timeline. 0..1 */
  setProgress(p: number): void;
  /** Deterministic probe for tests / deep links */
  cameraPos(): [number, number, number];
  cameraRot(): [number, number, number, number];
  duration(): number;
  /** Project a world-space anchor to canvas pixels (three.js Y-up coords) */
  project(anchor: [number, number, number]): { x: number; y: number; onScreen: boolean };
  onReady(cb: () => void): void;
  onProgressLoad(cb: (frac: number) => void): void;
  dispose(): void;
}

export function createScene(canvas: HTMLCanvasElement): SceneHandle {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf2f0ec);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const sun = new THREE.DirectionalLight(0xfff1dd, 3.1);
  sun.position.set(9, 14, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -9;
  sun.shadow.camera.right = 9;
  sun.shadow.camera.top = 9;
  sun.shadow.camera.bottom = -9;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 40;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xeef2ff, 0xd8cfc2, 0.5));

  let mixer: THREE.AnimationMixer | null = null;
  let camNode: THREE.Camera | null = null;
  let clipDur = 0;
  let lastP = 0;
  let ready = false;
  const readyCbs: Array<() => void> = [];
  const loadCbs: Array<(f: number) => void> = [];

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  loader.load(
    "/build-and-assess.glb",
    (gltf) => {
      scene.add(gltf.scene);
      gltf.scene.traverse((o) => {
        if ((o as THREE.Camera).isCamera) camNode = o as THREE.Camera;
        if ((o as THREE.Mesh).isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      mixer = new THREE.AnimationMixer(gltf.scene);
      const clip = gltf.animations[0];
      clipDur = clip?.duration ?? 0;
      if (clip) mixer.clipAction(clip).play();
      mixer.setTime(0);
      ready = true;
      resize();
      render(0);
      readyCbs.forEach((cb) => cb());
    },
    (e) => {
      if (e.total > 0) {
        const frac = e.loaded / e.total;
        loadCbs.forEach((cb) => cb(frac));
      }
    },
    (err) => {
      console.error("GLB load failed", err);
      loadCbs.forEach((cb) => cb(-1));
    },
  );

  function render(p: number) {
    lastP = p;
    if (mixer && clipDur > 0) mixer.setTime(p * clipDur);
    if (camNode) renderer.render(scene, camNode);
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    if (camNode) {
      const cam = camNode as THREE.PerspectiveCamera;
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    }
    if (ready) render(lastP);
  }
  window.addEventListener("resize", resize);

  const projV = new THREE.Vector3();
  return {
    setProgress: render,
    cameraPos: () => {
      const v = camNode?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3();
      return [v.x, v.y, v.z];
    },
    cameraRot: () => {
      const q = camNode?.getWorldQuaternion(new THREE.Quaternion()) ?? new THREE.Quaternion();
      return [q.x, q.y, q.z, q.w];
    },
    duration: () => clipDur,
    project(anchor) {
      if (!camNode) return { x: 0, y: 0, onScreen: false };
      projV.set(anchor[0], anchor[1], anchor[2]).project(camNode);
      const x = (projV.x * 0.5 + 0.5) * window.innerWidth;
      const y = (-projV.y * 0.5 + 0.5) * window.innerHeight;
      const onScreen =
        projV.z < 1 && x > -40 && x < window.innerWidth + 40 && y > 0 && y < window.innerHeight;
      return { x, y, onScreen };
    },
    onReady: (cb) => (ready ? cb() : readyCbs.push(cb)),
    onProgressLoad: (cb) => loadCbs.push(cb),
    dispose() {
      window.removeEventListener("resize", resize);
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
