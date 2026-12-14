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
  DynamicTexture,
  PointLight,
  TransformNode,
  ShadowGenerator,
  VertexBuffer,
  VertexData,
  Texture,
  SceneLoader
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import "./styles.css";
import "./lobby.js";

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

function createTerrainTexture(scene) {
  const texture = new DynamicTexture("pinewood-ground-albedo", { width: 512, height: 512 }, scene, false);
  const ctx = texture.getContext();
  const image = ctx.createImageData(512, 512);
  let seed = 9137;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const i = (y * 512 + x) * 4;
      const broad = Math.sin(x * .035) * 5 + Math.cos(y * .027) * 7;
      const grain = (random() - .5) * 36;
      const fleck = random() > .985 ? 18 : 0;
      image.data[i] = Math.max(0, Math.min(255, 79 + broad + grain + fleck));
      image.data[i + 1] = Math.max(0, Math.min(255, 76 + broad * .8 + grain + fleck));
      image.data[i + 2] = Math.max(0, Math.min(255, 58 + broad * .55 + grain * .72));
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  texture.update(false);
  texture.wrapU = Texture.WRAP_ADDRESSMODE;
  texture.wrapV = Texture.WRAP_ADDRESSMODE;
  texture.uScale = 16;
  texture.vScale = 16;
  return texture;
}

function terrainHeight(x, z) {
  const shoulder = Math.pow(Math.max(0, Math.abs(x) - 7), 1.22) * 0.22;
  const ridgeA = Math.sin(x * 0.11 + z * 0.035) * 3.1;
  const ridgeB = Math.cos(z * 0.09 - x * 0.04) * 2.4;
  const rise = Math.min(1, Math.max(0, (Math.abs(x) - 4) / 12));
  return (ridgeA + ridgeB + shoulder) * rise;
}

function createTree(scene, x, z, scale = 1, materials, baseY = 0) {
  const parts = [];
  const trunk = MeshBuilder.CreateCylinder("pine-trunk", {
    height: 3.2 * scale, diameterTop: .18 * scale, diameterBottom: .46 * scale, tessellation: 10
  }, scene);
  trunk.position.set(x, baseY + 1.6 * scale, z);
  trunk.material = materials.bark;
  trunk.receiveShadows = true;
  parts.push(trunk);

  // Layered, irregular boughs create a fuller conifer silhouette.
  for (let tier = 0; tier < 4; tier++) {
    const height = (3.2 + tier * .78) * scale;
    const width = (2.85 - tier * .43) * scale;
    const crown = MeshBuilder.CreateCylinder("pine-bough-tier", {
      height: (2.8 - tier * .25) * scale,
      diameterTop: .08 * scale,
      diameterBottom: width,
      tessellation: 12
    }, scene);
    crown.position.set(x + Math.sin(tier * 2.1 + x) * .12 * scale, baseY + height, z + Math.cos(tier * 1.7 + z) * .12 * scale);
    crown.rotation.y = tier * .8 + x * .13;
    crown.material = tier % 2 ? materials.foliageLight : materials.foliage;
    crown.receiveShadows = true;
    parts.push(crown);
  }
  return parts;
}

function createWindingRoad(scene, material) {
  const left = [], right = [];
  const segments = 80;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const z = 34 - t * 100;
    const x = Math.sin(t * Math.PI * 2.15) * 5.2 + Math.sin(t * 8.5) * .65;
    const width = 4.4 + Math.sin(t * Math.PI) * .9;
    const y = terrainHeight(x, z) + .075;
    left.push(new Vector3(x - width, y, z));
    right.push(new Vector3(x + width, y, z));
  }
  const road = MeshBuilder.CreateRibbon("winding-mountain-road", {pathArray:[left,right], sideOrientation:MeshBuilder.DOUBLESIDE, closeArray:false, closePath:false}, scene);
  road.material = material;
  road.receiveShadows = true;
  return road;
}

