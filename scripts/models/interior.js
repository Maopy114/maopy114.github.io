import * as T from "three";
import {Parts,canvasMap,finish,groupAt,hideMaterials,lettering,plane,random,rounded} from "./model-tools.js";

export async function loadVeneer(base) {
  const loader=new T.TextureLoader();
  const [color,roughness]=await Promise.all(["walnut.webp","walnut-rough.webp"].map(f=>loader.loadAsync(base+f)));
  color.colorSpace=T.SRGBColorSpace;roughness.colorSpace=T.NoColorSpace;
  for(const t of [color,roughness]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=6;}
  return {color,roughness};
}
function finishDesk(room,veneer) {
  if(!veneer)return;
  for(const mesh of room.byMat.get("desk")||[]){
    const g=mesh.geometry,pos=g.attributes.position,uv=g.attributes.uv;
    if(!g.attributes.uv1||!uv)continue;
    if(!g.attributes.normal)g.computeVertexNormals();
    const norm=g.attributes.normal;
    for(let i=0;i<uv.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      if(Math.abs(norm.getY(i))>.6)uv.setXY(i,(z+1.97)*.85+.14,(x+1.1)*.63+.20);
      else if(Math.abs(norm.getZ(i))>.6)uv.setXY(i,y*.94+.13,(x+1.1)*.69+.25);
      else uv.setXY(i,(z+1.97)*.92+.27,y*.80+.26);
    }
    uv.needsUpdate=true;
    const mat=mesh.material;
    mat.uniforms.albedoMap.value=veneer.color;mat.uniforms.albedo.value.setRGB(.77,.68,.60);
    mat.uniforms.walnutRough={value:veneer.roughness};
    mat.fragmentShader=mat.fragmentShader.replace("uniform sampler2D albedoMap;","uniform sampler2D albedoMap; uniform sampler2D walnutRough;")
      .replace("vec3 lit = base * light;",`vec3 lit = base * light;
        vec3 surfaceN = normalize(cross(dFdx(vPos), dFdy(vPos)));
        vec3 varnishView = normalize(cameraPosition - vPos);
        vec3 lampDir = normalize(vec3(-0.62,1.27,-1.56) - vPos);
        float rough = texture2D(walnutRough, vMapUv).r;
        float sheen = pow(max(0.0,dot(surfaceN,normalize(lampDir+varnishView))),mix(58.0,20.0,rough));
        lit += vec3(0.084,0.055,0.030) * sheen * (1.0 - 0.57*rough) * min(1.0,k_lamp.r);`);
    mat.needsUpdate=true;
  }
}
function physicalTop(scene,room,veneer) {
  if(!veneer)return;
  const geom=rounded(1.782,.042,.811,.006,3),p=geom.attributes.position,n=geom.attributes.normal,uv=geom.attributes.uv;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const across=Math.abs(n.getY(i))>.52?z*.85+.51:y*.93+.49;
    uv.setXY(i,across,(x+.895)*.63+.20);
  }
  const finish=new T.MeshPhysicalMaterial({color:"#aa835f",map:veneer.color,roughnessMap:veneer.roughness,roughness:1,
    metalness:0,specularIntensity:.28,clearcoat:.045,clearcoatRoughness:.60,envMapIntensity:.30});
  const top=new T.Mesh(geom,finish);top.position.set(-.205,.7391,-1.57);top.receiveShadow=true;scene.add(top);
  for(const [name,meshes] of room.byMat){
    if(/^(phone|mug|deskcal|walkman|fita|answering|haworthia|rack|remote)([._]|$)/.test(name)){
      for(const mesh of meshes)mesh.castShadow=true;
    }
  }
}
function rainyPane(scene) {
  const rng=random(509),map=canvasMap(1152,900,(c,w,h)=>{
    for(let i=0;i<1080;i++){
      const x=rng()*w,y=rng()*h,r=.44+rng()**2*2.9,stretch=1+rng()*.75;
      if(i%25===0){
        const length=13+rng()*63;
        const trail=c.createLinearGradient(x,y-length,x,y);
        trail.addColorStop(0,"rgba(140,175,176,0)");trail.addColorStop(1,"rgba(161,183,180,.40)");
        c.strokeStyle=trail;c.lineWidth=.45+rng()*.7;c.beginPath();c.moveTo(x+1.2,y-length);
        c.bezierCurveTo(x-1,y-length*.72,x+1.5,y-length*.31,x,y);c.stroke();
      }
      c.save();c.translate(x,y);c.scale(1,stretch);
      c.fillStyle="rgba(14,32,36,.48)";c.beginPath();c.ellipse(0,0,r,r*1.11,0,0,Math.PI*2);c.fill();
      c.strokeStyle="rgba(184,207,196,.69)";c.lineWidth=.35+r*.17;
      c.beginPath();c.arc(0,0,r*.80,.35*Math.PI,.88*Math.PI);c.stroke();
      c.fillStyle="rgba(224,220,186,.86)";c.beginPath();c.arc(-r*.26,-r*.34,Math.max(.30,r*.19),0,Math.PI*2);c.fill();c.restore();
    }
  });
  const glass=new T.Mesh(new T.PlaneGeometry(2.035,1.62),new T.MeshBasicMaterial({map,transparent:true,opacity:.70,depthWrite:false,toneMapped:false}));
  glass.position.set(.06,1.715,-2.085);glass.renderOrder=8;scene.add(glass);return glass;
}
function manuals(scene,room,h) {
  const names=["PWM / LED","PUMP / CAD","SOURCES","DRAWINGS"];
  const colors=["#a59a73","#8f5d45","#52685f","#485963"];
  const covers=colors.map(c=>finish(c,.81));
  hideMaterials(room,names.flatMap((_,i)=>["tape"+i,"sleeve"+i]));
  const root=groupAt(scene,.452,.776,-1.828);
  names.forEach((name,i)=>{
    const group=new T.Group(),height=[175,186,168,183][i],depth=98+(i%2)*7,w=21+i%3;
    group.userData.projectId=["scope","drawing","archive","drawing"][i];
    group.position.set(15+i*33,0,Math.sin(i)*4);group.rotation.z=[-.055,.012,-.029,.055][i];root.add(group);
    const p=new Parts();p.box(h.edge,w-3,height-4,depth-3,0,height/2,0,1.2);
    p.box(covers[i],1.4,height,depth,-w/2,height/2,0,.6);p.box(covers[i],1.4,height,depth,w/2,height/2,0,.6);
    p.box(covers[i],w+1,height,4,0,height/2,depth/2,1.7);p.build(group);
    const tex=canvasMap(110,704,(c,w,hg)=>{
      c.fillStyle=colors[i];c.fillRect(0,0,w,hg);c.fillStyle="#d8ccb0";
      c.fillRect(10,35,w-20,3);c.fillRect(10,43,w-20,1.6);c.fillRect(10,hg-72,w-20,2);
      lettering(c,"M P",w/2,hg-28,19,"#e3d2ae",true,"center");
      c.save();c.translate(w*.62,78);c.rotate(Math.PI/2);lettering(c,name,0,0,40,"#e9dbb9",true);c.restore();
    });
    plane(group,w-.4,height-2,finish("#fff",.73,0,{map:tex}),0,height/2,depth/2+2.05);
  });return root;
}
export function finishInterior(scene,room,h,veneer) {
  finishDesk(room,veneer);physicalTop(scene,room,veneer);const rainGlass=rainyPane(scene);const books=manuals(scene,room,h);
  for(const mesh of room.byMat.get("window.4")||[])mesh.material.uniforms.albedo.value.setRGB(.125,.177,.168);
  for(const mesh of room.byMat.get("sill")||[])mesh.material.uniforms.albedo.value.setRGB(.38,.37,.30);
  return {rainGlass,books};
}
