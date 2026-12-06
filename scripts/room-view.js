import * as THREE from "three";
import {BakedRoom, loadBaked} from "../assets/vendor/scenecv/baked.js";
import {createWindowView} from "../assets/vendor/scenecv/window-view.js";
import {placeWorkshopObjects} from "./workshop-objects.js";
import {loadVeneer} from "./models/interior.js";

const rad = THREE.MathUtils.degToRad;
const clamp = THREE.MathUtils.clamp;
const vector = (x,y,z) => new THREE.Vector3(x,y,z);
const worldUp = vector(0,1,0);
const base = new URL("../assets/scene/", import.meta.url).href;

export async function enterRoom({stage, config, markers, openProject, onLost}) {
  window.THREE = THREE;
  const canvas = document.createElement("canvas");
  canvas.className = "live-room";
  canvas.setAttribute("aria-hidden","true");
  const gl = canvas.getContext("webgl2",{alpha:false, antialias:true, powerPreference:"high-performance"});
  if (!gl) throw new Error("WebGL 2 unavailable");
  const renderer = new THREE.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false});
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#1e292e");
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const camera = new THREE.PerspectiveCamera(43,1,.018,120);
  const [data,veneer] = await Promise.all([loadBaked(base),loadVeneer(base).catch(()=>null)]);
  const room = new BakedRoom(data,{scene,renderer});
  const props = placeWorkshopObjects(room,scene,config,renderer,veneer);
  const night = await createWindowView({base,view:data.view,win:data.manifest.window,scene,camera,renderer});
  const controls = document.querySelector("#room-reset");
  const hint = document.querySelector("#gesture-full");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const lampColor = new THREE.Color("#849d92").multiplyScalar(.65);
  let lampOn = true;
  function light() { room.update({room:.82,lamp:lampOn ? .94 : .04,tv:lampColor}); props.setLamp(lampOn); }
  light();
  const screen = props.screen.getWorldPosition(vector(0,0,0));
  const paper = props.paper.position.clone().add(vector(0,.006,0));
  const targets = {
    drawing:{at:paper,size:[.34,.25],dir:vector(-.16,.82,.55),marker:paper.clone()},
    sources:{at:screen,size:[.51,.39],dir:vector(-.25,.15,.96),marker:screen.clone()},
    board:{at:props.board.position.clone().add(vector(0,.018,0)),size:[.205,.145],dir:vector(-.32,.74,.60),marker:props.board.position.clone().add(vector(0,.016,0))}
  };
  const baseYaw = -.24, basePitch = -.165;
  let yaw=baseYaw, pitch=basePitch, radius=2.18;
  let width=1,height=1,visible=true,frame=0,lastDraw=0,lost=false;
  let focus="", fly=null, drag=null, hover="", dragging=false;
  let lastPointer=null;
  const point = vector(0,0,0), ndc = new THREE.Vector2(), ray = new THREE.Raycaster();
  const aim=vector(0,0,0);
  const sceneHits=[room.root,...props.pickables];
  const narrow=()=>width<850;
  const activeMarker = id=>markers.get(id);

  function poseFor(id) {
    const aspect=width/height;
    if(!targets[id]) {
      const at=vector(.055 + .24*Math.sin(yaw),aspect<.95?1.09:1.14,-1.52);
      const dir=vector(Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
      const halfWidth=THREE.MathUtils.lerp(.345,.526,THREE.MathUtils.smoothstep(aspect,.67,1.48));
      const fov=clamp(THREE.MathUtils.radToDeg(2*Math.atan(halfWidth/aspect)),36,84);
      return {at,pos:at.clone().addScaledVector(dir,radius),fov};
    }
    const target=targets[id], dir=target.dir.clone().normalize();
    const fov=narrow()?45:38, half=Math.tan(rad(fov/2));
    const distance=Math.max(target.size[0]/(2*half*aspect*(narrow()?.74:.42)),target.size[1]/(2*half*(narrow()?.34:.61)));
    const right=worldUp.clone().cross(dir).normalize(), up=dir.clone().cross(right).normalize();
    const at=target.at.clone();
    if(narrow()) at.addScaledVector(up,-.47*half*distance);
    else at.addScaledVector(right,.36*aspect*half*distance);
    return {at,pos:at.clone().addScaledVector(dir,distance),fov};
  }
  function poseCamera(pose) {
    camera.position.copy(pose.pos); aim.copy(pose.at); camera.lookAt(aim);
    camera.fov=pose.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  function positionLabels() {
    if(focus) return;
    for(const [id,node] of markers) {
      if(!targets[id]){node.hidden=true;continue;}
      point.copy(targets[id].marker).project(camera);
      const x=(point.x+1)*.5, y=(1-point.y)*.5;
      node.style.left=(x*100).toFixed(2)+"%"; node.style.top=(y*100).toFixed(2)+"%";
      node.hidden=point.z>1 || point.z<-.99 || x<.045 || x>.955 || y<.1 || y>.91;
    }
  }
  function paint() {
    renderer.render(scene,camera);
    positionLabels();
  }
  function tick(now) {
    frame=0;
    if(lost || document.hidden || !visible) return;
    if(!reduced.matches || fly || dragging) frame=requestAnimationFrame(tick);
    if(!reduced.matches && !fly && now-lastDraw < (dragging ? 15 : 49)) return;
    const dt=Math.min(.09,(now-lastDraw)*.001);
    lastDraw=now;
    if(fly) {
      const t=Math.min(1,(now-fly.start)/fly.duration), e=t*t*(3-2*t);
      camera.position.lerpVectors(fly.from.pos,fly.to.pos,e);
      aim.lerpVectors(fly.from.at,fly.to.at,e);
      camera.lookAt(aim);
      camera.fov=THREE.MathUtils.lerp(fly.from.fov,fly.to.fov,e);
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      if(t>=1){const done=fly.done;fly=null;done(true);}
    }
    if(!reduced.matches) night?.update(dt);
    paint();
  }
  function wake() {
    if(!frame && !document.hidden && visible && !lost) frame=requestAnimationFrame(tick);
  }
  function resize() {
    width=Math.max(1,stage.clientWidth);height=Math.max(1,stage.clientHeight);
    const ratio=Math.min(window.devicePixelRatio || 1,1.4,1450/width,1400/height);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width,height,false);camera.aspect=width/height;
    if(fly) fly.to=poseFor(focus);
    else poseCamera(poseFor(focus));
    positionLabels();wake();
  }
  function go(id, instant=false) {
    if(fly){fly.done(false);fly=null;}
    focus=targets[id]?id:"";
    stage.dataset.focus=focus;
    for(const [,node] of markers)node.hidden=Boolean(focus);
    displayHover("");
    props.writeScreen(focus==="sources");
    const to=poseFor(focus);
    if(instant||reduced.matches||document.hidden||!visible){
      poseCamera(to);paint();return Promise.resolve(true);
    }
    const from={pos:camera.position.clone(),at:aim.clone(),fov:camera.fov};
    return new Promise(done=>{fly={from,to,start:performance.now(),duration:focus?950:790,done};wake();});
  }
  function homeView() {
    if(focus) return;
    yaw=baseYaw;pitch=basePitch;radius=2.18;
    go("");
  }
  function displayHover(name) {
    hover=name;
    stage.dataset.hover=name;
    room.highlight(({sources:"about",drawing:"papers",lamp:"lamp"})[name]||null);
    room.U.hiK.value=name?.length ? .66 : 0;
    for(const [id,node] of markers)node.classList.toggle("object-hover",id===name);
    wake();
    hint.textContent=name==="lamp" ? (lampOn?"点击关掉台灯":"点击打开台灯") : "拖动环顾 · 点桌上的物件看项目";
  }
  function pick(clientX,clientY) {
    const bounds=stage.getBoundingClientRect();
    ndc.set((clientX-bounds.left)/width*2-1,1-(clientY-bounds.top)/height*2);
    ray.setFromCamera(ndc,camera);
    const hit=ray.intersectObjects(sceneHits,true).find(h=>h.object.visible);
    if(!hit)return "";
    const mesh=hit.object;
    for(let p=mesh;p;p=p.parent)if(p.userData.projectId)return p.userData.projectId;
    const mat=mesh.material.name||"";
    if(/^pc[._]|^kb_/.test(mat))return "sources";
    if(/^paper_/.test(mat))return "drawing";
    if(/^lamp[.]|^emit[.]lamp/.test(mat))return "lamp";
    const found=room.hotspotAt(hit.point,.006);
    return ({about:"sources",papers:"drawing",lamp:"lamp"})[found]||"";
  }
  function handleDown(e) {
    if(focus||e.button!==0||e.target.closest("a,button"))return;
    if(fly){fly.done(false);fly=null;}
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch};
    dragging=false;
    stage.setPointerCapture(e.pointerId);
  }
  function handleMove(e) {
    if(focus)return;
    if(drag && drag.id===e.pointerId){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(Math.hypot(dx,dy)>5)dragging=true;
      if(dragging){
        stage.classList.add("dragging");
        yaw=clamp(drag.yaw-dx/width*1.38,-.66,.70);
        pitch=clamp(drag.pitch-dy/height*.58,-.42,.09);
        poseCamera(poseFor(""));positionLabels();wake();
      }
    } else if(e.pointerType==="mouse"){
      lastPointer=[e.clientX,e.clientY];
      if(e.target.closest("a,button"))return;
      const name=pick(...lastPointer);
      if(name!==hover)displayHover(name);
    }
  }
  function endPointer(e) {
    if(!drag||e.pointerId!==drag.id)return;
    if(!dragging && e.type==="pointerup" && !focus){
      const id=pick(e.clientX,e.clientY);
      if(targets[id])openProject(id,activeMarker(id)||stage);
      else if(id==="lamp"){lampOn=!lampOn;light();displayHover("lamp");}
    }
    drag=null;dragging=false;stage.classList.remove("dragging");
    if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);
  }
  function keys(e) {
    if(focus||e.target!==stage || !["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home"].includes(e.key))return;
    e.preventDefault();
    if(e.key==="Home"){homeView();return;}
    if(fly){fly.done(false);fly=null;}
    if(e.key==="ArrowLeft"||e.key==="ArrowRight")yaw=clamp(yaw+(e.key==="ArrowLeft"?-.12:.12),-.66,.70);
    else pitch=clamp(pitch+(e.key==="ArrowUp"?.07:-.07),-.42,.09);
    poseCamera(poseFor(""));paint();
  }
  const aborter=new AbortController(), signal=aborter.signal;
  for(const [event,fn] of [["pointerdown",handleDown],["pointermove",handleMove],["pointerup",endPointer],["pointercancel",endPointer],["keydown",keys],["pointerleave",()=>{if(!drag&&!focus)displayHover("");}]]){
    stage.addEventListener(event,fn,{signal});
  }
  controls.hidden=false;controls.addEventListener("click",homeView,{signal});
  for(const [id,node] of markers){
    node.addEventListener("pointerenter",()=>{if(!focus)displayHover(id);},{signal});
    node.addEventListener("pointerleave",()=>{if(!focus)displayHover("");},{signal});
  }
  function applyDemo(detail) {
    if(detail.id!==focus)return;
    if(focus==="board")props.setLight(detail.level);
    if(focus==="drawing")props.markUnit(detail.unit);
    if(focus==="sources")props.writeScreen(true,detail.entry);
    wake();
  }
  reduced.addEventListener("change",wake,{signal});
  document.addEventListener("visibilitychange",wake,{signal});
  const sizeObserver=new ResizeObserver(resize);
  sizeObserver.observe(stage);
  const scrollObserver=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake();});
  scrollObserver.observe(stage);
  canvas.addEventListener("webglcontextlost",e=>{
    e.preventDefault();lost=true;
    if(fly){fly.done(false);fly=null;}
    cancelAnimationFrame(frame);aborter.abort();sizeObserver.disconnect();scrollObserver.disconnect();
    canvas.remove();controls.hidden=true;onLost();
  },{once:true});
  stage.insertBefore(canvas,stage.querySelector(".room-tint"));
  resize();
  night?.update(0);
  if(!reduced.matches && !location.hash) {
    const arrival=poseFor("");
    arrival.pos.add(vector(-.23,.045,.09));
    arrival.at.add(vector(-.045,.012,0));
    poseCamera(arrival);
    go("");
  }
  paint();wake();
  stage.dataset.mode="scene";
  hint.textContent="拖动环顾 · 点桌上的物件看项目";
  return {go,applyDemo};
}
