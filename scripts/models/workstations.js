import * as T from "three";
import {Parts,canvasMap,finish,groupAt,hideMaterials,lettering,plane,UP,stroke} from "./model-tools.js";

const studio=window.Studio;
function ink(map){return new T.MeshBasicMaterial({map,toneMapped:false});}
function own(object,id){object.userData.projectId=id;return object;}
function binders(scene,h){
  const root=groupAt(scene,-1.24,0,-.61,Math.PI/2);own(root,"shelf");
  function volume(x,y,width,height,colour,id,map){
    const book=new T.Group();book.position.set(x,y,0);root.add(own(book,id));
    const p=new Parts(),cloth=finish(colour,.81);
    p.box(h.linen,width-5,height-6,37,0,0,-6,3);
    p.box(cloth,width,height,3,0,0,15,2);p.box(cloth,width,height,4,0,0,-27,2);
    p.box(cloth,10,height,44,-width/2+3,0,-6,3);p.build(book);
    plane(book,width-10,height-8,ink(map),1,0,17);
  }
  function cover(title,sub,bg,kind){
    return canvasMap(512,570,(c,w,h)=>{
      c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle="#1d302c";c.fillRect(0,0,19,h);
      const line="#e1d9b7";lettering(c,sub,44,65,21,line,true);c.fillStyle=line;c.fillRect(44,84,418,2);
      c.strokeStyle=line;c.lineWidth=3;
      if(kind==="network"){
        for(let i=0;i<4;i++)for(let j=0;j<3;j++){
          const x=73+i*103,y=147+j*68;
          if(i<3)for(let k=0;k<3;k++)stroke(c,[[x,y],[x+103,147+k*68]],"#9fb29f",1.4);
          c.beginPath();c.arc(x,y,7,0,Math.PI*2);c.fill();
        }
      }else if(kind==="pose"){
        const corner=[208,268];for(const [x,y,s] of [[387,305,"X"],[117,309,"Y"],[208,116,"Z"]]){
          stroke(c,[corner,[x,y]],line,4);lettering(c,s,x+5,y-4,22,line,true);
        }
        stroke(c,[[150,237],[208,211],[278,234],[220,259],[150,237],[150,189],[207,164],[278,186],[278,234]],line,3);
        stroke(c,[[150,189],[220,210],[278,186]],line,3);stroke(c,[[220,210],[220,259]],line,3);
      }else if(kind==="drawing"){
        c.strokeRect(49,124,413,179);stroke(c,[[71,253],[439,253]],line,2);
        c.strokeRect(102,164,77,65);c.strokeRect(232,182,68,38);
        c.beginPath();c.arc(376,205,20,0,2*Math.PI);c.stroke();
        stroke(c,[[71,198],[102,198]],line,3);stroke(c,[[179,198],[232,198]],line,3);stroke(c,[[300,198],[356,198]],line,3);
        lettering(c,"TK-01",102,276,16,line);lettering(c,"SM-101",230,276,16,line);lettering(c,"P-02",355,276,16,line);
      }else{
        c.strokeRect(113,128,209,151);c.strokeRect(127,142,209,151);
        for(const [y,len] of [[176,133],[204,156],[232,92]])stroke(c,[[147,y],[147+len,y]],line,4);
        if(kind==="source"){
          c.fillStyle=bg;c.fillRect(220,247,169,48);lettering(c,"</>  #",231,276,26,line,true);
        }
      }
      c.font='bold 39px "Microsoft YaHei",sans-serif';c.fillStyle="#fff0d5";let lines=[""];
      for(const char of title){const last=lines.length-1;if(c.measureText(lines[last]+char).width>409)lines.push(char);else lines[last]+=char;}
      lines.slice(0,3).forEach((s,i)=>c.fillText(s,43,391+i*51));
      lettering(c,"MP  /  STUDIO",44,538,17,line,true);
    });
  }
  studio.volumes.forEach(({point,work,id},i)=>{
    const colour=["#354f50","#855139","#5b644b","#4d536a"][i%4];
    const kind=({"NJU-nlp":"network","my-robotics-dashboard":"pose"})[work.slug]||"document";
    volume((-.61-point[2])*1000,point[1]*1000,263,287,colour,id,cover(work.name,"PROJECT  /  "+work.slug,colour,kind));
  });
  const bookends=new Parts();for(const v of studio.volumes){const x=(-.61-v.point[2])*1000,y=v.point[1]*1000;bookends.box(h.brass,274,6,68,x,y-147,-4,2);bookends.box(h.brass,8,30,6,x-133,y-134,20,2);bookends.box(h.brass,8,30,6,x+133,y-134,20,2);}bookends.build(root);
  for(const [x,title,code,id,col] of [[-193,"网页资料","REFERENCE","archive","#53664f"],[202,"工程图集","DRAWINGS","drawing","#435766"]]){
    volume(x,1707,243,258,col,id,cover(title,code,col,id==="archive"?"source":"drawing"));
  }
  // The lower rack holds the flat drawing rolls and archived source folders.
  const batch=new Parts();
  for(let i=0;i<6;i++){const x=-231+i*70;batch.cylinder(h.linen,28,28,207,x,827,-47,24,Math.PI/2);
    batch.cylinder(h.edge,29,29,16,x,827,-7,24,Math.PI/2);batch.cylinder(h.recess,11,11,2,x,827,57,24,Math.PI/2);}
  const rolls=new T.Group();root.add(own(rolls,"drawing"));batch.build(rolls);
  return root;
}
function meter(scene,h){
  const root=groupAt(scene,-.76,.768,-1.71,.13),p=new Parts();own(root,"clock");
  p.box(h.green,213,128,57,0,73,0,6);p.box(h.rubber,193,104,4,0,76,29,3);
  for(const x of [-73,73])p.box(h.rubber,26,10,40,x,6,0,3);
  p.box(h.orange,42,10,24,56,141,-2,3);p.build(root);
  const map=canvasMap(480,236);studio.clock(map.image);
  const lcd=plane(root,184,91,ink(map),0,76,32);return {root,lcd,map};
}
function wallPrint(title,paint){
  return canvasMap(810,480,(c,w,h)=>{
    c.fillStyle="#c9bea2";c.fillRect(0,0,w,h);c.fillStyle="#354f48";c.fillRect(22,20,w-44,h-40);
    lettering(c,title,51,77,32,"#e9ddba",true);stroke(c,[[48,95],[763,95]],"#95aba0",2);paint(c);
  });
}
function pinReference(room,name,id,title,subtitle,texture,crop){
  const sheets=room.byMat.get(name);if(!sheets?.length)return;
  const source=texture.image,area=crop||[0,0,source.width,source.height];
  const map=canvasMap(430,570,(c,w,h)=>{
    c.fillStyle="#d1c8aa";c.fillRect(0,0,w,h);
    c.strokeStyle="#677369";c.strokeRect(14,14,w-28,h-28);
    lettering(c,title,28,73,34,"#30473e",true);stroke(c,[[28,94],[402,94]],"#738176",2);
    const height=Math.min(311,374*area[3]/area[2]),width=height*area[2]/area[3];
    c.drawImage(source,...area,(w-width)/2,277-height/2,width,height);
    stroke(c,[[28,468],[402,468]],"#738176",2);lettering(c,subtitle,29,513,17,"#40594d",true);
  });
  map.flipY=false;map.needsUpdate=true;
  for(const mesh of sheets){
    const u=mesh.material.uniforms;own(mesh,id);
    if(u?.albedoMap){u.albedoMap.value=map;u.albedo.value.setRGB(1,1,1);}
  }
}
export function fitWorkstations(scene,room,h,{scope,board,drawing,studio:roomStudio}){
  const root=new T.Group();scene.add(root);
  const robotics=studio.volumes.find(v=>v.work.slug==="my-robotics-dashboard")?.id||"drawing";
  // Retire legacy telephony, prerecorded media and unassigned props from the imported room.
  const retired=/^(phone[._]|answering\.|walkman[._]|fita\.|deskcal[._]|realbook|oldbook|book[0356]$|book_[ab]$|vhs_box|mag[012]$|vcr|slot$|button$|chrome$|remote$|camera\.|cassette\.|haworthia\.|snake\.|monstera\.|pothos\.|pot_clay$)/;
  hideMaterials(room,[...room.byMat.keys()].filter(n=>retired.test(n)));
  // The telephone cords share their baked material with the wall clock. Remove only the wire on the desk.
  for(const mesh of room.byMat.get("wire")||[]){
    const g=mesh.geometry,pos=g.attributes.position,source=g.index?.array,kept=[];
    for(let i=0;i<(source?.length||pos.count);i+=3){
      const a=source?source[i]:i,b=source?source[i+1]:i+1,c=source?source[i+2]:i+2;
      const x=(pos.getX(a)+pos.getX(b)+pos.getX(c))/3,y=(pos.getY(a)+pos.getY(b)+pos.getY(c))/3,z=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3;
      if(x<.72&&y>.73&&y<.85&&z<-1.12)continue;
      kept.push(a,b,c);
    }
    g.setIndex(kept);
  }
  for(const mesh of room.byMat.get("sill")||[])mesh.material=finish("#8d8669",.75);
  const shelf=binders(root,h),clock=meter(root,h);
  const matActions={ "bookcase.0":"shelf","tt.0":"record",record:"record",record_label:"record",
    sideboard:"record",sideboard_door:"record","rug.0":"rug","emit.room.shade":"roomLight",
    "easel.0":robotics,"artframe.0":robotics,
    art_monet:robotics,"frame.0":"record","frame.1":"record","cork.0":"scope",
    "mug.0":"drawing","mug.1":"drawing",cart_metal:"scope",cart_shelf:"scope",caster:"scope",rack:"archive"};
  for(const [name,meshes] of room.byMat){
    let id=matActions[name];if(/^lp[0-2]$/.test(name))id="record";
    if(/^(window[._]|sill$|curtain)/.test(name))id="window";
    if(id)for(const m of meshes)own(m,id);
  }
  const robot=wallPrint("ROBOT  /  COORDINATE FRAMES",c=>{
    const a=[221,331],b=[494,232];
    for(const [p,k] of [[a,1],[b,.7]])for(const [dx,dy,n,col] of [[125,28,"X","#e9a480"],[-64,47,"Y","#bed5a4"],[0,-128,"Z","#a9cdd5"]]){
      const end=[p[0]+dx*k,p[1]+dy*k];stroke(c,[p,end],col,4);lettering(c,n,end[0]+8,end[1],21,col,true);
    }
    stroke(c,[a,b],"#dfd2b0",1.6);lettering(c,"BASE",144,397,20,"#e0d9bc",true);lettering(c,"TOOL",504,310,20,"#e0d9bc",true);
  });
  own(plane(root,.364,.278,ink(robot),-1.437,1.012,-1.532,0,1.14),matActions.art_monet);
  const eastWall=new T.Group();root.add(eastWall);
  const patch=wallPrint("LED  /  PWM TEST POINT",c=>{
    for(const [i,d] of [.25,.5,.75].entries()){
      const x=65+i*245;lettering(c,Math.round(d*100)+" %",x,184,24,"#ddc78e",true);
      const line=[];for(let j=0;j<2;j++)line.push([x+j*90,300],[x+j*90,237],[x+(j+d)*90,237],[x+(j+d)*90,300],[x+(j+1)*90,300]);
      stroke(c,line,"#c1d8b4",4);
    }
    lettering(c,"3V3   •   CH1      /      1 kHz",65,399,24,"#d8dcc1",true);
  });
  own(plane(eastWall,.845,.406,ink(patch),1.474,1.50,-1.39,0,-Math.PI/2),"scope");
  const sleeve=wallPrint("WINDOW RAIN   /   SIDE A",c=>{
    const noise=[];let seed=17;for(let x=49;x<762;x+=3){seed=(seed*16807)%2147483647;noise.push([x,246+(seed/2147483647-.5)*122]);}
    stroke(c,noise,"#abc4b2",2);lettering(c,"HIGH PASS   130 Hz",51,388,21,"#e3d4ad",true);lettering(c,"LOW PASS   790 Hz",440,388,21,"#e3d4ad",true);
  });
  own(plane(eastWall,.647,.394,ink(sleeve),1.459,1.622,-.412,0,-Math.PI/2),"record");
  pinReference(room,"poster","drawing","砂磨流程","P&ID   /   TK-01  ·  SM-101  ·  P-02",drawing.sheet,[51,183,1283,328]);
  pinReference(room,"poster_2","drawing","砂磨机装配","SECTION   /   SM-101",drawing.sheet,[65,478,867,325]);
  pinReference(room,"poster_3","plan","采光屋顶","ROOF PLAN   /   SECTION A–A",roomStudio.roofPlan);
  pinReference(room,"poster_4","scope","调光测量","CH1   /   3.3 V   /   1 kHz",patch);
  pinReference(room,"poster_5",robotics,"坐标变换","BASE   /   TOOL",robot);
  pinReference(room,"poster_6","record","窗前雨声","SIDE A   /   130–790 Hz",sleeve);
  // The mug now stores the pencils used with the drafting sheets.
  const pencils=groupAt(root,.374,.779,-1.572),pp=new Parts();
  for(const [x,z,dy,col] of [[-12,1,9,"#966642"],[6,6,0,"#ba8b55"],[15,-8,-12,"#506259"]]){
    pp.cylinder(finish(col,.8),3.6,3.6,115,x,76+dy,z,6);pp.cylinder(h.linen,.65,3.6,14,x,140+dy,z,6);
    pp.cylinder(h.darkInk,.1,.8,4,x,148+dy,z,6);
  }
  pp.build(own(pencils,"drawing"));
  const caseRoot=groupAt(root,1.075,.615,-1.60,-.39),bp=new Parts();
  bp.box(h.teal,440,85,340,0,48,0,6);bp.box(h.edge,442,8,343,0,83,0,3);bp.box(h.rubber,100,10,7,0,45,173,2);
  bp.build(own(caseRoot,"scope"));
  const {channelInput}=scope,{signalOutput}=board;
  const cable=new T.CatmullRomCurve3([
    channelInput,channelInput.clone().add(new T.Vector3(-.009,-.004,.022)),
    new T.Vector3(1.08,.697,-1.347),new T.Vector3(.86,.639,-1.32),
    new T.Vector3(.694,.745,-1.344),new T.Vector3(.61,.767,-1.343),
    signalOutput.clone().add(new T.Vector3(.016,.015,-.003)),signalOutput
  ]);
  const lead=new T.Mesh(new T.TubeGeometry(cable,64,.00165,8,false),h.rubber);root.add(own(lead,"scope"));
  const discMap=canvasMap(256,256,(c,w,h)=>{
    c.fillStyle="#a25839";c.fillRect(0,0,w,h);c.fillStyle="#e3cda5";c.fillRect(0,75,w,9);
    lettering(c,"RAIN",128,63,36,"#ede2c5",true,"center");lettering(c,"SIDE  A",128,190,21,"#ead4ad",true,"center");
    c.fillStyle="#252621";c.beginPath();c.arc(128,128,7,0,Math.PI*2);c.fill();
  });
  const disc=new T.Mesh(new T.CircleGeometry(.044,54),ink(discMap));disc.rotation.x=UP;disc.position.set(1.26,.782,-1.01);root.add(own(disc,"record"));
  own(plane(root,.295,.295,ink(sleeve),1.365,.886,-.256,0,-Math.PI/2),"record");
  // A live clock face covers the baked dial, keeping the wall clock and desk timer on local time.
  const dialMap=canvasMap(240,240),dial=new T.Mesh(new T.CircleGeometry(.102,60),ink(dialMap));
  dial.rotation.y=-Math.PI/2;dial.position.set(1.452,1.898,-1.397);eastWall.add(own(dial,"clock"));
  function tickTime(now){
    studio.clock(clock.map.image);clock.map.needsUpdate=true;
    const c=dialMap.image.getContext("2d");c.clearRect(0,0,240,240);c.save();c.translate(120,120);
    c.fillStyle="#d5c9aa";c.beginPath();c.arc(0,0,120,0,Math.PI*2);c.fill();
    for(let i=0;i<60;i++){c.rotate(Math.PI/30);c.fillStyle="#35453d";c.fillRect(-1,-108,i%5?1.5:4,i%5?4:12);}
    for(const [v,r,l] of [[(now.getHours()%12+now.getMinutes()/60)/12,55,7],[now.getMinutes()/60,83,4]]){
      c.save();c.rotate(v*Math.PI*2);c.fillRect(-l/2,-r,l,r+10);c.restore();
    }c.restore();dialMap.needsUpdate=true;
  }
  tickTime(new Date());return {root,shelf,clock,eastWall,disc,tickTime};
}
