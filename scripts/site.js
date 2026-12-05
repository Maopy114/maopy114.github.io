"use strict";

(() => {
  const config = window.WORKSHOP;
  const dialog = document.querySelector("#project-dialog");
  const host = document.querySelector("#demo-host");
  const icons = {drawing:"target", sources:"book", board:"chip"};
  const iconMarkup = name => '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  let activeId = "", lastTrigger = null, cleanup = null;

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
    row.href = "#project/" + project.id;
    row.dataset.projectLink = project.id;
    const thumb = document.createElement("span");
    thumb.className = "row-thumb thumb-" + project.id;
    thumb.style.backgroundImage = "url(" + JSON.stringify(config.roomImage) + ")";
    const [cropX, cropY] = project.point;
    thumb.style.backgroundPosition = ((cropX * 5.7 - .5) / 4.7 * 100) + "% " + ((cropY * 4.2 - .5) / 3.2 * 100) + "%";
    const heading = document.createElement("div");
    const category = document.createElement("span"), title = document.createElement("h3");
    category.className = "row-category"; category.textContent = project.category; title.textContent = project.name;
    heading.append(category,title);
    const summary = document.createElement("span");
    summary.className = "row-summary"; summary.textContent = project.summary;
    const open = document.createElement("span");
    open.className="open-label"; open.innerHTML='<span>打开演示</span>'+iconMarkup("plus");
    row.append(thumb, heading, summary, open);
    list.append(row);
  }
  if (config.projects.length) {
    const action=document.querySelector(".hero-action"), initial=config.projects[0];
    action.href="#project/"+initial.id;
    action.dataset.projectLink=initial.id;
    action.innerHTML=iconMarkup(icons[initial.id]||"target");
    action.append("打开"+initial.object);
  }

  function releaseDemo() {
    if (typeof cleanup === "function") cleanup();
    cleanup = null;
    host.replaceChildren();
    activeId = "";
  }
  function syncRoute() {
    const id = location.hash.startsWith("#project/") ? location.hash.slice(9) : "";
    const item = config.projects.find(project => project.id === id);
    if (!item) {
      if (dialog.open) {
        dialog.close(); document.body.classList.remove("modal-open");
        releaseDemo();
        if (lastTrigger && lastTrigger.isConnected) lastTrigger.focus({preventScroll:true});
      }
      return;
    }
    if (dialog.open && item.id === activeId) return;
    releaseDemo();
    document.querySelector("#dialog-object").textContent = item.object;
    document.querySelector("#dialog-category").textContent = item.english;
    document.querySelector("#dialog-icon use").setAttribute("href","#i-"+(icons[id]||"book"));
    document.querySelector("#dialog-title").textContent = item.name;
    document.querySelector("#dialog-intro").textContent = item.detail;
    if (!dialog.open) dialog.showModal();
    document.body.classList.add("modal-open");
    activeId = item.id;
    const demo = window.WorkshopDemos[id];
    if (typeof demo === "function") cleanup = demo(host,config);
    else host.textContent = item.summary;
    dialog.scrollTop = 0;
    document.querySelector("#close-dialog").focus({preventScroll:true});
  }
  function openProject(id, trigger) {
    if (!config.projects.some(project=>project.id===id)) return;
    lastTrigger = trigger || document.activeElement;
    if (location.hash !== "#project/"+id) history.pushState({workshopProject:id}, "", "#project/"+id);
    syncRoute();
  }
  function closeProject() {
    if (!dialog.open) return;
    if (history.state && history.state.workshopProject) history.back();
    else {
      history.replaceState(null,"","#projects");
      syncRoute();
      document.querySelector("#projects").scrollIntoView({block:"start",behavior:"instant"});
      document.querySelector("#projects").focus({preventScroll:true});
    }
  }
  document.addEventListener("click", event => {
    const link = event.target.closest("a[data-project-link]");
    if (!link || event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); openProject(link.dataset.projectLink, link);
  });
  document.querySelector("#close-dialog").addEventListener("click", closeProject);
  dialog.addEventListener("cancel", event => {event.preventDefault();closeProject();});
  dialog.addEventListener("click", event => {
    if (event.target!==dialog) return;
    const box=dialog.getBoundingClientRect();
    if(event.clientX<box.left || event.clientX>box.right || event.clientY<box.top || event.clientY>box.bottom) closeProject();
  });
  window.addEventListener("popstate", syncRoute);
  window.addEventListener("hashchange", syncRoute);
  window.createWorkshopRoom(config,openProject);
  window.enableBenchTour(config,openProject);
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
