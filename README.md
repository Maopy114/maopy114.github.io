# Mao Pengyun 的个人工作室

首页是一间可以环顾的三维工作室。点击图纸、显示器玻璃或桌上的开发板，镜头会推近物件。项目面板中的选择会更新桌上图纸的设备标记、显示器上的原文或板载灯。页内也有可用键盘访问的项目索引。

## 本机预览

在仓库目录运行下列命令，在浏览器打开终端显示的地址。默认使用 [本机 4186 端口](http://127.0.0.1:4186/)。也可以在命令后指定空闲端口。

```sh
node preview.cjs
```

网站由静态文件组成，模型、字体和解码器都随仓库提供。通过 HTTP 打开时会加载 WebGL 2 场景。直接双击 `index.html` 或遇到图形上下文不可用时，页面使用同一房间的静帧，桌面标记和项目索引仍可打开演示。系统启用「减少动态效果」时，镜头直接切到物件。

## 修改内容

| 内容 | 文件 |
| --- | --- |
| 姓名、GitHub、介绍、项目标题、缩略图、终端问题与出处 | `site-content.js` |
| 三维物件入口和镜头构图 | `scripts/room-view.js` 中的 `targets` 和 `poseFor` |
| 桌面建模 | `scripts/models/terminal.js`（终端、键盘和鼠标）、`electronics.js`（开发板）、`drafting.js`（图纸和量具）、`task-lamp.js`（台灯）、`instruments.js`（示波器） |
| 屏幕画面、桌面和光照 | `scripts/models/displays.js`、`interior.js`、`lighting.js` |
| 图纸选设备、文档原文定位和模拟灯光控制 | `scripts/demos.js` |
| 项目面板、首页排版、窄屏样式 | `style.css` |
| 横屏、竖屏和手机的静态首页 | `assets/scene/` 下的 `desk.webp`、`desk-portrait.webp`、`desk-phone.webp`。对应的热点坐标保存在 `site-content.js` 的 `deskPoint`、`portraitPoint`、`phonePoint` |

三个项目是公开可试的小演示。工程部分使用流程示意，资料终端引用 GitHub Pages 官方文档，开发板在浏览器里模拟供电和亮度。

## 实现与素材来源

Felix Rieseberg 的个人网站使用 Three.js 加载模型，拾取场景里的实体，再移动透视相机与注视点。其上线脚本可以查看 `pick`、`flyTo` 和 `chooseTape` 的实现。[作者制作手记](https://felixrieseberg.com/made-by-mechanical-means/) · [原站运行脚本](https://felixrieseberg.com/assets/scene/bebd2a17/desktop.js?v=QAExWBsYt45Stl06)

本站的基础房间、四层烘焙光照和窗外雨夜来自 AnnoyingC 的独立开源项目 SceneCV（版本 `ed73f79`）。本地引用其 `baked.js` 和 `window-view.js`，将解码器改为站内文件。本站重新建模了工作站、键盘、示波器、弹簧台灯、开发板和图纸。塑料、金属、纸张和玻璃分别使用不同的表面材质。开发板面板里的两张灯光特写取自同一个模型的熄灭和全亮状态。[SceneCV 源码](https://github.com/AnnoyingC/scene-cv/tree/ed73f79295782f07006a07d47f9a36ee1d9f358b) · [完整素材署名及许可](assets/scene/credits.html)

桌板采用 Jenelle van Heerden 发布的胡桃木木皮颜色和粗糙度贴图。本站缩放并转换成 WebP。[Poly Haven 木皮素材与 CC0 许可](https://polyhaven.com/a/walnut_veneer)

三维场景使用 Three.js r169 和 Draco，直接打开文件时设备演示可使用 Three.js r159。许可证和字体授权保存在 `assets/vendor/` 和 `assets/fonts/`。
