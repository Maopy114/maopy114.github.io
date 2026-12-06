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
      deskPoint: [0.283,0.77719], portraitPoint: [0.19849,0.65249], phonePoint: [0.19808,0.6011]
    },
    {
      thumbnail: "assets/scene/thumb-sources.webp",
      id: "sources", object: "联想拯救者 Y7000P", name: "个人简历",
      category: "关于我", english: "PERSONAL WEBSITE",
      summary: "打开电脑里的个人网站，看看我做过的作品。",
      detail: "在电脑里浏览个人简历、作品和公开主页。",
      deskPoint: [0.52209,0.547], portraitPoint: [0.5306,0.51539], phonePoint: [0.53069,0.51018],
      posterShape: {
        desk: [[0.42628,0.46409],[0.6038,0.44163],[0.61192,0.62925],[0.66532,0.71108],[0.664,0.72294],[0.46935,0.76592],[0.46822,0.75385],[0.43439,0.66612],[0.43591,0.66216]],
        portrait: [[0.39765,0.46483],[0.64409,0.45196],[0.65535,0.56559],[0.7296,0.61359],[0.72777,0.6208],[0.45742,0.64597],[0.45585,0.63862],[0.40891,0.5873],[0.41102,0.58482]],
        phone: [[0.39751,0.47667],[0.64428,0.46814],[0.65555,0.5435],[0.7299,0.57533],[0.72806,0.58012],[0.45736,0.59681],[0.45579,0.59193],[0.40879,0.5579],[0.41091,0.55625]]
      }
    },
    {
      thumbnail: "assets/scene/thumb-board.webp",
      id: "board", object: "开发板", name: "点亮工作台上的灯",
      category: "硬件实验", english: "ELECTRONICS BENCH",
      summary: "拨动电源、推拉调光器，看桌上的 LED 怎样响应。",
      detail: "给模拟开发板送电，调一调亮度，看看板载灯怎样响应。",
      deskPoint: [0.78359,0.68599], portraitPoint: [0.8937,0.59889], phonePoint: [0.89427,0.56559]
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
