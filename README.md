# about — crazybber / Edward 的个人主页

纯静态站点，无构建步骤、无 Node 依赖、无外部 CDN 依赖。线上地址：<https://arch.run>。

## 本地预览

```bash
python3 -m http.server 8080
# 打开 http://localhost:8080
```

任何静态 HTTP 服务都可以，仓库根目录就是站点根目录。

## 目录结构

```
index.html        六页 Slide 个人名片：身份、精选证据、思考方式、愿景与开源
agent.md          面向 Agent 的公开上下文、阅读顺序与引用边界
llms.txt          简短公开索引与三篇人工精选
.well-known/ai-context.json  结构化站点上下文与精选数据
repos.html        旧开源项目列表页，设计稿未覆盖，保持原样
css/webslides.css WebSlides 样式（沿用原 nodePPT 构建产物）
css/custom.css    当前设计稿的颜色、布局、组件与响应式样式
js/webslides.js   WebSlides 引擎（键盘、滚轮、全屏、总览等）
js/main.js        页面初始化与首页卡片的 200ms 淡出跳转
js/wish-flow.js   第五页方案 B 粒子时间流，支持离屏暂停和减少动画降级
js/dream-space.js 第四页深空呼吸、三层星空、轻微视差与偶发流星
js/about-network.js 第二页神经网络数据流、光脉冲与扫描光
js/index.js       主页入口（原构建产物的 webpack runtime）
js/repos.js       repos 页入口
fonts/            本地 JetBrains Mono 字体与 OFL 许可证
img/              头像、插图、cosmos 背景等本地图片
CNAME             GitHub Pages 自定义域名
.nojekyll         跳过 Jekyll 处理
```

## Kimi Design

设计源：`.kimi-design/1a273900-b512-8a1c-8000-0ee128887f9d_arch-run-redesign.kui/index.kui`。
画框：`screen.home`、`screen.about`、`screen.skills`、`screen.dream`、`screen.wish`、`screen.oss`。
设计文件是只读输入；修改页面代码时不要直接改写 KUI。同步新版设计：`kimix design sync`。

## 公开内容与 Agent Context

根域是六页 Slide 个人名片；完整文章、持续修订和阅读路径以 <https://notes.arch.run/> 为准。首页三篇精选采用人工策划，不自动生成最新文章列表。

精选变化时同步更新 `index.html`、`agent.md`、`llms.txt` 和 `.well-known/ai-context.json`，并复核公开边界、真实链接与 `last_reviewed` 日期。这些路径是本项目约定，不代表强制行业标准。

## 部署

GitHub Pages 选择 **Deploy from a branch**，分支 `master`、目录 `/ (root)` 即可。
推送后直接发布，不需要 Node、构建命令或部署 token。

`gh-pages` 分支是 2020 年 nodePPT 构建的旧产物，切换 Pages 源之后可以删除。

## 幻灯片操作

- 翻页：`↑ / ↓ / ← / →`、`Space`、`Home`、`End`
- 全屏：`F`
- 总览：`- / +`
- 网格背景：`Enter`
- 打印模式：URL 加 `?print-pdf`

## 性能回归检查

用本地预览服务打开站点，在浏览器开发者工具中禁用缓存后检查：

- 从首页冷启动，确认没有请求 Wish 插图和 Dream 星云素材。WebSlides 会克隆整套幻灯片，关闭的总览应保持 `display: none`，避免副本在屏幕外播放动画。
- 分别直达 `#slide=2`、`#slide=4`、`#slide=5`，确认只有当前页的 Canvas 在绘制；切回首页或开启系统「减少动态效果」后应停止绘制。Dream 的星云粒子和行星环按组模糊，比较绘制开销时需保持视口及设备像素比一致。
- 进入 Dream 后，约 0.7 秒后显示 `$`，0.9 秒后敲出 `I`，之后每 100 毫秒敲一个字符。首句独占一行，空一行后从 `Long after` 接着打，开启「减少动态效果」时直接显示全文。`js/dream-space.js` 根据文案生成逐字动画，在 Safari 和其他浏览器中检查显示效果。
- 从首页打开总览，确认 Dream 缩略图显示星空。打开 `?print-pdf` 后立即进入浏览器打印预览，Dream 正文应完整显示，不必等待打字结束。
- 在总览和打印模式中确认头像与 Wish 插图均可见。打印模式会主动加载原始幻灯片中的延迟图片，不依赖滚动。单独阻止 `img/davinci.webp` 请求后，Wish 应自动改用 PNG；两种格式都应保留完整的人物轮廓，轮廓外透明。

## 致谢与许可

- [WebSlides](https://github.com/webslides/WebSlides)（MIT）：幻灯片样式与交互引擎。
- 原始版本由 [nodePPT](https://github.com/ksky521/nodeppt) 2.2.2 和 [markdown2ppt](https://github.com/iot-arch/markdown2ppt) 模板生成；本仓库已不再依赖它们的构建链。
- 图标来自 [Font Awesome Free](https://fontawesome.com)（Icons: CC BY 4.0），已内联为 SVG。
- `bg/` 下两张背景图为本仓库自制。