function addRoadDetails(scene, roadMaterial, shoulderMaterial) {
  const edgeMat = makePBR(scene,"road-edge-gravel","#887b60",.98);
  const paths = [];
  for (const side of [-1,1]) {
    const points=[];
    for(let i=0;i<=80;i++){
      const t=i/80,z=34-t*100,x=Math.sin(t*Math.PI*2.15)*5.2+Math.sin(t*8.5)*.65+side*4.7;
      points.push(new Vector3(x,terrainHeight(x,z)+.045,z));
    }
    paths.push(points);
  }
  for(const points of paths){
    const edge=MeshBuilder.CreateTube("road-gravel-shoulder",{path:points,radius:.16,tessellation:5},scene);
    edge.material=edgeMat;edge.receiveShadows=true;
  }
  // Small roadside stones and scrub clusters; kept outside the driving lane.
  for(let i=0;i<72;i++){
    const t=((i*37)%101)/100,z=30-t*95;
    const center=Math.sin(t*Math.PI*2.15)*5.2+Math.sin(t*8.5)*.65;
    const side=i%2?1:-1,x=center+side*(5.3+(i%5)*.55);
    const y=terrainHeight(x,z);
    const pebble=MeshBuilder.CreatePolyhedron("roadside-gravel",{type:i%3===0?2:1,size:.16+(i%4)*.07},scene);
    pebble.position.set(x,y+.08,z);pebble.scaling.set(1.2,.65,.9);pebble.rotation.y=i*1.7;pebble.material=shoulderMaterial;
  }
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

function createRescueBase(scene, materials) {
  const concrete=makePBR(scene,"base-concrete","#555a52",.92);
  const dark=makePBR(scene,"base-structure-metal","#252e2a",.52,.62);
  const trim=makePBR(scene,"base-amber-trim","#c18b3e",.48,.3);
  const wall=makePBR(scene,"hangar-wall","#73776d",.88);
  const glass=makePBR(scene,"hangar-window","#243c3d",.2,.25);
  const floor=MeshBuilder.CreateGround("rescue-base-apron",{width:30,height:22},scene);
  floor.position.set(0,.035,-5);floor.material=concrete;floor.receiveShadows=true;
  const add=(name,size,pos,mat)=>{
    const m=MeshBuilder.CreateBox(name,size,scene);m.position.set(...pos);m.material=mat;m.receiveShadows=true;return m;
  };
  add("hangar-back-wall",{width:17,height:5.6,depth:.42},[0,2.8,-14],wall);
  add("hangar-left-wall",{width:.42,height:5.6,depth:10},[-8.3,2.8,-9],wall);
  add("hangar-right-wall",{width:.42,height:5.6,depth:10},[8.3,2.8,-9],wall);
  add("hangar-roof",{width:17.2,height:.38,depth:10.5},[0,5.7,-9],dark);
  add("hangar-front-beam",{width:17,height:.42,depth:.5},[0,5.15,-4],trim);
  for(const x of [-7.9,-5.5,5.5,7.9])add("hangar-support",{width:.34,height:5.1,depth:.38},[x,2.55,-4.2],dark);
  add("workshop-door-left",{width:3.1,height:3.8,depth:.12},[-6.8,2,-3.72],dark);
  add("workshop-door-right",{width:3.1,height:3.8,depth:.12},[6.8,2,-3.72],dark);
  for(const x of [-6.8,6.8])add("workshop-window",{width:2.4,height:1.1,depth:.08},[x,3.65,-3.62],glass);
  add("rescue-base-sign",{width:5.8,height:1.15,depth:.16},[0,4.25,-3.68],dark);
  add("rescue-base-sign-accent",{width:5.35,height:.07,depth:.18},[0,3.72,-3.58],trim);
  const signFace=MeshBuilder.CreatePlane("rescue-base-sign-face",{width:5.45,height:.88},scene);
  signFace.position.set(0,4.28,-3.575);
  const signTexture=new DynamicTexture("rescue-base-sign-texture",{width:1024,height:180},scene,false);
  const ctx=signTexture.getContext();
  ctx.clearRect(0,0,1024,180);
  ctx.fillStyle="#e6c47d";ctx.font="900 76px Arial";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillText("RESCUE OPERATIONS",512,90);
  signTexture.update();
  const signMat=new PBRMaterial("rescue-base-sign-material",scene);
  signMat.albedoTexture=signTexture;signMat.emissiveColor=new Color3(.32,.25,.12);signFace.material=signMat;
  const light=new PBRMaterial("hangar-led-emission",scene);
  light.albedoColor=new Color3(1,.82,.52);light.emissiveColor=new Color3(.9,.62,.25);
  for(const x of [-5,0,5])add("hangar-ceiling-light",{width:2.2,height:.07,depth:.22},[x,5.42,-5.5],light);
  for(const x of [-10,10]){
    const pole=MeshBuilder.CreateCylinder("yard-floodlight-pole",{height:7,diameter:.16,tessellation:10},scene);
    pole.position.set(x,3.5,-1);pole.material=dark;
    add("yard-floodlight",{width:.9,height:.3,depth:.45},[x,7,-1],light);
    const glow=new PointLight("yard-floodlight-glow",new Vector3(x,6.65,-1),scene);
    glow.diffuse=new Color3(1,.78,.48);glow.intensity=.42;glow.range=18;
  }
  const stripe=makePBR(scene,"parking-line-paint","#d0b36c",.8);
  for(const x of [-5.4,5.4])add("parking-bay-line",{width:.09,height:.025,depth:8},[x,.065,3],stripe);
  return {floor};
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

  const details=[];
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
    // Raised all-terrain tread blocks around each tyre for a chunky rescue-4x4 profile.
    for(let tread=0;tread<16;tread++){
      const angle=tread*Math.PI*2/16;
      const lug=MeshBuilder.CreateBox("all-terrain-tyre-tread",{width:.37,height:.12,depth:.19},scene);
      lug.position.set(x,y+Math.cos(angle)*.46,z+Math.sin(angle)*.46);
      lug.rotation.x=angle;
      lug.parent=root;lug.material=materials.rubber;details.push(lug);
    }
    return wheel;
  });

  const bumper = MeshBuilder.CreateBox("front-bumper", {width:2.28,height:.22,depth:.24}, scene);
  bumper.position.set(0,.83,2.12); bumper.parent=root; bumper.material=materials.metal;
  const addBox=(name,size,pos,material)=>{
    const mesh=MeshBuilder.CreateBox(name,size,scene);mesh.position.set(...pos);mesh.parent=root;mesh.material=material;details.push(mesh);return mesh;
  };
  addBox("front-grille",{width:1.02,height:.34,depth:.045},[0,1.12,2.075],materials.metal);
  addBox("bull-bar-top",{width:2.18,height:.09,depth:.12},[0,1.35,2.2],materials.metal);
  addBox("bull-bar-left",{width:.09,height:.62,depth:.12},[-1.02,1.08,2.2],materials.metal);
  addBox("bull-bar-right",{width:.09,height:.62,depth:.12},[1.02,1.08,2.2],materials.metal);
  addBox("winch-housing",{width:.48,height:.25,depth:.2},[0,.91,2.29],materials.metal);
  const lampMat=new PBRMaterial("warm-led-lamps",scene);
  lampMat.albedoColor=new Color3(.95,.82,.55);lampMat.emissiveColor=new Color3(.75,.52,.22);
  addBox("headlamp-left",{width:.32,height:.2,depth:.06},[-.77,1.38,2.08],lampMat);
  addBox("headlamp-right",{width:.32,height:.2,depth:.06},[.77,1.38,2.08],lampMat);
  addBox("roof-rack-base",{width:1.92,height:.08,depth:2.12},[0,2.42,-.25],materials.metal);
  addBox("roof-rack-front",{width:1.92,height:.13,depth:.08},[0,2.52,.78],materials.metal);
  addBox("roof-rack-back",{width:1.92,height:.13,depth:.08},[0,2.52,-1.28],materials.metal);
  addBox("roof-light-bar",{width:1.35,height:.12,depth:.13},[0,2.58,.15],lampMat);
  addBox("snorkel",{width:.12,height:1.2,depth:.12},[-.91,1.95,1.25],materials.metal);
  addBox("side-step-left",{width:.18,height:.12,depth:2.2},[-1.14,.69,-.05],materials.metal);
  addBox("side-step-right",{width:.18,height:.12,depth:2.2},[1.14,.69,-.05],materials.metal);
  addBox("mirror-left",{width:.16,height:.13,depth:.28},[-1.04,1.83,.76],materials.metal);
  addBox("mirror-right",{width:.16,height:.13,depth:.28},[1.04,1.83,.76],materials.metal);
  addBox("hood-panel",{width:1.68,height:.1,depth:1.05},[0,1.43,1.48],materials.vehiclePaint);
  // Rescue livery, side glazing, door seams and utility hardware.
  const stripeMat=makePBR(scene,"rescue-amber-livery","#e2b34f",.42,.18);
  addBox("bonnet-rescue-stripe",{width:.22,height:.018,depth:.92},[.55,1.49,1.5],stripeMat);
  addBox("left-side-rescue-stripe",{width:.018,height:.16,depth:2.4},[-1.095,1.28,-.05],stripeMat);
  addBox("right-side-rescue-stripe",{width:.018,height:.16,depth:2.4},[1.095,1.28,-.05],stripeMat);
  for(const x of [-.93,.93]){
    addBox("front-side-window",{width:.035,height:.54,depth:.72},[x,1.94,.48],materials.glass);
    addBox("rear-side-window",{width:.035,height:.54,depth:.7},[x,1.94,-.52],materials.glass);
    addBox("door-seam",{width:.025,height:.72,depth:.025},[x,1.32,-.05],materials.metal);
    addBox("recovery-hook",{width:.16,height:.1,depth:.24},[x,.58,2.22],materials.metal);
  }
  addBox("roof-equipment-crate",{width:.58,height:.28,depth:.62},[-.52,2.63,-.28],materials.metal);
  addBox("roof-rescue-board",{width:.38,height:.12,depth:1.35},[.53,2.64,-.25],stripeMat);
  addBox("hood-center-ridge",{width:.09,height:.07,depth:.85},[0,1.51,1.5],materials.metal);
  addBox("front-skid-plate",{width:1.45,height:.1,depth:.42},[0,.68,2.18],materials.metal);
  for(const x of [-.42,-.14,.14,.42]) addBox("grille-vertical-slat",{width:.055,height:.3,depth:.055},[x,1.12,2.11],materials.metal);
  for(const x of [-1.12,1.12]){
    addBox("wheel-arch-flare",{width:.16,height:.22,depth:1.28},[x,1.02,1.34],materials.metal);
    addBox("rear-wheel-arch-flare",{width:.16,height:.22,depth:1.28},[x,1.02,-1.35],materials.metal);
    addBox("door-handle",{width:.24,height:.055,depth:.055},[x*.88,1.72,-.38],materials.metal);
    addBox("rear-quarter-guard",{width:.12,height:.62,depth:.7},[x*.99,1.24,-1.12],materials.vehiclePaint);
  }
  const hubMat=makePBR(scene,"wheel-hub-steel","#9a9d91",.32,.82);
  for(const [x,y,z] of wheelPositions){
    const hub=MeshBuilder.CreateCylinder("wheel-hub",{diameter:.38,height:.37,tessellation:16},scene);
    hub.rotation.z=Math.PI/2;hub.position.set(x+(x<0?-.19:.19),y,z);hub.parent=root;hub.material=hubMat;details.push(hub);
  }
  addBox("rear-bumper",{width:2.2,height:.2,depth:.2},[0,.82,-2.12],materials.metal);
  addBox("rear-left-tail-lamp",{width:.22,height:.42,depth:.08},[-.88,1.22,-2.1],lampMat);
  addBox("rear-right-tail-lamp",{width:.22,height:.42,depth:.08},[.88,1.22,-2.1],lampMat);
  addBox("rescue-equipment-case",{width:.7,height:.32,depth:.7},[.55,2.55,-.25],materials.metal);
  addBox("roof-antenna",{width:.035,height:.8,depth:.035},[-.72,2.86,-.9],materials.metal);
  const beaconRed=new PBRMaterial("roof-beacon-red",scene);
  beaconRed.albedoColor=new Color3(.7,.04,.025);beaconRed.emissiveColor=new Color3(.8,.035,.015);
  const beaconBlue=new PBRMaterial("roof-beacon-blue",scene);
  beaconBlue.albedoColor=new Color3(.025,.12,.65);beaconBlue.emissiveColor=new Color3(.025,.08,.8);
  for(const [x,mat] of [[-.28,beaconRed],[.28,beaconBlue]]){
    const beacon=MeshBuilder.CreateSphere("roof-emergency-beacon",{diameter:.2},scene);
    beacon.position.set(x,2.72,.15);beacon.parent=root;beacon.material=mat;details.push(beacon);
  }
  const spare=MeshBuilder.CreateCylinder("rear-spare-tyre",{diameter:.86,height:.28,tessellation:24},scene);
  spare.rotation.z=Math.PI/2;spare.position.set(0,1.18,-2.08);spare.parent=root;spare.material=materials.rubber;details.push(spare);

  // Step 1 visual pass: layered wheel hardware, fender tubing and practical rescue fittings.
  const rimMat=makePBR(scene,"alloy-wheel-rim","#858d87",.3,.86);
  const rimDark=makePBR(scene,"wheel-recess-dark","#252b28",.55,.55);
  for(const [x,y,z] of wheelPositions){
    const side=x<0?-1:1;
    const rim=MeshBuilder.CreateCylinder("alloy-wheel-face",{diameter:.59,height:.39,tessellation:24},scene);
    rim.rotation.z=Math.PI/2;rim.position.set(x+side*.205,y,z);rim.parent=root;rim.material=rimDark;details.push(rim);
    const center=MeshBuilder.CreateCylinder("alloy-wheel-center-cap",{diameter:.27,height:.405,tessellation:20},scene);
    center.rotation.z=Math.PI/2;center.position.set(x+side*.214,y,z);center.parent=root;center.material=rimMat;details.push(center);
    for(let bolt=0;bolt<5;bolt++){
      const a=bolt*Math.PI*2/5;
      const nut=MeshBuilder.CreateCylinder("wheel-lug-nut",{diameter:.065,height:.42,tessellation:8},scene);
      nut.rotation.z=Math.PI/2;
      nut.position.set(x+side*.22,y+Math.cos(a)*.19,z+Math.sin(a)*.19);
      nut.parent=root;nut.material=materials.metal;details.push(nut);
    }
    const arch=[];
    for(let step=0;step<=18;step++){
      const a=Math.PI*step/18;
      arch.push(new Vector3(x+side*.105,y+Math.cos(a)*.59,z+Math.sin(a)*.59));
    }
    const fender=MeshBuilder.CreateTube("raised-wheel-arch-trim",{path:arch,radius:.045,tessellation:8},scene);
    fender.parent=root;fender.material=rimMat;details.push(fender);
  }

  // Windshield frame, wipers, recovery cable and rear utility fittings.
  for(const x of [-.79,.79]){
    addBox("windshield-pillar",{width:.075,height:.83,depth:.11},[x,1.94,.73],materials.metal);
    addBox("windshield-wiper",{width:.62,height:.035,depth:.045},[x*.48,1.53,1.78],materials.metal);
    addBox("door-hinge-upper",{width:.07,height:.16,depth:.07},[x*1.13,1.62,.32],rimMat);
    addBox("door-hinge-lower",{width:.07,height:.16,depth:.07},[x*1.13,1.08,.32],rimMat);
  }
  addBox("front-winch-fairlead",{width:.62,height:.13,depth:.08},[0,.91,2.43],rimMat);
  const winchCable=MeshBuilder.CreateTube("front-winch-cable",{path:[new Vector3(0,.91,2.45),new Vector3(0,.78,2.72),new Vector3(0,.58,2.9)],radius:.025,tessellation:6},scene);
  winchCable.parent=root;winchCable.material=rimDark;details.push(winchCable);
  addBox("front-recovery-hook",{width:.18,height:.1,depth:.22},[0,.52,2.88],materials.metal);
  addBox("rear-tow-hitch",{width:.32,height:.16,depth:.48},[0,.67,-2.28],materials.metal);
  addBox("rear-tow-ball",{width:.16,height:.16,depth:.16},[0,.59,-2.53],rimMat);
  addBox("fuel-filler-cap",{width:.12,height:.12,depth:.035},[1.105,1.48,-.94],rimMat);
  addBox("roof-rack-side-left",{width:.08,height:.14,depth:1.95},[-.91,2.53,-.25],materials.metal);
  addBox("roof-rack-side-right",{width:.08,height:.14,depth:1.95},[.91,2.53,-.25],materials.metal);

  const rescueLabelTexture=new DynamicTexture("vehicle-rescue-side-label",{width:512,height:128},scene,false);
  const labelContext=rescueLabelTexture.getContext();
  labelContext.clearRect(0,0,512,128);
  labelContext.fillStyle="#f3e7c9";labelContext.font="900 66px Arial";labelContext.textAlign="center";labelContext.textBaseline="middle";
  labelContext.fillText("RESCUE 04",256,66);rescueLabelTexture.update();
  const labelMat=new PBRMaterial("vehicle-rescue-side-label-material",scene);
  labelMat.albedoTexture=rescueLabelTexture;labelMat.emissiveColor=new Color3(.16,.14,.1);labelMat.backFaceCulling=false;
  for(const side of [-1,1]){
    const label=MeshBuilder.CreatePlane("rescue-vehicle-door-marking",{width:1.08,height:.27,sideOrientation:MeshBuilder.DOUBLESIDE},scene);
    label.position.set(side*1.115,1.34,-.34);label.rotation.y=side*Math.PI/2;label.parent=root;label.material=labelMat;details.push(label);
  }
  // Rounded rescue styling pass: lamps, windscreen framing, fender guards and recovery hardware.
  const lampGlass=new PBRMaterial("round-rescue-lamp-glass",scene);
  lampGlass.albedoColor=new Color3(1,.88,.62);
  lampGlass.emissiveColor=new Color3(.9,.66,.3);
  lampGlass.roughness=.18;
  for(const x of [-.78,.78]){
    const head=MeshBuilder.CreateCylinder("round-front-headlamp",{diameter:.34,height:.11,tessellation:24},scene);
    head.rotation.x=Math.PI/2;head.position.set(x,1.39,2.13);head.parent=root;head.material=lampGlass;details.push(head);
    const bezel=MeshBuilder.CreateTorus("headlamp-metal-bezel",{diameter:.4,thickness:.055,tessellation:24},scene);
    bezel.position.set(x,1.39,2.19);bezel.parent=root;bezel.material=rimMat;details.push(bezel);
  }
  for(const x of [-.53,.53]){
    const fog=MeshBuilder.CreateSphere("bumper-fog-lamp",{diameter:.2,segments:16},scene);
    fog.scaling.set(1,.82,.55);fog.position.set(x,.88,2.29);fog.parent=root;fog.material=lampGlass;details.push(fog);
  }
  // Slanted front windscreen and visible pillars break up the squared cabin silhouette.
  const windscreen=MeshBuilder.CreatePlane("front-windscreen",{width:1.55,height:.73,sideOrientation:MeshBuilder.DOUBLESIDE},scene);
  windscreen.position.set(0,1.94,.765);windscreen.rotation.x=-.18;windscreen.parent=root;windscreen.material=materials.glass;details.push(windscreen);
  for(const x of [-.86,.86]){
    const pillar=MeshBuilder.CreateCylinder("windscreen-pillar",{height:1.04,diameter:.095,tessellation:10},scene);
    pillar.position.set(x,1.92,.72);pillar.rotation.x=-.18;pillar.parent=root;pillar.material=materials.vehiclePaint;details.push(pillar);
    const guard=MeshBuilder.CreateTube("front-fender-tube",{path:[new Vector3(x*1.02,.93,1.92),new Vector3(x*1.08,1.5,1.65),new Vector3(x*1.08,1.5,1.02),new Vector3(x*1.02,.93,.78)],radius:.055,tessellation:8},scene);
    guard.parent=root;guard.material=rimMat;details.push(guard);
  }
  const frontPlate=MeshBuilder.CreateBox("rescue-front-number-plate",{width:.62,height:.16,depth:.035},scene);
  frontPlate.position.set(0,.99,2.34);frontPlate.parent=root;frontPlate.material=materials.metal;details.push(frontPlate);
  const roofBeaconBar=MeshBuilder.CreateBox("full-width-emergency-lightbar",{width:1.35,height:.13,depth:.22},scene);
  roofBeaconBar.position.set(0,2.69,.2);roofBeaconBar.parent=root;roofBeaconBar.material=rimDark;details.push(roofBeaconBar);
  for(const x of [-.48,-.16,.16,.48]){
    const led=MeshBuilder.CreateSphere("lightbar-led",{diameter:.15,segments:12},scene);
    led.position.set(x,2.77,.2);led.parent=root;led.material=x<0?beaconRed:beaconBlue;details.push(led);
  }
  return {root,meshes:[chassis,cabin,glass,...wheels,bumper,...details]};
}


