import * as T from "three";
import {Parts,UP,canvasMap,finish,groupAt,hideMaterials,lettering,plane,random,screw,stroke} from "./model-tools.js";

const INK="#d0e2d8",FINE="#98bab2",ACCENT="#ffbd76";
const line=(c,p,col=INK,w=1.6)=>stroke(c,p,col,w);

const devices=[["TK-01",231,340],["SM-101",690,340],["P-02",1124,340]];

function technicalSheet(selected,author) {
  const w=1400,h=960;
  const map=canvasMap(w,h),c=map.image.getContext("2d");
  const grain=random(514),base=document.createElement("canvas");base.width=w;base.height=h;
  const b=base.getContext("2d"),noise=b.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4;
    const crease=Math.exp(-Math.pow((x-894+.013*y)/11,2))*3.8;
    const signal=(grain()-.5)*13+Math.sin(y*.006)*1.2+crease;
    noise.data[i]=34+signal;noise.data[i+1]=77+signal;noise.data[i+2]=90+signal;noise.data[i+3]=255;
  }
  b.putImageData(noise,0,0);
  for(let i=0;i<3800;i++){const x=grain()*w,y=grain()*h;line(b,[[x,y],[x+4+grain()*9,y+grain()*.7]],"rgba(209,227,204,.10)",.8);}
  for(let x=48;x<w-35;x+=24)line(b,[[x,35],[x,h-37]],x%120===48?"rgba(169,206,195,.19)":"rgba(169,206,195,.075)",.9);
  for(let y=43;y<h-36;y+=24)line(b,[[36,y],[w-36,y]],y%120===43?"rgba(169,206,195,.19)":"rgba(169,206,195,.075)",.9);
  b.strokeStyle="#aacabd";b.lineWidth=2.5;b.strokeRect(31,27,w-62,h-54);b.strokeRect(43,39,w-86,h-78);
  lettering(b,"砂磨流程图",73,107,47,INK,true);lettering(b,"PROCESS & INSTRUMENTATION",73,144,24,FINE);
  lettering(b,"PID – 01",1317,104,53,INK,true,"right");lettering(b,"DRAWING  /  A3",1317,145,21,FINE,false,"right");
  line(b,[[69,171],[1330,171]],FINE,2);
  const flow=[[72,352],[161,352],[161,307],[291,307],[291,354],[409,354],[409,327],[606,327],[606,351],[923,351],[923,319],[1058,319],[1058,350],[1314,350]];
  line(b,flow,INK,4);
  for(const x of [350,522,806,978,1254]){b.fillStyle=INK;b.beginPath();b.moveTo(x+5,349);b.lineTo(x-7,342);b.lineTo(x-7,356);b.fill();}
  for(const [id,x,y] of devices){
    b.fillStyle="#28525e";b.strokeStyle=INK;b.lineWidth=3;
    if(id==="TK-01"){
      b.beginPath();b.roundRect(x-47,y-62,94,121,[19,19,12,12]);b.fill();b.stroke();
      for(const yy of [y-43,y+38]){b.beginPath();b.ellipse(x,yy,46,11,0,0,Math.PI*2);b.stroke();}
      for(const sx of [-31,31])line(b,[[x+sx,y+60],[x+sx,y+76],[x+sx+10,y+76]],INK,3);
    }else if(id==="SM-101"){
      b.fillRect(x-58,y-30,116,60);b.strokeRect(x-58,y-30,116,60);
      for(let j=-36;j<50;j+=18)line(b,[[x+j,y+22],[x+j+7,y-23]],FINE,2);
      for(const sx of [-1,1]){b.strokeRect(x+sx*58-4,y-36,8,72);line(b,[[x+sx*41,y+30],[x+sx*41,y+47],[x+sx*52,y+47]],INK,3);}
    }else{
      b.beginPath();b.arc(x,y,38,0,Math.PI*2);b.fill();b.stroke();
      line(b,[[x-20,y-20],[x+24,y],[x-20,y+20],[x-20,y-20]],INK,3);line(b,[[x-28,y+41],[x+30,y+41]],INK,3);
    }
    lettering(b,id,x,472,32,INK,true,"center");
  }
  for(const [x,n] of [[409,"FI"],[925,"PI"]]){
    line(b,[[x,316],[x,259]],FINE,1.5);b.strokeStyle=FINE;b.beginPath();b.arc(x,241,21,0,Math.PI*2);b.stroke();lettering(b,n,x,248,16,INK,false,"center");
  }
  line(b,[[69,505],[1330,505]],FINE,2);lettering(b,"A–A   /   SECTION",74,551,20,FINE,true);
  // Sectioned mill housing with shaft, flanges, cross-hatching and dimension extension lines.
  const left=219,right=721,cy=656;
  for(const y of [cy-46,cy+46]){b.strokeStyle=INK;b.lineWidth=2;b.strokeRect(left,y-6,right-left,12);for(let i=left+10;i<right-4;i+=13)line(b,[[i,y+5],[i+9,y-5]],FINE,1);}
  for(const x of [left,right]){b.strokeStyle=INK;b.strokeRect(x-9,cy-60,18,120);b.strokeRect(x-18,cy-69,36,15);b.strokeRect(x-18,cy+54,36,15);}
  b.strokeRect(left-48,cy-10,right-left+100,20);
  for(let i=0;i<9;i++){const x=left+52+i*48;b.strokeRect(x,cy-33,10,66);b.strokeRect(x-4,cy-36,18,8);}
  b.setLineDash([18,7,3,7]);line(b,[[111,cy],[833,cy]],FINE,1);b.setLineDash([]);
  for(const x of [left,right])line(b,[[x,cy+79],[x,cy+115]],FINE,1);line(b,[[left,cy+101],[right,cy+101]],FINE,1.5);
  lettering(b,"480",466,751,21,INK,false,"center");
  for(const [x,y,num] of [[left,cy-38,"01"],[438,cy-19,"02"],[722,cy-42,"03"]]){
    line(b,[[x,y],[x+29,y-54],[x+74,y-54]],FINE,1.4);lettering(b,num,x+50,y-60,16,FINE,true);
  }
  line(b,[[940,533],[940,791]],FINE,1.4);
  lettering(b,"设备索引",975,570,25,INK,true);
  [["TK-01","储料罐"],["SM-101","卧式砂磨机"],["P-02","输送泵"]].forEach(([id,name],i)=>{
    const y=629+i*54;lettering(b,id,977,y,20,INK,true);lettering(b,name,1133,y,23,INK);line(b,[[976,y+13],[1316,y+13]],FINE,.9);
  });
  line(b,[[43,812],[1357,812]],FINE,2);line(b,[[908,812],[908,921]],FINE,1.5);line(b,[[1184,812],[1184,921]],FINE,1.5);
  lettering(b,"MP   /   WORKSHOP",73,874,33,INK,true);lettering(b,"流程示意 · 尺寸为示意标注",73,903,19,FINE);
  lettering(b,"DRAWN",930,846,16,FINE);lettering(b,author.toUpperCase(),930,894,25,INK,true);
  lettering(b,"SHEET",1206,846,16,FINE);lettering(b,"01 / A",1205,894,32,INK,true);
  function draw(id){
    c.drawImage(base,0,0);const d=devices.find(([key])=>id===key);
    if(d){
      c.save();c.translate(d[1],d[2]+2);c.rotate(-.065);c.strokeStyle=ACCENT;c.lineWidth=3.8;
      c.beginPath();c.ellipse(0,0,83,81,0,-.18,Math.PI*2-.42);c.stroke();
      line(c,[[66,54],[94,71],[123,71]],ACCENT,2.7);c.restore();
    }
    map.needsUpdate=true;
  }
  draw(selected);return {map,draw};
}

