"use strict";

window.createStudioControls=function(){
  const api=window.Studio, {state,files,items,volumes}=api;
  const tray=document.querySelector("#station-tools"),pads=document.querySelector("#station-pads"),lcd=document.querySelector("#station-glass");
  let active="",timeText=null,ticker=0,lastSeconds=-1;
  function changeTimebase(){const values=[.2,.5,1];api.change({timebase:values[(values.indexOf(state.timebase)+1)%values.length]});}
  function button(parent,text,action,rect){
    const el=document.createElement("button");el.type="button";el.setAttribute("aria-label",text);
    if(rect){el.className="station-pad";el.dataset.pad=rect;el.title=text;}
    else el.textContent=text;
    el.addEventListener("click",()=>action(el));parent.append(el);return el;
  }
  function link(parent,text,href,rect){
    const el=document.createElement("a");el.href=href;el.setAttribute("aria-label",text);
    if(rect){el.className="station-pad";el.dataset.pad=rect;}else el.textContent=text+" ↗";
    parent.append(el);return el;
  }
  function output(text){const el=document.createElement("output");el.textContent=text;tray.append(el);return el;}
  function syncClock(){
    const secs=api.seconds();
    if(state.timerEnd&&secs===0){api.change({timerEnd:0,remaining:0});return;}
    if(timeText&&secs!==lastSeconds){
      timeText.textContent=Math.floor(secs/60)+":"+String(secs%60).padStart(2,"0");lastSeconds=secs;
    }
    if(active==="clock")api.clock(lcd);
  }
  function render(){
    const previous=document.activeElement,key=previous?.dataset?.pad||previous?.getAttribute("aria-label");
    const restore=tray.contains(previous)||pads.contains(previous);
    tray.replaceChildren();pads.replaceChildren();timeText=null;lastSeconds=-1;
    tray.hidden=!items[active]?.dir;pads.hidden=tray.hidden;
    lcd.hidden=!["clock","scope"].includes(active);
    if(tray.hidden)return;
    if(active==="scope"){
      api.wave(lcd);
      const duty=state.powered?state.brightness:0;
      output(duty+"% · "+api.averageVoltage(duty)+" V 平均");
      button(tray,"时基 "+state.timebase+" ms/格",changeTimebase);
      button(pads,"切换示波器时基",changeTimebase,"timebase");
      button(pads,"切换垂直量程",()=>{const v=[.5,1,2];api.change({volts:v[(v.indexOf(state.volts)+1)%v.length]});},"volts");
      button(pads,"移动波形基线",()=>api.change({offset:state.offset===1?-1:state.offset+1}),"offset");
      button(pads,"切换触发边沿",()=>api.change({falling:!state.falling}),"trigger");
      link(tray,"调开发板","#project/board");
    }else if(active==="cabinet"){
      files.forEach((file,i)=>{
        const btn=button(pads,"抽屉 · "+file.name,()=>api.change({drawer:state.drawer===i?-1:i}),"drawer"+i);
        btn.setAttribute("aria-expanded",String(state.drawer===i));if(state.drawer===i)btn.style.zIndex="1";
      });
      if(state.drawer<0)output("选一个抽屉");
      else{link(tray,"取出"+files[state.drawer].name,files[state.drawer].href);button(tray,"合上抽屉",()=>api.change({drawer:-1}));}
    }else if(active==="shelf"){
      volumes.forEach(({id,work})=>link(pads,"翻阅《"+work.name+"》",items[id].href,id));
      link(pads,"查阅网页资料","#resume/archive","reference");link(pads,"翻阅工程图集","#project/drawing","prints");
      link(tray,"全部作品","#resume/work");
    }else if(active==="model"){
      const toggle=()=>api.change({roof:!state.roof}),label=state.roof?"装回屋顶":"提起屋顶";
      button(tray,label,toggle).setAttribute("aria-pressed",String(state.roof));button(pads,label,toggle,"roof");
      link(tray,"对照剖面图","#project/plan");
    }else if(active==="plan"){
      link(tray,"看实体模型","#project/model");
    }else if(active==="clock"){
      const label=state.timerEnd?"暂停":state.remaining===1500?"开始 25 分钟":state.remaining===0?"重新开始":"继续计时";
      timeText=output("");syncClock();button(tray,label,api.timer);button(pads,label,api.timer,"start");
      if(state.timerEnd||state.remaining!==1500)button(tray,"复位",()=>api.change({timerEnd:0,remaining:1500}));
    }else if(active==="window"){
      button(tray,state.record?"关雨声":"听雨声",()=>document.querySelector("#sound-toggle").click()).setAttribute("aria-pressed",String(state.record));
    }
    if(restore){const next=[...tray.children,...pads.children].find(n=>(n.dataset.pad||n.getAttribute("aria-label"))===key);(next||tray.querySelector("button,a"))?.focus({preventScroll:true});}
    document.dispatchEvent(new Event("studio-pad-layout"));
  }
  document.addEventListener("studio-change",e=>{if(e.detail.lamp===undefined && e.detail.roomLight===undefined)render();});
  return {show(id){active=id;clearInterval(ticker);ticker=0;render();if(id==="clock")ticker=setInterval(syncClock,500);}};
};