function createCinematicLandmarks(scene, materials, shadows) {
  const stone = makePBR(scene,"distant-mountain-stone","#56645f",.98);
  const snow = makePBR(scene,"mountain-snow","#d9ded8",.82);
  const towerMetal = makePBR(scene,"watchtower-weathered-wood","#493b2b",.9);
  const towerDark = makePBR(scene,"tower-dark-metal","#242c29",.48,.5);
  const rescueRed = makePBR(scene,"helicopter-rescue-red","#b83d2e",.36,.3);
  const helicopterGlass = makePBR(scene,"helicopter-glass","#19383c",.16,.35);
  const water = new PBRMaterial("waterfall-water",scene);
  water.albedoColor=new Color3(.24,.58,.68);
  water.emissiveColor=new Color3(.035,.12,.16);
  water.roughness=.22;
  water.alpha=.82;
  water.backFaceCulling=false;

  // Layered mountain silhouettes create a deep valley horizon.
  const peaks=[[-39,-58,25,42],[-22,-67,28,51],[1,-73,32,57],[27,-66,27,49],[47,-53,23,40]];
  for(const [x,z,r,h] of peaks){
    const mountain=MeshBuilder.CreatePolyhedron("jagged-alpine-mountain",{type:2,size:1},scene);
    mountain.position.set(x,h*.43-1,z);
    mountain.scaling.set(r*.95,h*.78,r*.72);
    mountain.rotation.y=x*.013;
    mountain.material=stone;
    mountain.receiveShadows=true;
    const snowCap=MeshBuilder.CreatePolyhedron("broken-snow-peak",{type:1,size:1},scene);
    snowCap.position.set(x,h*.79-1,z-.12);
    snowCap.scaling.set(r*.58,h*.34,r*.48);
    snowCap.rotation.y=mountain.rotation.y+.24;
    snowCap.material=snow;
    snowCap.receiveShadows=true;
    // Snow tongues descend irregularly from the summit instead of forming a flat cone band.
    for(let tongue=0;tongue<3;tongue++){
      const drift=MeshBuilder.CreatePolyhedron("mountain-snow-drift",{type:1,size:1},scene);
      drift.position.set(x+(tongue-1)*r*.24,h*(.59+((tongue%2)*.06)),z+r*(tongue===1?.18:-.12));
      drift.scaling.set(r*.19,h*.22,r*.13);
      drift.rotation.set(.12*tongue,mountain.rotation.y,.16*(tongue-1));
      drift.material=snow;
    }
  }


  // Broad, irregular rock faces add a more natural mountain-wall silhouette behind the rescue valley.
  const ridgeMat=makePBR(scene,"near-valley-ridge-rock","#46544e",.98);
  const ridgeFaces=[[-25,13,-35,15,24,12],[-18,17,-46,18,30,15],[29,14,-38,17,27,13],[25,18,-52,20,34,16],[-39,10,-22,14,20,11],[40,11,-20,15,22,12]];
  for(const [x,y,z,sx,sy,sz] of ridgeFaces){
    const ridge=MeshBuilder.CreatePolyhedron("jagged-valley-ridge",{type:2,size:1},scene);
    ridge.position.set(x,y,z);ridge.scaling.set(sx,sy,sz);ridge.rotation.set(.08*x,.11*z,.04*x);
    ridge.material=ridgeMat;ridge.receiveShadows=true;
  }

  // Waterfall cliff, falling water sheet and a reflective pool.
  const cliff=MeshBuilder.CreateBox("waterfall-cliff",{width:17,height:27,depth:6},scene);
  cliff.position.set(9,12,-32);cliff.material=stone;
  const fall=MeshBuilder.CreatePlane("waterfall-sheet",{width:5.8,height:19,sideOrientation:MeshBuilder.DOUBLESIDE},scene);
  fall.position.set(7.8,10.1,-28.8);fall.material=water;
  const pool=MeshBuilder.CreateDisc("waterfall-pool",{radius:7,tessellation:48},scene);
  pool.rotation.x=Math.PI/2;pool.position.set(8.2,0.12,-22.5);pool.scaling.x=1.7;pool.material=water;

  // Layered cliff outcrops break up the flat cliff silhouette and frame the falls.
  const cliffRock=makePBR(scene,"waterfall-cliff-outcrop","#46534d",.96);
  const cliffLedge=makePBR(scene,"waterfall-wet-rock","#354640",.72);
  for(const [x,y,z,size] of [
    [4.2,2.2,-30,4.1],[6.1,7.5,-33,3.3],[16.8,3.1,-31,4.5],
    [18.4,8.8,-34,3.6],[5.2,14.5,-34,3.8],[17.2,16.2,-32,3.4],
    [8.2,1.1,-24,2.2],[13.4,1.35,-24.8,2.5]
  ]){
    const outcrop=MeshBuilder.CreatePolyhedron("waterfall-cliff-outcrop",{type:1,size},scene);
    outcrop.position.set(x,y,z);outcrop.scaling.set(1.25,.9,.72);outcrop.rotation.set(.12*x,.17*z,.08*y);
    outcrop.material=cliffRock;outcrop.receiveShadows=true;
  }
  const poolFoam=makePBR(scene,"waterfall-pool-foam","#a9c4bd",.3);
  poolFoam.alpha=.42;poolFoam.emissiveColor=new Color3(.08,.12,.1);
  for(const [x,z,r] of [[8.1,-21.5,1.7],[11.2,-20.4,2.2],[14,-23,1.45],[9.8,-25,1.25]]){
    const foam=MeshBuilder.CreateDisc("waterfall-pool-foam",{radius:r,tessellation:28},scene);
    foam.rotation.x=Math.PI/2;foam.position.set(x,.19,z);foam.scaling.x=1.65;foam.material=poolFoam;
  }
  const wetShelf=MeshBuilder.CreateBox("waterfall-wet-rock-shelf",{width:9,height:.38,depth:2.2},scene);
  wetShelf.position.set(8.2,.42,-27.2);wetShelf.rotation.x=-.08;wetShelf.material=cliffLedge;

  // Timber rescue lookout tower on the right side of the valley.
  const towerX=17,towerZ=-25;
  const addBox=(name,size,pos,mat)=>{
    const m=MeshBuilder.CreateBox(name,size,scene);m.position.set(...pos);m.material=mat;return m;
  };
  for(const x of [towerX-2.2,towerX+2.2]) for(const z of [towerZ-2,towerZ+2]){
    const leg=MeshBuilder.CreateBox("lookout-tower-leg",{width:.34,height:10,depth:.34},scene);
    leg.position.set(x,5,z);leg.material=towerMetal;
  }
  for(const y of [1.2,4.8,8.6]){
    addBox("lookout-tower-crossbeam",{width:5,height:.22,depth:.22},[towerX,y,towerZ-2],towerDark);
    addBox("lookout-tower-crossbeam",{width:5,height:.22,depth:.22},[towerX,y,towerZ+2],towerDark);
    addBox("lookout-tower-sidebeam",{width:.22,height:.22,depth:4},[towerX-2.2,y,towerZ],towerDark);
    addBox("lookout-tower-sidebeam",{width:.22,height:.22,depth:4},[towerX+2.2,y,towerZ],towerDark);
  }
  addBox("lookout-platform",{width:5.4,height:.35,depth:5},[towerX,8.8,towerZ],towerMetal);
  addBox("lookout-cabin",{width:4.3,height:2.5,depth:3.8},[towerX,10.15,towerZ],towerMetal);
  addBox("lookout-roof",{width:5.1,height:.3,depth:4.6},[towerX,11.55,towerZ],towerDark);
  addBox("lookout-rescue-banner",{width:2.6,height:2.4,depth:.12},[towerX+2.8,6.9,towerZ+1.4],rescueRed);
  const beaconMat=new PBRMaterial("tower-warning-beacon",scene);
  beaconMat.emissiveColor=new Color3(1,.08,.025);beaconMat.albedoColor=new Color3(.8,.05,.02);
  const beacon=MeshBuilder.CreateSphere("tower-beacon",{diameter:.42},scene);
  beacon.position.set(towerX,12,towerZ);beacon.material=beaconMat;

  // Low-poly rescue helicopter silhouette with animated main and tail rotors.
  const heli=new TransformNode("rescue-helicopter-root",scene);
  const body=MeshBuilder.CreateSphere("helicopter-fuselage",{diameter:1},scene);
  body.scaling.set(1.35,.78,2.65);body.parent=heli;body.material=rescueRed;
  const nose=MeshBuilder.CreateSphere("helicopter-nose",{diameter:1},scene);
  nose.scaling.set(1.12,.72,1.05);nose.position.z=2.1;nose.parent=heli;nose.material=helicopterGlass;
  const tail=MeshBuilder.CreateCylinder("helicopter-tail-boom",{height:4.1,diameter:.25,tessellation:12},scene);
  tail.rotation.x=Math.PI/2;tail.position.z=-3.05;tail.parent=heli;tail.material=rescueRed;
  const skidMat=towerDark;
  for(const x of [-1.15,1.15]){
    const skid=MeshBuilder.CreateCylinder("helicopter-skid",{height:3.8,diameter:.12,tessellation:10},scene);
    skid.rotation.z=Math.PI/2;skid.position.set(x,-1,-.1);skid.parent=heli;skid.material=skidMat;
    const strut=MeshBuilder.CreateCylinder("helicopter-skid-strut",{height:1.1,diameter:.1},scene);
    strut.position.set(x*.72,-.55,.2);strut.parent=heli;strut.material=skidMat;
  }
  const mast=MeshBuilder.CreateCylinder("helicopter-rotor-mast",{height:1.1,diameter:.12},scene);
  mast.position.y=1.1;mast.parent=heli;mast.material=towerDark;
  const rotor=new TransformNode("helicopter-main-rotor",scene);rotor.parent=heli;rotor.position.y=1.65;
  for(let i=0;i<4;i++){
    const blade=MeshBuilder.CreateBox("helicopter-main-blade",{width:.18,height:.055,depth:7.8},scene);
    blade.rotation.y=i*Math.PI/2;blade.parent=rotor;blade.material=towerDark;
  }
  const tailRotor=MeshBuilder.CreateBox("helicopter-tail-rotor",{width:.12,height:2.2,depth:.12},scene);
  tailRotor.position.set(.28,.2,-5.05);tailRotor.parent=heli;tailRotor.material=towerDark;
  heli.position.set(1.5,16,-20);heli.rotation.y=-.35;
  return {heli,rotor,tailRotor,beacon,waterfall:fall,pool};
}

