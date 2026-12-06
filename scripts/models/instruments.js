import * as T from "three";
import {Parts,canvasMap,finish,groupAt,hideMaterials,lettering,plane,profile,screw,stroke} from "./model-tools.js";
import {glassScreen,scopeDisplay} from "./displays.js";

function knob(p,h,x,y,r,angle,accent=false) {
  const z=5.5;
  p.cylinder(h.recess,r+2,r+2,2,x,y,z,36,Math.PI/2);
  p.cylinder(h.rubber,r,r,11,x,y,z+5.2,40,Math.PI/2);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    p.add(new T.BoxGeometry(1.3,2.2,8),h.teal,x+(r-.25)*Math.sin(a),y+(r-.25)*Math.cos(a),z+5.7,0,0,-a);
  }
  p.cylinder(accent?h.orange:h.edge,r-1.5,r-1,2,x,y,z+11.8,36,Math.PI/2);
  p.add(new T.BoxGeometry(1.4,r*.57,.6),h.linen,x+Math.sin(angle)*r*.52,y+Math.cos(angle)*r*.52,z+13.1,0,0,-angle);
}
function scopePanel() {
  return canvasMap(1080,660,(c,w,h)=>{
    c.fillStyle="#aeb9a7";c.fillRect(0,0,w,h);
    c.fillStyle="#939f90";c.fillRect(644,102,411,377);
    lettering(c,"MP   /   INSTRUMENTS",42,62,34,"#283e39",true);
    lettering(c,"ANALOG  OSCILLOSCOPE",42,96,19,"#324840",true);
    lettering(c,"DS – 02",1028,62,45,"#24453e",true,"right");
    const dark="#384c42";
    for(const [s,x,y] of [["TIME / DIV",737,172],["VOLTS / DIV",917,172],["POSITION",737,364],["TRIGGER",917,364]]){
      lettering(c,s,x,y,21,dark,true,"center");
      for(let i=0;i<15;i++){const a=(i/14)*Math.PI*1.48+Math.PI*.75;stroke(c,[[x+54*Math.cos(a),y+69+54*Math.sin(a)],[x+61*Math.cos(a),y+69+61*Math.sin(a)]],dark,i%3===0?3:1.5);}
    }
    stroke(c,[[41,515],[1030,515]],dark,2);
    lettering(c,"POWER",70,570,17,dark,true);lettering(c,"ILLUM",292,570,17,dark,true);
    lettering(c,"CH  1",731,570,17,dark,true,"center");lettering(c,"CH  2",872,570,17,dark,true,"center");
  });
}

