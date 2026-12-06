import * as T from "three";

function studioReflection(renderer) {
  const w=256,h=128,pixel=new Uint16Array(w*h*4);
  const panels=[
    {v:new T.Vector3(-.67,.64,.40).normalize(),c:[3.5,2.30,1.2],spread:36},
    {v:new T.Vector3(.55,.33,-.78).normalize(),c:[1.45,2.05,2.55],spread:17},
    {v:new T.Vector3(.12,.70,.70).normalize(),c:[.85,.90,.78],spread:18}
  ];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const lat=((j+.5)/h-.5)*Math.PI,lon=((i+.5)/w-.5)*Math.PI*2;
    const x=Math.cos(lat)*Math.cos(lon),y=Math.sin(lat),z=Math.cos(lat)*Math.sin(lon);
    const rgb=y>0?[.19+.10*y,.22+.13*y,.24+.17*y]:[.17,.116,.077];
    for(const panel of panels){
      const v=panel.v,k=Math.exp(-panel.spread*(1-Math.max(-1,x*v.x+y*v.y+z*v.z)));
      for(let n=0;n<3;n++)rgb[n]+=panel.c[n]*k;
    }
    const k=(j*w+i)*4;for(let n=0;n<3;n++)pixel[k+n]=T.DataUtils.toHalfFloat(rgb[n]);
    pixel[k+3]=T.DataUtils.toHalfFloat(1);
  }
  const tex=new T.DataTexture(pixel,w,h,T.RGBAFormat,T.HalfFloatType);tex.mapping=T.EquirectangularReflectionMapping;
  tex.colorSpace=T.LinearSRGBColorSpace;tex.needsUpdate=true;
  const generator=new T.PMREMGenerator(renderer),target=generator.fromEquirectangular(tex);
  generator.dispose();tex.dispose();return target;
}

export function lightWorkbench(scene,renderer,hasTable) {
  const reflection=studioReflection(renderer);
  scene.environment=reflection.texture;scene.environmentIntensity=.76;
  const fill=new T.HemisphereLight("#d3dfdf","#8b6650",.86);scene.add(fill);
  const key=new T.DirectionalLight("#ffdfa8",2.0);
  key.position.set(-.82,2.08,-.73);key.target.position.set(.0,.89,-1.50);scene.add(key,key.target);
  const rim=new T.DirectionalLight("#b1daef",1.13);
  rim.position.set(.91,2.18,-2.47);rim.target.position.set(.04,.95,-1.40);scene.add(rim,rim.target);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.0009;key.shadow.bias=-.0003;
  Object.assign(key.shadow.camera,{left:-1.35,right:1.35,top:1.11,bottom:-1.11,near:.1,far:4.6});
  key.shadow.camera.updateProjectionMatrix();
  let shadow;
  if(!hasTable){
    shadow=new T.ShadowMaterial({opacity:.33,transparent:true,depthWrite:false});
    const table=new T.Mesh(new T.PlaneGeometry(1.765,.794),shadow);
    table.rotation.x=-Math.PI/2;table.position.set(-.205,.7603,-1.57);table.receiveShadow=true;
    scene.add(table);
  }
  renderer.shadowMap.needsUpdate=true;
  return {lamp(enabled){
    key.intensity=enabled?2.0:.70;
    if(shadow)shadow.opacity=enabled?.33:.15;
  }};
}
