// Run against the local preview after moving a model or changing a physical book cover.
const {chromium}=require("playwright");
const sharp=require("sharp");
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const web=process.env.STUDIO_URL||"http://127.0.0.1:4186/",repo=path.resolve(__dirname,".."),asset=path.join(repo,"assets/scene");
const screenDir=path.join(asset,"stations"),orbitDir=path.join(asset,"orbit");
const round=n=>+n.toFixed(5);
function frameTools(){
  // This function is injected only into the browser used to capture the model.
  const ids=["",...Object.keys(items)],materials=new Map();
  function maskMaterial(id,side){
    const key=id+"-"+side;
    if(!materials.has(key)){
      const index=ids.indexOf(id),rgb=index>0?[index/255,((index*index*73+19)%251)/255,((index*59+11)%251)/255]:[0,0,0];
      materials.set(key,new THREE.ShaderMaterial({side,toneMapped:false,
        vertexShader:"void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
        fragmentShader:"void main(){gl_FragColor=vec4("+rgb.map(n=>n.toFixed(8)).join(",")+",1.0);}"}));
    }
    return materials.get(key);
  }
  function mask(cam){
    const saved=[],bg=scene.background;scene.background=new THREE.Color(0);
    for(const n of [night?.root,night?.sky,...room.cards].filter(Boolean)){saved.push([n,"visible",n.visible]);n.visible=false;}
    scene.traverseVisible(mesh=>{
      if(!mesh.isMesh)return;
      let owner=mesh;while(owner&&!owner.userData.projectId)owner=owner.parent;
      const id=owner?.userData.projectId||"";
      const mat=mesh.material;saved.push([mesh,"material",mat]);
      if(!id&&mat.transparent&&!mat.depthWrite){saved.push([mesh,"visible",true]);mesh.visible=false;return;}
      mesh.material=maskMaterial(id,mat.side);
    });
    renderer.render(scene,cam);const data=canvas.toDataURL();
    for(const [o,k,v] of saved)o[k]=v;scene.background=bg;return data;
  }
  const dirs={north:[0,0,-1],east:[1,0,0],south:[0,0,1],west:[-1,0,0],up:[0,1,0],down:[0,-1,0]};
  window.studioCapture=spec=>{
    let cam=camera;
    if(spec.face){
      const pos=vector(-.11,1.51,-.26);cam=new THREE.PerspectiveCamera(90,1,.018,120);cam.position.copy(pos);
      if(spec.face==="up"||spec.face==="down")cam.up.set(0,0,spec.face==="up"?1:-1);cam.lookAt(pos.clone().add(vector(...dirs[spec.face])));
    }else if(spec.frame!==undefined){
      navigation.reset();navigation.toggle();navigation.turn(-spec.frame*Math.PI/8,0);poseCamera(poseFor(""));
    }else{navigation.reset();poseCamera(poseFor(spec.station||""));}
    if(!spec.station){window.Studio.clock(props.stations.clock.map.image,true);props.stations.clock.map.needsUpdate=true;}
    if(spec.unit)props.markUnit(spec.unit);
    if(spec.board)props.setBoard(spec.board.on,spec.board.brightness);
    cutaway.apply(cam.position);renderer.render(scene,cam);
    let image=canvas;
    if(spec.crop||canvas.width!==width||canvas.height!==height){
      const [x,y,w,h]=spec.crop||[0,0,width,height],sx=canvas.width/width,sy=canvas.height/height;
      image=document.createElement("canvas");image.width=w;image.height=h;
      image.getContext("2d").drawImage(canvas,x*sx,y*sy,w*sx,h*sy,0,0,w,h);
    }
    const photo=image.toDataURL();
    return {photo,mask:spec.station?null:mask(cam),ids};
  };
}

