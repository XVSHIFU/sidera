<div align="center">
  <a href="https://xvshifu.github.io/sidera/"><img src="./body1.webp" width="260" height="260" alt="星屿的琥珀环行星"></a>
  <h1>星屿 · Sidera</h1>
  <p>把 GitHub Stars 连成一片可以飞行、阅读和分享的星空。</p>
  <p>Turn public GitHub Stars into an interactive 3D sky. Fly to a project and read its README from orbit.</p>
  <p><a href="https://xvshifu.github.io/sidera/"><strong>生成我的星图</strong></a>　·　<a href="https://xvshifu.github.io/sidera/?user=XVSHIFU">逛逛示例</a>　·　<a href="https://xvshifu.github.io/sidera/?user=XVSHIFU&amp;repo=XVSHIFU%2FmyEnv">飞到 myEnv</a></p>
</div>

## 第一次飞行

输入 GitHub 用户名，星屿会直接从 GitHub 加载这个账号的公开收藏。每颗亮星对应一个仓库，金环标记账号本人创建的项目。可以按编程语言筛选，也可以搜索仓库、作者、主题或星名。

在示例星图中搜索「织女」，先飞到 `xvsf`。再点一次星球，或者点「深入项目」，可以在「项目速览」和「README 摘录」之间切换，查看许可证和最近推送时间。沿着相关项目继续飞行，也可以回到轨道选择下一站。

- **星座**　从地球视角看北斗七星、猎户座和仙后座。
- **漫游**　选择一个分组，让镜头自动在项目之间移动。
- **回放**　按收藏日期依次点亮仓库。「年度星图」可以导出 PNG，支持录制的浏览器还可以生成配乐短片。
- **分享**　在右上角账号菜单复制星图链接，或在阅读面板复制直达该项目速览的链接。接收者打开后会重新读取当前可见的公开数据。

| 操作 | 桌面 | 手机 |
| --- | --- | --- |
| 环顾星空 | 拖动，按住 Shift 拖动平移 | 单指拖动，双指平移 |
| 远近与位置 | 滚轮缩放，WASD 移动，Q / E 升降 | 双指缩放 |
| 查看项目 | 点击星星，再点星球 | 轻触星星，再点「深入项目」 |
| 切换目标 | ← / → 切换，空格直接抵达 | 点左右箭头或「直接抵达」 |
| 查看全部 | 0 | 点取景框图标 |

## 找回收藏

- **搜索**　试试「终端 Rust」或「笔记」。用空格组合多个条件，也能输入 `lang:Rust`、`topic:terminal`、`owner:octocat` 精确筛选。常见中文用途能匹配英文简介或标签。
- **稍后读**　点轨道页或阅读页的书签，在星表的「稍后读」里找回。这个操作不会更改你的 GitHub Star。
- **最近读过**　在星表中按最近打开阅读页的顺序查看，最多保留 250 个项目。可以清空当前星图的阅读记录，或在设置里关闭记录。书签和最近阅读仅保存在本机，按星图账号区分。
- **相邻项目**　星屿会优先考虑用途和主题，也会参考作者及编程语言。推荐旁会说明它们有什么共同点。

## 飞进项目

