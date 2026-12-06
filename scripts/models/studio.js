import * as T from "three";
import {Parts,canvasMap,finish,groupAt,lettering,plane,random,stroke,UP} from "./model-tools.js";

function timber(veneer,tint) {
  return finish(tint,.66,0,veneer ? {map:veneer.color,roughnessMap:veneer.roughness} : {});
}

function entrance(wall,m) {
  const root=groupAt(wall,.73,0,.998,Math.PI),p=new Parts();
  root.name="Panelled studio door";root.userData.projectId="door";
  const paint=finish("#3f534c",.63), panel=finish("#4e6257",.70);
  const trim=finish("#b2a78c",.68), reveal=finish("#303931",.86);
  p.box(reveal,888,2092,19,0,1046,12);
  p.box(paint,826,2033,31,0,1024,27,3);
  for(const x of [-442,442]){
    p.box(trim,65,2130,49,x,1065,33,3);
    p.box(m.linen,13,2133,17,x+Math.sign(x)*21,1066,59,2);
  }
  p.box(trim,944,71,54,0,2101,34,3);
  p.box(m.linen,966,15,62,0,2142,34,2);
  // Recessed panels, bevelled stops and a pair of vertical flutes in the tall upper panels.
  for(const x of [-186,186])for(const [y,h] of [[463,629],[1393,966]]){
    p.box(reveal,309,h,9,x,y,44,4);
    p.box(panel,272,h-36,15,x,y,44,4);
    for(const sign of [-1,1]){
      p.box(paint,12,h-8,18,x+sign*146,y,48,3);
      p.box(paint,295,12,18,x,y+sign*(h/2-10),48,3);
      if(y>900)p.box(paint,6,h-85,4,x+sign*10,y,53,2);
    }
  }
  p.box(m.brass,831,7,47,0,5,47,1);
  for(const y of [248,1006,1828])p.cylinder(m.brass,5,5,83,-405,y,52,12);
  p.box(m.brass,42,136,9,337,981,54,6);
  p.cylinder(m.darkInk,9,9,7,337,958,62,16,Math.PI/2);
  p.cylinder(m.brass,13,13,44,337,1015,79,20,Math.PI/2);
  p.box(m.brass,91,15,18,303,1015,103,6);
  for(const y of [924,1039])p.cylinder(m.darkInk,2.4,2.4,1,337,y,59.5,10,Math.PI/2);
  p.build(root);
  const rocker=new T.Group(),switchParts=new Parts();rocker.userData.projectId="roomLight";root.add(rocker);
  switchParts.box(trim,82,112,10,605,1147,11,5);switchParts.box(m.linen,27,62,9,605,1147,20,3);
  switchParts.build(rocker);
}

