# 中国农业大学山海队 · CAU Mountain & Sea

中国农业大学工学院人形机器人足球队的中英双语主页。直接用浏览器打开 `index.html` 即可预览。图片、脚本、样式和字体都在本地，浏览主页无需安装依赖。GitHub Pages 使用 `main` 分支根目录发布，保留 `.nojekyll`。

## 更新内容

- `assets/js/content.js` 集中存放队伍简介、队名由来、四项研究方向、指导老师、三季荣誉、照片、报道和站外链接。双语字段使用 `text('中文', 'English')`。图片路径从 `index.html` 所在目录算起。
- `index.html` 包含导航、各版块、图标和弹窗。静态中文文字的英文版在 `data-en`，辅助标签在 `data-label`。
- `assets/js/main.js` 管理中英切换、首屏、年份切换、相册及弹窗。默认中文，浏览器允许时将语言选择存入 `caums-lang`。
- `assets/css/style.css` 控制排版、主视觉和响应式布局。

## 赛事荣誉

每个赛季对应 `honors` 中的一项。编辑 `entries` 更新战绩，编辑 `photos` 调整该年的照片和顺序。第一张会作为封面。可点缩略图切换，点大图放大，使用方向键、按钮或左右滑动浏览当年照片。

`record` 依次接收中文赛事名、英文赛事名、奖牌数组和可选的双语补充成绩。`medal` 第一项为名次，1、2、3 分别对应冠军、亚军、季军，后两项是可选的中英文组别。多个组别的成绩可并列展示。

```js
record('世界人形机器人运动会', 'World Humanoid Robot Games', [
  medal(1, '3V3', '3v3'),
  medal(3, '5V5', '5v5')
])
```

## 战队动态

在 `assets/js/content.js` 的 `news` 数组中按发布日期倒序维护报道。每个 `article` 依次填写日期、分类、来源、中英文标题、文章或节目地址。分类用 `events` 表示赛事报道，`features` 表示访谈与特写。新增媒体可在 `outlets` 中登记中英文名称。

页面默认显示当前分类的前 6 篇，点击下方按钮展开或收起。中英切换会保留所选分类和展开状态。报道由编辑整理标题，日期采用所链接页面的发布日期。英文版同样链接中文原文。部分报道使用校方转载或同一赛事的公开报道。站点不会在打开页面时向媒体网站请求内容。

## 首屏与素材

首张为三维渲染与实拍球场的合成图。原场地来自队伍提供的 `assets/img/shot.webp`，原片在赛事荣誉中保留。第二张为带球突破，第三张为入场照片。“关于山海”使用队员与校旗、院旗的合影。首屏三机由左至右为 Booster T2、T1、K1，三者和足球共用相机、光源与接收阴影的草地平面。动作、配色、材质和灯光为网页展示所设，不能用作比赛记录或机器人控制参数。未使用生成式 AI 图像。

- 三维几何使用加速进化发布的 [Booster Robotics 机器人模型](https://github.com/BoosterRobotics/booster_assets/tree/12a97516f57469078707afb587a5f84c1cb110d1/robots)，许可见 [BSD 3-Clause](tools/Booster-LICENSE.txt)。网页只加载压缩后的渲染图。
- 队徽和比赛照片来自队伍提供的原件，部分使用同一场景的高清版本。荣誉根据队伍给出的赛季清单整理。
- 2024 年青岛合影、奖杯证书与上海调试照，以及 2025 年两张领奖照，出自校方的[战队专题](https://news.cau.edu.cn/rwgs/7c31e919b5c54cb782ee8304309b82c0.htm)和[联赛报道](https://news.cau.edu.cn/zhxwnew/610bbe1e46064858b9e404fbc24b8936.htm)。
- 起脚照片与校旗合影见[中国农业大学官方澎湃号的运动会报道](https://m.thepaper.cn/newsDetail_forward_34004966)。队员与机器人合影根据场地和机型暂归入 2026 年。照片用于呈现赛场情况，不与具体奖项逐张对应。
- 点击首屏任一机器人可查看机型资料，弹窗采用公开产品版本的参数，参赛配置可能不同。产品图见 [T1](https://www.usrobotstore.com/cdn/shop/files/20241009-Stand.png?v=1753338693&width=1800)、[K1](https://www.booster.tech/zh/booster-k1)、[T2](https://www.booster.tech/zh/booster-t2)。
- 中文队名采用 Ma Shan Zheng 的三个字，英文标题用 Barlow Condensed。字体许可证在 `assets/fonts/`。

### 可选的主视觉重制步骤

只改网页内容时无需执行。重制需要 Blender 4.3.2、Node.js、sharp，以及上述版本模型的 `robots` 目录。命令中将 `/path/to/robots` 和 `/path/to/output` 替换为本地模型目录与已有的输出目录。

```sh
node tools/prepare-pitch.cjs
blender -b --factory-startup --python-exit-code 1 -P tools/render-lineup.py -- /path/to/robots /path/to/output 2250 112
node tools/finish-lineup.cjs /path/to/output/players.png
```

第一步从实拍原图的相邻区域取样，清理前景并处理景深，生成 `pitch.webp`。第二步在 Blender Cycles 中装配 URDF 和 STL 网格，输出带透明阴影的 PNG。第三步调整阴影透明度并输出 `players.webp`。调整相机或站位后，检查样式表中 `.unit-T2`、`.unit-T1`、`.unit-K1` 的点击范围是否仍然对应各机型。
