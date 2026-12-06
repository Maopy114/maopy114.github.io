import * as T from "three";
import {Parts,UP,canvasMap,finish,groupAt,hideMaterials,plane,profile,random} from "./model-tools.js";
import {legionWordmark} from "./displays.js";

const panelWidth=344.6, panelHeight=panelWidth*10/16;
const deckY=19.2;

function finishes() {
  const noise=random(83),grain=canvasMap(128,128,(c,w,h)=>{
    const pixels=c.createImageData(w,h);
    for(let i=0;i<pixels.data.length;i+=4){
      const value=202+Math.floor(noise()*52);
      pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=value;pixels.data[i+3]=255;
    }
    c.putImageData(pixels,0,0);
  });
  grain.colorSpace=T.NoColorSpace;grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(6,4);
  return {
    deck:finish("#575b62",.53,.32,{roughnessMap:grain}),
    lid:finish("#646870",.48,.50,{roughnessMap:grain}),
    base:finish("#373a41",.68,.15),
    well:finish("#282b32",.78,.04),
    black:finish("#14171d",.81,.04),
    hinge:finish("#343740",.41,.39),
    cap:finish("#32353c",.58,.12),
    keyEdge:finish("#8f969e",.48,.22,{emissive:"#cbdfff",emissiveIntensity:.10}),
    pad:finish("#50545b",.50,.27),
    metal:finish("#a9aeb7",.32,.72)
  };
}

function nameplate(parent,x,y,z,rx,ry,rz) {
  const map=canvasMap(192,56,(c,w,h)=>{
    const foil=c.createLinearGradient(0,0,w,h);
    foil.addColorStop(0,"#adb4ba");foil.addColorStop(.45,"#eceded");foil.addColorStop(1,"#a4aab0");
    c.fillStyle=foil;c.fillRect(0,0,w,h);
    c.font="bold 41px Arial";c.fillStyle="#24282c";c.fillText("Lenovo",13,44);
  });
  plane(parent,26,7.4,finish("#ffffff",.41,.24,{map}),x,y,z,rx,ry,rz);
}

function buildDeck(root,m) {
  const p=new Parts();
  for(const z of [-101,100])p.box(m.black,295,3.3,6,0,1.65,z,1.4);
  p.add(profile([[346,246,8,2.9],[355,257,7,5.6],[359,261,6,12.2],
    [359.7,262.3,5.5,16.8]],{steps:5}),m.base,0,0,0,UP);
  p.add(profile([[359.7,262.3,5.5,16.8],[359.7,262.3,5.5,17.5]],{steps:5}),m.black,0,0,0,UP);
  p.add(profile([[359.7,262.3,5.5,17.5],[359.5,262.1,5.4,18.55],
    [358.4,261,5.1,deckY]],{steps:5}),m.deck,0,0,0,UP);

  // The keyboard pocket and the dropped arrow cluster follow separate outlines.
  p.box(m.well,346,.55,105,0,deckY+.06,-24.4,1.6);
  p.box(m.well,54,.58,24,79,deckY+.08,29.5,1.5);
  p.add(profile([[121,76,2.1,0],[121,76,2.1,.44],[119.5,74.5,1.6,.44]],
    {front:false,back:false,steps:4}),m.well,-37,deckY+.03,84,UP);
  p.add(profile([[119.4,74.4,1.6,0],[119.2,74.2,1.6,.28]],
    {back:false,steps:4}),m.pad,-37,deckY+.025,84,UP);
  p.cylinder(m.black,6.1,6.4,.42,0,deckY+.27,-87,36);
  p.cylinder(m.hinge,5.5,5.7,.58,0,deckY+.57,-87,36);
  const indicator=new T.MeshBasicMaterial({color:"#e6f3ff",toneMapped:false});
  for(let i=0;i<3;i++)p.add(new T.RingGeometry(4.45,5.05,16,1,i*2*Math.PI/3+.16,1.78),indicator,0,deckY+.89,-87,UP);

  // A full-width thermal shelf sits behind the hinge, with three separate rear exhausts.
  p.box(m.hinge,345,3.8,25,0,19.4,-116,1.7);
  for(const [x,w] of [[-130,71],[0,112],[130,71]]){
    p.box(m.black,w,11.2,1.4,x,11.3,-130.9,.7);
    const count=Math.floor(w/3.8);
    for(let i=0;i<count;i++)
      p.box(m.hinge,1.15,9,2.4,x-(count-1)*1.9+i*3.8,11.0,-131.4,.28);
  }
  for(const x of [-79,79]){
    p.box(m.black,13,5.5,1.3,x,12.3,-131.6,.6);
    p.box(x<0?m.metal:m.hinge,9,1.0,1.1,x,12.1,-132.35);
  }
  function sidePort(side,z,size,height) {
    p.box(m.black,1.3,height,size,side*179.7,12.9,z,.65);
    p.box(m.metal,.38,.75,size*.72,side*180.42,12.8,z);
  }
  sidePort(-1,-72,13,5);sidePort(-1,-39,9,3.9);sidePort(-1,-16,9,3.9);
  p.cylinder(m.black,2.3,2.3,1.1,-180,12.4,10,18,0,Math.PI/2);
  sidePort(1,-85,14.3,8);sidePort(1,-57,13,5);sidePort(1,-34,13,5);
  p.box(m.black,1,1.3,15,180,12,1);
  p.box(m.hinge,1.1,2.8,6.5,180,12,22,.4);
  for(const x of [-144,144]){
    p.box(m.black,24,5.4,15,x,22,-103,2);
    p.cylinder(m.hinge,4.6,4.6,22,x,23.5,-102,28,0,Math.PI/2);
  }
  p.cylinder(m.hinge,3.0,3.0,268,0,23.7,-102.4,32,0,Math.PI/2);
  p.build(root);
  nameplate(root,173,deckY+.16,101,UP,0,Math.PI/2);
}