function blueprint() {
  return canvasMap(960,630,(c,w,h)=>{
    const rng=random(32);
    c.fillStyle="#224950";c.fillRect(0,0,w,h);
    for(let i=0;i<6500;i++){c.fillStyle=i%2?"#c5d9be0c":"#071f280d";c.fillRect(rng()*w,rng()*h,1+rng()*4,1);}
    c.strokeStyle="#52736d";c.lineWidth=.7;
    for(let x=32;x<930;x+=22){c.beginPath();c.moveTo(x,35);c.lineTo(x,565);c.stroke();}
    for(let y=35;y<565;y+=22){c.beginPath();c.moveTo(32,y);c.lineTo(928,y);c.stroke();}
    c.strokeStyle="#c5d6b9";c.lineWidth=2;c.strokeRect(23,23,w-46,h-46);
    const iso=(x,y,z)=>[346+1.18*x-.72*z,344+.44*x+.49*z-1.12*y];
    const edge=(a,b,ink="#d7dfc4",lw=2.3)=>stroke(c,[iso(...a),iso(...b)],ink,lw);
    // Axonometric of the physical sawtooth-roof model beneath this drawing.
    for(const y of [0,78]){
      const corners=[[-154,y,-84],[154,y,-84],[154,y,84],[-154,y,84],[-154,y,-84]];
      stroke(c,corners.map(v=>iso(...v)),"#e0e5c9",2.8);
    }
    for(let i=0;i<=12;i++){
      const x=-154+i*308/12;
      for(const z of [-84,84])edge([x,1,z],[x,78,z],"#b4cabb",1.4);
    }
    for(const z of [-84,84])for(let i=0;i<3;i++){
      const x=-154+i*102.67;
      edge([x,78,z],[x,119,z]);edge([x,119,z],[x+102.67,78,z]);
      edge([x,119,-84],[x,119,84],"#d7dfc4",2.3);
      for(const offset of [22,43,65,86])edge([x+offset,119-offset*.4,-84],[x+offset,119-offset*.4,84],"#92b3a8",1.2);
    }
    for(const y of [22,51])edge([-154,y,84],[154,y,84],"#b6cbbb",1);
    stroke(c,[[626,185],[885,185],[885,319],[626,319],[626,185]],"#cbd9bf",2);
    for(let x=628;x<884;x+=85){stroke(c,[[x,187],[x,316]],"#cbd9bf",2);for(let k=8;k<81;k+=12)stroke(c,[[x+k,188],[x+k,316]],"#799e94",1);}
    for(let i=0;i<3;i++)stroke(c,[[627+i*85,441],[627+i*85,395],[711+i*85,430]],"#cbd9bf",2.1);
    stroke(c,[[624,431],[886,431],[886,470],[624,470],[624,431]],"#cbd9bf",2);
    lettering(c,"NORTH LIGHT   /   ATELIER",47,79,29,"#e2e7cc",true);
    lettering(c,"ROOF PLAN",627,165,14,"#bed3bd");lettering(c,"SECTION  A–A",627,375,14,"#bed3bd");
    stroke(c,[[25,536],[934,536]],"#becfb7",2);
    lettering(c,"SAWTOOTH ROOF STUDY",46,583,23,"#dce2c8",true);
    lettering(c,"1 : 100  /  MP",893,580,18,"#c4d4bd",false,"right");
  });
}
function framedPlan(wall,wood) {
  const root=groupAt(wall,-.82,1.53,.994,Math.PI),p=new Parts();
  root.name="Framed north-light roof study";root.userData.projectId="plan";
  const mat=finish("#d0c8a8",.86);
  p.box(wood,1100,744,39,0,0,20,4);p.box(mat,1065,712,3,0,0,41);
  for(const x of [-537,537])p.box(wood,23,731,15,x,0,43,2);
  for(const y of [-360,360])p.box(wood,1078,22,15,0,y,43,2);
  p.build(root);
  const sheet=blueprint();
  plane(root,972,638,finish("#ffffff",.85,0,{map:sheet}),0,0,44);
  return sheet;
}

