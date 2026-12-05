"use strict";

// The workbench is built from local geometry and canvas textures. It can be
// inspected from either side, including when index.html is opened directly.
window.enableBenchTour = function enableBenchTour(config, openProject) {
  const hero = document.querySelector("#workbench");
  const stage = document.querySelector("#bench-stage");
  const toggle = document.querySelector("#bench-mode");
  let tour = null;
  let opened = false;

  function switchView(next) {
    stage.hidden = !next;
    hero.classList.toggle("is-orbiting", next);
    if (next && !tour) {
      try { tour = buildTour(stage, config, openProject); }
      catch { tour = null; }
      if (!tour) {
        stage.hidden = true;
        hero.classList.remove("is-orbiting");
        toggle.disabled = true;
        toggle.querySelector("span").textContent = "3D 不可用";
        toggle.title = "当前浏览器可以使用桌面照片与项目索引";
        return;
      }
    }
    opened = next;
    toggle.setAttribute("aria-pressed", String(opened));
    toggle.querySelector("span").textContent = opened ? "返回桌面" : "3D 环视";
    document.querySelector("#gesture-full").firstChild.textContent = opened ? "拖动旋转" : "拖动环顾";
    document.querySelector("#gesture-short").textContent = opened ? "拖动旋转" : "点物件看项目";
    if (opened) {
      tour.resize();
      stage.focus({preventScroll:true});
    }
  }
  toggle.addEventListener("click", () => switchView(!opened));
  if (!window.THREE) toggle.hidden = true;
  document.querySelector("#room-reset").addEventListener("click", () => { if (opened) tour.reset(); });
  document.addEventListener("keydown", e => {
    if (opened && e.key === "Escape" && !document.querySelector("#project-dialog").open) {
      switchView(false); toggle.focus({preventScroll:true});
    }
  });

  function buildTour(container, content, launchProject) {
    const T = window.THREE;
    const renderer = window.createWorkshopRenderer({alpha: true, antialias: true});
    if (!renderer) return null;
    const canvas = renderer.domElement;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.setClearColor(0x172b2e, 0);
    canvas.setAttribute("aria-hidden","true");
    container.append(canvas);
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(37,1,.1,60);
    const aim = new T.Vector3(0,1.30,0);
    const hemi = new T.HemisphereLight(0xfcf3d8,0x81918a,1.7);
    const sun = new T.DirectionalLight(0xffdbac,2.8);
    sun.position.set(-2.4,6.2,4.5);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera,{left:-5,right:5,top:4.4,bottom:-4.4,near:.3,far:16});
    sun.shadow.mapSize.set(1024,1024);
    sun.shadow.bias = -.0008;
    sun.shadow.normalBias = .014;
    const cool = new T.DirectionalLight(0x8cbbb6,1.35);
    cool.position.set(1,4,-4);
    scene.add(hemi,sun,cool);
    const table = new T.Group();
    scene.add(table);

    function standard(color, properties = {}) {
      return new T.MeshStandardMaterial({color,roughness:.73,metalness:.09,...properties});
    }
    const ivory=standard(0xd8c6a4), beige=standard(0xbca889), shellEdge=standard(0x786e59);
    const ink=standard(0x243431), iron=standard(0x334844,{metalness:.32});
    const brass=standard(0xc3a16a,{metalness:.55}), aluminium=standard(0xc0c6b9,{metalness:.56});
    const orange=standard(0xd26e32,{roughness:.38,metalness:.25}), boardGreen=standard(0x386b4e);
    const paperSide=standard(0xc5b89a), black=standard(0x1e2827), teal=standard(0x486d65);
    const mat = standard(0x29483c);

    function texture(w,h,draw) {
      const source=document.createElement("canvas");
      source.width=w; source.height=h;
      draw(source.getContext("2d"), w, h);
      const tex=new T.CanvasTexture(source);
      tex.colorSpace=T.SRGBColorSpace;
      tex.anisotropy=Math.min(6,renderer.capabilities.getMaxAnisotropy());
      return tex;
    }
    function group(parent,x,y,z) {
      const g=new T.Group(); g.position.set(x,y,z); parent.add(g); return g;
    }
    function mesh(parent,geometry,material,x,y,z) {
      const m=new T.Mesh(geometry,material);
      m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
    }
    function block(parent,w,h,d,material,x,y,z) {
      return mesh(parent,new T.BoxGeometry(w,h,d),material,x,y,z);
    }
    function softBox(parent,w,h,d,r,material,x,y,z) {
      const s=new T.Shape(), l=-w/2, b=-h/2, right=w/2, top=h/2;
      s.moveTo(l+r,b);s.lineTo(right-r,b);s.quadraticCurveTo(right,b,right,b+r);
      s.lineTo(right,top-r);s.quadraticCurveTo(right,top,right-r,top);
      s.lineTo(l+r,top);s.quadraticCurveTo(l,top,l,top-r);
      s.lineTo(l,b+r);s.quadraticCurveTo(l,b,l+r,b);
      const bevel=Math.min(.022,d*.15);
      const geometry=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSegments:2,steps:1,bevelThickness:bevel,bevelSize:bevel,curveSegments:4});
      geometry.translate(0,0,-d/2);
      return mesh(parent,geometry,material,x,y,z);
    }
    function cylinder(parent,rt,rb,h,material,x,y,z,segments=32) {
      return mesh(parent,new T.CylinderGeometry(rt,rb,h,segments),material,x,y,z);
    }
    function rod(parent,a,b,r,material) {
      const start=new T.Vector3(...a),end=new T.Vector3(...b),direction=end.clone().sub(start);
      const m=cylinder(parent,r,r,direction.length(),material,0,0,0,16);
      m.position.copy(start.add(end).multiplyScalar(.5));
      m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());
      return m;
    }
    function cable(parent,points,radius,material) {
      const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
      return mesh(parent,new T.TubeGeometry(curve,24,radius,6,false),material,0,0,0);
    }
    function printed(parent,w,h,material,x,y,z,flat=false) {
      const plane=mesh(parent,new T.PlaneGeometry(w,h),material,x,y,z);
      if(flat)plane.rotation.x=-Math.PI/2;
      plane.castShadow=false;return plane;
    }

    // Deterministic grain keeps the same desktop appearance on reload.
    let seed=7321;
    const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
    const grain=texture(720,270,(ctx,w,h)=>{
      ctx.fillStyle="#966643";ctx.fillRect(0,0,w,h);
      for(let i=0;i<1000;i++){
        const y=random()*h;ctx.beginPath();ctx.moveTo(-8,y);
        ctx.bezierCurveTo(w*.24,y+random()*3,w*.62,y-random()*5,w+8,y+random()*3);
        ctx.strokeStyle=i%3?"rgba(67,41,25,.13)":"rgba(222,181,123,.22)";ctx.lineWidth=.3+random()*1.2;ctx.stroke();
      }
      for(let i=1;i<5;i++){ctx.fillStyle="rgba(55,38,26,.56)";ctx.fillRect(0,i*h/5,w,1);}
    });
    const wood=standard(0xffffff,{map:grain,roughness:.56});
    const darkWood=standard(0x71513a,{roughness:.66});
    const deskY=1.35, surfaceY=1.46;
    block(table,6.55,.22,2.82,wood,0,deskY,0);
    for(const x of [-2.85,2.85]) for(const z of [-1.05,1.05]){
      block(table,.13,1.22,.13,iron,x,.62,z);
      cylinder(table,.09,.1,.07,black,x,.045,z,20);
    }
    for(const x of [-2.85,2.85]) block(table,.11,.11,2.18,iron,x,.32,0);
    block(table,5.76,.12,.13,iron,0,.38,-1.05);
    block(table,5.86,.18,.12,darkWood,0,1.15,1.03);
    const drawer=softBox(table,1.3,.36,.94,.045,darkWood,-1.75,1.03,.52);
    block(drawer,.43,.045,.085,brass,0,.015,.52);

    const monitor=group(table,.38,surfaceY,-.60);
    monitor.userData.project="sources";
    softBox(monitor,1.31,.12,.76,.065,beige,0,.09,0);
    cylinder(monitor,.29,.40,.16,shellEdge,0,.22,0);
    softBox(monitor,1.33,.96,.89,.09,beige,0,.83,-.12);
    softBox(monitor,1.64,1.24,.33,.11,ivory,0,.89,.28);
    softBox(monitor,1.36,.91,.055,.07,shellEdge,-.02,.96,.47);
    const screenMap=texture(480,300,(c,w,h)=>{
      const grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,"#102d2a");grad.addColorStop(1,"#19413b");c.fillStyle=grad;c.fillRect(0,0,w,h);
      c.strokeStyle="#61998b";c.lineWidth=.45;for(let x=0;x<w;x+=24){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}
      for(let y=0;y<h;y+=24){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
      c.strokeStyle="#a4efd0";c.lineWidth=2;
      for(const f of [0,.06,.13,.81,.88,1]){c.beginPath();c.ellipse(117+195*f,185-72*f,28,54,-.34,0,Math.PI*2);c.stroke();}
      for(const t of [0,Math.PI*.5,Math.PI,Math.PI*1.5]){
        const x=28*Math.cos(t)*Math.cos(-.34)-54*Math.sin(t)*Math.sin(-.34);
        const y=28*Math.cos(t)*Math.sin(-.34)+54*Math.sin(t)*Math.cos(-.34);
        c.beginPath();c.moveTo(117+x,185+y);c.lineTo(312+x,113+y);c.stroke();
      }
      c.fillStyle="#a3d8b9";c.font="17px monospace";c.fillText("SM-101",18,31);
      c.fillStyle="rgba(0,0,0,.11)";for(let y=1;y<h;y+=4)c.fillRect(0,y,w,1);
    });
    printed(monitor,1.27,.81,new T.MeshBasicMaterial({map:screenMap}),-.02,.97,.506);
    const ledMaterial=new T.MeshBasicMaterial({color:0xb6f2a7});
    block(monitor,.045,.02,.018,ledMaterial,.61,.385,.463);
    for(let i=0;i<7;i++)block(monitor,.42,.018,.02,shellEdge,-.48,.345+i*.036,-.584);
    for(const side of [-1,1]) for(let i=0;i<5;i++)
      block(monitor,.013,.026,.37,shellEdge,side*.679,.72+i*.069,-.18);
    for(const x of [.45,.54]){const knob=cylinder(monitor,.033,.033,.036,shellEdge,x,.393,.469);knob.rotation.x=Math.PI/2;}
    cable(monitor,[[.2,.34,-.57],[.5,.06,-.68],[.9,.03,-.23],[.98,.025,.43]],.018,black);

    const keyboard=group(table,.25,surfaceY,.37);
    keyboard.userData.project="sources";
    softBox(keyboard,1.66,.08,.55,.038,beige,0,.065,0);
    for(let row=0;row<4;row++)for(let col=0;col<14;col++){
      if(row===3 && col>2 && col<9)continue;
      block(keyboard,.082,.035,.077,ivory,-.72+col*.11,.133,-.176+row*.103);
    }
    block(keyboard,.60,.035,.077,ivory,-.08,.133,.133);

    const drawing=group(table,-1.47,surfaceY+.022,.64);
    drawing.rotation.y=-.13;drawing.userData.project="drawing";
    const paperMap=texture(650,340,(c,w,h)=>{
      c.fillStyle="#e6d8b5";c.fillRect(0,0,w,h);c.strokeStyle="#b6c1ae";c.lineWidth=.55;
      for(let n=0;n<w;n+=17){c.beginPath();c.moveTo(n,0);c.lineTo(n,h);c.stroke();}
      for(let n=0;n<h;n+=17){c.beginPath();c.moveTo(0,n);c.lineTo(w,n);c.stroke();}
      c.strokeStyle="#506d72";c.lineWidth=2.4;c.strokeRect(13,12,w-26,h-24);
      c.strokeRect(145,105,238,88);c.strokeRect(135,97,12,104);c.strokeRect(384,97,12,104);
      c.strokeRect(397,119,66,59);c.strokeRect(120,211,352,11);
      for(const x of [170,344])c.strokeRect(x,193,16,19);
      for(let i=0;i<7;i++)c.strokeRect(404+i*7,117,2,64);
      for(const r of [45,36,18]){c.beginPath();c.arc(537,114,r,0,Math.PI*2);c.stroke();}
      c.lineWidth=1;c.beginPath();c.moveTo(102,149);c.lineTo(485,149);c.moveTo(537,55);c.lineTo(537,172);c.stroke();
      c.fillStyle="#36545b";c.font="20px monospace";c.fillText("SM-101",33,46);c.font="13px monospace";c.fillText("ASSEMBLY",33,67);
      c.strokeRect(449,259,173,48);c.fillText("SM-101",467,282);
    });
    printed(drawing,2.18,1.02,standard(0xffffff,{map:paperMap,roughness:.95,side:T.DoubleSide}),0,.022,0,true);
    const roll=cylinder(drawing,.075,.075,1.04,paperSide,-1.06,.079,0);
    roll.rotation.x=Math.PI/2;
    const caliper=group(drawing,-.50,.052,.32);caliper.rotation.y=.20;
    block(caliper,.64,.023,.044,aluminium,0,0,0);
    for(const x of [-.26,-.10])block(caliper,.046,.022,.14,aluminium,x,.009,.051);

    const electronics=group(table,2.18,surfaceY+.01,.61);
    electronics.rotation.y=-.045;electronics.userData.project="board";
    block(electronics,1.58,.025,1.15,mat,0,.013,0);
    for(let i=0;i<6;i++) block(electronics,1.48,.002,.006,teal,0,.028,-.46+i*.18);
    for(let i=0;i<8;i++) block(electronics,.006,.002,1.06,teal,-.65+i*.18,.028,0);
    const pcb=group(electronics,-.22,.09,.05);pcb.rotation.y=.12;
    block(pcb,.79,.048,.45,boardGreen,0,0,0);
    block(pcb,.18,.06,.20,aluminium,-.34,.046,0);
    block(pcb,.19,.052,.14,black,.02,.05,0);
    for(const z of [-.18,.18])for(let i=0;i<9;i++)block(pcb,.021,.066,.021,brass,-.25+i*.068,.054,z);
    for(let i=0;i<6;i++)block(pcb,.043,.024,.05,brass,-.19+i*.074,.043,-.09);
    block(pcb,.031,.025,.045,ledMaterial,.22,.045,.08);
    const meter=group(electronics,.49,.074,-.10);meter.rotation.y=-.17;
    softBox(meter,.34,.085,.58,.025,orange,0,0,0);
    block(meter,.22,.009,.12,standard(0xa3b18d),0,.063,-.14);
    cylinder(meter,.083,.083,.024,black,0,.065,.075);
    cable(electronics,[[.45,.09,.19],[.69,.075,.37],[.34,.045,.51],[.05,.13,.32],[-.15,.12,.09]],.015,black);
    cable(electronics,[[.58,.09,.19],[.75,.07,.39],[.48,.06,.56],[.11,.18,.40],[-.05,.12,.12]],.012,standard(0xb34e36));

    const lamp=group(table,2.36,surfaceY,-.94);
    cylinder(lamp,.29,.34,.10,orange,0,.062,0);
    const A=[0,.12,0], B=[.48,1.02,-.08], C=[-.32,1.86,-.02];
    for(const z of [-.04,.04]){
      rod(lamp,[A[0],A[1],z],[B[0],B[1],B[2]+z],.022,iron);
      rod(lamp,[B[0],B[1],B[2]+z],[C[0],C[1],z],.025,orange);
    }
    for(const j of [A,B,C]){const hinge=cylinder(lamp,.061,.061,.115,brass,...j,20);hinge.rotation.x=Math.PI/2;}
    const shade=group(lamp,C[0]-.07,C[1]-.08,.03);
    shade.rotation.z=-.46;
    const shell=mesh(shade,new T.CylinderGeometry(.118,.34,.29,40,1,true),standard(0xd77835,{side:T.DoubleSide}),0,-.05,0);
    shell.receiveShadow=false;
    cylinder(shade,.317,.317,.014,new T.MeshBasicMaterial({color:0xffe5a7}),0,-.18,0);
    const lampLight=new T.PointLight(0xffb961,3.2,4.2,2);
    lampLight.position.set(-.43,1.5,.06);lamp.add(lampLight);

    const objects=[[-2.36,.58,.50,0x495953],[-2.35,.53,.46,0xa59973],[-2.40,.55,.47,0x76533e]];
    objects.forEach(([x,w,d,color],i)=>{
      const book=group(table,x,surfaceY+.07+i*.125,-.57);book.rotation.y=.09*i-.10;
      block(book,w*1.7,.10,d,paperSide,0,0,0);
      for(const y of [-.057,.057])block(book,w*1.75,.021,d+.024,standard(color),0,y,0);
    });
    const cup=group(table,1.52,surfaceY,-.76);
    cylinder(cup,.143,.108,.27,ivory,0,.144,0);
    cylinder(cup,.126,.126,.005,standard(0x513822),0,.279,0);
    const handle=mesh(cup,new T.TorusGeometry(.087,.020,8,24),ivory,.143,.16,0);
    handle.scale.x=.76;
    const archive=group(table,-1.64,surfaceY,-.93);
    cylinder(archive,.15,.11,.32,brass,0,.17,0);
    for(const [x,z,h] of [[-.04,0,.65],[.03,.04,.56],[.06,-.01,.62]])rod(archive,[x,.23,z],[x+.04,h,z-.013],.014,ink);
    const floor=mesh(scene,new T.CircleGeometry(5,80),standard(0x2a4243,{roughness:.92}),0,-.035,0);
    floor.rotation.x=-Math.PI/2;floor.castShadow=false;

    const anchors={drawing:[drawing,0,.06,-.02],sources:[monitor,0,.97,.55],board:[pcb,0,.10,0]};
    const layer=document.createElement("div");layer.className="hotspots";container.append(layer);
    const pins=content.projects.filter(p=>anchors[p.id]).map(p=>{
      const [parent,x,y,z]=anchors[p.id];
      const point=new T.Object3D();point.position.set(x,y,z);parent.add(point);
      const link=document.createElement("a");
      link.href="#project/"+p.id;link.dataset.projectLink=p.id;link.className="hotspot";
      link.setAttribute("aria-label","从三维工作台打开"+p.object);
      const label=document.createElement("span");label.className="hotspot-label";label.textContent=p.object;
      const mark=document.createElement("span");mark.className="hotspot-pin";link.append(label,mark);layer.append(link);
      return {id:p.id,point,link};
    });
    const zoomTools=document.createElement("div");
    zoomTools.className="bench-zoom";
    zoomTools.innerHTML='<button type="button" aria-label="放大工作台"><svg class="icon"><use href="#i-plus"/></svg></button><button type="button" aria-label="缩小工作台"><svg class="icon"><use href="#i-minus"/></svg></button>';
    container.append(zoomTools);
    let yaw=.25,pitch=.46,zoom=1,drag=null,frame=0;
    const vector=new T.Vector3(), ray=new T.Raycaster();
    function render() {
      frame=0;
      if(container.hidden)return;
      const w=container.clientWidth,h=container.clientHeight;
      if(!w||!h)return;
      camera.aspect=w/h;camera.updateProjectionMatrix();
      const distance=8.8*Math.max(1,1.18/camera.aspect)*zoom;
      const radial=distance*Math.cos(pitch);
      camera.position.set(aim.x+radial*Math.sin(yaw),aim.y+distance*Math.sin(pitch),aim.z+radial*Math.cos(yaw));
      camera.lookAt(aim);renderer.render(scene,camera);
      for(const pin of pins) {
        pin.point.getWorldPosition(vector).project(camera);
        const px=(vector.x+1)*w/2,py=(1-vector.y)*h/2;
        pin.link.style.left=px+"px";pin.link.style.top=py+"px";
        pin.link.hidden=px<16||px>w-16||py<62||py>h-49;
      }
    }
    function requestFrame(){if(!frame&&!container.hidden)frame=requestAnimationFrame(render);}
    function resize(){if(container.hidden)return;renderer.setSize(container.clientWidth,container.clientHeight,false);render();}
    function reset(){yaw=.25;pitch=.46;zoom=1;requestFrame();}
    const observer=new ResizeObserver(resize);observer.observe(container);
    for(const [i,button] of [...zoomTools.children].entries())button.onclick=()=>{
      zoom=Math.max(.60,Math.min(1.45,zoom*(i === 0 ? 0.84 : 1.19)));requestFrame();
    };
    function rotate(dx,dy){yaw-=dx*.009;pitch=Math.max(.09,Math.min(1.12,pitch+dy*.006));requestFrame();}
    function objectAt(e){
      const rect=container.getBoundingClientRect();
      ray.setFromCamera({x:(e.clientX-rect.left)*2/rect.width-1,y:1-(e.clientY-rect.top)*2/rect.height},camera);
      const hit=ray.intersectObjects(table.children,true)[0];
      for(let o=hit&&hit.object;o;o=o.parent)if(o.userData.project)return o.userData.project;
      return null;
    }
    container.addEventListener("pointerdown",e=>{
      if(drag||e.button!==0||e.target.closest("a,button"))return;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,sum:0};
      container.setPointerCapture(e.pointerId);
    });
    container.addEventListener("pointermove",e=>{
      if(!drag||e.pointerId!==drag.id)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      drag.sum+=Math.abs(dx)+Math.abs(dy);
      if(drag.sum>4)drag.moved=true;
      if(drag.moved)rotate(dx,dy);
      drag.x=e.clientX;drag.y=e.clientY;
    });
    container.addEventListener("pointerup",e=>{
      if(!drag||e.pointerId!==drag.id)return;
      if(!drag.moved){const id=objectAt(e),pin=pins.find(p=>p.id===id);if(pin)launchProject(id,pin.link);}
      drag=null;if(container.hasPointerCapture(e.pointerId))container.releasePointerCapture(e.pointerId);
    });
    container.addEventListener("pointercancel",()=>{drag=null;});
    container.addEventListener("keydown",e=>{
      if(e.target!==container)return;
      const d={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,12],ArrowDown:[0,-12]}[e.key];
      if(d){e.preventDefault();rotate(...d);}
    });
    return {resize,reset};
  }
};