function fieldSheet(kind) {
  return canvasMap(600,790,c=>{
    c.fillStyle=kind?"#d4cdb5":"#dfd6bf";c.fillRect(0,0,600,790);
    const ink="#52635b",faint="#96a296";
    c.strokeStyle=faint;c.lineWidth=1.4;c.strokeRect(25,25,550,740);
    lettering(c,kind?"FIELD LOG":"ASSEMBLY STUDY",42,83,35,ink,true);
    lettering(c,kind?"泵组 · 工作笔记":"砂磨机 · 装配剖面",43,124,23,ink,true);line(c,[[41,147],[562,147]],faint,2);
    if(kind){
      for(let r=0;r<9;r++){const y=190+r*36;line(c,[[40,y],[562,y]],faint,1);lettering(c,"0"+(r+1),44,y-5,13,ink);}
      const wave=[];for(let x=58;x<547;x+=3)wave.push([x,338-32*Math.sin(x*.019)-13*Math.sin(x*.051)]);
      line(c,wave,ink,2.8);
    }else{
      c.save();c.translate(280,365);c.rotate(-.48);
      for(let i=0;i<7;i++){
        const x=-130+i*43;c.beginPath();c.strokeStyle=ink;c.lineWidth=2;c.ellipse(x,0,15,63,0,0,Math.PI*2);c.stroke();
        if(i<6){line(c,[[x,-63],[x+43,-63]],ink,1.5);line(c,[[x,63],[x+43,63]],ink,1.5);}
      }
      c.setLineDash([12,6]);line(c,[[-192,0],[184,0]],ink,1);c.restore();
    }
    for(let i=0;i<5;i++){const y=535+i*36;line(c,[[45,y],[553,y]],faint,1);lettering(c,["REV  A","CHECK","FLOW","RETURN","MP / LAB"][i],49,y-4,14,ink);}
  });
}

