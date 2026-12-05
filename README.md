# maopy114.github.io

我的个人主页。桌上的图纸、显示器和开发板各自打开一个可以操作的项目。

## 打开网站

在此目录运行以下命令，然后打开终端显示的本机地址。修改文件后，刷新浏览器即可查看变化。

```sh
node preview.cjs
```

也可以直接双击 `index.html`。这种打开方式使用照片视差，三个项目仍然可以操作。通过本地 HTTP 或 GitHub Pages 打开时，支持 WebGL 的浏览器会显示带景深的工作台。点首页右下的「3D 环视」可以绕着完整建模的工作台转一圈，点击三维物件也能打开项目。两种打开方式都支持这个模型视图。

## 自己调整

| 想改的内容 | 文件 |
| --- | --- |
| 姓名、简介、GitHub 地址、项目名、入口和说明文字 | `site-content.js` |
| 检索演示中的问题、答案、原文摘录和来源 | `site-content.js` 中的 `reference` |
| 工作台图片 | `assets/workbench.webp`。替换图片后用 `point` 调整标记位置，用 `area` 调整实物点击区域 |
| 字号、颜色、手机布局 | `style.css` |
| 三维设备、原文定位和开发板模拟的交互 | `scripts/demos.js` |
| 首页照片的景深、镜头和拖动幅度 | `scripts/room.js` |
| 可环绕的三维桌子、显示器、台灯、图纸和开发板 | `scripts/bench-model.js` |

`point` 依次填写横坐标和纵坐标。图片左上角为 `[0, 0]`，右下角为 `[1, 1]`。`area` 的顺序是左、上、右、下。项目 `id` 同时用于链接和对应的交互，可以改显示名称并保留已有链接。

## 内容与素材

- 工程演示的流程图和设备模型为本网站自绘的简化示意。三个可选设备均带部件选择。
- 资料终端的两个问题采用预设答案和原文定位。英文摘录来自 [GitHub 官方说明](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)。
- 开发板的灯光与输出百分比在浏览器中模拟。
- 工作台原图使用内置 ImageGen 生成，发布用图片保存在 `assets/workbench.webp`。Three.js r159 及其 MIT 许可在 `assets/vendor/`，Barlow Condensed 的本地字体和 SIL Open Font License 在 `assets/fonts/`。

<details>
<summary>重新制作工作台图像时可沿用的原始提示词</summary>

Original landscape environment artwork for a real interactive personal website of a Chinese engineer and creative coder. Wide cinematic 16:9, photoreal and art directed like a still from a hand-built architectural miniature shot on 35 mm film. Eye-level visitor looks slightly down at a lived-in varnished honey-oak engineering workbench at blue hour. Composition is deliberate for a website: upper LEFT 36 percent is atmospheric deep petrol-blue workshop wall, shadowy, low contrast and almost empty, for later live typography; all essential objects occupy the middle and right. A beautiful boxy warm ivory 1980s CRT monitor with *deep muted teal phosphor screen and a fine glowing mint CAD wireframe cylinder*, visibly thick beige monitor bezel, separate old keyboard, sits just right of center, center x64%, screen center y46%. Immediately in front, an unfurled off-white blueprint bearing fine blue mechanical drawings rests diagonally on the tabletop near x48%, y80%. Far right foreground, a small GREEN electronics prototype board with pins, a few neat patch wires and an amber multimeter sits on a dark teal cutting mat near x87%, y79%. A polished orange enamel articulated desk lamp at the upper right casts a warm pool of amber light; rain-struck workshop windows on the right rear reveal a few hazy dusk city lights. Tactility: oak grain, paper curls, rough plaster, aged cream plastic, metal calipers, small desk speaker, a couple of engineering books. Restrained detail, realistic perspective, legible silhouettes, rich midnight teal and walnut shadows, amber and warm cream highlights. Avoid cyberpunk/neon, purple, lens flare, legible text, typography, logos, overlays, borders, floating markers, people. Camera is not overhead, keep rich close framing on the desk and objects. This is one seamless immersive scene, fully original, elegant, quiet, believable, and inviting.

</details>

页面由静态 HTML、CSS 和 JavaScript 组成。仓库根目录可直接作为 GitHub Pages 的发布源。