function architectModel(parent,m) {
  const body=new T.Group(),lid=new T.Group(),p=new Parts();body.userData.projectId=lid.userData.projectId="model";parent.add(body,lid);
  const timber=finish("#baa881",.76),glazing=finish("#637f7e",.34,.20),roof=finish("#9faf9d",.70);
  p.box(m.rubber,407,8,206,16,755,28,2);
  p.box(timber,419,11,217,16,764,28,2);
  const x0=-149, z=-37, total=332,depth=128;
  p.box(timber,total,3,depth,x0+total/2,771,z+depth/2);
  for(const end of [z,z+depth])p.box(glazing,total,68,2,x0+total/2,806,end);
  for(const x of [x0,x0+total])p.box(glazing,2,68,depth,x,806,z+depth/2);
  for(let i=0;i<=3;i++){const x=x0+i*total/3;p.box(timber,4,64,4,x,805,z+depth/2);p.box(timber,5,4,depth,x,837,z+depth/2);}
  for(const side of [z-1,z+depth+1]){
    p.box(timber,total,5,4,x0+total/2,778,side);
    p.box(timber,total,4,4,x0+total/2,812,side);
    p.box(timber,total,4,4,x0+total/2,840,side);
    for(let i=0;i<=12;i++)p.box(timber,3,68,4,x0+i*total/12,806,side);
  }
  p.build(body);
  for(let i=0;i<3;i++){
    const x=x0+i*total/3, rise=40,span=total/3;
    const shape=new T.Shape();shape.moveTo(0,0);shape.lineTo(0,rise);shape.lineTo(span,0);shape.closePath();
    p.add(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),timber,x,840,z);
    p.add(new T.BoxGeometry(Math.hypot(span,rise)+4,4,depth+5),roof,x+span/2,842+rise/2,z+depth/2,0,0,-Math.atan2(rise,span));
    p.box(glazing,2,31,depth-7,x-1,859,z+depth/2);
    for(let k=0;k<5;k++)p.box(timber,4,33,2,x-2,859,z+8+k*28);
  }
  p.build(lid);return lid;
}
function flatFile(scene,m,wood) {
  const root=groupAt(scene,-.83,0,.745,Math.PI), p=new Parts();
  root.name="Plan chest and architectural maquette";root.userData.projectId="cabinet";
  const enamel=finish("#59655e",.54,.22),face=finish("#778174",.51,.16),shadow=finish("#323b36",.79);
  p.box(shadow,1058,60,370,0,36,-12,4);
  for(const x of [-553,553])p.box(enamel,29,643,442,x,377,0,4);
  p.box(enamel,1116,631,14,0,377,-212,3);p.box(enamel,1116,16,428,0,65,0,3);
  p.box(wood,1172,38,466,0,727,0,5);
  p.box(shadow,1078,602,8,0,378,-201,3);
  const drawers=[];
  for(let i=0;i<window.Studio.files.length;i++){
    const file=window.Studio.files[i],y=610-i*117,drawer=new T.Group(),parts=new Parts();root.add(drawer);drawers.push(drawer);
    parts.box(face,1065,109,18,0,y,232,3);
    parts.box(m.darkInk,1030,5,250,0,y-46,99);
    parts.box(m.linen,810,8,218,0,y-34,117,3);
    const sheet=canvasMap(490,145,(c,w,h)=>{c.fillStyle="#c8c3a7";c.fillRect(0,0,w,h);c.strokeStyle="#718177";c.strokeRect(7,7,w-14,h-14);lettering(c,file.code,23,52,26,"#3e584f",true);lettering(c,file.name,25,100,26,"#435a51");for(let j=0;j<4;j++)stroke(c,[[245+j*36,107],[260+j*36,44],[278+j*36,107]],"#738c7c",2);});
    plane(drawer,802,215,finish("#fff",.86,0,{map:sheet}),0,y-29.5,117,UP);
    for(const x of [-302,302]){
      for(const sign of [-1,1])parts.box(m.brass,12,18,20,x+sign*56,y+2,252,3);
      parts.box(m.brass,124,11,13,x,y+4,266,4);
    }
    const card=canvasMap(440,120,(c,w,h)=>{
      c.fillStyle="#dcceac";c.fillRect(0,0,w,h);lettering(c,file.name,w/2,82,57,"#384c40",true,"center");
    });
    parts.box(m.brass,240,64,4,0,y,244,2);plane(drawer,224,54,finish("#fff",.78,0,{map:card}),0,y,246.6);
    parts.build(drawer);
  }
  const roof=architectModel(root,m),rolled=new T.Group();rolled.userData.projectId="plan";root.add(rolled);
  p.build(root);
  const roll=finish("#c3b99d",.87);
  // Rolled drawings lie alongside the model, each with a hollow paper core and a band.
  for(let i=0;i<3;i++){
    const x=380+(i%2)*54,y=i===2?807:770;
    p.cylinder(roll,24,24,302,x,y,2,30,Math.PI/2);
    p.cylinder(m.edge,24.8,24.8,27,x,y,9,28,Math.PI/2);
    p.cylinder(m.recess,9,9,1,x,y,153.8,20,Math.PI/2);
  }
  p.build(rolled);
  return {roof,drawers};
}
function stool(scene,m,wood) {
  const root=groupAt(scene,-.72,0,-.93,-.22),p=new Parts();
  root.name="Drafting stool";root.userData.projectId="seat";
  for(let i=0;i<4;i++){
    const a=Math.PI*(i+.5)/2,point=(r,y)=>[r*Math.cos(a),y,r*Math.sin(a)];
    p.tube(wood,[point(179,8),point(151,178),point(108,437)],15,12,10);
    const [x,,z]=point(179,0);p.cylinder(m.rubber,15,13,11,x,7,z,12);
  }
  const ring=new T.TorusGeometry(151,7,8,56);
  p.add(ring,m.brass,0,173,0,Math.PI/2);
  p.cylinder(wood,171,154,32,0,437,0,48);
  const leather=finish("#45564e",.71);
  p.cylinder(leather,165,169,31,0,462,0,64);
  p.add(new T.TorusGeometry(162,3.3,7,64),m.seam,0,478,0,Math.PI/2);
  p.build(root);
}
function ceilingLight(scene,m) {
  const root=groupAt(scene,-.21,2.697,-.33),p=new Parts();
  root.name="Opal ceiling fixture";root.userData.projectId="roomLight";
  p.cylinder(m.brass,175,179,21,0,-11,0,64);
  p.cylinder(m.darkInk,169,168,8,0,-25,0,64);
  const opal=finish("#e2d7ba",.38,0,{emissive:"#f4d4a2",emissiveIntensity:.48});
  p.add(new T.LatheGeometry([[0,-86],[73,-83],[119,-75],[147,-60],[157,-43],[158,-30],[0,-30]].map(x=>new T.Vector2(...x)),72),opal);
  p.add(new T.TorusGeometry(159,4,8,72),m.brass,0,-33,0,Math.PI/2);
  p.build(root);root.userData.lightMaterial=opal;return root;
}

