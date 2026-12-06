"use strict";

// Low-resolution artwork for the homepage displayed by the workshop computer.
function drawDeskIcon(canvas) {
  const c=canvas.getContext("2d");
  if(!c)return;
  const ink="#122d30",shadow="#244448",mid="#82a398",light="#d4d5ad",edge="#b1bb9d",amber="#eda86c";
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  function shape(points,color){
    c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();
  }
  for(let y=10;y<91;y+=6)for(let x=8;x<137;x+=6)box(x,y,1,1,"#396365");
  shape([[8,71],[80,57],[137,76],[64,95]],shadow);
  shape([[24,62],[84,49],[113,59],[50,75]],light);
  shape([[24,62],[50,73],[50,81],[24,69]],mid);
  shape([[50,73],[113,59],[113,68],[50,81]],edge);
  shape([[60,73],[86,67],[86,69],[60,75]],ink);
  shape([[39,19],[93,8],[106,15],[49,28]],light);
  shape([[39,19],[49,26],[49,64],[39,56]],mid);
  shape([[49,26],[106,14],[106,51],[49,65]],edge);
  shape([[54,29],[101,19],[101,47],[54,58]],ink);
  shape([[57,31],[98,22],[98,44],[57,54]],"#325d5b");
  for(let i=0;i<4;i++)shape([[61,35+i*4],[89-i*4,29+i*4],[89-i*4,30+i*4],[61,36+i*4]],i===0?amber:"#9ec1a5");
  for(let i=0;i<5;i++)box(41,31+i*4,3,1,shadow);
  box(97,50,3,2,amber);
  shape([[47,82],[99,71],[113,77],[62,90]],light);
  shape([[62,90],[113,77],[113,80],[62,94]],mid);
  for(let row=0;row<3;row++)for(let k=0;k<9;k++)box(55+k*4+row*3,82-k+row*2,3,1,shadow);
  shape([[116,69],[123,67],[129,70],[129,74],[122,76],[116,73]],edge);
  box(122,69,1,2,shadow);
}

window.createResumeBrowser=function createResumeBrowser(config) {
  const page=document.querySelector("#browser-page"),locationBar=document.querySelector("#browser-location");
  const handle=new URL(config.github).pathname.split("/").filter(Boolean).pop();
  const domain=handle.toLowerCase()+".github.io";
  let dispose=null;
  function element(tag,cls,text){
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(text!=null)node.textContent=text;
    return node;
  }
  function anchor(label,url,cls){
    const a=element("a",cls,label);a.href=url;
    if(/^https?:/.test(url)){a.target="_blank";a.rel="noopener noreferrer";}
    return a;
  }
  function nav(current) {
    const bar=element("nav","cv-nav");bar.setAttribute("aria-label","个人网站");
    const home=anchor("个人简历","#resume"),work=anchor("作品目录","#resume/work");
    if(current==="home")home.setAttribute("aria-current","page");
    if(current==="work")work.setAttribute("aria-current","page");
    bar.append(home,work,anchor("GitHub ↗",config.github));return bar;
  }
  function publicList(details) {
    const list=element("ul","cv-files");
    for(const item of config.resume.works){
      const line=element("li"),body=element("div","cv-file-body");
      const link=anchor(item.name,"#resume/work/"+item.slug,"cv-file-title");
      const icon=element("span","file-glyph");icon.setAttribute("aria-hidden","true");
      body.append(link);
      if(details)body.append(element("p","",item.description));
      const end=details?anchor("源码 ↗",item.repository,"file-end"):element("span","file-end","↗");
      if(!details)end.setAttribute("aria-hidden","true");
      line.append(icon,body,end);list.append(line);
    }
    return list;
  }
  function sectionLabel(title){return element("h2","cv-section-title",title);}
  function render(path){
    dispose?.();dispose=null;page.replaceChildren();
    const [segment,slug]=path.split("/"),kind=segment||"home";
    const work=kind==="work"&&config.resume.works.find(item=>item.slug===slug);
    const titles={home:"个人简历",work:"作品目录",archive:"资料检索",cad:"三维设备"};
    const title=work?work.name:titles[kind]||titles.home;
    document.querySelector("#window-title").textContent=title+"  —  "+config.monogram.toUpperCase()+" Navigator";
    const published=work?new URL(work.url):null;
    locationBar.textContent=published?published.host+published.pathname:domain+"/#resume"+(path?"/"+path:"");
    page.classList.toggle("showing-website",Boolean(work));
    if(work){
      const standalone=anchor("在新标签页打开 ↗",work.url,"website-original");
      const frame=element("iframe","published-website");frame.title=work.name;
      frame.setAttribute("sandbox","allow-scripts");frame.referrerPolicy="no-referrer";frame.src=work.url;
      page.append(standalone,frame);return title;
    }
    const doc=element("article","cv-document");doc.append(nav(kind));
    if(kind==="home"){
      const header=element("header","cv-cover"),text=element("div","cv-cover-text");
      const user=anchor("@"+handle,config.github,"cv-handle");
      const name=element("h1","cv-name",config.name),stop=element("span","cv-stop",".");
      stop.setAttribute("aria-hidden","true");name.append(stop);
      text.append(user,name,element("p","cv-intro",config.intro));
      const art=element("canvas","desk-emblem");art.width=144;art.height=98;art.setAttribute("aria-hidden","true");drawDeskIcon(art);
      header.append(text,art);doc.append(header,sectionLabel("个人简介"),element("p","cv-about",config.about),sectionLabel("公开作品"),publicList(false));
    }else if(kind==="work"){
      doc.append(element("h1","cv-heading","作品目录"),sectionLabel("公开作品"),publicList(true),sectionLabel("工作台实验"));
      const list=element("ul","cv-lab-list");
      for(const project of config.resume.projects){
        const li=element("li");li.append(anchor(project.name,project.href),element("small","",project.type));list.append(li);
      }
      doc.append(list,anchor("场景与素材署名","assets/scene/credits.html","cv-handle"));
    }else{
      doc.append(element("h1","cv-heading",title));
      const host=element("div","browser-demo");doc.append(host);
      page.append(doc);
      dispose=kind==="cad"?window.WorkshopDemos.drawing(host,path.split("/")[1]):window.WorkshopDemos.sources(host,config);
    }
    if(!doc.isConnected)page.append(doc);
    page.scrollTop=0;
    return title;
  }
  return {render,clear(){dispose?.();dispose=null;page.replaceChildren();}};
};
