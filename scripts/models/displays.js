import * as T from "three";
import {canvasMap} from "./model-tools.js";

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
  const map=canvasMap(640,400);window.Studio.wave(map.image);
  return {map,update(){window.Studio.wave(map.image);map.needsUpdate=true;}};
}