function compactMask(bytes,w,h,count){
  const pixels=new Uint8Array(w*h),dist=new Uint16Array(w*h),best=new Map();
  for(let i=0;i<w*h;i++){
    const r=bytes[i*3],g=bytes[i*3+1],b=bytes[i*3+2];
    if(r>0&&r<count&&g===(r*r*73+19)%251&&b===(r*59+11)%251)pixels[i]=r;
  }
  // A keyboard target belongs well inside the largest visible part, including concave silhouettes.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,id=pixels[i];if(!id)continue;
    dist[i]=1+Math.min(x&&pixels[i-1]===id?dist[i-1]:0,y&&pixels[i-w]===id?dist[i-w]:0);
  }
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){
    const i=y*w+x,id=pixels[i];if(!id)continue;
    dist[i]=Math.min(dist[i],1+Math.min(x<w-1&&pixels[i+1]===id?dist[i+1]:0,y<h-1&&pixels[i+w]===id?dist[i+w]:0));
    if(dist[i]>(best.get(id)?.distance||0))best.set(id,{distance:dist[i],point:[round((x+.5)/w),round((y+.5)/h)]});
  }
  return {pixels,best};
}
const unpack=data=>Buffer.from(data.slice(data.indexOf(",")+1),"base64");
(async()=>{
  fs.mkdirSync(screenDir,{recursive:true});
  const browser=await chromium.launch({headless:true,executablePath:process.env.STUDIO_BROWSER||undefined});
  try{
    const page=await browser.newPage({viewport:{width:1000,height:700},deviceScaleFactor:1,reducedMotion:"reduce"});
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.route("**/scripts/room-view.js",async route=>{
      const source=await route.fetch(),js=await source.text(),anchor="const activeMarker = id=>markers.get(id);";assert(js.includes(anchor));
      await route.fulfill({response:source,body:js.replace(anchor,anchor+"\n("+frameTools.toString()+")();")});
    });
    await page.goto(web+"#workbench");await page.waitForSelector("#room-stage[data-mode=scene]",{timeout:55000});
    async function size(w,h){
      await page.setViewportSize({width:w,height:h});
      await page.waitForFunction(([w,h])=>{
        const c=document.querySelector(".live-room"),ratio=Math.min(1,1450/w,1400/h);
        return c.clientWidth===w&&c.clientHeight===h&&c.width===Math.floor(w*ratio)&&c.height===Math.floor(h*ratio);
      },[w,h]);
    }
    const frames={},screens={},tiles=[],cell=384;let ids=[];
    async function capture(name,folder,spec){
      const result=await page.evaluate(s=>window.studioCapture(s),spec),photo=unpack(result.photo);
      await sharp(photo).webp({quality:89}).toFile(path.join(folder,name+".webp"));
      if(!result.mask)return;
      ids=result.ids;const {data,info}=await sharp(unpack(result.mask)).resize(cell,cell,{fit:"inside",kernel:"nearest"}).removeAlpha().toColourspace("srgb").raw().toBuffer({resolveWithObject:true});
      const {pixels,best}=compactMask(data,info.width,info.height,ids.length),anchors={};
      for(const [id,hit] of best)if(hit.distance>=2)anchors[ids[id]]=hit.point;
      const left=tiles.length%5*cell,top=Math.floor(tiles.length/5)*cell;
      tiles.push({input:await sharp(pixels,{raw:{width:info.width,height:info.height,channels:1}}).png().toBuffer(),left,top});
      frames[name]=[left,top,info.width,info.height,anchors];
    }
    for(const [w,h,n] of [[1440,900,"desk"],[600,860,"desk-portrait"],[390,844,"desk-phone"]]){await size(w,h);await capture(n,asset,{});}
    await size(768,768);for(const face of ["north","east","south","west","up","down"])await capture(face,orbitDir,{face});
    await size(1024,750);for(let i=0;i<16;i++)await capture("view-"+i,orbitDir,{frame:i});
    await size(1000,700);
    const nextFrame=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    const variants=["scope","cabinet",...Array.from({length:5},(_,i)=>"drawer-"+i),"model","model-open","plan","shelf","clock","window"];
    for(const variant of variants){
      const id=variant.startsWith("drawer-")?"cabinet":variant==="model-open"?"model":variant;
      await page.evaluate(({id,variant})=>{
        if(id==="cabinet")window.Studio.change({drawer:variant.startsWith("drawer-")?Number(variant.slice(7)):-1});
        if(id==="model")window.Studio.change({roof:variant==="model-open"});
        location.hash="project/"+id;
      },{id,variant});
      await page.locator('#object-view[data-station="'+id+'"]:visible').waitFor();await nextFrame();
      await capture(variant,screenDir,{station:id});
      const rects=await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#station-pads [data-pad],#station-glass:not([hidden])')].map(el=>{
        const s=el.style,x=parseFloat(s.left)/100,y=parseFloat(s.top)/100,w=parseFloat(s.width)/100,h=parseFloat(s.height)/100;
        return [el.dataset.pad||"glass",[x-w/2,y-h/2,x+w/2,y+h/2]];
      })));
      screens[variant]=Object.fromEntries(Object.entries(rects).map(([k,v])=>[k,v.map(round)]));
    }
    for(const unit of ["SM-101","P-02","TK-01"])await capture("print-"+unit,asset,{station:"drawing",unit});
    await capture("control-board-off",asset,{station:"board",board:{on:false,brightness:70}});
    await capture("control-board-on",asset,{station:"board",board:{on:true,brightness:100}});
    const crop=[305,486,404,164],controls=[];
    for(const on of [false,true])for(let brightness=0;brightness<=100;brightness+=5){
      const spec={station:"board",board:{on,brightness},crop};
      const {photo}=await page.evaluate(s=>window.studioCapture(s),spec),i=controls.length;
      controls.push({input:unpack(photo),left:i%6*crop[2],top:Math.floor(i/6)*crop[3]});
    }
    await sharp({create:{width:6*crop[2],height:7*crop[3],channels:3,background:"#172b27"}})
      .composite(controls).webp({quality:82}).toFile(path.join(asset,"control-settings.webp"));
    await size(1920,900);await capture("resume-shell",asset,{station:"sources"});
    const atlas=await sharp({create:{width:5*cell,height:Math.ceil(tiles.length/5)*cell,channels:3,background:"#000"}}).composite(tiles).png({palette:true,colours:64,dither:0}).toBuffer();
    fs.writeFileSync(path.join(repo,"scripts/studio-picks.js"),"// Generated by tools/capture-studio.cjs from visible room geometry.\nwindow.StudioPicks="+JSON.stringify({ids,frames,screens,bitmap:"data:image/png;base64,"+atlas.toString("base64")})+";\n");
    assert.deepEqual(errors,[]);console.log("Captured",tiles.length,"workbench views,",variants.length,"station views, 3 plans, the laptop and 42 board settings.");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
