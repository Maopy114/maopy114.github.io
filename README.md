# Mao Pengyun 的个人工作室

首页是一间可以 360° 环顾的三维工作室。拖动环顾，滚轮或双指缩放。右下角「全屋」切到可旋转的房间剖视模型，回正按钮或 Home 键回到桌前。用 `?view=room#workbench` 可以直接打开全屋模型。点桌上的联想拯救者 Y7000P 进入个人简历，浏览器窗口贴合笔记本的 16:10 屏幕，可以翻阅作品目录和打开作品原站。点开发板可直接按电源和拖动调光推子。点工程图纸上的位号会圈出设备，并可去电脑里查看对应的三维模型。Esc 或左上角的「工作台」返回全景，Tab 可聚焦物件。

## 本机预览

在仓库目录运行下列命令，在浏览器打开终端显示的地址。默认使用 [本机 4186 端口](http://127.0.0.1:4186/)。也可以在命令后指定空闲端口。

```sh
node preview.cjs
```

网站由静态文件组成，模型、字体和解码器都随仓库提供。通过 HTTP 打开时会加载 WebGL 2 场景。直接双击 `index.html` 或遇到图形上下文不可用时，页面使用同一房间渲染的六面全景和 16 个剖视角度。拖动可环顾，桌上的物件、开关和简历浏览器仍可操作。系统启用「减少动态效果」时，镜头直接切到物件。

## 修改内容

| 内容 | 文件 |
| --- | --- |
| 姓名、GitHub、介绍、简历作品及网址（`resume.works`）、工作台入口和资料示例 | `site-content.js` |
| 三维物件入口和镜头构图 | `scripts/room-view.js` 中的 `targets`、`scripts/room-camera.js` |
| 桌面建模 | `scripts/models/terminal.js`（Y7000P 的机身、键盘、转轴和 LCD）、`electronics.js`（开发板）、`drafting.js`（图纸和量具）、`task-lamp.js`（台灯）、`instruments.js`（示波器） |
| 房间入口、图纸柜、建筑模型、工作凳和剖视墙体 | `scripts/models/studio.js`、`scripts/models/cutaway.js` |
| 屏幕画面、桌面和光照 | `scripts/models/displays.js`、`interior.js`、`lighting.js` |
| 电脑浏览器、页面历史和物件控制 | `scripts/resume.js`、`scripts/site.js` |
| 图纸三维示意和文档原文定位 | `scripts/demos.js` |
| 首页排版、物件控件位置、笔记本屏幕内的网页样式 | `style.css`、`assets/workstation.css`、`scripts/room.js` |
| 横屏、竖屏和手机的静态首页 | `assets/scene/` 下的 `desk.webp`、`desk-portrait.webp`、`desk-phone.webp`。对应的热点坐标保存在 `site-content.js` 的 `deskPoint`、`portraitPoint`、`phonePoint` |

电脑简历和作品目录可分别通过 `#resume` 和 `#resume/work` 直达。旧地址 `#project/sources` 会打开简历。公开作品按需在模拟浏览器内加载原站，也提供独立打开的链接。

工作台实验均可在浏览器中操作。工程部分使用流程示意，资料终端引用 GitHub Pages 官方文档，开发板在浏览器里模拟供电和亮度。

## 实现与素材来源

Felix Rieseberg 的个人网站使用 Three.js 加载模型，拾取场景里的实体，再移动透视相机与注视点。其上线脚本可以查看 `pick`、`flyTo` 和 `chooseTape` 的实现。[作者制作手记](https://felixrieseberg.com/made-by-mechanical-means/) · [原站运行脚本](https://felixrieseberg.com/assets/scene/bebd2a17/desktop.js?v=QAExWBsYt45Stl06)

本站的基础房间、四层烘焙光照和窗外雨夜来自 AnnoyingC 的独立开源项目 SceneCV（版本 `ed73f79`）。本地引用其 `baked.js` 和 `window-view.js`，将解码器改为站内文件。本站重新建模了笔记本电脑、示波器、弹簧台灯、开发板和图纸。塑料、金属、纸张和玻璃分别使用不同的表面材质。静态模式使用同一镜头拍摄的开发板和图纸，以及各档推子位置的局部渲染。[SceneCV 源码](https://github.com/AnnoyingC/scene-cv/tree/ed73f79295782f07006a07d47f9a36ee1d9f358b) · [完整素材署名及许可](assets/scene/credits.html)

笔记本外观参考 2024 款月蚀灰 Y7000P（83DG）。机身、键位和标记由代码绘制。笔记本屏幕从个人简历首页实时生成贴图。点电脑后可以在同一版式的浏览器内操作。[联想商城产品图](https://item.lenovo.com.cn/product/1034854.html) · [联想机身尺寸与接口图](https://psref.lenovo.com/syspool/Sys/PDF/Legion/Legion_5_16IRX9/Legion_5_16IRX9_Spec.pdf)

桌板采用 Jenelle van Heerden 发布的胡桃木木皮颜色和粗糙度贴图。本站缩放并转换成 WebP。[Poly Haven 木皮素材与 CC0 许可](https://polyhaven.com/a/walnut_veneer)

三维场景使用 Three.js r169 和 Draco，直接打开文件时设备演示可使用 Three.js r159。许可证和字体授权保存在 `assets/vendor/` 和 `assets/fonts/`。
