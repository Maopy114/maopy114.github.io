import * as T from "three";
import {canvasMap,lettering,stroke} from "./model-tools.js";

export function glassScreen(parent,w,h,radius,bulge,texture,x,y,z) {
  const vertices=[],uv=[],faces=[],nx=36,ny=28;
  for(let j=0;j<=ny;j++){
    const v=j/ny,py=(v-.5)*h,dy=Math.max(0,Math.abs(py)-h/2+radius);
    const half=w/2-radius+Math.sqrt(Math.max(0,radius*radius-dy*dy));
    for(let i=0;i<=nx;i++){
      const px=(i/nx*2-1)*half;
      vertices.push(px,py,bulge*(1-(px/(w/2))**2)*(1-(py/(h/2))**2));
      uv.push(px/w+.5,v);
      if(i<nx&&j<ny){const a=j*(nx+1)+i,b=a+nx+1;faces.push(a,a+1,b+1,a,b+1,b);}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(faces);g.computeVertexNormals();
  const mat=new T.MeshPhysicalMaterial({color:"#0b1819",roughness:.27,metalness:.04,clearcoat:.85,clearcoatRoughness:.17,
    emissive:"#ffffff",emissiveMap:texture,emissiveIntensity:.88,envMapIntensity:.32,specularIntensity:.38});
  const glass=new T.Mesh(g,mat);glass.position.set(x,y,z);parent.add(glass);
  return glass;
}

function phosphor(c,w,h){
  const wash=c.createRadialGradient(w*.44,h*.42,w*.10,w*.5,h*.5,w*.72);
  wash.addColorStop(0,"rgba(138,214,189,.025)");wash.addColorStop(1,"rgba(0,13,15,.36)");
  c.fillStyle=wash;c.fillRect(0,0,w,h);
  c.fillStyle="rgba(4,17,18,.16)";for(let y=1;y<h;y+=4)c.fillRect(0,y,w,1);
}

export function archiveDisplay(config) {
  const map=canvasMap(960,720),c=map.image.getContext("2d");
  function draw(focused=false,entry=0){
    const bg=c.createLinearGradient(0,0,800,720);bg.addColorStop(0,"#163c3b");bg.addColorStop(.65,"#0b292a");bg.addColorStop(1,"#092021");
    c.fillStyle=bg;c.fillRect(0,0,960,720);
    const mint="#b6e3c3",amber="#ffda93",dim="#77ad99",edge="#477867";
    c.lineWidth=2;c.strokeStyle=edge;c.strokeRect(30,34,900,650);c.fillStyle="#255249";c.fillRect(32,35,896,53);
    lettering(c,"MP / ARCHIVE",56,72,32,"#e1e9c6",true);lettering(c,focused?"READ":"ONLINE",902,70,25,amber,true,"right");
    lettering(c,config.name.toUpperCase(),57,185,62,"#f5ddb0",true);
    lettering(c,focused?"REFERENCE TERMINAL":"PERSONAL WORKSTATION",60,233,28,mint,true);
    stroke(c,[[58,260],[900,260]],edge,2);
    if(focused) {
      const ref=config.reference.entries[entry];if(!ref)return;
      lettering(c,"GITHUB PAGES     /     "+String(entry+1).padStart(2,"0"),60,332,34,amber,true);
      const words=ref.excerpt.split(" ");let row="",y=403;
      for(const word of words){if((row+" "+word).length>35){lettering(c,row,60,y,32,mint);row=word;y+=47;}else row+=(row?" ":"")+word;}
      if(row)lettering(c,row,60,y,32,mint);
      lettering(c,"SOURCE  /  GITHUB DOCS",60,570,23,dim);
    }else{
      ["PROCESS DRAWINGS","DOCUMENT ARCHIVE","ELECTRONICS LAB"].forEach((s,i)=>{
        lettering(c,"0"+(i+1),62,350+i*80,26,amber,true);
        lettering(c,s,135,350+i*80,34,mint,i===1);
        stroke(c,[[62,371+i*80],[678,371+i*80]],edge,1);
      });
      for(let j=0;j<8;j++){const px=748+j*15;stroke(c,[[px,331+j*3],[px+47,303+j*3],[px+47,463+j*3],[px,491+j*3],[px,331+j*3]],j%2?dim:edge,1.7);}
    }
    stroke(c,[[58,609],[900,609]],edge,2);
    lettering(c,"> _",61,657,30,amber,true);lettering(c,"A: / WORKSHOP",896,653,22,dim,false,"right");
    phosphor(c,960,720);map.needsUpdate=true;
  }
  draw();return {map,draw};
}

export function scopeDisplay(){
  return canvasMap(640,480,(c,w,h)=>{
    c.fillStyle="#062524";c.fillRect(0,0,w,h);
    c.strokeStyle="#396c58";c.lineWidth=1;
    for(let x=25;x<=625;x+=59)c.strokeRect(x,37,.5,387);
    for(let y=37;y<=424;y+=48)c.strokeRect(25,y,590,.5);
    for(let i=0;i<51;i++){
      const x=25+i*11.8;stroke(c,[[x,228],[x,236]],"#80ac85",1);
      if(i<41){const y=37+i*9.6;stroke(c,[[316,y],[324,y]],"#80ac85",1);}
    }
    const trace=[];for(let x=25;x<=615;x+=2){const a=(x-25)/590*2*Math.PI*2.2;trace.push([x,224-Math.sin(a)*84-Math.sin(a*2+.8)*18]);}
    c.shadowColor="#94f2af";c.shadowBlur=10;stroke(c,trace,"#b8f6ba",3.1);c.shadowBlur=0;
    const lower=[];for(let x=25;x<=615;x+=3){const t=(x-25)%127;lower.push([x,359-(t<51?35:0)]);}stroke(c,lower,"#cfab62",2);
    lettering(c,"CH 1   2V/DIV",26,27,17,"#bee7ac",true);lettering(c,"1.0ms",614,27,17,"#d1dbaa",false,"right");
    lettering(c,"TRIG  A",28,452,19,"#d3db9d",true);lettering(c,"DC COUPLED",612,453,17,"#8db999",false,"right");phosphor(c,w,h);
  });
}
