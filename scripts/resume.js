"use strict";

// Pixel-art thumbnail in the personal website's masthead.
function drawDeskIcon(canvas) {
  const c=canvas.getContext("2d");
  if(!c)return;
  function polygon(points,fill){
    c.beginPath();c.moveTo(...points[0]);for(const point of points.slice(1))c.lineTo(...point);
    c.closePath();c.fillStyle=fill;c.fill();
  }
  polygon([[7,69],[92,56],[139,73],[69,93]],"#163336");
  polygon([[20,28],[91,13],[99,58],[29,72]],"#97aba9");
  polygon([[23,29],[89,16],[96,55],[31,68]],"#202b3c");
  polygon([[26,31],[87,19],[93,52],[33,64]],"#315453");
  polygon([[27,32],[86,20],[86,24],[28,36]],"#b8c5ac");
  for(let i=0;i<3;i++)polygon([[33+i,42+i*5],[68+i,35+i*5],[69+i,37+i*5],[34+i,44+i*5]],i?"#719589":"#d6ddbf");
  polygon([[29,72],[99,58],[125,69],[54,87]],"#859293");
  polygon([[54,87],[125,69],[125,72],[54,90],[29,75],[29,72]],"#434f54");
  for(let row=0;row<5;row++){
    for(let i=0;i<14;i++){
      const x=36+i*4.4+row*2.5,y=70-i*.89+row*1.14;
      polygon([[x,y],[x+3.6,y-.72],[x+4.9,y-.13],[x+1.25,y+.62]],"#344147");
    }
  }
  polygon([[61,78],[80,74],[88,77],[68,82]],"#69797d");
}

window.createResumeBrowser=function createResumeBrowser(config, host=document.querySelector("#crt-browser")) {
  const page=host.querySelector(".browser-page"),locationBar=host.querySelector(".browser-location");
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
    host.querySelector("#window-title").textContent=title+"  —  "+config.monogram.toUpperCase()+" Navigator";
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
