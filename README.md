<div align="center">
  <a href="https://xvshifu.github.io/sidera/"><img src="./body1.webp" width="260" height="260" alt="星屿的琥珀环行星"></a>
  <h1>星屿 · Sidera</h1>
  <p>把 GitHub Stars 连成一片可以飞行、阅读和分享的星空。</p>
  <p>Turn public GitHub Stars into an interactive 3D sky. Fly to a project and read its README from orbit.</p>
  <p><a href="https://xvshifu.github.io/sidera/"><strong>生成我的星图</strong></a>　·　<a href="https://xvshifu.github.io/sidera/?user=XVSHIFU">逛逛示例</a>　·　<a href="https://xvshifu.github.io/sidera/?user=XVSHIFU&amp;repo=XVSHIFU%2FmyEnv">飞到 myEnv</a></p>
</div>

## 第一次飞行

输入 GitHub 用户名，星屿会直接从 GitHub 加载这个账号的公开收藏。每颗亮星对应一个仓库，金环标记账号本人创建的项目。可以按编程语言筛选，也可以搜索仓库、作者、主题或星名。

在示例星图中搜索「织女」，先飞到 `xvsf`。再点一次星球，或者点「深入项目」，可以阅读项目摘要、原文摘录、许可证和最近推送时间。沿着相关项目继续飞行，也可以回到轨道选择下一站。

- **星座**　从地球视角看北斗七星、猎户座和仙后座。
- **漫游**　选择一个分组，让镜头自动在项目之间移动。
- **回放**　按收藏日期依次点亮仓库。「年度星图」可以导出 PNG，支持录制的浏览器还可以生成配乐短片。
- **分享**　在右上角账号菜单复制星图链接，或在阅读面板复制指向单个项目的链接。接收者打开后会重新读取当前可见的公开数据。

| 操作 | 桌面 | 手机 |
| --- | --- | --- |
| 环顾星空 | 拖动，按住 Shift 拖动平移 | 单指拖动，双指平移 |
| 远近与位置 | 滚轮缩放，WASD 移动，Q / E 升降 | 双指缩放 |
| 查看项目 | 点击星星，再点星球 | 轻触星星，再点「深入项目」 |
| 切换目标 | ← / → 切换，空格直接抵达 | 点左右箭头或「直接抵达」 |
| 查看全部 | 0 | 点取景框图标 |

## 数据和隐私

- 使用 GitHub 的[公开 Star 接口](https://docs.github.com/en/rest/activity/starring#list-repositories-starred-by-a-user)。不需要登录，也无需配置 Token。私有仓库和隐藏的收藏不会出现在星图中。公开版按主要语言分组。
- 每页最多 100 个项目。打开「深入项目」时优先从 GitHub 原文件服务读取默认分支上的 README.md。文件不在根目录或使用其他名称时，再通过 [README 接口](https://docs.github.com/en/rest/repos/contents#get-a-repository-readme)查找。摘录以纯文本显示。图片、徽章和代码块会被略去，原始文档以 GitHub 为准。
- GitHub 对匿名请求有[每个来源 IP 每小时 60 次的基本限额](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api#primary-rate-limit-for-unauthenticated-users)。如果只读到部分收藏，可以在额度恢复后点「继续加载」。在分页期间增删 Star 可能会影响顺序，完整刷新可以重新对齐。
- 站点是静态页面。浏览器直接请求 GitHub，缓存星位和公开收藏到本机，30 分钟内优先使用缓存。README 摘录在当前标签页会话内最多缓存一小时。清除该站点的浏览器数据即可移除本地缓存。分享链接包含公开用户名和可选的仓库名。
- 星位依据 5,044 颗恒星的星表数据，距离按对数压缩。超过星表容量的项目使用标明的合成星位。银河旋臂、行星外观和配对属于艺术创作。参见[星表来源与鸣谢](./stars.txt)和[字体授权](./fonts/licenses.txt)。

## 本地运行

无需构建。用静态 HTTP 服务打开项目目录，例如运行下面的命令，然后访问 [localhost:8000](http://localhost:8000/)。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

测试使用 Node.js 20 或更高版本自带的测试框架，无需安装依赖。

```sh
npm test
```

## 部署与分享

在 GitHub 仓库的 **Settings → Pages** 选择 **Deploy from a branch**，指定 `main` 和 `/ (root)`。站内资源使用相对路径，可以部署到项目子目录。浏览器支持 WebGL 时使用实时材质，否则自动使用 Canvas 兼容画面。

- `?user=octocat` 打开指定账号的星图。
- `?user=XVSHIFU&repo=XVSHIFU%2FmyEnv` 飞往该账号公开收藏中的指定项目。

## 代码导览

| 文件 | 用途 |
| --- | --- |
| `github.js` · `language.js` | 分页、限流恢复、语言分组 |
| `celestial.js` · `astrodata.js` | 星表、坐标投影和星位分配 |
| `sky.js` · `journey.js` | 交互、镜头轨迹、星座投影 |
| `deep.js` · `worlds.js` · `art.js` | 银河粒子、行星材质与兼容渲染 |
| `reader.js` · `excerpt.js` | 项目阅读、文档摘录、相关项目 |
| `recap.js` · `audio.js` | 年度星图、短片和声音 |
