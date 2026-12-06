import * as T from "three";
import {Parts,UP,canvasMap,finish,groupAt,hideMaterials,lettering,plane,profile,random,screw,stroke} from "./model-tools.js";

const W=154,H=104;
const mounts=[[-70,-45],[70,-45],[70,45],[-70,45]];
function maskArtwork() {
  return canvasMap(1232,832,c=>{
    c.scale(8,8);c.translate(W/2,H/2);
    c.fillStyle="#1d4c42";c.fillRect(-W/2,-H/2,W,H);
    const rng=random(682);
    for(let i=0;i<12000;i++){
      c.fillStyle=i%2?"rgba(141,197,146,.045)":"rgba(6,32,29,.08)";
      c.fillRect(rng()*W-W/2,rng()*H-H/2,.18+rng()*.8,.08+rng()*.2);
    }
    function hole(x,z,r=.65){
      c.fillStyle="#b09159";c.beginPath();c.arc(x,z,r,0,Math.PI*2);c.fill();
      c.fillStyle="#193931";c.beginPath();c.arc(x,z,r*.48,0,Math.PI*2);c.fill();
    }
    for(let side of [-1,1])for(let i=0;i<12;i++){
      const x=-52+i*8.7,origin=-23+i*1.9,fan=-26+i*.95, end=side*(30+(i%3)*1.5);
      stroke(c,[[origin,side*11],[origin,side*(14+i*.43)],[fan,side*(17+i*.43)],[x+4,end],[x, end+side*4],[x,side*40]],"#54846b",.35);
      hole(x+4,end,.55);
      stroke(c,[[x+2,side*40],[x+3,side*35],[x+9,side*29],[x+9,side*25]],"#326454",.36);
      hole(x+9,side*25,.45);
    }
    for(let i=0;i<8;i++){
      const z=-10+i*2.55;stroke(c,[[-58,z-7],[-44,z-7],[-37,z],[-24,z]],"#7a956c",.48);
      stroke(c,[[5,z],[19,z],[25,z+6],[36,z+6]],"#659478",.4);hole(36,z+6,.58);
    }
    c.lineWidth=.34;c.strokeStyle="#c8d5aa";
    for(const [x,z,w,h] of [[-27,-17,33,33],[-67,-11,17,22],[30,-30,18,18],[20,7,16,15],[-48,17,18,10]])c.strokeRect(x,z,w,h);
    const mark=(s,x,z,size=2.2)=>lettering(c,s,x,z,size,"#d1ddba",true);
    mark("MP   /   I·O  LAB",-63,-29,4.7);mark("REV. A     01",-63,-24,2.1);
    mark("J1",-65,-13);mark("U1",-28,-19);mark("X1",-44,30);mark("D1",49,9);
    mark("RESET",40,33);mark("PWM / DEV BOARD",-32,33,2.6);mark("PWR",32,-31);
    mark("GND   3V3    CLK    RX    TX",-44,49,2.1);mark("I/O HEADER",22,-47,2);
    for(let i=0;i<6;i++){const z=-26+i*7.4;hole(66,z,1.75);mark("T"+(i+1),60,z+.65,1.6);}
    for(const [x,z] of mounts){c.strokeStyle="#d5b877";c.lineWidth=1.1;c.beginPath();c.arc(x,z,4.1,0,Math.PI*2);c.stroke();}
    c.strokeStyle="#9cb491";c.lineWidth=.4;c.strokeRect(-73.4,-48.6,146.8,97.2);
  });
}
function boardOutline() {
  const x=-W/2,y=-H/2,r=5,s=new T.Shape();
  s.moveTo(x+r,y);s.lineTo(-x-r,y);s.quadraticCurveTo(-x,y,-x,y+r);s.lineTo(-x,-y-r);s.quadraticCurveTo(-x,-y,-x-r,-y);
  s.lineTo(x+r,-y);s.quadraticCurveTo(x,-y,x,-y-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  for(const [px,pz] of mounts){const hole=new T.Path();hole.absarc(px,-pz,2.4,0,Math.PI*2,true);s.holes.push(hole);}
  return s;
}
function matArtwork(){
  return canvasMap(880,660,(c,w,h)=>{
    c.fillStyle="#304c4b";c.fillRect(0,0,w,h);
    for(let x=20;x<w;x+=20)stroke(c,[[x,16],[x,h-16]],x%100<21?"#66807a":"#456661",1.25);
    for(let y=20;y<h;y+=20)stroke(c,[[16,y],[w-16,y]],y%100<21?"#66807a":"#456661",1.25);
    for(let i=1;i<11;i++)lettering(c,String(i*10),28+i*70,39,15,"#abc1aa");
    for(let i=0;i<5;i++){c.strokeStyle="#667f75";c.lineWidth=1;c.beginPath();c.arc(847,626,48+i*32,Math.PI,1.5*Math.PI);c.stroke();}
    stroke(c,[[566,623],[843,346]],"#66817a",1.5);lettering(c,"ANTI-STATIC  /  5 mm",33,627,14,"#a8b8a5",true);
  });
}
function identification(root,x,y,z,w,d,lines){
  const tex=canvasMap(320,210,c=>{
    c.fillStyle="#8f9690";c.beginPath();c.arc(27,31,7,0,Math.PI*2);c.fill();
    lines.forEach((s,i)=>lettering(c,s,36,76+i*42,i?26:35,"#c4c6b9",!i));
  });
  return plane(root,w,d,finish("#fff",.72,0,{map:tex,transparent:true,depthWrite:false}),x,y,z,UP);
}

// A rocker switch and a linear potentiometer share the front edge of the bench.
function controlStrip(root,h) {
  const plate=new Parts(),front=68,left=-44,right=4;
  plate.box(h.teal,142,4,27,-18,4.5,front,2.1);
  plate.box(h.seam,22,2.5,15,-71,7.4,front,1.7);
  plate.box(h.recess,right-left+7,1.6,4,(left+right)/2,7.05,front,.75);
  for(let i=0;i<=10;i++)plate.box(h.alloy,.55,.3,i%5===0?2.7:1.45,left+i*(right-left)/10,6.75,front-4.4);
  plate.box(h.rubber,29,.8,12.5,32,7,front,.9);plate.build(root);
  const rocker=new T.Group();rocker.position.set(-71,9,front);root.add(rocker);
  const switchParts=new Parts();switchParts.box(h.orange,16,5,10.5,0,0,0,1.5);
  switchParts.box(h.linen,5,.27,.75,0,2.59,-2.1,.15);switchParts.build(rocker);
  const cap=new T.Group();cap.position.set(left,9,front);root.add(cap);
  const capParts=new Parts();capParts.box(h.edge,7.7,5,10.2,0,0,0,.95);
  capParts.box(h.seam,.8,.3,7,0,2.57,0,.15);capParts.build(cap);
  const labels=canvasMap(900,75,c=>{
    lettering(c,"POWER",16,54,52,"#eadfc3",true);
    lettering(c,"DIMMER",342,54,48,"#d6d9c3",true);lettering(c,"PWM",778,54,45,"#d6d9c3",true);
  });
  plane(root,135,4.9,finish("#fff",.7,0,{map:labels,transparent:true,depthWrite:false}),-18,6.62,front+9.2,UP);
  const readout=canvasMap(250,90),ctx=readout.image.getContext("2d");
  plane(root,25,9,new T.MeshBasicMaterial({map:readout,toneMapped:false}),32,7.48,front,UP);
  const points={power:new T.Vector3(-71,11,front),start:new T.Vector3(left,11,front),end:new T.Vector3(right,11,front)};
  return {points,update(on,brightness){
    rocker.rotation.x=on?-.26:.26;
    cap.position.x=left+(right-left)*brightness/100;
    ctx.fillStyle="#141c1b";ctx.fillRect(0,0,250,90);
    lettering(ctx,on?brightness+"%":"OFF",125,70,67,on?"#ffcd78":"#bbb69a",true,"center");
    readout.needsUpdate=true;
  }};
}

export function makeElectronics(scene,room,h) {
  hideMaterials(room,["notepad","notepad_top","pen"]);
  const root=groupAt(scene,.491,.761,-1.3,-.12);root.userData.projectId="board";
  const p=new Parts(), green=finish("#225344",.46,.24),chip=finish("#2b302e",.77), ceramic=finish("#aa8c70",.66),
    black=finish("#202622",.68), solder=finish("#aaa99a",.26,.72),tan=finish("#a57c41",.5,.24);
  const matThickness=2,pcbY=13;
  p.add(profile([[206,184,6,0],[206,184,6,matThickness]],{steps:4}),finish("#253e3d",.9),0,0,-2,UP);
  p.add(new T.PlaneGeometry(203,181),finish("#fff",.88,0,{map:matArtwork()}),0,2.05,-2,UP);
  for(const [x,z] of mounts){
    p.cylinder(h.rubber,4.6,5,2,x,3.1,z,14);
    p.cylinder(h.brass,3.9,3.9,8,x,8,z,6);
    p.cylinder(h.alloy,4.5,4.5,.75,x,12.2,z,20);
  }
  const shape=boardOutline(), substrate=new T.ExtrudeGeometry(shape,{depth:1.8,curveSegments:7,bevelEnabled:true,bevelThickness:.18,bevelSize:.32,bevelSegments:2});
  p.add(substrate,green,0,pcbY,0,UP);
  const top=pcbY+1.98, face=new T.ShapeGeometry(shape,8),positions=face.attributes.position,uv=face.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,positions.getX(i)/W+.5,positions.getY(i)/H+.5);
  p.add(face,finish("#fff",.47,.19,{map:maskArtwork()}),0,top+.015,0,UP);
  for(const [x,z] of mounts){
    p.cylinder(h.brass,3.8,3.8,.45,x,top+.24,z,28);
    screw(p,h.alloy,h.seam,x,top+.8,z,2.6,"top");
  }
  // A gull-wing package and separate solder lands. The leads return down to the board on all four sides.
  function packageIC(cx,cz,w,d,n){
    p.box(chip,w,3.1,d,cx,top+2.55,cz,.65);
    for(const side of [-1,1])for(let i=0;i<n;i++){
      const at=(i-(n-1)/2)*(w-4)/(n-1);
      const lead=(x,z,across)=>{
        p.box(solder,across?1.1:3.4,.36,across?3.4:1.1,x,top+.24,z,.13);
        p.box(h.alloy,across?.73:1.0,1.65,across?1:.73,across?x:x-side*.9,top+1.05,across?z-side*.9:z,.12);
      };
      lead(cx+at,cz+side*(d/2+1.5),true);lead(cx+side*(w/2+1.5),cz+at,false);
    }
  }
  packageIC(-10,0,27,27,12);identification(root,-10,top+4.13,0,24.5,23,["MP / IO","MCU-32","24  08"]);
  packageIC(27,12,9.8,9.8,4);
  const pwmPin=new T.Vector3();
  for(const side of [-1,1])for(let i=0;i<14;i++){
    const x=-52.5+i*8.05,z=side*40;
    p.cylinder(h.brass,2.05,2.05,.32,x,top+.18,z,12);
    p.box(black,7.9,4.2,5.8,x,top+2.5,z,.55);
    p.box(h.brass,1.16,7.4,1.16,x,top+6.1,z,.12);
    p.add(new T.ConeGeometry(.80,1.25,4),h.brass,x,top+10.4,z,0,Math.PI/4);
    if(side===-1&&i===13)pwmPin.set(x,top+10.4,z);
  }
  p.box(black,4.3,7.8,4.3,pwmPin.x,pwmPin.y+1.8,pwmPin.z,.65);
  p.box(h.orange,4.5,1.1,4.5,pwmPin.x,pwmPin.y+4.3,pwmPin.z,.45);
  // USB-C receptacle with a rolled metal rim, recessed tongue and two rows of contacts.
  p.add(profile([[20,8,2.9,-5],[20.4,8.4,3,-3],[20.4,8.4,3,5],[19.8,8.1,3,5.55],[17.4,5.8,2,5.55],[17.4,5.8,2,-1]],
    {front:false,steps:6}),h.alloy,-68,top+5.1,-2,0,-Math.PI/2);
  p.box(h.recess,4,5.4,17,-68,top+5.1,-2,1);
  p.box(black,6,1.3,13.6,-70.2,top+5.1,-2,.5);
  for(let i=0;i<10;i++)p.box(h.brass,2.6,.17,.46,-71.3,top+5.87,-7.3+i*1.17);
  p.box(h.steel,12.5,1.4,17,-61,top+8.7,-2,.6);
  // Electrolytics, quartz resonator, regulators, resistors and exposed test pads.
  for(const [x,z,r,height] of [[37,-21,5.1,11],[51,-21,4.35,9],[-43,-19,3,7]]){
    p.cylinder(black,r+1,r+1,1.1,x,top+.7,z,24);p.cylinder(h.teal,r,r,height,x,top+height/2+1,z,36);
    p.cylinder(h.alloy,r-.5,r-.4,.7,x,top+height+1.25,z,28);
    for(const a of [0,1.05,2.10])p.add(new T.BoxGeometry(r*1.15,.13,.25),h.seam,x,top+height+1.64,z,0,a);
  }
  p.box(h.seam,20,1.6,9,-39,top+.95,22,1.2);p.box(h.alloy,18.5,4.3,7.9,-39,top+3.35,22,2.1);
  for(let i=0;i<24;i++){
    const x=i<12?-49+(i%4)*5.2:10+(i%4)*5.8,z=i<12?-9+Math.floor(i/4)*5.1:-26+Math.floor((i-12)/4)*5.2;
    const body=i%3===0?ceramic:black;
    p.box(h.alloy,3.9,.75,1.8,x,top+.56,z,.22);p.box(body,2.15,1.05,1.87,x,top+.85,z,.18);
  }
  for(let i=0;i<6;i++)p.cylinder(h.brass,1.12,1.12,.18,66,top+.14,-26+i*7.4,18);
  for(const x of [37,50]){
    p.box(solder,9.7,1.3,7.5,x,top+1,24,.6);p.box(chip,7,2.4,7,x,top+2.5,24,.6);
    p.cylinder(x===37?h.ivory:h.orange,2.55,2.9,2.3,x,top+4.6,24,18);
  }
  const ledX=49,ledZ=1;
  p.box(chip,9.7,2.3,8.7,ledX,top+1.25,ledZ,.9);
  p.cylinder(tan,4.5,4.9,1.4,ledX,top+2.8,ledZ,30);
  // Two insulated test probes rest along the mat, with tapered steel tips and flexible leads.
  function probe(tip,tail,color){
    const a=new T.Vector3(...tip),b=new T.Vector3(...tail),dir=b.clone().sub(a).normalize();
    const orient=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir);
    function section(mat,start,length,r1,r2){
      const g=new T.CylinderGeometry(r2,r1,length,16);g.applyQuaternion(orient);
      const at=a.clone().addScaledVector(dir,start+length*.5);p.add(g,mat,at.x,at.y,at.z);
    }
    section(h.steel,0,14,.23,1.15);section(color,14,12,1.5,3.3);
    section(color,26,2,4.7,4.7);section(color,28,24,3.6,3.0);
    for(let j=0;j<5;j++)section(h.seam,32+j*3,1,3.62-j*.07,3.62-j*.07);
    section(color,52,7,3,1.5);
    return a.clone().addScaledVector(dir,59).toArray();
  }
  const redEnd=probe([40,7,50],[86,5,72],h.orange);
  p.tube(h.orange,[redEnd,[97,4,75],[108,3.6,63],[109,3,25],[101,2.5,-4],[101,2,-32]],1.45,52);
  const blackEnd=probe([-42,6,-55],[-82,4,-71],h.rubber);
  p.tube(h.rubber,[blackEnd,[-97,4,-76],[-100,3.5,-82],[-87,3,-91],[-62,2.5,-92]],1.4,38);
  p.build(root);
  const ledMat=new T.MeshPhysicalMaterial({color:"#b66124",roughness:.23,clearcoat:1,emissive:"#ffa630",emissiveIntensity:0});
  const led=new T.Mesh(new T.SphereGeometry(3.65,32,16,0,2*Math.PI,0,Math.PI/2),ledMat);
  led.scale.y=.85;led.position.set(ledX,top+3.5,ledZ);root.add(led);
  const haloMap=canvasMap(96,96,c=>{const g=c.createRadialGradient(48,48,0,48,48,47);
    g.addColorStop(0,"#ffdf80");g.addColorStop(.16,"rgba(255,175,50,.85)");g.addColorStop(1,"rgba(255,142,20,0)");
    c.fillStyle=g;c.fillRect(0,0,96,96);});
  const halo=new T.Sprite(new T.SpriteMaterial({map:haloMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
  halo.scale.set(34,34,1);halo.position.set(ledX,top+5.8,ledZ);halo.visible=false;root.add(halo);
  const strip=controlStrip(root,h);
  function setControls(powered,brightness) {
    const level=powered?brightness/100:0;
    ledMat.emissiveIntensity=level*4.5;halo.visible=level>0;halo.material.opacity=level*.86;
    strip.update(powered,brightness);
  }
  setControls(false,70);
  const signalOutput=root.localToWorld(pwmPin.add(new T.Vector3(0,5.7,0)));
  return {group:root,controls:strip.points,setControls,signalOutput};
}