function sheetGeometry(w,h,curl=1){
  const g=new T.PlaneGeometry(w,h,40,26),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),u=x/w+.5,v=.5-y/h;
    const corner=Math.max(0,(u+.86*v-1.48)/.38);
    const wave=.6*Math.sin(5*u+2*v)+.45*Math.cos(7*v-2*u);
    const fold=1.45*Math.exp(-Math.pow((u-.65+.025*v)/.027,2));
    p.setXYZ(i,x-curl*corner*corner*.8,1.2+curl*(wave+fold+8*corner**2),-y);
  }
  g.computeVertexNormals();return g;
}

export function makeDrafting(scene,room,h,author) {
  hideMaterials(room,[...room.byMat.keys()].filter(name=>name.startsWith("paper_")));
  const root=groupAt(scene,-.406,.7616,-1.323,.115);root.userData.projectId="drawing";
  const drawing=technicalSheet("SM-101",author),p=new Parts();
  // Give the drawing a real stack with staggered edges, a rolled corner and a fold through the print.
  for(const [i,x,z,yaw] of [[0,-26,-53,-.18],[1,30,-68,.11]]){
    const g=sheetGeometry(188,248,.35);p.add(g,finish("#fff",.91,0,{map:fieldSheet(i),side:T.DoubleSide}),x,i*.52-.38,z,0,yaw);
  }
  const papers=["#9e9d84","#d4c6a4","#c0b897","#e1d1ae"];
  papers.forEach((color,i)=>p.add(sheetGeometry(289-i*1.4,198+i, .24+i*.12),finish(color,.93,0,{side:T.DoubleSide}),-1+i*.65,i*.67,2-i*.35,0,(i-2)*.012));
  const sheet=new T.Mesh(sheetGeometry(286,197,1.15),finish("#ffffff",.88,.005,{map:drawing.map,side:T.DoubleSide}));
  sheet.position.y=3.05;sheet.castShadow=true;sheet.receiveShadow=true;root.add(sheet);
  // Spring clip: folded black steel jaw with two separate bent-wire handles.
  p.box(h.teal,23,4.4,10,-99,6.6,-95,1);
  p.tube(h.rubber,[[-112,6.2,-88],[-111,12.5,-95],[-103,14.1,-99],[-89,12.1,-96],[-87,6.2,-88]],1.1,27);
  for(const offset of [-1.1,1.1])p.tube(h.steel,[[-109,11+offset,-96],[-109,18+offset,-105],[-111,20+offset,-112],[-108,20+offset,-117],[-94,20+offset,-117],[-91,20+offset,-112],[-93,18+offset,-105],[-94,11+offset,-96]],.72,32);
  p.build(root);
  const rule=new T.Group();rule.position.set(-84,5.4,56);rule.rotation.y=-.59;root.add(rule);
  const rp=new Parts();rp.box(h.alloy,151,1.15,13.7,0,0,0,.45);rp.build(rule);
  const ruler=canvasMap(960,100,c=>{const grad=c.createLinearGradient(0,0,0,100);grad.addColorStop(0,"#a1aea4");grad.addColorStop(.5,"#cbd1bb");grad.addColorStop(1,"#a5b1a7");c.fillStyle=grad;c.fillRect(0,0,960,100);
    for(let i=0;i<151;i++){const x=8+i*6.21;line(c,[[x,0],[x,i%10===0?42:i%5===0?31:18]],"#46544b",1.3);if(i%10===0)lettering(c,String(i/10),x+2,75,19,"#38483e",true);}
  });
  plane(rule,150,13.3,finish("#fff",.38,.40,{map:ruler}),0,.64,0,UP);
  const pen=new T.Group();pen.position.set(100,9,-71);pen.rotation.y=-.90;root.add(pen);
  const pp=new Parts();
  function shaft(mat,r1,r2,len,z,n=24){pp.cylinder(mat,r1,r2,len,0,0,z,n,Math.PI/2);}
  shaft(h.green,3.6,3.6,89,3,8);shaft(h.steel,3.8,3.8,25,59,24);
  for(let i=0;i<12;i++)shaft(i%2===0?h.seam:h.alloy,3.82,3.82,.65,48+i*1.65,24);
  shaft(h.steel,1.0,3.7,9,76);shaft(h.rubber,.24,.85,5,82.8,12);
  shaft(h.seam,3.6,3.6,4,-44);shaft(h.steel,2.8,2.8,7,-49);shaft(h.orange,2.35,2.35,3,-54);
  pp.tube(h.alloy,[[0,2.9,-43],[0,5,-40],[0,5.6,-26],[0,5,-12],[0,3.6,-9]],.72,20);pp.build(pen);
  const targets=Object.fromEntries(devices.map(([id,x,y])=>[id,new T.Vector3((x/1400-.5)*286,5,(y/960-.5)*197)]));
  return {group:root,targets,draw:drawing.draw,sheet:drawing.map};
}
