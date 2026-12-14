import { Vector3 } from "@babylonjs/core";
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function createVehicleController({vehicle,camera,scene,terrainHeight}){
 const root=vehicle.root; const keys=new Set(); const touch={left:false,right:false,throttle:false,brake:false};
 let speed=0; let steering=0; let wheelSpin=0; let elapsed=0;
 const keyMap={KeyW:"throttle",ArrowUp:"throttle",KeyS:"brake",ArrowDown:"brake",Space:"brake",KeyA:"left",ArrowLeft:"left",KeyD:"right",ArrowRight:"right"};
 const down=e=>{if(keyMap[e.code]){keys.add(keyMap[e.code]);e.preventDefault();}};
 const up=e=>{if(keyMap[e.code]){keys.delete(keyMap[e.code]);e.preventDefault();}};
 window.addEventListener("keydown",down);window.addEventListener("keyup",up);window.addEventListener("blur",()=>keys.clear());
 document.querySelectorAll("[data-drive]").forEach(button=>{
  const action=button.dataset.drive;
  const press=e=>{e.preventDefault();touch[action]=true;button.classList.add("active");button.setPointerCapture?.(e.pointerId);};
  const release=e=>{e.preventDefault();touch[action]=false;button.classList.remove("active");};
  button.addEventListener("pointerdown",press);button.addEventListener("pointerup",release);button.addEventListener("pointercancel",release);button.addEventListener("lostpointercapture",release);
 });
 const speedNode=document.getElementById("speed-value"),gearNode=document.getElementById("gear-value");
 function update(dt){dt=clamp(dt,0,0.05);elapsed+=dt;
  const throttle=keys.has("throttle")||touch.throttle;const brake=keys.has("brake")||touch.brake;const left=keys.has("left")||touch.left;const right=keys.has("right")||touch.right;
  if(throttle)speed+=10.5*dt;else if(brake)speed-=speed>0?19*dt:7*dt;else speed*=Math.pow(0.985,dt*60);
  speed=clamp(speed,-5,27);
  const steerTarget=(left?1:0)-(right?1:0);steering+=(steerTarget-steering)*Math.min(1,dt*7);
  const speedFactor=0.25+Math.min(1,Math.abs(speed)/9);root.rotation.y+=steering*speedFactor*1.05*dt*Math.sign(speed||1);
  const forward=new Vector3(Math.sin(root.rotation.y),0,Math.cos(root.rotation.y));
  root.position.x+=forward.x*speed*dt;root.position.z+=forward.z*speed*dt;
  root.position.y=terrainHeight(root.position.x,root.position.z)+0.12;
  wheelSpin+=speed*dt/0.47;
  vehicle.meshes.filter(m=>m.name.startsWith("wheel-")).forEach(w=>{w.rotation.x=wheelSpin;});
  if(speedNode)speedNode.textContent=String(Math.round(Math.abs(speed)*3.6));
  if(gearNode)gearNode.textContent=speed>0.5?"D":speed< -0.5?"R":"N";
 }
 return {update,getSpeed:()=>speed,dispose(){window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);}};
}