打开[示例阅读页](https://xvshifu.github.io/sidera/?user=XVSHIFU&repo=XVSHIFU%2FmyEnv&view=reader)，镜头抵达后会自动打开项目速览。

- **项目速览**　根据仓库简介和文档的介绍、功能、使用场景等段落整理。点「查看依据」可展开相关段落，点「定位原文」会高亮摘录里的对应位置。根据用途推测的适用人群会单独标注。信息不足时保留原文。
- **README 摘录**　只在进入阅读页后取文档，按纯文本显示。图片、徽章和代码块会被略去。支持本机翻译的浏览器可逐段显示中英对照。已具备本机摘要模型和翻译能力时，足够长的英文 README 还可以选择「本机 AI 精读」。首次下载语言包需要点击确认。星屿不会把文档发送给翻译或摘要服务。自动整理可能出错，请以作者原文为准。
- **更新和离线阅读**　成功读取的摘录在本机保存，七天内优先复用。刷新收藏时发现仓库的 `pushed_at` 变了，下次阅读会提前检查更新。可以手动点「更新」。断网、限流或更新失败时仍显示上次成功的版本。缓存按保存时间保留最近 250 份摘录。
- **离线重开**　首次联网打开后，等设置中出现「星图已保存，可离线重开」，便可用同一浏览器重新访问已加载的星图和已保存的摘录。需要浏览器支持 Service Worker 和本地存储。隐私模式、空间不足或清除网站数据都可能影响缓存。

## 首次访问与星图文件

- 收藏较多时，可以先查看已加载的星，再点「继续加载」。网络中断或部分服务器错误会重试一次。如果新账号首次导入受限，生成页会显示倒计时。额度恢复后，回到前台时会再试一次，也可以随时取消。
- 收藏列表暂时不可用时，分享链接仍可尝试读取目标公开仓库的文档。页面会注明「单项目预览」，不会把链接当作收藏证明。公开仓库内只附带四个离线示例。
- 用账号菜单的「导出星图」保存公开仓库资料。在另一台设备的生成页或账号菜单点「导入星图」，无需请求 GitHub 就能重建星图。文件只在当前设备解析，不会覆盖在线账号缓存。导入后点开未缓存的 README 仍需联网。
- 支持星屿的 JSON 文件以及 GitHub 公开 Star 接口返回的仓库数组、带收藏日期的数组和多页数组。最多 24 MB、20,000 条。缺少收藏日期时无法还原当时的收藏轨迹。
- 导出文件含账号名、公开仓库资料和已有的收藏日期，不包含阅读记录、书签、分组、设置或 README 正文。请按个人需要保管和分享。

## 数据和隐私

- 星屿通过 [GitHub 公开 Star 接口](https://docs.github.com/en/rest/activity/starring#list-repositories-starred-by-a-user)读取公开收藏，每页最多 100 个项目，按主要语言分组。无需登录或配置 Token。私有仓库和隐藏的收藏不会出现在星图中。
- 优先从 `raw.githubusercontent.com` 读取默认分支根目录的 README.md。路径或文件名不同时通过 [GitHub README 接口](https://docs.github.com/en/rest/repos/contents#get-a-repository-readme)查找。请求失败时可能改用 [jsDelivr](https://www.jsdelivr.com/github) 获取公开文件，镜像内容可能滞后。请求只包含公开仓库路径和必要的分支信息。
- GitHub 的[匿名 REST 请求基本额度](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api#primary-rate-limit-for-unauthenticated-users)由同一出口 IP 共享。设置中显示 GitHub 最近返回的剩余次数和本地重置时间，点刷新图标可重新查询。原文件和镜像有各自的可用性限制。只读到部分收藏时，可在恢复后点「继续加载」。分页期间增删 Star 可能改变顺序，可以刷新重新对齐。
- 站点是静态页面。账号星图在本机缓存，30 分钟内优先复用。分享链接包含公开用户名、可选的仓库名和阅读视图参数。清除该站点的浏览器数据即可移除本地缓存。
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
- `?user=XVSHIFU&repo=XVSHIFU%2FmyEnv` 飞往该账号公开收藏中的指定项目。再加上 `&view=reader` 可以直接阅读。

## 代码导览

| 文件 | 用途 |
| --- | --- |
| `github.js` · `language.js` | 分页、限流恢复、语言分组 |
| `celestial.js` · `astrodata.js` | 星表、坐标投影和星位分配 |
| `sky.js` · `journey.js` | 交互、镜头轨迹、星座投影 |
| `deep.js` · `worlds.js` · `art.js` | 银河粒子、行星材质与兼容渲染 |
| `reader.js` · `excerpt.js` · `brief.js` · `study.js` | 速览、出处、摘录和本机翻译 |
| `discovery.js` · `portable.js` | 搜索、相关推荐、本机书签和文件导入导出 |
| `doc-cache.js` · `quota.js` · `offline-sw.js` | 摘录缓存、API 额度与离线打开 |
| `recap.js` · `audio.js` | 年度星图、短片和声音 |
