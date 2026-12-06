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

// Three breaks in the O form the Legion emblem on the lid and the custom desktop.
export function legionWordmark(c,x,y,height,ink) {
  c.save();c.translate(x,y);c.fillStyle=c.strokeStyle=ink;
  c.font="bold "+(height*1.28)+"px Arial, sans-serif";c.textBaseline="middle";c.textAlign="left";
  c.fillText("LEGI",0,height*.51);
  const radius=height*.414,cx=c.measureText("LEGI").width+radius+height*.08;
  c.lineWidth=height*.17;
  for(let i=0;i<3;i++){
    const angle=(-30+i*120)*Math.PI/180;
    c.beginPath();c.arc(cx,height*.51,radius,angle+.095,angle+Math.PI*2/3-.095);c.stroke();
  }
  c.fillText("N",cx+radius+height*.16,height*.51);c.restore();
}

export function personalDisplay(config,wallpaper) {
  const map=canvasMap(1280,800),c=map.image.getContext("2d");
  function draw(inside=false) {
    const {width:w,height:h}=map.image;
    if(inside){c.fillStyle="#14363b";c.fillRect(0,0,w,h);}
    else{
      c.fillStyle="#0a1530";c.fillRect(0,0,w,h);
      if(wallpaper)c.drawImage(wallpaper,0,0,w,h);
      legionWordmark(c,64,56,36,"#d4e2ff");
      const words=config.name.trim().split(/\s+/);
      c.font='650 105px "Segoe UI",Arial,sans-serif';c.textBaseline="alphabetic";c.fillStyle="#f1f4ff";
      c.fillText(words[0],60,words.length>1?360:415,644);
      if(words.length>1)c.fillText(words.slice(1).join(" "),60,473,675);
      c.fillStyle="#eac389";c.fillRect(66,526,61,4);
      c.font='500 47px "Microsoft YaHei",sans-serif';c.fillStyle="#f1efea";c.fillText("个人简历  ↗",64,609);
    }
    map.needsUpdate=true;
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
