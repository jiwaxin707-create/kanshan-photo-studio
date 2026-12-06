# 看山照相馆

知乎黑客松 S3 · AI × 陪伴与交互 ｜ 团队「咔嚓～灵感扭蛋机」

说一句今天想怎么拍，转动刘看山的扭蛋机，得到一张写有机位、穿搭、姿势与光线的拍立得。到现场可以找看山聊聊，也可以拍张照片，在本机获得明暗和人脸位置建议。愿意分享的用户可以把照片连同拍法贴回同一地点。

[免登录体验正式版](https://kanshan-photo-studio.netlify.app/)

## 评委体验路线

1. 进入照相馆，选择广州，点开花城广场机位，选择「用这个机位扭蛋」。
2. 写下「我一个人来，面对镜头会紧张」，转动旋钮，戳开扭蛋。拍立得给出具体动作，可保存到手机。
3. 查看同机位的 AI 示范图与拍法。点刘看山可继续追问，切换人格能体验不同的回应方式。
4. 去返图广场切换城市。AI 示范图附有标记。用户实拍仅在拍摄者主动勾选公开后进入广场，并可从原设备撤回。

## 本地运行

使用 Node.js 22.13 或更新版本，在仓库根目录运行以下命令。

```sh
npm ci
npm run assets
npm run dev
```

按终端显示的本地地址打开网页。`assets` 从正式站读取地标照片、官方角色、开场影片和浏览器本机推理所需文件，逐一核对 SHA-256。20 张团队生成的 AI 拍法示范图随仓库提供。二次发布使用第三方素材时，遵循相应作者与权利方的授权。

```sh
npm run build
npm test
```

构建命令把模板、样式、脚本和街网数据打包成静态入口。测试会启动临时本地 Blobs 服务，验证公开返图、重复提交、撤回和搜索用量跨重启保存。

## 代码导航

| 目录或文件 | 可查看的实现 |
| --- | --- |
| `public/app.js`、`session.js`、`matching.js`、`variants.js` | 从心愿、天气与人物条件到拍立得和拍摄动作 |
| `public/capsule-studio.js`、`kanshan-pet.js`、`pet-chat.js` | 扭蛋交互、桌宠人格和多轮文字聊天 |
| `public/spots.js`、`city-spots.js`、`city-media.js`、`portraits.js` | 四座城市的机位、摄影者署名、来源链接及授权说明 |
| `public/trial.js`、`album.js` | 本机试拍分析、相册读写 |
| `api.mjs`、`netlify/functions/posts.mjs` | 公开返图写入、相似条件匹配与撤回 |
| `reference-links.mjs`、`netlify/functions/reference-links.mjs` | 知乎原帖检索、结果核对和用量控制 |
| `netlify/functions/pet-chat.mjs` | 人格、地点、最近对话与 AI 服务端调用 |
| `*.template.html`、`render-entrances.mjs`、`shell-cache.js` | 开场与主程序构建、入口缓存 |

## 服务与数据

公开版使用 Netlify Functions 与 Netlify Blobs，发布后的返图可跨设备查看。个人相册留在原浏览器。自拍与试拍由浏览器本机分析。点击发送聊天消息时，服务器会收到最近的对话、人格和页面地点标签。

独立部署时运行 `npm run assets`、`npm run build`，发布目录为 `public`，函数目录为 `netlify/functions`。云端聊天从服务端读取 `OPENAI_BASE_URL` 和 `OPENAI_API_KEY`。要启用知乎官方检索，在 Functions 生产环境设置 `ZHIHU_ACCESS_SECRET` 和 `ZHIHU_SEARCH_ENABLED=1`。本站不另设知乎搜索次数上限。设置 `ZHIHU_FREE_PREVIEW=1` 时，仅在知乎返回可用免费额度时发起搜索。比赛站的密钥和公开返图记录仅在比赛站服务端管理。

## 署名与数据来源

刘看山角色使用赛事提供的形象素材。团队用 AI 创作开场穿搭影集和机位示范图。机位照片及肖像参考的作者、原链接与许可记录在 `public/spots.js`、`public/city-media.js`、`public/portraits.js` 和页面内的素材说明中。街网资料来自 OpenStreetMap 贡献者，天气来自 Open-Meteo。HEIC 解码器与人脸检测库随素材清单保留其上游许可文本。
