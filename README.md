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
index.html        六页幻灯片主页
repos.html        开源项目列表页
css/webslides.css WebSlides 样式（沿用原 nodePPT 构建产物）
css/custom.css    图标等少量自定义样式
js/webslides.js   WebSlides 引擎（键盘、滚轮、全屏、总览等）
js/main.js        页面初始化（new WebSlides({ loop: false })）
js/index.js       主页入口（原构建产物的 webpack runtime）
js/repos.js       repos 页入口
bg/               自制 SVG 背景（who-i-am / cosmos）
img/              头像、插图、壁纸等本地图片
CNAME             GitHub Pages 自定义域名
.nojekyll         跳过 Jekyll 处理
```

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

## 致谢与许可

- [WebSlides](https://github.com/webslides/WebSlides)（MIT）：幻灯片样式与交互引擎。
- 原始版本由 [nodePPT](https://github.com/ksky521/nodeppt) 2.2.2 和 [markdown2ppt](https://github.com/iot-arch/markdown2ppt) 模板生成；本仓库已不再依赖它们的构建链。
- 图标来自 [Font Awesome Free](https://fontawesome.com)（Icons: CC BY 4.0），已内联为 SVG。
- `bg/` 下两张背景图为本仓库自制。
