import * as THREE from "three";

function surface(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return {ctx: canvas.getContext("2d"), texture};
}

function text(ctx, value, x, y, size, color, bold = false) {
  ctx.font = (bold ? "bold " : "") + size + 'px Consolas, "Microsoft YaHei", monospace';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function line(ctx, points, color, width = 2) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
}

function box(parent, size, pos, color) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({color}));
  mesh.position.set(...pos);
  parent.add(mesh);
  return mesh;
}

function horizontal(parent, texture, width, height, x, y, z, yaw = 0) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({map:texture, side:THREE.DoubleSide}));
  mesh.rotation.order = "YXZ";
  mesh.rotation.set(-Math.PI / 2, yaw, 0, "YXZ");
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function curvedScreen(room, key, texture) {
  const spec = room.manifest.screens[key];
  const mesh = room.screen(key, texture);
  mesh.rotation.y = spec.rot || 0;
  if (spec.depth) {
    mesh.geometry.dispose();
    mesh.geometry = new THREE.PlaneGeometry(...spec.size, ...spec.grid);
    const p = mesh.geometry.attributes.position;
    spec.depth.forEach((z, i) => p.setZ(i, z + .0015));
    p.needsUpdate = true;
  }
  return mesh;
}

function drawPaper(sheet, selected) {
  const c = sheet.ctx, ink = "#324f56", accent = "#ae482b";
  c.fillStyle = "#e6dcb8"; c.fillRect(0, 0, 900, 640);
  for (let x=28; x<885; x+=24) line(c, [[x,20],[x,618]], "#c9c6a7", 1);
  for (let y=24; y<618; y+=24) line(c, [[22,y],[880,y]], "#c9c6a7", 1);
  c.strokeStyle=ink; c.lineWidth=3; c.strokeRect(22,20,856,598);
  text(c, "PROCESS DRAWING", 49, 84, 40, ink, true);
  text(c, "MP / WORKSHOP     |     P&ID", 51, 120, 19, ink);
  line(c, [[48,147],[855,147]], ink, 3);
  line(c, [[70,316],[160,316],[160,260],[300,260],[300,316],[466,316],[466,255],[572,255],[572,316],[803,316]], ink, 8);
  const units = [["TK-01",205,231],["SM-101",465,315],["P-02",705,315]];
  for (const [name,x,y] of units) {
    const color = name === selected ? accent : ink;
    c.fillStyle="#e5dcbb"; c.strokeStyle=color; c.lineWidth=6;
    c.beginPath();
    if(name==="TK-01") c.roundRect(x-44,y-49,88,98,15);
    else c.arc(x,y,40,0,Math.PI*2);
    c.fill(); c.stroke();
    if(name==="SM-101") line(c, [[x-23,y+14],[x-7,y-15],[x+6,y+16],[x+24,y-14]], color, 4);
    if(name==="P-02") line(c, [[x-17,y-21],[x+24,y],[x-17,y+21],[x-17,y-21]], color, 4);
    text(c,name,x-52,y+83,28,color,true);
  }
  line(c, [[50,473],[852,473]], ink, 3);
  text(c, "砂磨流程示意", 50, 549, 45, ink, true);
  text(c, "SHEET 01   /   REV A", 533, 579, 24, ink);
  sheet.texture.needsUpdate=true;
}