function keyboard(root,m) {
  const p=new Parts(),keys=[];
  const pitch=18,capY=deckY+1.92;
  function key(label,x,z,width,depth=15.2,sub="") {
    const layers=[[width,depth,2.2,0],[width,depth,2.2,.27],
      [width-.9,depth-1.0,2.0,1.14],[width-1.7,depth-1.85,1.8,1.39]];
    p.add(profile([[width+.7,depth+.7,2.25,0],[width+.5,depth+.5,2.22,.45]],{steps:3}),m.keyEdge,x,deckY+.4,z,UP);
    p.add(profile(layers,{steps:3}),m.cap,x,capY-1.39,z,UP);
    keys.push({label,x,z,width,depth,sub});
  }
  function mainRow(z,items) {
    let start=-171;
    for(const item of items){
      const [label,units=1,sub=""]=Array.isArray(item)?item:[item];
      key(label,start+units*pitch/2,z,units*pitch-1.8,15.2,sub);
      start+=units*pitch;
    }
  }
  const fx=[-162,-137,-121,-105,-89,-66,-50,-34,-18,5,21,37,53];
  ["Esc","F1","F2","F3","F4","F5","F6","F7","F8","F9","F10","F11","F12"].forEach((label,i)=>key(label,fx[i],-70,14.2,10.2));
  ["Ins","Del","Home","End","PgUp","PgDn"].forEach((s,i)=>key(s,76+i*17.65,-70,15.6,10.2));
  mainRow(-54,[["\u0060",1,"~"],["1",1,"!"],["2",1,"@"],["3",1,"#"],["4",1,"$"],["5",1,"%"],["6",1,"^"],["7",1,"&"],["8",1,"*"],["9",1,"("],["0",1,")"],"-","=",["Backspace",2]]);
  mainRow(-36,[["Tab",1.5],..."QWERTYUIOP","[","]",["\\",1.5]]);
  mainRow(-18,[["Caps",1.75],..."ASDFGHJKL",";","'",["Enter",2.25]]);
  mainRow(0,[["Shift",2.25],..."ZXCVBNM",",",".","/",["Shift",2.75]]);
  mainRow(18,[["Ctrl",1.18],"Fn","⊞",["Alt",1.12],["",5.25],["Alt",1.12],["Ctrl",1.23]]);
  key("↑",79,18,16.0);["←","↓","→"].forEach((s,i)=>key(s,61+i*18,34,16,13.5));

  const numX=[109.4,126.6,143.8,161.0];
  [["Num","/","*","−"],["7","8","9"],["4","5","6"],["1","2","3"]].forEach((row,i)=>
    row.forEach((s,j)=>key(s,numX[j],-54+i*18,15.3)));
  key("+",numX[3],-27,15.3,32.8);key("Enter",numX[3],9,15.3,32.8);
  key("0",(numX[0]+numX[1])/2,18,32.5);key(".",numX[2],18,15.3);
  p.build(root);

  // All legends share one transparent sheet, aligned to the tops of the physical keycaps.
  const width=346,depth=124,midZ=-18;
  const map=canvasMap(width*5,depth*5,c=>{
    c.scale(5,5);c.translate(width/2,depth/2-midZ);
    c.textBaseline="middle";c.fillStyle="#e6ecf2";
    for(const k of keys){
      if(!k.label)continue;
      const arrows="←↑↓→".includes(k.label);
      c.font=(k.label.length>2?"500 3px":"600 4.15px")+' "Segoe UI",Arial,sans-serif';
      c.textAlign=arrows?"center":"left";
      c.fillText(k.label,arrows?k.x:k.x-k.width/2+2.25,k.z+(k.sub?1.7:0));
      if(k.sub){c.font="3px Arial";c.fillStyle="#b1c2cf";c.fillText(k.sub,k.x-k.width/2+2.3,k.z-3.5);c.fillStyle="#e6ecf2";}
    }
  });
  plane(root,width,depth,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}),0,capY+.12,midZ,UP);
}