export function makeScope(scene,room,h) {
  hideMaterials(room,["tv.2","tv_glass"]);
  const root=groupAt(scene,1.07,.711,-1.462,-.39);
  const p=new Parts();
  for(const x of [-174,174])for(const z of [-221,-5])p.box(h.rubber,34,13,29,x,7,z,4);
  p.add(profile([[408,251,22,-266],[435,271,20,-252],[453,281,17,-215],[453,281,17,-14],[450,278,16,-4]],{steps:7}),h.green,0,153,0);
  p.add(profile([[452,279,16,-12],[461,289,18,-7],[461,289,18,1],[454,283,16,5]],{steps:7}),h.rubber,0,153,0);
  p.add(profile([[449,277,13,1],[451,277,13,4],[446,273,12,6]],{steps:7}),h.edge,0,153,0);
  plane(root,435,260,finish("#ffffff",.53,.18,{map:scopePanel()}),0,153,6.2);
  p.add(profile([[248,173,14,-2],[248,173,14,12],[241,167,13,17],[221,148,11,17],[212,141,10,8]],{front:false,steps:6}),h.teal,-81,157,4);
  p.add(profile([[213,142,10,8],[208,138,9,9],[205,135,9,4]],{back:false,front:false,steps:6}),h.rubber,-81,157,5);
  glassScreen(root,207,138,9,6,scopeDisplay(),-81,157,10.1);
  for(const [x,y,r,a,accent] of [[79,186,13,.7,false],[151,186,13,-.65,true],[79,111,10,.8,false],[151,111,10,-.4,false]])knob(p,h,x,y,r,a,accent);
  for(const x of [77,134]){
    p.cylinder(h.steel,8.5,8.5,3,x,44,9.2,6,Math.PI/2);p.cylinder(h.alloy,6.3,6.3,9,x,44,14.2,24,Math.PI/2);
    p.cylinder(h.recess,4.6,4.6,1.3,x,44,19.4,24,Math.PI/2);p.cylinder(h.brass,1.25,1.25,1.5,x,44,20.1,16,Math.PI/2);
  }
  p.box(h.recess,26,13,2,-179,43,8,2);p.box(h.orange,18,9,4,-182,43,10,1.5);
  for(let i=0;i<4;i++)p.box(i===0?h.steel:h.teal,11,8,5,-112+i*16,44,10,1.7);
  for(const x of [-209,209])for(const y of [33,273])screw(p,h.steel,h.seam,x,y,7,2.7);
  for(const side of [-1,1]){
    p.box(h.seam,2,81,143,side*227,152,-104,1);
    for(let i=0;i<15;i++)p.box(h.green,3.5,83,6,side*227,152,-175+i*10,1);
    p.cylinder(h.rubber,14,14,8,side*229,182,-159,32,0,Math.PI/2);
    p.cylinder(h.alloy,8,8,9,side*232,182,-159,20,0,Math.PI/2);
    p.tube(h.steel,[[side*233,182,-159],[side*237,189,-164],[side*236,281,-190],[side*217,300,-194]],4.4,20);
  }
  p.box(h.rubber,432,12,15,0,300,-194,5.2);p.build(root);
  return {group:root};
}

export function printWallDrawings(room) {
  const layouts=["SECTION / 01","FRONT ELEVATION","PARTS / A–A","SIGNAL / 02","FIELD NOTES","CIRCUITS"];
  ["poster","poster_2","poster_3","poster_4","poster_5","poster_6"].forEach((name,i)=>{
    const meshes=room.byMat.get(name);if(!meshes?.length)return;
    const map=canvasMap(380,500,(c,w,h)=>{
      const dark=i===0||i===4,bg=dark?"#426269":"#c5ba98",ink=dark?"#d5d3b6":"#525d50",thin=dark?"#a8bbb1":"#89917c";
      c.fillStyle=bg;c.fillRect(0,0,w,h);c.strokeStyle=thin;c.lineWidth=1.5;c.strokeRect(19,21,342,457);
      lettering(c,layouts[i],32,66,25,ink,true);stroke(c,[[30,83],[348,83]],ink,2);
      c.save();c.translate(190,251);c.rotate(-.26);
      for(let k=0;k<7;k++){
        const y=-72+k*23;c.strokeStyle=k%3===0?ink:thin;c.lineWidth=k%3===0?2.5:1.3;
        c.beginPath();c.ellipse(0,y,85-k*4,28-k*1.2,0,0,Math.PI*2);c.stroke();
        if(k<6){stroke(c,[[-85+k*4,y],[-81+k*4,y+23]],thin,1.4);stroke(c,[[85-k*4,y],[81-k*4,y+23]],thin,1.4);}
      }
      c.setLineDash([8,5]);stroke(c,[[0,-132],[0,117]],ink,1);c.restore();
      for(let j=0;j<3;j++){stroke(c,[[223,171+j*52],[271,146+j*52],[319,146+j*52]],thin,1.25);lettering(c,String(j+1).padStart(2,"0"),294,139+j*52,11,ink,true);}
      stroke(c,[[31,404],[348,404]],ink,2);lettering(c,"MP  /  WORKSHOP",32,447,18,ink,true);lettering(c,"FIG. 0"+(i+1),345,448,13,ink,false,"right");
    });
    map.flipY=false;map.needsUpdate=true;
    for(const mesh of meshes){const u=mesh.material.uniforms;if(u?.albedoMap){u.albedoMap.value=map;u.albedo.value.setRGB(1,1,1);}}
  });
}
