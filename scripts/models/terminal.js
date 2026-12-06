import * as T from "three";
import {Parts,UP,canvasMap,finish,groupAt,hideMaterials,lettering,plane,profile,rounded,screw} from "./model-tools.js";
import {glassScreen} from "./displays.js";

function fascia(ctx,w,h,kind) {
  if(kind==="monitor"){
    ctx.fillStyle="#485952";ctx.fillRect(0,0,w,h);
    ctx.fillStyle="#d6a45d";ctx.fillRect(0,0,12,h);
    lettering(ctx,"MP",38,96,77,"#ede7ce",true);
    lettering(ctx,"TERMINAL  /  01",183,60,31,"#d5d9bc",true);
    lettering(ctx,"PERSONAL SYSTEMS",184,100,20,"#b6c2ad");
  }else{
    ctx.fillStyle="#b7b6a0";ctx.fillRect(0,0,w,h);
    lettering(ctx,"POWER",18,57,33,"#424a41",true);lettering(ctx,"HDD",174,57,32,"#424a41",true);
    lettering(ctx,"SYSTEM  /  16",18,108,26,"#49544b");
  }
}

function faceLabel(parent,w,h,x,y,z,draw) {
  const map=canvasMap(512,128,draw);
  return plane(parent,w,h,finish("#fff",.54,.10,{map}),x,y,z);
}

function drive(p,h,x,y,z,width,hgt) {
  p.box(h.seam,width,hgt,5,x,y,z,2);
  p.box(h.teal,width-4,hgt-3,4,x,y,z+2,1.5);
  p.box(h.recess,width*.76,3.8,2,x-3,y+2,z+4.6,1);
  p.box(h.edge,width*.40,1.4,.9,x-5,y+5,z+4.9);
  p.box(h.rubber,12,4.2,3,x+width*.35,y-7,z+5.2,.8);
  p.box(h.brass,4,1.8,1,x-width*.34,y-7,z+4.4,.4);
}

function makeKeyboard(scene,h) {
  const root=groupAt(scene,.047,.7605,-1.303,.025);root.userData.projectId="sources";
  const p=new Parts();
  p.add(profile([[435,140,11,0],[446,149,12,4],[447,150,12,10],[443,146,10,14],[434,138,9,16]],{steps:4}),h.ivory,0,0,0,UP);
  p.add(profile([[424,128,6,0],[427,131,7,2],[422,127,5,3]],{steps:4}),h.seam,0,16,0,UP);
  p.box(h.rubber,426,3,126,0,17,0,1);
  const rows=[
    ["ESC","F1","F2","F3","F4","F5","F6","F7","F8","F9","F10","F11","F12"],
    ["~","1","2","3","4","5","6","7","8","9","0","-","=","BACK"],
    ["TAB","Q","W","E","R","T","Y","U","I","O","P","[","]","\\"],
    ["CAPS","A","S","D","F","G","H","J","K","L",";","'","ENTER"],
    ["SHIFT","Z","X","C","V","B","N","M",",",".","/","SHIFT"],
    ["CTRL","ALT","SPACE","ALT","CTRL"]
  ];
  const wide={TAB:1.42,CAPS:1.73,ENTER:2.15,SHIFT:2.18,BACK:1.77,CTRL:1.45,ALT:1.4,SPACE:6.1};
  const keyRecords=[],pitch=19, zRows=[-48,-26,-7,12,31,50];
  function key(label,x,z,w,row,mod=false) {
    const depth=16.7, height=7.8+Math.max(0,2-row)*.65, y=17.8+(49-z)*.033;
    const mat=label==="ESC"?h.orange:mod?h.edge:h.linen;
    const shape=profile([[w-1,depth,2.3,0],[w,depth+.6,2.5,.9],[w-2,depth-1.3,2.2,3],
      [w-4.2,depth-3.1,2,height],[w-5,depth-4,1.6,height+.3],[w-8,depth-6,1.2,height-.45]],{steps:2});
    p.add(shape,mat,x,y,z,UP);
    if(label!=="SPACE")keyRecords.push({label,width:w-5,x,y:y+height+.45,z,light:label==="ESC"});
  }
  rows.forEach((row,i)=>{
    let x=-207;
    row.forEach((label,n)=>{
      const span=i===0?1:(wide[label]||1);
      if(i===0 && [1,5,9].includes(n))x+=9;
      key(label,x+span*pitch/2,zRows[i],span*pitch-1.25,i,label.length>1);
      x+=span*pitch;
    });
  });
  const nav=[["INS","HOME","PGU"],["DEL","END","PGD"]];
  nav.forEach((row,i)=>row.forEach((s,j)=>key(s,96+j*pitch,zRows[i+1],17.7,i,true)));
  key("↑",115,31,17.7,4,true);["←","↓","→"].forEach((s,j)=>key(s,96+j*pitch,50,17.7,5,true));
  [["7","8","9"],["4","5","6"],["1","2","3"],["0",".","↵"]].forEach((row,i)=>row.forEach((s,j)=>key(s,164+j*pitch,zRows[i+2],17.7,i,s==="↵")));
  p.box(h.teal,49,1.8,12,181,19,-48,1.3);
  for(let i=0;i<3;i++)p.box(i===0?h.brass:h.edge,7,1.4,2.1,164+i*13,20,-48,.5);
  p.build(root);
  const columns=12, cell=88, rowsCount=Math.ceil(keyRecords.length/columns);
  const map=canvasMap(columns*cell,rowsCount*cell,c=>{
    keyRecords.forEach((k,i)=>{
      const x=i%columns*cell,y=Math.floor(i/columns)*cell;
      lettering(c,k.label,x+cell/2,y+54,k.label.length>2?22:34,k.light?"#ffe9c6":"#32382f",true,"center");
    });
  });
  const geoPositions=[],geoUV=[],indices=[];
  keyRecords.forEach((k,i)=>{
    const x=k.x,z=k.z,y=k.y,hw=Math.min(k.width/2,13.4),hd=5.6;
    const u=(i%columns)/columns,v=1-(Math.floor(i/columns)+1)/rowsCount;
    geoPositions.push(x-hw,y,z+hd,x+hw,y,z+hd,x+hw,y,z-hd,x-hw,y,z-hd);
    geoUV.push(u,v,u+1/columns,v,u+1/columns,v+1/rowsCount,u,v+1/rowsCount);
    const j=i*4;indices.push(j,j+1,j+2,j,j+2,j+3);
  });
  const marks=new T.BufferGeometry();marks.setAttribute("position",new T.Float32BufferAttribute(geoPositions,3));marks.setAttribute("uv",new T.Float32BufferAttribute(geoUV,2));marks.setIndex(indices);marks.computeVertexNormals();
  root.add(new T.Mesh(marks,finish("#ffffff",.75,0,{map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})));
  return root;
}