function buildLid(root,m,texture) {
  const lid=new T.Group();lid.name="Y7000P display assembly";
  lid.position.set(0,23.7,-102.4);lid.rotation.x=-.255;root.add(lid);
  const p=new Parts(),center=117.5;
  p.add(profile([[353,229,5.3,-3.5],[358.6,234.1,4.7,-2.4],[359.3,235,4.2,-.5],
    [359.1,234.8,4.0,1.3]],{steps:5}),m.lid,0,center,0);
  p.add(profile([[358.6,234.3,4.0,1.3],[358,234,3.9,2.1]],{steps:5}),m.black,0,center,0);
  // The reverse notch follows the top edge. Its two slopes are visible against the window.
  const tab=new T.Shape();
  tab.moveTo(-51,230.5);tab.lineTo(-51,234);tab.lineTo(-46,238.5);tab.lineTo(-43,239.2);
  tab.lineTo(43,239.2);tab.lineTo(46,238.5);tab.lineTo(51,234);tab.lineTo(51,230.5);tab.closePath();
  p.add(new T.ExtrudeGeometry(tab,{depth:3.5,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.48,bevelThickness:.4}),m.black,0,0,-1.6);
  const panelY=14.5+panelHeight/2;
  p.box(m.well,panelWidth+1.8,panelHeight+1.75,.55,0,panelY,2.15,.25);
  p.cylinder(m.hinge,2.20,2.20,.50,0,234.4,2.36,24,Math.PI/2);
  const lens=finish("#182438",.16,.40,{emissive:"#223b55",emissiveIntensity:.16});
  p.cylinder(lens,1.39,1.39,.48,0,234.4,2.72,20,Math.PI/2);
  p.cylinder(m.metal,.36,.36,.2,-.45,235.08,3.05,12,Math.PI/2);
  for(const x of [-12.0,11.9])p.cylinder(m.well,.72,.72,.48,x,234.4,2.48,12,Math.PI/2);
  p.box(m.hinge,297,4.5,2.2,0,5.2,2.3,1);
  p.build(lid);
  const back=canvasMap(512,112,c=>legionWordmark(c,10,11,90,"#c2c6cb"));
  plane(lid,83,17.5,finish("#ffffff",.36,.48,{map:back,transparent:true,depthWrite:false}),110,203,-3.65,0,Math.PI);
  nameplate(lid,-157,21,-3.7,0,Math.PI,Math.PI/2);
  const lcd=new T.MeshPhysicalMaterial({color:"#0d1420",roughness:.48,metalness:0,clearcoat:.12,
    clearcoatRoughness:.52,specularIntensity:.24,emissive:"#ffffff",emissiveMap:texture,emissiveIntensity:.94});
  const screen=plane(lid,panelWidth,panelHeight,lcd,0,panelY,2.55);
  screen.name="Y7000P 16:10 LCD";
  return screen;
}

export function makeTerminal(scene,room,texture) {
  hideMaterials(room,["pc.0","pc.1","pc_glass","kb_case","kb_key","kb_mod","kb_led","pc_cable"]);
  const group=groupAt(scene,.067,.7602,-1.414,.038);
  group.name="Lenovo Legion Y7000P 2024";group.userData.projectId="sources";
  const m=finishes();
  buildDeck(group,m);keyboard(group,m);
  const screen=buildLid(group,m,texture);
  return {group,screen};
}
