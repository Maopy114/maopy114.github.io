"use strict";

(() => {
  const config=window.WORKSHOP,items={};
  function add(id,label,point,options={}){items[id]={id,label,point,...options};}
  add("drawing","点选工程图上的设备",[-.406,.768,-1.323],{href:"#project/drawing"});
  add("sources","打开个人简历",[.062,.903,-1.545],{href:"#resume"});
  add("board","调节开发板亮度",[.491,.777,-1.3],{href:"#project/board"});
  function station(id,label,title,point,dir,size){
    add(id,label,point,{href:"#project/"+id,title,dir,size});
  }
  station("scope","测量开发板的 PWM 波形","示波器",[1.066,.869,-1.453],[-.38,.06,.925],[.49,.325]);
  station("cabinet","从图纸柜取件","图纸柜",[-.83,.40,.475],[0,.53,-1],[1.20,.79]);
  station("model","拆看采光屋顶的结构","采光屋顶模型",[-.85,.889,.714],[.36,.58,-.85],[.51,.33]);
  station("plan","读采光屋顶的平面与剖面","采光屋顶图纸",[-.82,1.53,.946],[0,0,-1],[1.18,.80]);
  station("shelf","从书架选一本作品集","作品书架",[-1.25,1.43,-.61],[1,.01,.04],[.98,.88]);
  station("clock","查看时间或开始专注计时","桌面计时器",[-.76,.860,-1.71],[.13,.16,1],[.26,.169]);
  station("window","在窗前看城市雨景","窗前",[.06,1.71,-2.10],[0,0,1],[1.84,1.27]);
  add("lamp","开关工作灯",[-.66,1.26,-1.59]);
  add("roomLight","开关室内照明",[1.18,1.61,.50]);
  add("record","播放或暂停雨声唱片",[1.255,.78,-1.0]);
  add("door","从门口看全屋",[.73,1.10,.945]);
  add("seat","坐回工作桌",[-.72,.475,-.93]);
  add("rug","站到房间中央",[.13,.016,-.30]);
  add("archive","查资料里的原文",[-1.24,.95,-.65],{href:"#resume/archive"});
  const volumes=config.resume.works.slice(0,4).map((work,i)=>{
    const id="book-"+work.slug,point=[-1.218,1.341-Math.floor(i/2)*.345,i%2?-.819:-.409];
    add(id,"翻阅《"+work.name+"》",point,{href:"#resume/work/"+work.slug});
    return {id,work,point};
  });
  const files=[
    {name:"流程图",code:"P&ID",href:"#project/drawing"},
    {name:"设备装配",code:"ASM",href:"#resume/cad/SM-101"},
    {name:"采光屋顶",code:"A–A",href:"#project/plan"},
    {name:"调光测量",code:"PWM",href:"#project/scope"},
    {name:"网页资料",code:"REF",href:"#resume/archive"}
  ];
  const initial={powered:false,brightness:70,timebase:.5,volts:1,offset:0,falling:false,lamp:true,roomLight:true,record:false,roof:false,drawer:-1,
    timerEnd:0,remaining:25*60};
  const state={...initial};
  function change(patch){
    if(Object.keys(patch).every(key=>state[key]===patch[key]))return;
    Object.assign(state,patch);document.dispatchEvent(new CustomEvent("studio-change",{detail:patch}));
  }
  function seconds(){return state.timerEnd?Math.max(0,Math.ceil((state.timerEnd-Date.now())/1000)):state.remaining;}
  let alarm=0;
  function finishTimer(){if(state.timerEnd&&Date.now()>=state.timerEnd)change({timerEnd:0,remaining:0});}
  document.addEventListener("studio-change",e=>{if(!("timerEnd" in e.detail))return;clearTimeout(alarm);if(state.timerEnd)alarm=setTimeout(finishTimer,Math.max(0,state.timerEnd-Date.now())+20);});
  document.addEventListener("visibilitychange",finishTimer);
  function timer(){const n=seconds();change(state.timerEnd?{timerEnd:0,remaining:n}:{timerEnd:Date.now()+(n||1500)*1000,remaining:n||1500});}
  function averageVoltage(percent){return (Math.round(percent*330/100)/100).toFixed(2);}
  function wave(canvas,s=state){
    const c=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
    c.save();c.scale(w/640,h/400);
    c.fillStyle="#071f21";c.fillRect(0,0,640,400);
    c.font='bold 19px Consolas,monospace';c.fillStyle="#bfdbc2";
    c.fillText("CH1   /   LED PWM",28,34);c.textAlign="right";c.fillText(s.timebase+" ms/div   "+s.volts+" V/div",613,34);c.textAlign="left";
    const x0=37,x1=604,y0=295-s.offset*52,y1=y0-3.3/s.volts*52,division=(x1-x0)/10;
    c.strokeStyle="#31574c";c.lineWidth=1;c.beginPath();
    for(let i=0;i<=10;i++){const x=x0+i*division;c.moveTo(x,61);c.lineTo(x,321);}
    for(let y=61;y<=321;y+=26){c.moveTo(x0,y);c.lineTo(x1,y);}c.stroke();
    const duty=s.powered?s.brightness/100:0, period=division/s.timebase;
    c.strokeStyle="#a8f0ae";c.shadowColor="#75bf82";c.shadowBlur=6;c.lineWidth=3.5;c.beginPath();
    c.save();c.beginPath();c.rect(x0,60,x1-x0,262);c.clip();c.beginPath();
    const triggerStart=s.falling?x0-period*duty:x0;
    c.moveTo(triggerStart,duty>0?y1:y0);
    if(duty===0||duty===1)c.lineTo(x1,duty?y1:y0);
    else for(let x=triggerStart;x<x1;x+=period){
      const fall=x+period*duty,end=x+period;c.lineTo(Math.min(fall,x1),y1);
      if(fall<x1){c.lineTo(fall,y0);c.lineTo(Math.min(end,x1),y0);}
      if(end<x1)c.lineTo(end,y1);
    }
    c.stroke();c.restore();c.shadowBlur=0;c.font='bold 25px Consolas,monospace';c.fillStyle="#f0d69a";
    c.fillText(Math.round(duty*100)+"% DUTY",29,368);c.textAlign="center";c.font="17px Consolas,monospace";c.fillText(s.falling?"TRIG  ↘":"TRIG  ↗",320,367);c.font="bold 25px Consolas,monospace";c.textAlign="right";
    c.fillText(averageVoltage(Math.round(duty*100))+" V AVG",612,368);c.restore();
  }
  function clock(canvas,standby=false){
    const c=canvas.getContext("2d"),w=canvas.width,h=canvas.height,now=new Date(),n=seconds();
    const pad=v=>String(v).padStart(2,"0"),local=pad(now.getHours())+":"+pad(now.getMinutes());
    const timerOn=Boolean(state.timerEnd)||n!==1500;
    c.save();c.scale(w/480,h/236);c.fillStyle="#1c302c";c.fillRect(0,0,480,236);
    c.fillStyle="#a3c0a7";c.font='bold 25px Consolas,monospace';
    c.fillText(standby?"STUDIO TIMER":now.getFullYear()+" / "+pad(now.getMonth()+1)+" / "+pad(now.getDate()),24,43);
    c.textAlign="right";c.fillText(standby||timerOn?"FOCUS":"LOCAL",456,43);
    c.textAlign="center";c.fillStyle=timerOn?"#f0cf91":"#dae2ba";c.font='bold 118px Consolas,monospace';
    c.fillText(standby?"25:00":timerOn?pad(Math.floor(n/60))+":"+pad(n%60):local,240,171);
    c.fillStyle="#aac1aa";c.font='20px "Microsoft YaHei",sans-serif';
    c.fillText(standby?"专注计时":timerOn?(state.timerEnd?"专注中":n===0?"已结束":"已暂停"):"本地时间",240,213);c.restore();
  }
  window.Studio={items,volumes,files,state,change,seconds,timer,averageVoltage,wave,clock};
})();
