import {
  Engine,
  Scene,
  Vector3,
  Color3,
  Color4,
  HemisphericLight,
  DirectionalLight,
  ArcRotateCamera,
  MeshBuilder,
  PBRMaterial,
  TransformNode,
  ShadowGenerator,
  VertexBuffer,
  VertexData
} from "@babylonjs/core";
import "./styles.css";
import { createVehicleController } from "./vehicle-controller.js";

const canvas = document.querySelector("#game-canvas");
const loadingBar = document.querySelector("#loading-bar");
const loadingLabel = document.querySelector("#loading-label");
const errorPanel = document.querySelector("#error-panel");
const errorMessage = document.querySelector("#error-message");

function setLoading(percent, message) {
  loadingBar.style.width = `${Math.max(0, Math.min(100, percent))}%`;
  loadingLabel.textContent = message;
}

function showError(error) {
  console.error("[OFFROAD RESCUE]", error);
  errorMessage.textContent = error?.message || "Your browser may not support the required 3D features.";
  errorPanel.hidden = false;
  loadingLabel.textContent = "Scene initialization failed";
}

function makePBR(scene, name, color, roughness = 0.9, metallic = 0) {
  const material = new PBRMaterial(name, scene);
  material.albedoColor = Color3.FromHexString(color);
  material.roughness = roughness;
  material.metallic = metallic;
  return material;
}

function terrainHeight(x, z) {
  const shoulder = Math.max(0, Math.abs(x) - 5) * 0.12;
  const ridgeA = Math.sin(x * 0.11 + z * 0.035) * 2.3;
  const ridgeB = Math.cos(z * 0.09 - x * 0.04) * 1.8;
  const rise = Math.min(1, Math.max(0, (Math.abs(x) - 4) / 12));
  return (ridgeA + ridgeB + shoulder) * rise;
}

function createTree(scene, x, z, scale = 1, materials, baseY = 0) {
  const trunk = MeshBuilder.CreateCylinder("tree-trunk", {
    height: 2.8 * scale,
    diameterTop: 0.22 * scale,
    diameterBottom: 0.42 * scale,
    tessellation: 7
  }, scene);
  trunk.position.set(x, baseY + 1.4 * scale, z);
  trunk.material = materials.bark;
  trunk.receiveShadows = true;

  const crown = MeshBuilder.CreateCylinder("pine-crown", {
    height: 4.1 * scale,
    diameterTop: 0,
    diameterBottom: 2.7 * scale,
    tessellation: 8
  }, scene);
  crown.position.set(x, baseY + 4.1 * scale, z);
  crown.material = materials.foliage;
  crown.receiveShadows = true;
  return [trunk, crown];
}

function createRock(scene, x, y, z, scale, material) {
  const rock = MeshBuilder.CreatePolyhedron("rock", { type: 1, size: scale }, scene);
  rock.position.set(x, y, z);
  rock.scaling.set(1.2, 0.75, 0.9);
  rock.rotation.set(0.13 * x, 0.7 * z, 0.08 * x);
  rock.material = material;
  rock.receiveShadows = true;
  return rock;
}

function createVehicle(scene, materials) {
  const root = new TransformNode("trail-scout-root", scene);

  const chassis = MeshBuilder.CreateBox("vehicle-chassis", {
    width: 2.15,
    height: 0.62,
    depth: 4.1
  }, scene);
  chassis.position.y = 1.08;
  chassis.parent = root;
  chassis.material = materials.vehiclePaint;
  chassis.receiveShadows = true;

  const cabin = MeshBuilder.CreateBox("vehicle-cabin", {
    width: 1.82,
    height: 1.02,
    depth: 1.95
  }, scene);
  cabin.position.set(0, 1.86, -0.25);
  cabin.parent = root;
  cabin.material = materials.vehiclePaint;
  cabin.receiveShadows = true;

  const glass = MeshBuilder.CreateBox("vehicle-glass", {
    width: 1.72,
    height: 0.73,
    depth: 1.83
  }, scene);
  glass.position.set(0, 1.9, -0.25);
  glass.parent = root;
  glass.material = materials.glass;

  const wheelPositions = [
    [-1.08, 0.62, 1.34],
    [1.08, 0.62, 1.34],
    [-1.08, 0.62, -1.35],
    [1.08, 0.62, -1.35]
  ];

  const wheels = wheelPositions.map(([x, y, z], index) => {
    const wheel = MeshBuilder.CreateCylinder(`wheel-${index}`, {
      diameter: 0.94,
      height: 0.34,
      tessellation: 20
    }, scene);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, y, z);
    wheel.parent = root;
    wheel.material = materials.rubber;
    wheel.receiveShadows = true;
    return wheel;
  });

  const bumper = MeshBuilder.CreateBox("front-bumper", {
    width: 2.28,
    height: 0.22,
    depth: 0.24
  }, scene);
  bumper.position.set(0, 0.83, 2.12);
  bumper.parent = root;
  bumper.material = materials.metal;

  return { root, meshes: [chassis, cabin, glass, ...wheels, bumper] };
}

