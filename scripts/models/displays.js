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

// The three breaks in the O form the Legion emblem on the back of the lid.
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

// Rasterize the same browser and document used for the close-up so the LCD has real depth
// and still follows edits in site-content.js when viewed from across the room.
export async function personalDisplay(config) {
  const w=640,h=400, shell=document.querySelector("#crt-browser").cloneNode(true);
  shell.hidden=false;
  shell.style.cssText="position:relative;inset:auto;width:640px;height:400px";
  window.createResumeBrowser(config,shell).render("");
  for(const button of shell.querySelectorAll("button"))button.disabled=true;
  const icon=shell.querySelector("canvas"),drawing=document.createElement("img");
  drawing.className=icon.className;drawing.src=icon.toDataURL();icon.replaceWith(drawing);
  const sheets=[...document.styleSheets].filter(sheet=>sheet.href && new URL(sheet.href).origin===location.origin);
  const css=sheets.flatMap(sheet=>Array.from(sheet.cssRules,rule=>rule.cssText)).join("\n");
  const wrapper=document.createElement("div"), style=document.createElement("style");
  style.textContent=css;wrapper.append(style,shell);
  const content=new XMLSerializer().serializeToString(wrapper);
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 '+w+' '+h+'"><foreignObject width="'+w+'" height="'+h+'">'+content+'</foreignObject></svg>';
  const image=new Image(), map=canvasMap(w*2,h*2), c=map.image.getContext("2d");
  try{
    image.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
    await image.decode();c.drawImage(image,0,0);
    if(c.getImageData(8,8,1,1).data[3]===0)throw new Error("Empty browser image");
  }catch{
    // Some engines restrict foreignObject bitmaps. Use an ordinary image of this page there.
    map.image.width=w*2;
    image.src=new URL("../../assets/scene/resume-home.webp",import.meta.url).href;
    await image.decode();c.drawImage(image,0,0,w*2,h*2);
  }
  map.needsUpdate=true;return map;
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
