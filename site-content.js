// 修改这里即可更新首页介绍、项目名称、工作台上的物件、个人简历和资料示例。
window.WORKSHOP = {
  name: "Mao Pengyun",
  monogram: "mp",
  github: "https://github.com/Maopy114",
  intro: "我做工程可视化、资料检索，也玩一点硬件。",
  about: "我喜欢把抽象的东西做成能动手试的小工具。一张图纸、资料里的一句话、板子上的一盏灯，都可以是一个项目的起点。",
  resume: {
    works: [
      {name:"从 RNN 到 Transformer", slug:"NJU-nlp", description:"把循环神经网络、注意力与 Transformer 放进一张可交互的学习页。", url:"https://maopy114.github.io/NJU-nlp/", repository:"https://github.com/Maopy114/NJU-nlp"},
      {name:"机器人位姿与坐标变换", slug:"my-robotics-dashboard", description:"用交互图形查看机器人位姿、坐标映射和旋转矩阵。", url:"https://maopy114.github.io/my-robotics-dashboard/", repository:"https://github.com/Maopy114/my-robotics-dashboard"}
    ],
    projects: [
      {name:"从图纸找到设备", type:"工程可视化", href:"#project/drawing"},
      {name:"从回答找到原文", type:"资料检索", href:"#resume/archive"},
      {name:"点亮工作台上的灯", type:"硬件实验", href:"#project/board"}
    ]
  },
  projects: [
    {
      thumbnail: "assets/scene/thumb-drawing.webp",
      id: "drawing", object: "工程图纸", name: "从图纸找到设备",
      category: "工程可视化", english: "DRAWING TABLE",
      summary: "点选流程图上的设备位号，在三维示意里查看它的部件。",
      detail: "在图上选一台设备，再转动模型，看看它们怎样连在一起。",
      deskPoint: [.3322,.8187], portraitPoint: [.2432,.6846], phonePoint: [.2431,.6206]
    },
    {
      thumbnail: "assets/scene/thumb-sources.webp",
      id: "sources", object: "个人电脑", name: "个人简历",
      category: "关于我", english: "PERSONAL WEBSITE",
      summary: "打开电脑里的个人网站，看看我做过的作品。",
      detail: "在电脑里浏览个人简历、作品和公开主页。",
      deskPoint: [.5370,.4858], portraitPoint: [.5566,.4679], phonePoint: [.5566,.4790]
    },
    {
      thumbnail: "assets/scene/thumb-board.webp",
      id: "board", object: "开发板", name: "点亮工作台上的灯",
      category: "硬件实验", english: "ELECTRONICS BENCH",
      summary: "拨动电源、推拉调光器，看桌上的 LED 怎样响应。",
      detail: "给模拟开发板送电，调一调亮度，看看板载灯怎样响应。",
      deskPoint: [.7355,.7624], portraitPoint: [.8603,.6498], phonePoint: [.8604,.5978]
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