function makeBoard(scene) {
  const group = new THREE.Group();
  group.position.set(.49, .788, -1.295);
  group.rotation.y = -.14;
  scene.add(group);
  const width=.155, depth=.112;
  box(group,[width,.005,depth],[0,0,0],"#23483d");
  const pcb=surface(580,420), c=pcb.ctx;
  c.fillStyle="#255943"; c.fillRect(0,0,580,420);
  for(let i=0;i<15;i++){
    const y=30+i*24, bend=128+(i%5)*15;
    line(c,[[18,y],[bend,y],[bend+32,y-20],[348,y-20],[374,y],[540,y]],i%3?"#63977c":"#c3ad65",3);
  }
  text(c,"MP / IO LAB",36,62,30,"#e7ddba",true);
  text(c,"PWM",385,339,22,"#eddb9f"); text(c,"D1",380,92,18,"#eadfc1");
  for(const x of [18,562]) for(const y of [19,401]){
    c.fillStyle="#bea55b";c.beginPath();c.arc(x,y,10,0,2*Math.PI);c.fill();
    c.fillStyle="#29352d";c.beginPath();c.arc(x,y,5,0,2*Math.PI);c.fill();
  }
  horizontal(group,pcb.texture,width,depth,0,.0026,0);
  const chip=box(group,[.046,.009,.038],[-.005,.007,.001],"#272c29");
  for(let i=0;i<10;i++) for(const side of [-1,1]) box(group,[.003,.003,.006],[chip.position.x-.018+i*.004,.006,side*.021],"#b8b1a0");
  for(const side of [-1,1]){
    box(group,[.114,.006,.006],[0,.006,side*.047],"#252a25");
    for(let i=0;i<13;i++)box(group,[.002,.009,.002],[-.052+i*.0085,.011,side*.047],"#c5ad70");
  }
  box(group,[.019,.010,.024],[-.071,.007,.002],"#bdbbb1");
  box(group,[.011,.006,.016],[-.076,.007,.002],"#494a44");
  box(group,[.020,.007,.011],[.041,.008,.013],"#4e4d43");
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(.004,14,10),new THREE.MeshBasicMaterial({color:"#806540",toneMapped:false}));
  lamp.position.set(.039,.009,-.018); group.add(lamp);
  const glow=surface(96,96), g=glow.ctx.createRadialGradient(48,48,1,48,48,47);
  g.addColorStop(0,"rgba(255,224,112,1)");g.addColorStop(.18,"rgba(255,178,49,.8)");g.addColorStop(1,"rgba(255,150,20,0)");
  glow.ctx.fillStyle=g;glow.ctx.fillRect(0,0,96,96);glow.texture.needsUpdate=true;
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glow.texture,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
  halo.position.copy(lamp.position);halo.scale.setScalar(.046);halo.visible=false;group.add(halo);
  return {group, setLight(level) {
    lamp.material.color.set(level ? "#ffad3b" : "#786144");
    halo.visible=level>0; halo.material.opacity=level;
  }};
}

export function placeWorkshopObjects(room, scene, config) {
  const terminal=surface(640,480), tv=surface(640,480), paper=surface(900,640);
  const pcMesh=curvedScreen(room,"pc",terminal.texture), tvMesh=curvedScreen(room,"tv",tv.texture);
  const paperMesh=horizontal(scene,paper.texture,.281,.195,-.400,.773,-1.299,.09);
  const board=makeBoard(scene);
  function writeScreen(focused=false, entry=0) {
    const c=terminal.ctx, ref=config.reference.entries[entry];
    c.fillStyle="#0d2528";c.fillRect(0,0,640,480);
    c.fillStyle="#194043";c.fillRect(20,24,600,38);
    text(c,"MP: / ARCHIVE",38,51,23,"#b3e6cf",true);
    text(c,config.name.toUpperCase(),38,145,48,"#f3dcaa",true);
    text(c,focused ? "REFERENCE TERMINAL" : "PERSONAL WORKSHOP",40,190,24,"#85c8ad");
    line(c,[[39,215],[600,215]],"#42756b",2);
    if(focused && ref){
      text(c,"GITHUB PAGES / 0"+(entry+1),40,278,28,"#e7ce95",true);
      const words=ref.excerpt.split(" "); let row="", y=327;
      for(const word of words){
        if((row+" "+word).length>37){text(c,row,40,y,22,"#bbdec7");row=word;y+=31;}
        else row+=(row?" ":"")+word;
      }
      text(c,row,40,y,22,"#bbdec7");
    }else{
      ["01  PROCESS DRAWING","02  DOCUMENT ARCHIVE","03  ELECTRONICS"].forEach((s,i)=>text(c,s,41,267+i*45,28,"#b5dac0",i===1));
    }
    text(c,"> _",40,440,25,"#deb87a",true);
    c.fillStyle="rgba(5,19,21,.14)"; for(let y=0;y<480;y+=5)c.fillRect(0,y,640,1);
    terminal.texture.needsUpdate=true;
  }
  const tc=tv.ctx;
  tc.fillStyle="#193234";tc.fillRect(0,0,640,480);
  ["#e7d3a1","#d8a65a","#be7559","#648d80","#597488"].forEach((col,i)=>{tc.fillStyle=col;tc.fillRect(50+i*108,68,108,130);});
  text(tc,"WORKSHOP",49,306,88,"#eee1ba",true);
  line(tc,[[52,337],[587,337]],"#debc85",4);
  text(tc,"MP  /  INPUT 01",55,394,29,"#abd0b5");
  tc.fillStyle="rgba(12,20,22,.24)";for(let y=0;y<480;y+=5)tc.fillRect(0,y,640,1);
  tv.texture.needsUpdate=true;
  writeScreen(); drawPaper(paper,"SM-101");
  return {pcMesh,tvMesh,paperMesh,board:board.group,writeScreen,markUnit:id=>drawPaper(paper,id),setLight:board.setLight};
}
