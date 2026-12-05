// 修改这里即可更新首页介绍、项目名称、工作台热点和资料示例。
window.WORKSHOP = {
  name: "Mao Pengyun",
  monogram: "mp",
  github: "https://github.com/Maopy114",
  intro: "我做工程可视化、资料检索，也玩一点硬件。",
  about: "我喜欢把抽象的东西做成能动手试的小工具。一张图纸、资料里的一句话、板子上的一盏灯，都可以是一个项目的起点。",
  projects: [
    {
      thumbnail: "assets/scene/thumb-drawing.webp",
      id: "drawing", object: "工程图纸", name: "从图纸找到设备",
      category: "工程可视化", english: "DRAWING TABLE",
      summary: "点选流程图上的设备位号，在三维示意里查看它的部件。",
      detail: "在图上选一台设备，再转动模型，看看它们怎样连在一起。",
      deskPoint: [.2992,.8309], portraitPoint: [.2992,.6422]
    },
    {
      thumbnail: "assets/scene/thumb-sources.webp",
      id: "sources", object: "资料终端", name: "从回答找到原文",
      category: "资料检索", english: "REFERENCE TERMINAL",
      summary: "沿着一个问题，回到公开文档中支持答案的那一行。",
      detail: "挑一个关于 GitHub Pages 的问题，再沿着答案查回官方文档。",
      deskPoint: [.5165,.5206], portraitPoint: [.5165,.5088]
    },
    {
      thumbnail: "assets/scene/thumb-board.webp",
      id: "board", object: "开发板", name: "点亮工作台上的灯",
      category: "硬件实验", english: "ELECTRONICS BENCH",
      summary: "在浏览器里切换开关、调整亮度，观察模拟板载灯的变化。",
      detail: "给模拟开发板送电，调一调亮度，看看板载灯怎样响应。",
      deskPoint: [.7180,.7928], portraitPoint: [.7180,.6258]
    }
  ],
  reference: {
    source: "GitHub Docs",
    title: "What is GitHub Pages?",
    url: "https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages",
    entries: [
      {
        question: "哪些文件可以用来发布网页？",
        answer: "GitHub Pages 可以从 GitHub 仓库中读取 HTML、CSS 和 JavaScript 文件来发布网站。",
        section: "About GitHub Pages",
        fragment: "about-github-pages",
        excerpt: "HTML, CSS, and JavaScript files straight from a repository on GitHub"
      },
      {
        question: "个人主页的默认地址是什么？",
        answer: "个人主页的默认域名是账户名加上 .github.io。以这个主页为例，就是 maopy114.github.io。",
        section: "Types of GitHub Pages sites · Default site location",
        fragment: "types-of-github-pages-sites",
        excerpt: "http(s)://<owner>.github.io"
      }
    ]
  }
};