function frontKnob(p,h,x,y,z,r) {
  p.cylinder(h.recess,r+2,r+2,1.6,x,y,z,36,Math.PI/2);
  p.cylinder(h.edge,r,r+1,5,x,y,z+2.8,36,Math.PI/2);
  for(let i=0;i<18;i++){
    const a=i*Math.PI/9;
    p.add(new T.BoxGeometry(1.25,2.2,3.6),h.seam,x+(r-.7)*Math.sin(a),y+(r-.7)*Math.cos(a),z+3,0,0,-a);
  }
  p.cylinder(h.ivory,r-1.1,r-1,1.3,x,y,z+5.4,32,Math.PI/2);
  p.box(h.darkInk,1.3,4,.3,x,y+r*.45,z+6.25,.13);
}

export function makeTerminal(scene,room,h,display) {
  hideMaterials(room,["pc.0","pc.1","pc_glass","kb_case","kb_key","kb_mod","kb_led","pc_cable"]);
  const root=groupAt(scene,.071,.76,-1.471);
  root.userData.projectId="sources";
  const p=new Parts();
  for(const x of [-186,186])for(const z of [-302,32])p.box(h.rubber,37,9,28,x,4.5,z,3);
  p.box(h.seam,469,101,376,0,58,-126,6);
  p.box(h.ivory,478,103,373,0,62,-128,7);
  p.box(h.edge,478,4,363,0,19,-130,1);
  p.box(h.linen,473,5,362,0,111,-128,2);
  p.box(h.edge,470,86,5,0,63,60,2);
  p.box(h.ivory,465,82,4,0,64,64,2);
  drive(p,h,70,75,66,136,30);drive(p,h,70,42,66,136,25);
  for(let i=0;i<12;i++)p.box(h.seam,3,34,1.2,-139+i*6.5,50,67,1);
  p.box(h.teal,40,17,5,-191,52,67.5,3);
  p.box(h.orange,18,12,5,-198,52.5,70,2);
  [-214,214].forEach(x=>[32,95].forEach(y=>screw(p,h.steel,h.seam,x,y,67.2,2)));
  faceLabel(root,61,17,-177,83,66.6,(c,w,ht)=>fascia(c,w,ht,"base"));
  // The pedestal, rear bucket, mould seam, front bezel and gasket have separate silhouettes.
  p.cylinder(h.seam,112,125,13,0,120,-102,56);p.cylinder(h.edge,98,106,20,0,135,-102,48);
  p.box(h.edge,132,56,113,0,178,-119,14);
  p.add(profile([[257,82,16,-12],[270,84,17,-2],[261,78,14,10]],{steps:5}),h.ivory,0,156,-110,UP);
  const center=389;
  p.add(profile([[305,239,49,-367,0,15],[330,262,45,-353,0,12],[429,326,36,-216,0,4],
    [487,366,28,-96],[492,371,27,-80],[492,371,27,-28],[488,367,26,-25]],{steps:7}),h.edge,0,center,0);
  p.add(profile([[490,368,27,-28],[494,373,28,-24],[494,373,27,-20]],{steps:7}),h.seam,0,center,0);
  p.add(profile([[492,371,27,-21],[498,377,28,-14],[498,377,29,4],[495,374,28,12],
    [486,365,26,18],[480,359,25.5,18.12],[392,299,22.5,18.12,0,16],[383,290,22,18,0,17],[371,278,21,14,0,17],[362,269,20,6,0,17]],{front:false,back:false,steps:7}),h.ivory,0,center,0);
  p.add(profile([[365,271,19,7,0,17],[361,267,18,9,0,17],[353,259,16,9,0,17],[345,251,16,3,0,17]],{front:false,back:false,steps:7}),h.rubber,0,center,0);
  const glass=glassScreen(root,349,255,17,12,display,0,center+17,3.2);
  // Side louvers have an inset dark bed, aluminium-coloured lips and a shadowed opening.
  for(const side of [-1,1]){
    p.box(h.seam,2.2,153,48,side*246,center+3,-53,1);
    for(let i=0;i<13;i++)p.box(h.edge,4.1,6.5,50,side*246,center-67+i*11.4,-53,1.2);
  }
  for(let i=0;i<22;i++)p.box(h.seam,2.5,1.2,37,-112+i*10.6,center+185.7,-58,.5);
  p.box(h.teal,102,21,2,-143,239,18.4,2.5);
  faceLabel(root,99,18,-143,239,19.5,(c,w,ht)=>fascia(c,w,ht,"monitor"));
  p.box(h.recess,101,26,2,155,239,18.4,3);
  frontKnob(p,h,129,239,20.2,8.3);frontKnob(p,h,157,239,20.2,8.3);
  p.box(h.brass,16,6,1.5,187,239,20.1,1.8);
  p.box(h.linen,6,2,.5,184,240,21,.6);
  for(const x of [-220,220])screw(p,h.edge,h.darkInk,x,223,17.6,2.6);
  const cable=[];
  for(let i=0;i<=176;i++){
    const t=i/176,a=t*Math.PI*32;
    cable.push([-166-84*t,7.8+5.1*Math.cos(a),72-58*t+5.1*Math.sin(a)]);
  }
  p.tube(h.seam,[[-131,8,99],[-153,8,99],[-163,10,84],cable[0]],1.9,24);
  p.tube(h.seam,cable,2,285,7);
  p.tube(h.seam,[cable.at(-1),[-252,6,-10],[-249,6,-86],[-203,15,-156]],2.1,28);
  p.build(root);
  const keyboard=makeKeyboard(scene,h);
  const mouse=groupAt(scene,.348,.761,-1.308,-.12);mouse.userData.projectId="sources";const mp=new Parts();
  mp.add(profile([[62,89,17,0],[66,92,18,5],[65,91,18,13],[61,83,17,25],[51,68,13,29]],{steps:6}),h.ivory,0,0,0,UP);
  mp.add(profile([[51,37,7,0],[51,37,7,2],[48,34,7,3]],{steps:4}),h.edge,0,26,-13,UP);
  mp.box(h.seam,1,1.3,28,0,29.2,-15);mp.tube(h.seam,[[0,13,-43],[0,7,-65],[20,4,-83],[-6,3,-114],[-55,3,-135],[-76,8,-167]],1.65,40);
  mp.build(mouse);
  return {group:root,keyboard,mouse,glass};
}