async function loadLicensedHero4x4(scene, fallbackVehicle) {
  // CC0 GLB published by Mint: 19,482 triangles, embedded PBR textures.
  // The procedural vehicle remains as a fallback if the asset host is unavailable.
  const assetRoot = "https://cdn.mint.gg/owned-artifacts/";
  const assetFile = "389b48a06efe7dc78cf9e62227640670f8b2af129b5f9665deaa9fececb3dfc3";
  const imported = await SceneLoader.ImportMeshAsync(
    null, assetRoot, assetFile, scene, undefined, ".glb"
  );
  const root = new TransformNode("licensed-hero-4x4-root", scene);
  const meshes = imported.meshes.filter(mesh => mesh !== imported.meshes[0]);
  for (const mesh of meshes) {
    mesh.parent = root;
    mesh.receiveShadows = true;
    mesh.isPickable = false;
  }
  // The source GLB is approximately 1.89 m long; scale uniformly to a
  // full-size rescue 4x4 footprint without distorting its proportions.
  root.scaling.setAll(2.15);
  root.position.set(2.25, 0.02, 5);
  root.rotation.y = 0;
  fallbackVehicle.meshes.forEach(mesh => mesh.setEnabled(false));
  fallbackVehicle.root.setEnabled(false);
  return { root, meshes, source: "Mint CC0 Off-Road 4x4 Vehicle" };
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
  scene.clearColor = new Color4(0.55, 0.68, 0.73, 1);
  scene.ambientColor = new Color3(0.42, 0.44, 0.38);
  scene.collisionsEnabled = true;
  scene.fogMode = Scene.FOGMODE_EXP2;
  scene.fogDensity = 0.00125;
  scene.fogColor = new Color3(0.55, 0.68, 0.73);

  const camera = new ArcRotateCamera(
    "third-person-orbit-camera",
    2.18,
    1.16,
    15.2,
    new Vector3(2.25, 1.52, 4.7),
    scene
  );
  // Locked low front-left three-quarter showcase framing.
  // The camera is deliberately closer and on the opposite (driver-side) front
  // corner than the earlier rear/right-biased composition.
  camera.fov = 0.76;
  camera.lowerRadiusLimit = 15.2;
  camera.upperRadiusLimit = 15.2;
  camera.lowerBetaLimit = 1.16;
  camera.upperBetaLimit = 1.16;
  camera.panningSensibility = 0;
  camera.wheelPrecision = 1000000;
  camera.detachControl();

  setLoading(36, "Preparing natural materials…");
  const materials = {
    ground: makePBR(scene, "pinewood-soil", "#46533b", 1),
    road: makePBR(scene, "packed-dirt-road", "#78664a", 0.98),
    bark: makePBR(scene, "tree-bark", "#46372b", 1),
    foliage: makePBR(scene, "pine-needles", "#263f31", 1),
    foliageLight: makePBR(scene, "pine-needles-sunlit", "#35513b", 1),
    rock: makePBR(scene, "granite-rock", "#666b66", 0.92),
    vehiclePaint: makePBR(scene, "rescue-vehicle-paint", "#e36b24", 0.3, 0.32),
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
  materials.ground.albedoTexture = createTerrainTexture(scene);
  materials.ground.roughness = 1;
  ground.material = materials.ground;
  ground.receiveShadows = true;

  const road = createWindingRoad(scene, materials.road);
  addRoadDetails(scene, materials.road, materials.rock);
  const rescueBase = null; // Main menu is an open wilderness scene; no oversized hangar apron.

  const hemi = new HemisphericLight("sky-fill", new Vector3(0, 1, 0), scene);
  hemi.intensity = 0.92;
  hemi.diffuse = new Color3(0.79, 0.83, 0.78);
  hemi.groundColor = new Color3(0.27, 0.29, 0.24);

  const sun = new DirectionalLight("late-afternoon-sun", new Vector3(-0.55, -1, 0.38), scene);
  sun.position = new Vector3(35, 55, -25);
  sun.intensity = 2.35;
  sun.diffuse = new Color3(1, 0.88, 0.69);

  const shadows = new ShadowGenerator(window.innerWidth < 700 ? 1024 : 2048, sun);
  window.addEventListener("offroad-graphics-quality", event => {
    const quality = event.detail?.quality || "high";
    const scale = quality === "low" ? 1.65 : quality === "medium" ? 1.25 : Math.max(1, window.devicePixelRatio / 1.5);
    engine.setHardwareScalingLevel(scale);
    scene.meshes.forEach(mesh => { mesh.receiveShadows = quality !== "low"; });
  });
  shadows.useBlurExponentialShadowMap = true;
  shadows.blurKernel = 16;
  shadows.usePercentageCloserFiltering = true;
  shadows.filteringQuality = ShadowGenerator.QUALITY_MEDIUM;

  setLoading(66, "Growing the forest…");
  const treePositions = [
    [-10, -15, 1.5], [-14, -4, 1.25], [-12, 9, 1.65], [-18, 22, 1.35],
    [10, -20, 1.45], [14, -7, 1.6], [12, 10, 1.35], [18, 23, 1.55],
    [-24, -29, 1.9], [24, -31, 1.75], [-28, 3, 1.8], [29, 7, 1.9],
    [-21, 34, 1.5], [22, 37, 1.6], [-7, 43, 1.45], [8, 47, 1.5],
    [-32,-12,2.0],[-34,16,1.8],[-27,47,1.7],[31,-10,1.9],[34,20,1.8],[29,48,1.65],
    [-8,-38,1.55],[8,-42,1.7],[-18,-48,1.9],[18,-52,1.8],
    [-39,-18,2.1],[-42,2,2.2],[-39,28,2.0],[-27,55,1.8],[-12,58,1.6],
    [39,-18,2.1],[42,3,2.25],[39,28,2.0],[27,55,1.8],[12,58,1.6],
    [-6,-58,1.5],[6,-60,1.55],[-22,-61,1.8],[22,-62,1.85],
    [-48,-46,2.0],[-44,-31,1.8],[-47,-4,2.1],[-46,24,1.9],
    [48,-44,2.0],[45,-28,1.85],[47,0,2.1],[46,26,1.95],
    [-35,-68,1.65],[-12,-70,1.7],[13,-72,1.75],[36,-67,1.7]
  ];
  for (const [x, z, scale] of treePositions) {
    const treeParts = createTree(scene, x, z, scale, materials, terrainHeight(x, z));
    for (const part of treeParts) shadows.addShadowCaster(part);
  }

  for (const [x, y, z, size] of [
    [-7, 0.55, -15, 1.6], [8, 0.6, -28, 1.8], [-10, 0.45, 17, 1.2],
    [11, 0.5, 24, 1.4], [-23, 0.7, -8, 2], [24, 0.65, 18, 1.9],
    [-16,0.65,-35,2.4],[17,0.8,-39,2.7],[-30,0.7,28,2.2],[31,0.9,33,2.5],
    [-5,0.35,30,1.2],[6,0.4,-34,1.4],[-34,0.7,-28,2.1],[35,0.8,-24,2.3]
  ]) {
    const rock = createRock(scene, x, terrainHeight(x, z) + y, z, size, materials.rock);
    shadows.addShadowCaster(rock);
  }

  setLoading(82, "Preparing the rescue vehicle…");
  setLoading(78, "Preparing rescue 4×4…");
  const fallbackVehicle = createVehicle(scene, materials);
  fallbackVehicle.root.position.set(2.25, 0, 5);
  fallbackVehicle.root.scaling.set(1.12, 1.12, 1.12);
  let vehicle = fallbackVehicle;
  setLoading(84, "Loading detailed rescue 4×4 model…");
  try {
    vehicle = await loadLicensedHero4x4(scene, fallbackVehicle);
    console.info("[OFFROAD RESCUE] Detailed CC0 hero vehicle loaded.");
  } catch (assetError) {
    console.warn("[OFFROAD RESCUE] Hero vehicle asset unavailable; using local fallback.", assetError);
  }
  camera.target = new Vector3(2.25, 1.52, 4.7);
  const cinematic = createCinematicLandmarks(scene, materials, shadows);
  for (const mesh of vehicle.meshes) shadows.addShadowCaster(mesh);

  ground.receiveShadows = true;
  road.receiveShadows = true;
  scene.meshes.forEach((mesh) => {
    if (mesh !== ground && mesh !== road) mesh.receiveShadows = true;
  });

  setLoading(94, "Finalizing the scene…");

  scene.onBeforeRenderObservable.add(()=>{
    const t=performance.now()/1000;
    cinematic.rotor.rotation.y=t*18;
    cinematic.tailRotor.rotation.z=t*24;
    cinematic.heli.position.x=1.5+Math.sin(t*.16)*1.15;
    cinematic.heli.position.y=16+Math.sin(t*.7)*.24;
    cinematic.heli.rotation.z=Math.sin(t*.16)*.025;
    cinematic.beacon.visibility=(Math.floor(t*2)%2===0)?1:.35;
    cinematic.waterfall.position.y=9.6+Math.sin(t*2.4)*.035;
    cinematic.pool.scaling.x=1.7+Math.sin(t*1.1)*.025;
    if (vehicle === fallbackVehicle) {
      vehicle.root.position.y=Math.sin(t*1.15)*.018;
      vehicle.root.rotation.y=Math.sin(t*.22)*.018;
    }
  });
  engine.runRenderLoop(() => {
    if (!scene.isDisposed) scene.render();
  });

  const resize = () => engine.resize();
  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", resize);

  setLoading(100, "3D foundation ready");
  window.dispatchEvent(new Event("offroad-scene-ready"));

  return { engine, scene, camera, vehicle, rescueBase };
}

createGame().catch(showError);
