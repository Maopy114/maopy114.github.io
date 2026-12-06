"use strict";

(() => {
  const config = window.WORKSHOP;
  const pathFor = id => id==="sources" ? "#resume" : "#project/"+id;

  document.title = config.name + " · 个人工作台";
  document.querySelector(".signature").setAttribute("aria-label", config.name + "，返回工作台");
  const monogram = document.querySelector(".monogram");
  monogram.firstChild.textContent = config.monogram;
  const nameEl = document.querySelector("#site-name");
  nameEl.replaceChildren();
  const nameParts = config.name.trim().split(/\s+/);
  const first = document.createElement("span");
  first.textContent = nameParts.shift();
  nameEl.append(first);
  if (nameParts.length) {
    const last = document.createElement("span");
    last.textContent = nameParts.join(" ");
    nameEl.append(last);
  }
  const period = document.createElement("em");
  period.textContent = ".";
  nameEl.lastElementChild.append(period);
  document.querySelector("#site-intro").textContent = config.intro;
  document.querySelector("#about-text").textContent = config.about;
  document.querySelector("#about-handle").textContent = "@" + new URL(config.github).pathname.split("/").filter(Boolean).pop();
  document.querySelector(".nav-git").setAttribute("aria-label", "在 GitHub 查看 " + config.name);
  for (const link of document.querySelectorAll("[data-github]")) {
    link.href = config.github;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }

  const list = document.querySelector("#project-list");
  document.querySelector("#index-count").textContent = config.projects.length + " 个项目";
  for (const project of config.projects) {
    const row = document.createElement("a");
    row.className = "project-row";
    row.href = pathFor(project.id);
    row.dataset.projectLink = project.id;
    const thumb = document.createElement("span");
    thumb.className = "row-thumb thumb-" + project.id;
    if(project.thumbnail)thumb.style.backgroundImage = "url(" + JSON.stringify(project.thumbnail) + ")";
    const heading = document.createElement("div");
    const category = document.createElement("span"), title = document.createElement("h3");
    category.className = "row-category"; category.textContent = project.category; title.textContent = project.name;
    heading.append(category,title);
    const summary = document.createElement("span");
    summary.className = "row-summary"; summary.textContent = project.summary;
    const open = document.createElement("span");
    open.className="open-label"; open.innerHTML='<span>打开</span><span aria-hidden="true">↗</span>';
    row.append(thumb, heading, summary, open);
    list.append(row);
  }
  const hero=document.querySelector("#workbench");
  const view=document.querySelector("#object-view"),screen=document.querySelector("#crt-browser");
  const returnButton=document.querySelector("#leave-object"),power=document.querySelector('[data-on-object="power"]');
  const fader=document.querySelector("#brightness"),paperButtons=[...document.querySelectorAll("#paper-targets button")];
  const background=[...document.querySelectorAll(".skip-link,.topbar,.room-stage,.hero-intro,.hero-tools,main>.reading")];
  const back=document.querySelector("#browser-back"),forward=document.querySelector("#browser-forward");
  const resume=window.createResumeBrowser(config),room=window.createWorkshopRoom(config,openProject);
  const units={"TK-01":"储料罐","SM-101":"卧式砂磨机","P-02":"输送泵"};
  let powered=false,brightness=70,unit="SM-101",active="",address="",generation=0;
  let originScroll=0,origin=null,session="",trail=[],step=-1,enteredFromRoom=false;

  function parse(hash){
    if(typeof hash!=="string")return null;
    if(hash==="#project/sources")hash="#resume";
    if(hash==="#project/board"||hash==="#project/drawing")return {id:hash.slice(9),hash};
    if(hash.startsWith("#resume/work/")){
      const slug=hash.slice("#resume/work/".length);
      return config.resume.works.some(work=>work.slug===slug)?{id:"sources",hash,path:"work/"+slug}:null;
    }
    const matches=/^#resume(?:\/(work|archive|cad(?:\/(?:TK-01|SM-101|P-02))?))?$/.exec(hash);
    return matches?{id:"sources",hash,path:matches[1]||""}:null;
  }
  function rememberStart(trigger,hasRoom){
    origin=trigger||document.activeElement;originScroll=window.scrollY;
    enteredFromRoom=hasRoom;session=String(Date.now())+"-"+Math.random().toString(36).slice(2);
    trail=[];step=-1;
  }
  function navigate(hash,trigger){
    const next=parse(hash);if(!next||next.hash===address)return;
    if(!active&&!address)rememberStart(trigger,true);
    trail.splice(step+1);trail.push(next.hash);step=trail.length-1;
    history.pushState({deskSession:session,step},"",next.hash);
    syncRoute();
  }
  function openProject(id,trigger){navigate(pathFor(id),trigger);}
  function leave(){
    if(!active&&!address)return;
    if(enteredFromRoom&&history.state?.deskSession===session){
      history.go(-step-1);
    }else{
      history.replaceState(null,"","#workbench");syncRoute();hero.scrollIntoView({block:"start",behavior:"instant"});
    }
  }
  function publish(detail){document.dispatchEvent(new CustomEvent("workshop-demo",{detail}));}
  const still=document.querySelector("#object-still"),lit=document.querySelector("#object-lit");
  const controlCanvas=document.querySelector("#still-controls"),controlAtlas=new Image();
  function drawFlatControls(){
    if(active!=="board"||controlCanvas.hidden||!controlAtlas.naturalWidth)return;
    // The tiles show the same rendered region of the control strip at every switch and fader setting.
    const tile=Math.round(brightness/5)+(powered?21:0),w=404,h=164;
    controlCanvas.getContext("2d").drawImage(controlAtlas,tile%6*w,Math.floor(tile/6)*h,w,h,305,486,w,h);
  }
  function stillSource(image,name){
    const url="assets/scene/"+name+".webp";
    if(image.getAttribute("src")!==url)image.src=url;
  }
  controlAtlas.addEventListener("load",drawFlatControls);
  function updateStill(){
    if(hero.querySelector("#room-stage").dataset.mode==="scene"||!active)return;
    lit.hidden=controlCanvas.hidden=active!=="board";
    if(active==="board"){
      stillSource(still,"control-board-off");stillSource(lit,"control-board-on");stillSource(controlAtlas,"control-settings");
      lit.style.opacity=powered?brightness/100:0;drawFlatControls();
    }else stillSource(still,active==="drawing"?"print-"+unit:"resume-shell");
  }
  new MutationObserver(updateStill).observe(document.querySelector("#room-stage"),{attributes:true,attributeFilter:["data-mode"]});
  function updateBoard(){
    power.setAttribute("aria-pressed",String(powered));fader.value=String(brightness);
    fader.setAttribute("aria-valuetext",brightness+"%");
    document.querySelector("#board-output").textContent=powered?"已通电 · "+brightness+"%":"电源关 · "+brightness+"%";
    publish({id:"board",powered,brightness});updateStill();
  }
  function updatePaper(){
    for(const key of paperButtons)key.setAttribute("aria-pressed",String(key.dataset.onObject===unit));
    document.querySelector("#paper-selection").textContent=unit+" · "+units[unit];
    document.querySelector("#open-cad").href="#resume/cad/"+unit;
    publish({id:"drawing",unit});updateStill();
  }
  power.addEventListener("click",()=>{powered=!powered;updateBoard();});
  fader.addEventListener("input",()=>{brightness=Number(fader.value);updateBoard();});
  for(const button of paperButtons)button.addEventListener("click",()=>{unit=button.dataset.onObject;updatePaper();});
  back.addEventListener("click",()=>history.back());forward.addEventListener("click",()=>history.forward());
  returnButton.addEventListener("click",leave);
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&active){e.preventDefault();leave();}});
  function historyControls(){
    back.disabled=step<=0||parse(trail[step-1])?.id!=="sources";
    forward.disabled=step>=trail.length-1||parse(trail[step+1])?.id!=="sources";
  }
  function visibility(id){
    for(const key of ["board","drawing"]){
      document.querySelector("#"+(key==="drawing"?"paper":key)+"-targets").hidden=id!==key;
      document.querySelector("#"+key+"-caption").hidden=id!==key;
    }
    screen.hidden=id!=="sources";
  }
  async function syncRoute(){
    const next=parse(location.hash),hash=next?.hash||"";
    if(next&&location.hash!==hash)history.replaceState(history.state,"",hash);
    if(next){
      if(!session||history.state?.deskSession!==session){
        rememberStart(null,false);step=0;trail=[hash];history.replaceState({deskSession:session,step},"",hash);
      }else step=history.state.step;
    }
    if(hash===address){historyControls();return;}
    const previous=active,ticket=++generation;address=hash;active=next?.id||"";
    historyControls();
    if(previous==="sources"&&active!=="sources")resume.clear();
    view.dataset.station=active;
    if(!next){
      view.hidden=true;visibility("");document.body.classList.remove("station-open");
      for(const el of background)el.inert=false;
      room.focus("");step=-1;
      document.title=config.name+" · 个人工作台";
      if(origin?.isConnected){scrollTo({top:originScroll,behavior:"instant"});origin.focus({preventScroll:true});}
      origin=null;return;
    }
    if(previous!==active||view.hidden){
      view.hidden=true;visibility("");
      hero.scrollIntoView({block:"start",behavior:"instant"});
      document.body.classList.add("station-open");
      for(const el of background)el.inert=true;
      await room.focus(active);
    }
    if(ticket!==generation)return;
    view.hidden=false;visibility(active);
    let title;
    if(active==="sources"){
      title=resume.render(next.path);publish({id:"sources"});updateStill();
      document.querySelector("#browser-page").focus({preventScroll:true});
    }else{
      if(active==="board")updateBoard();else updatePaper();
      title=active==="board"?"开发板":"工程图纸";
      returnButton.focus({preventScroll:true});
    }
    view.setAttribute("aria-label",title);
    document.title=title+" · "+config.name;
  }
  document.addEventListener("click",e=>{
    const link=e.target.closest("a");
    if(!link||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    const hash=link.getAttribute("href");
    if(!parse(hash))return;
    e.preventDefault();navigate(hash,link);
  });
  window.addEventListener("popstate",syncRoute);window.addEventListener("hashchange",syncRoute);
  syncRoute();

  const sound = document.querySelector("#sound-toggle");
  const SoundContext = window.AudioContext || window.webkitAudioContext;
  let context, gain, playing = false, busy = false;
  function soundLabel() {
    sound.setAttribute("aria-pressed",String(playing));
    sound.setAttribute("aria-label",playing ? "关闭环境音" : "开启环境音");
    document.querySelector("#sound-label").textContent = playing ? "环境音 开" : "环境音 关";
  }
  function buildAudio() {
    context = new SoundContext();
    const buffer = context.createBuffer(1,context.sampleRate*3,context.sampleRate);
    const samples = buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
    const rain = context.createBufferSource();
    rain.buffer=buffer; rain.loop=true;
    const low = context.createBiquadFilter();
    low.type="lowpass";low.frequency.value=790;
    const high = context.createBiquadFilter();
    high.type="highpass";high.frequency.value=130;
    gain=context.createGain(); gain.gain.value=0;
    rain.connect(high).connect(low).connect(gain).connect(context.destination); rain.start();
  }
  if (!SoundContext) {sound.disabled=true;sound.title="当前浏览器不支持环境音";}
  sound.addEventListener("click", async ()=>{
    if(busy || !SoundContext)return;
    busy=true;
    try {
      if(!context)buildAudio();
      if(playing) {await context.suspend();playing=false;}
      else {await context.resume();gain.gain.setTargetAtTime(.14,context.currentTime,.15);playing=true;}
    } catch { playing=false; sound.title="此浏览器暂时无法播放环境音"; }
    finally {busy=false;soundLabel();}
  });
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden && context && playing) {playing=false;soundLabel();context.suspend().catch(()=>{});}
  });
})();