async function createGame() {
  setLoading(8, "Checking browser graphics…");

  // Babylon.js v8 does not expose Engine.IsSupported() in this build.
  // Probe WebGL on a temporary canvas before creating the real engine.
  let webGLAvailable = false;
  try {
    const testCanvas = document.createElement("canvas");
    webGLAvailable = Boolean(
      testCanvas.getContext("webgl2") ||
      testCanvas.getContext("webgl") ||
      testCanvas.getContext("experimental-webgl")
    );
  } catch (webglError) {
    console.warn("[OFFROAD RESCUE] WebGL capability check failed:", webglError);
  }

  if (!webGLAvailable) {
    throw new Error("WebGL is not supported or is disabled in this browser. Please enable hardware acceleration or try a supported browser.");
  }

  const engine = new Engine(canvas, true, {
    preserveDrawingBuffer: false,
    stencil: true,
    adaptToDeviceRatio: true,
    powerPreference: "high-performance"
  });

  engine.setHardwareScalingLevel(Math.max(1, window.devicePixelRatio / 1.5));

  setLoading(20, "Building Pinewood Valley…");
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.48, 0.59, 0.62, 1);
  scene.ambientColor = new Color3(0.28, 0.3, 0.26);
  scene.collisionsEnabled = true;
  scene.fogMode = Scene.FOGMODE_EXP2;
  scene.fogDensity = 0.0022;
  scene.fogColor = new Color3(0.48, 0.59, 0.62);

  const camera = new ArcRotateCamera(
    "third-person-orbit-camera",
    -Math.PI / 2.35,
    Math.PI / 2.75,
    15,
    new Vector3(0, 1.2, 0),
    scene
  );
  camera.lowerRadiusLimit = 8;
  camera.upperRadiusLimit = 28;
  camera.lowerBetaLimit = 0.55;
  camera.upperBetaLimit = 1.42;
  camera.wheelPrecision = 45;
  camera.panningSensibility = 0;
  camera.attachControl(canvas, true);

  setLoading(36, "Preparing natural materials…");
  const materials = {
    ground: makePBR(scene, "pinewood-soil", "#514d3c", 1),
    road: makePBR(scene, "packed-dirt-road", "#78664a", 0.98),
    bark: makePBR(scene, "tree-bark", "#46372b", 1),
    foliage: makePBR(scene, "pine-needles", "#263f31", 1),
    rock: makePBR(scene, "granite-rock", "#666b66", 0.92),
    vehiclePaint: makePBR(scene, "rescue-vehicle-paint", "#b85c32", 0.34, 0.38),
    rubber: makePBR(scene, "tire-rubber", "#171a18", 0.96),
    metal: makePBR(scene, "brushed-metal", "#555d5b", 0.38, 0.78),
    glass: makePBR(scene, "dark-window-glass", "#263b3b", 0.16, 0.22)
  };

  setLoading(50, "Lighting the valley…");
  const ground = MeshBuilder.CreateGround("valley-ground", {
    width: 150,
    height: 150,
    subdivisions: 100
  }, scene);
  const terrainPositions = ground.getVerticesData(VertexBuffer.PositionKind);
  const terrainIndices = ground.getIndices();
  const terrainNormals = new Float32Array(terrainPositions.length);
  for (let i = 0; i < terrainPositions.length; i += 3) {
    terrainPositions[i + 1] = terrainHeight(terrainPositions[i], terrainPositions[i + 2]);
  }
  VertexData.ComputeNormals(terrainPositions, terrainIndices, terrainNormals);
  ground.updateVerticesData(VertexBuffer.PositionKind, terrainPositions);
  ground.updateVerticesData(VertexBuffer.NormalKind, terrainNormals);
  ground.refreshBoundingInfo();
  ground.material = materials.ground;
  ground.receiveShadows = true;

  const road = MeshBuilder.CreateGround("dirt-track", {
    width: 9,
    height: 95,
    subdivisions: 1
  }, scene);
  road.position.set(0, 0.025, -12);
  road.material = materials.road;
  road.receiveShadows = true;

  const hemi = new HemisphericLight("sky-fill", new Vector3(0, 1, 0), scene);
  hemi.intensity = 0.72;
  hemi.diffuse = new Color3(0.79, 0.83, 0.78);
  hemi.groundColor = new Color3(0.27, 0.29, 0.24);

  const sun = new DirectionalLight("late-afternoon-sun", new Vector3(-0.55, -1, 0.38), scene);
  sun.position = new Vector3(35, 55, -25);
  sun.intensity = 2.0;
  sun.diffuse = new Color3(1, 0.88, 0.69);

  const shadows = new ShadowGenerator(1024, sun);
  shadows.useBlurExponentialShadowMap = true;
  shadows.blurKernel = 16;

  setLoading(66, "Growing the forest…");
  const treePositions = [
    [-12, -18, 1.4], [-16, -5, 1.1], [-13, 10, 1.5], [-19, 24, 1.2],
    [12, -22, 1.3], [16, -8, 1.5], [13, 9, 1.2], [19, 25, 1.45],
    [-25, -32, 1.8], [25, -34, 1.6], [-29, 5, 1.7], [28, 8, 1.8],
    [-22, 35, 1.4], [23, 38, 1.5], [-8, 42, 1.3], [9, 46, 1.4]
  ];
  for (const [x, z, scale] of treePositions) {
    const [trunk, crown] = createTree(scene, x, z, scale, materials, terrainHeight(x, z));
    shadows.addShadowCaster(trunk);
    shadows.addShadowCaster(crown);
  }

  for (const [x, y, z, size] of [
    [-7, 0.55, -15, 1.6], [8, 0.6, -28, 1.8], [-10, 0.45, 17, 1.2],
    [11, 0.5, 24, 1.4], [-23, 0.7, -8, 2], [24, 0.65, 18, 1.9]
  ]) {
    const rock = createRock(scene, x, terrainHeight(x, z) + y, z, size, materials.rock);
    shadows.addShadowCaster(rock);
  }

  setLoading(82, "Preparing the rescue vehicle…");
  const vehicle = createVehicle(scene, materials);
  vehicle.root.position.set(0, 0, 8);
  camera.target = new Vector3(0, 1.1, 8);
  const driving = createVehicleController({ vehicle, camera, scene, terrainHeight });
  for (const mesh of vehicle.meshes) shadows.addShadowCaster(mesh);

  ground.receiveShadows = true;
  road.receiveShadows = true;
  scene.meshes.forEach((mesh) => {
    if (mesh !== ground && mesh !== road) mesh.receiveShadows = true;
  });

  setLoading(94, "Finalizing the scene…");
  scene.onBeforeRenderObservable.add(() => {
    driving.update(engine.getDeltaTime() / 1000);
    camera.target.copyFromFloats(
      vehicle.root.position.x,
      vehicle.root.position.y + 1.1,
      vehicle.root.position.z
    );
  });

  engine.runRenderLoop(() => {
    if (!scene.isDisposed) scene.render();
  });

  const resize = () => engine.resize();
  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", resize);

  setLoading(100, "3D foundation ready");
  window.setTimeout(() => {
    document.querySelector(".intro-panel").classList.add("ready");
  }, 450);

  return { engine, scene, camera, vehicle, driving };
}

createGame().catch(showError);