export function completeStudio(scene,m,veneer) {
  const wall=new T.Group(),wood=timber(veneer,"#8b6949");
  wall.name="Entry wall fittings";scene.add(wall);
  const shadeOnWall=canvasMap(256,256,(c,w,h)=>{
    c.shadowColor="rgba(29,21,13,.52)";c.shadowBlur=8;c.shadowOffsetY=4;
    c.fillStyle="#3a2c20";c.fillRect(15,15,w-30,h-30);
  });
  const contact=new T.MeshBasicMaterial({map:shadeOnWall,transparent:true,opacity:.55,depthWrite:false,toneMapped:false});
  plane(wall,1.20,.82,contact,-.82,1.524,.986,0,Math.PI);
  plane(wall,1.04,2.35,contact,.73,1.065,.989,0,Math.PI);
  entrance(wall,m);const roofPlan=framedPlan(wall,wood),cabinet=flatFile(scene,m,wood);stool(scene,m,wood);
  const shade=canvasMap(96,96,(c,w,h)=>{
    const g=c.createRadialGradient(w/2,h/2,3,w/2,h/2,w/2);
    g.addColorStop(0,"rgba(37,24,16,.44)");g.addColorStop(.60,"rgba(37,24,16,.26)");g.addColorStop(1,"rgba(37,24,16,0)");
    c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  const shadow=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,toneMapped:false});
  plane(scene,1.56,.77,shadow,-.83,.003,.713,UP);plane(scene,.52,.48,shadow,-.72,.010,-.93,UP);
  return {wall,roofPlan,...cabinet,ceiling:ceilingLight(scene,m)};
}
