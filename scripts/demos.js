"use strict";

window.WorkshopDemos = (() => {
  const icon = id => '<svg class="icon" aria-hidden="true"><use href="#i-' + id + '"/></svg>';
  const machines = {
    "TK-01": {name: "储料罐", parts: ["罐体", "罐盖", "支脚"], note: "物料先存放在罐内，再沿管线送往砂磨机。"},
    "SM-101": {name: "卧式砂磨机", parts: ["筒体", "驱动电机", "底座"], note: "筒体容纳研磨介质，电机提供动力，机座支撑整台设备。"},
    "P-02": {name: "输送泵", parts: ["泵壳", "驱动电机", "底座"], note: "泵为物料提供输送动力。图中的设备和连接均为演示示意。"}
  };

  function flowGraphic() {
    return '<svg class="flow-map" viewBox="0 0 244 95" role="group" aria-label="简化流程图，选择设备位号">' +
      '<defs><pattern id="flow-grid" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M8 0H0V8" fill="none" stroke="#c8d4c7" stroke-width=".6"/></pattern></defs>' +
      '<rect width="244" height="95" fill="url(#flow-grid)"/><path d="M7 46h29m22 0h47m34 0h54m19 0h24m-147-3 5 3-5 3m80-6 5 3-5 3" fill="none" stroke="#55756a" stroke-width="1.7"/>' +
      '<g class="unit" data-unit="TK-01" role="button" tabindex="0" aria-label="选择 TK-01 储料罐"><rect x="22" y="17" width="50" height="63" fill="transparent"/><path class="unit-shape" d="M36 33q11-8 22 0v22q-11 9-22 0z"/><path d="M36 33q11 7 22 0" fill="none" stroke="#537166"/><text x="47" y="74" text-anchor="middle">TK-01</text></g>' +
      '<g class="unit" data-unit="SM-101" role="button" tabindex="0" aria-label="选择 SM-101 砂磨机"><rect x="90" y="17" width="62" height="63" fill="transparent"/><rect class="unit-shape" x="104" y="33" width="34" height="23" rx="5"/><path d="M108 57v4h27v-4m-23-20v14m19-14v14" fill="none" stroke="#537166"/><text x="121" y="74" text-anchor="middle">SM-101</text></g>' +
      '<g class="unit" data-unit="P-02" role="button" tabindex="0" aria-label="选择 P-02 输送泵"><rect x="175" y="17" width="54" height="63" fill="transparent"/><circle class="unit-shape" cx="202" cy="45" r="13"/><path d="m196 37 15 8-15 8z" fill="none" stroke="#537166"/><text x="202" y="74" text-anchor="middle">P-02</text></g></svg>';
  }

  function modelViewer(container, changePart) {
    const T = window.THREE;
    if (!T) return null;
    const renderer = window.createWorkshopRenderer({antialias: true, alpha: true});
    if (!renderer) return null;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.7));
    renderer.outputColorSpace = T.SRGBColorSpace;
    container.append(renderer.domElement);
    renderer.domElement.setAttribute("aria-hidden", "true");
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(35, 1, .1, 60);
    const grid = new T.GridHelper(14, 28, 0x607a70, 0x39544f);
    grid.material.transparent = true; grid.material.opacity = .5;
    scene.add(grid, new T.HemisphereLight(0xe4f7de, 0x54665b, 2.1));
    const sun = new T.DirectionalLight(0xffe1b0, 2.6);
    sun.position.set(3, 6, 4); scene.add(sun);
    const rim = new T.DirectionalLight(0x91ccc7, 1.7);
    rim.position.set(-3, 3, -4); scene.add(rim);
    const ray = new T.Raycaster();
    let assembly = new T.Group(), yaw = .73, pitch = .32, distance = 4.95, pointer = null, selected = -1;
    scene.add(assembly);

    function render() {
      const w = container.clientWidth, h = container.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h; camera.updateProjectionMatrix();
      const fit = Math.max(1, 1.32 / camera.aspect);
      const radius = distance * fit, plane = Math.cos(pitch) * radius;
      camera.position.set(plane * Math.sin(yaw), .87 + Math.sin(pitch) * radius, plane * Math.cos(yaw));
      camera.lookAt(0, .85, 0); renderer.render(scene, camera);
    }
    function resize() { renderer.setSize(Math.max(1,container.clientWidth), Math.max(1,container.clientHeight), false); render(); }
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    function piece(geometry, color, part, x, y, z, sideways) {
      const polished=color===metal || color===brass;
      const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({color, metalness:polished?.43:.17, roughness:polished?.32:.54}));
      mesh.position.set(x,y,z);
      if (sideways) mesh.rotation.z = Math.PI / 2;
      mesh.userData = {part, color}; assembly.add(mesh);
      return mesh;
    }
    const cylinder = (r, length, color, part, x, y, z, sideways = true) =>
      piece(new T.CylinderGeometry(r, r, length, 40), color, part, x, y, z, sideways);
    const box = (xSize, ySize, zSize, color, part, x, y, z) =>
      piece(new T.BoxGeometry(xSize, ySize, zSize), color, part, x, y, z);
    const teal=0x4c897d,metal=0xb3beb6,dark=0x354c4b,motor=0x657e76,brass=0xc3a06b;
    function hex(part,x,y,z,r,sideways=false) {
      return piece(new T.CylinderGeometry(r,r,.034,6),metal,part,x,y,z,sideways);
    }
    function ring(r,t,color,part,x,y,z,face="side") {
      const mesh=piece(new T.TorusGeometry(r,t,8,40),color,part,x,y,z);
      if(face==="side")mesh.rotation.y=Math.PI/2;
      if(face==="top")mesh.rotation.x=Math.PI/2;
      return mesh;
    }
    function base(length) {
      for(const z of [-.42,.42]){
        box(length,.17,.19,dark,2,0,.18,z);
        box(length,.034,.25,motor,2,0,.282,z);
      }
      for(const x of [-length*.40,0,length*.40])box(.17,.13,.85,dark,2,x,.16,0);
      for(const x of [-length*.40,length*.40])for(const z of [-.42,.42]){
        box(.29,.063,.27,metal,2,x,.052,z);hex(2,x,.102,z,.065);
      }
    }
    function motorAt(x, y, length, radius) {
      cylinder(radius,length,motor,1,x,y,0);
      for(let i=0;i<18;i++){
        const a=i*Math.PI/9,fin=box(length*.75,.095,.024,dark,1,x,y+Math.cos(a)*radius,Math.sin(a)*radius);
        fin.rotation.x=a;
      }
      for(const end of [-1,1])cylinder(radius*1.08,.072,metal,1,x+end*length*.44,y,0);
      cylinder(radius*.88,.12,motor,1,x+length*.55,y,0);
      for(const q of [.30,.58,.80])ring(radius*q,.012,dark,1,x+length*.55+.066,y,0);
      box(.34,.17,.32,dark,1,x,y+radius+.07,0);
      box(.36,.028,.34,metal,1,x,y+radius+.167,0);
      for(const z of [-.13,.13])hex(1,x+.12,y+radius+.19,z,.025);
      box(length*.69,.16,radius*1.5,motor,1,x,.34,0);
    }
    function boltRing(x,y,radius,part=0) {
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5;hex(part,x,y+Math.cos(a)*radius,Math.sin(a)*radius,.042,true);
      }
    }
    function gauge(part,x,y,z) {
      cylinder(.037,.14,brass,part,x,y-.18,z,false);
      const shell=piece(new T.CylinderGeometry(.138,.138,.067,32),brass,part,x,y,z);shell.rotation.x=Math.PI/2;
      piece(new T.CircleGeometry(.118,32),0xe2ddc3,part,x,y,z+.035);
      for(let i=0;i<9;i++){
        const a=(i-4)*.46;const mark=box(.006,.023,.007,dark,part,x+Math.sin(a)*.091,y+Math.cos(a)*.091,z+.041);
        mark.rotation.z=-a;
      }
      const needle=box(.012,.104,.009,0xa15237,part,x+.022,y+.042,z+.047);needle.rotation.z=-.46;
    }
    function clearAssembly() {
      for(const m of assembly.children) { m.geometry.dispose(); m.material.dispose(); }
      assembly.clear();
    }
    function build(id) {
      clearAssembly(); selected = -1;
      if(id === "SM-101") {
        base(3.35);
        cylinder(.51,1.56,teal,0,-.54,.96,0);
        for(const [x,sign] of [[-1.33,-1],[.25,1]]) {cylinder(.58,.105,metal,0,x,.96,0);boltRing(x+sign*.062,.96,.50);}
        for(const x of [-1.07,-.88,-.23])ring(.512,.015,metal,0,x,.96,0);
        for(const z of [-.32,.32]){box(1.35,.038,.038,brass,0,-.55,1.37,z);}
        for(const x of [-.99,-.08]) box(.17,.38,.68,dark,0,x,.47,0);
        cylinder(.16,.26,metal,0,-.95,1.54,0,false);
        cylinder(.21,.07,dark,0,-.95,1.68,0,false);
        gauge(0,-.89,1.71,.16);
        cylinder(.16,.41,metal,1,.50,.96,0);ring(.18,.027,brass,1,.45,.96,0);
        motorAt(1.06,.82,.83,.32);
      } else if(id === "TK-01") {
        cylinder(.62,1.36,teal,0,0,1.12,0,false);
        piece(new T.LatheGeometry([[0,.15],[.25,.14],[.43,.115],[.57,.075],[.63,.028],[.64,0]].reverse().map(q=>new T.Vector2(...q)),48),metal,1,0,1.82,0);
        cylinder(.67,.074,metal,1,0,1.81,0,false);
        for(const yy of [.64,1.65,1.80])ring(.628,.016,metal,0,0,yy,0,"top");
        for(let i=0;i<12;i++){const a=i*Math.PI/6;hex(1,.625*Math.cos(a),1.867,.625*Math.sin(a),.038);}
        gauge(0,.25,1.51,.54);
        cylinder(.12,.18,dark,1,.12,1.98,0,false);
        for(const x of [-.40,.40]) for(const z of [-.32,.32]) box(.13,.47,.13,dark,2,x,.23,z);
        cylinder(.13,.45,metal,0,.66,.85,0);
      } else {
        base(2.55);
        cylinder(.50,.56,teal,0,-.67,.80,0);
        cylinder(.53,.09,metal,0,-.99,.80,0);boltRing(-1.05,.80,.43);
        for(const x of [-.91,-.63,-.42])ring(.494,.021,metal,0,x,.8,0);
        cylinder(.13,.47,teal,0,-.68,1.27,0,false);
        cylinder(.19,.07,metal,0,-.68,1.52,0,false);
        for(let i=0;i<6;i++){const a=i*Math.PI/3;hex(0,-.68+.147*Math.cos(a),1.569,.147*Math.sin(a),.029);}
        cylinder(.16,.32,metal,0,-1.17,.80,0);
        cylinder(.15,.40,metal,1,-.06,.80,0);
        motorAt(.60,.75,.81,.34);
      }
      reset();
    }
    function highlight(part) {
      selected = part;
      for (const m of assembly.children) m.material.color.setHex(m.userData.part === selected ? 0xe79859 : m.userData.color);
      render();
    }
    function reset() { yaw = .64; pitch = .34; distance = 4.95; render(); }
    function zoom(factor) { distance = Math.max(3.7, Math.min(11, distance * factor)); render(); }
    function move(dx,dy) { yaw -= dx*.011; pitch = Math.max(.04, Math.min(1.24, pitch+dy*.009)); render(); }
    container.addEventListener("pointerdown", e => {
      if(e.button!==0 || pointer) return;
      pointer={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,dragged:false};
      container.setPointerCapture(e.pointerId);
    });
    container.addEventListener("pointermove", e => {
      if (!pointer || e.pointerId!==pointer.id) return;
      if (Math.hypot(e.clientX-pointer.startX,e.clientY-pointer.startY)>4) pointer.dragged=true;
      if(pointer.dragged) move(e.clientX-pointer.x,e.clientY-pointer.y);
      pointer.x=e.clientX; pointer.y=e.clientY;
    });
    container.addEventListener("pointerup", e => {
      if (!pointer || e.pointerId!==pointer.id) return;
      if (!pointer.dragged) {
        const b=container.getBoundingClientRect();
        ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera);
        const hit=ray.intersectObjects(assembly.children)[0];
        if(hit) changePart(hit.object.userData.part);
      }
      pointer=null;
      if(container.hasPointerCapture(e.pointerId)) container.releasePointerCapture(e.pointerId);
    });
    container.addEventListener("pointercancel",()=>{pointer=null;});
    container.addEventListener("keydown", e=>{
      const delta={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,9],ArrowDown:[0,-9]}[e.key];
      if(delta){e.preventDefault();move(...delta);}
    });
    return {build,highlight,zoom,reset,dispose() {
      observer.disconnect(); clearAssembly(); grid.geometry.dispose(); grid.material.dispose();
      renderer.dispose(); renderer.forceContextLoss();
    }};
  }

  function drawing(host) {
    host.innerHTML = '<div class="demo-grid"><div class="demo-pane"><div class="stage-heading"><span>简化流程图</span><span class="micro muted">P&amp;ID</span></div>' + flowGraphic() +
      '<div class="segment" aria-label="模型部件"></div><p class="item-note" aria-live="polite"></p></div>' +
      '<div class="model-panel"><div class="model-top"><strong class="stage-heading model-name"></strong><span class="micro">自绘示意</span></div><div class="model-viewport" tabindex="0" role="group" aria-label="三维设备模型。拖动或使用方向键旋转"></div>' +
      '<div class="model-bottom"><span class="model-hint">拖动旋转 · 点选部件</span><div class="model-controls"><button type="button" aria-label="放大模型">' +icon("plus")+'</button><button type="button" aria-label="缩小模型">'+icon("minus")+'</button><button type="button" aria-label="重置模型视角">'+icon("reset")+'</button></div></div></div></div>';
    const viewport=host.querySelector(".model-viewport"), segment=host.querySelector(".segment"), note=host.querySelector(".item-note");
    let unit="SM-101", part=-1;
    const model=modelViewer(viewport,choosePart);
    function flat() {
      const colors=[0,1,2].map(i=>i===part?"#f3a66c":"#a9cfbc");
      let core;
      if(unit==="TK-01") core='<rect x="110" y="23" width="75" height="64" rx="16" fill="'+colors[0]+'"/><rect x="107" y="19" width="81" height="11" rx="4" fill="'+colors[1]+'"/><path d="M119 85v15m57-15v15" stroke="'+colors[2]+'" stroke-width="7"/>';
      else core='<rect x="46" y="39" width="'+(unit==="SM-101"?"108":"72")+'" height="40" rx="11" fill="'+colors[0]+'"/><rect x="163" y="47" width="57" height="30" rx="7" fill="'+colors[1]+'"/><path d="M42 91h190" stroke="'+colors[2]+'" stroke-width="9"/><path d="M152 61h14" stroke="#a9cfbc" stroke-width="6"/>';
      viewport.innerHTML='<div class="model-fallback"><svg aria-label="设备侧视示意" viewBox="0 0 280 115">'+core+'</svg></div>';
    }
    if(!model){host.querySelector(".model-controls").hidden=true;host.querySelector(".model-hint").textContent="侧视示意 · 可选部件";viewport.removeAttribute("tabindex");viewport.setAttribute("aria-label","设备侧视示意");}
    function choosePart(index) {
      part=index;
      segment.querySelectorAll("button").forEach((b,i)=>b.setAttribute("aria-pressed",String(i===part)));
      const device=machines[unit];
      note.textContent=part<0?device.note:"已选中"+unit+" 的"+device.parts[part]+"。";
      if(model) model.highlight(part); else flat();
    }
    function chooseUnit(id) {
      unit=id; const device=machines[id];
      document.dispatchEvent(new CustomEvent("workshop-demo",{detail:{id:"drawing",unit:id}}));
      host.querySelector(".model-name").textContent=id+" · "+device.name;
      host.querySelectorAll(".unit").forEach(g=>{const on=g.dataset.unit===id;g.classList.toggle("chosen",on);g.setAttribute("aria-pressed",String(on));});
      segment.replaceChildren(...device.parts.map((name,i)=>{const b=document.createElement("button");b.type="button";b.textContent=name;b.addEventListener("click",()=>choosePart(i));return b;}));
      if(model) model.build(id);
      choosePart(-1);
    }
    for(const item of host.querySelectorAll(".unit")) {
      item.addEventListener("click",()=>chooseUnit(item.dataset.unit));
      item.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();chooseUnit(item.dataset.unit);}});
    }
    if(model) {
      const buttons=host.querySelectorAll(".model-controls button");
      buttons[0].onclick=()=>model.zoom(.82);buttons[1].onclick=()=>model.zoom(1.22);buttons[2].onclick=model.reset;
    }
    chooseUnit(unit);
    return ()=>{if(model)model.dispose();};
  }

  function sources(host, config) {
    const ref=config.reference;
    host.innerHTML='<div class="demo-grid source-grid"><div class="demo-pane"><h3>选一个问题</h3><div class="question-list"></div><p class="answer-text" aria-live="polite"></p><button type="button" class="source-jump">'+icon("target")+'定位原文</button></div><div class="doc-screen"><div class="micro doc-source"></div><h3 class="doc-title"></h3><div class="excerpts"></div><a class="source-link" target="_blank" rel="noopener noreferrer">打开官方文档</a></div></div>';
    host.querySelector(".doc-source").textContent=ref.source+" / 英文摘录";
    host.querySelector(".doc-title").textContent=ref.title;
    const link=host.querySelector(".source-link"), jump=host.querySelector(".source-jump");
    const excerpts=host.querySelector(".excerpts"), questions=host.querySelector(".question-list");
    let selected=0;
    for(const [i,entry] of ref.entries.entries()) {
      const button=document.createElement("button");button.type="button";button.textContent=entry.question;
      button.addEventListener("click",()=>show(i));questions.append(button);
      const quote=document.createElement("div");quote.className="excerpt";quote.tabIndex=-1;
      const section=document.createElement("small"), line=document.createElement("p");
      section.textContent=entry.section;line.textContent=entry.excerpt;quote.append(section,line);excerpts.append(quote);
    }
    function show(index) {
      selected=index;
      document.dispatchEvent(new CustomEvent("workshop-demo",{detail:{id:"sources",entry:index}}));
      questions.querySelectorAll("button").forEach((b,i)=>b.setAttribute("aria-pressed",String(i===index)));
      for(const q of excerpts.children){q.classList.remove("active");q.removeAttribute("aria-current");}
      host.querySelector(".answer-text").textContent=ref.entries[index].answer;
      link.href=ref.url+"#"+ref.entries[index].fragment;
      jump.lastChild.textContent="定位原文";
    }
    jump.addEventListener("click",()=>{
      const current=excerpts.children[selected];current.classList.add("active");current.setAttribute("aria-current","true");
      current.focus({preventScroll:true});current.scrollIntoView({block:"nearest",behavior:"instant"});
      jump.lastChild.textContent="已定位原文";
    });
    show(0);
  }

  function boardGraphic() {
    return '<div class="board-detail" role="img" aria-label="板载指示灯和相邻元件的放大图"><img src="assets/scene/led-inspect-off.webp" alt=""><img class="lit-detail" src="assets/scene/led-inspect-on.webp" alt=""></div>';
  }
  function board(host) {
    host.innerHTML='<div class="demo-grid"><div class="demo-pane"><h3>板载灯控制</h3><button class="power-btn" type="button" aria-pressed="false">'+icon("power")+'<span>接通电源</span></button><label class="slider-label" for="brightness">目标亮度 <output for="brightness" id="light-level">70%</output></label><input type="range" id="brightness" min="0" max="100" step="5" value="70"><p class="board-status" aria-live="polite"></p></div><div class="board-panel"><span class="sim-note">板载灯特写 · 浏览器模拟</span>'+boardGraphic()+'</div></div>';
    const power=host.querySelector(".power-btn"),slider=host.querySelector("#brightness");
    let powered=false;
    function sync() {
      const v=Number(slider.value), light=powered?v/100:0;
      document.dispatchEvent(new CustomEvent("workshop-demo",{detail:{id:"board",level:light}}));
      power.setAttribute("aria-pressed",String(powered));power.querySelector("span").textContent=powered?"断开电源":"接通电源";
      host.querySelector("#light-level").value=v+"%";
      host.querySelector(".lit-detail").style.opacity=light;
      host.querySelector(".board-status").textContent=powered?"电源已接通，当前输出 "+v+"%。":"电源已断开，指示灯熄灭。";
    }
    power.addEventListener("click",()=>{powered=!powered;sync();});
    slider.addEventListener("input",sync);sync();
  }
  return {drawing,sources,board};
})();
