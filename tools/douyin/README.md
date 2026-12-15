# 三峰滑雪抖音适配

## 目录

- 项目根目录的 `douyin/` 是官方 CLI 拉取的兴趣卡工程。项目编号、路由、落地页链接、素材地址和平台脚本留在该工程中。
- `tools/douyin/src/card.mjs` 绘制信息流试跳，按第一枚火羽的真实位置、动作前摇和离雪高度判定。试跳固定速度和走线，金区对应完美高度 1.46 米的时间窗口。哈士奇采用理想时机，定格双方通过同一位置的高度。实赛仍使用原游戏的动物路线。
- `tools/douyin/src/landscape.mjs` 适配抖音竖向容器。向左横握，雪场和仪表顺时针转 90°，输入反向映射，抖音导航方向不变。横向窗口直接使用原方向。先将宿主方向交给渲染器，再设定三维画布尺寸。首帧和动态降分辨率时 WebGL 缓冲区的长边都要与宿主长边一致。
- `tools/douyin/src/grip.mjs` 绘制横握提示与确认按钮。竖向窗口每次进入雪场只需手动确认一次，横向窗口直接进入选章。雪场不使用加速度计。切到后台会暂停滑行，返回时保留确认状态。
- `tools/douyin/src/landing.mjs` 挂载雪场、管理显存和动画。每个画布创建独立 Three.js 作用域。门、跳台、风暴、角色和赛道等复用根目录 `src/`。两个入口的触控、尺寸、缓存和生命周期分别在 `card/` 和 `landing/`。
- 雪场按屏幕像素比绘制，最高 3 倍、约 230 万像素，长边不超过 2560。持续慢帧时降低三维分辨率，仪表保持原分辨率，1 倍屏跳过降档。选关时先更新仪表层，下一帧按最后选择绘制。仅兴趣卡启用分段地形和三章按需缓存，退出时释放共用纹理与各章独立对象。
- `demo/three-peaks-douyin.html` 可直接打开。点「试听配乐」试听卡面曲《雪地拍档》。抖音端在信息流取得播放权后自动起播，进雪场时暂停卡面曲。进入选章后，点雪道切歌。选章和暂停页的曲名、音效按钮分别控制两路声音，设置随成绩保存在当前端。雪场跟随媒体音量，手机铃声静音时也能播放。重新打开音效时会响一声拾取提示。
- 开源版通过 [music.mjs](music.mjs) 合成四段原创循环配乐，构建时直接嵌入试玩页。平台绑定工程的素材地址需由开发者自行配置，旧版平台生成的音频未收录。
- 十二个游戏音效用 `sounds.mjs` 中的固定增益生成，`src/mix.mjs` 负责播放与回收。打开音效时最多并行预取两个短音效，按倒木、冰岩、旗杆优先排序。碰撞所在的物理步直接请求播放。若碰撞时仍在预取或需要临时文件重试，超过 65 毫秒才完成的下载只为下次碰撞准备。配乐未确认起播或被暂停时可通过点选雪道、出发恢复。替换音频后需同步更新 `douyin/src/game/assets.json` 对应的托管地址，确保真机与离线版一致。

## 复现

使用 Node 22 或更高版本。在根目录执行以下命令。CLI 和 SDK 是隔离的开发依赖，原项目仍使用原有 Three.js。

```sh
npm ci
npm ci --prefix tools/douyin --registry https://registry.npmjs.org/ --@open-dy:registry=https://registry.npmjs.org/
npm test
npm run douyin:build
```

构建会生成本地试玩页 `demo/three-peaks-douyin.html`、业务模块 `out/douyin-adapter/` 和远景与音效目录 `out/douyin-assets/`。本地试玩无需绑定平台工程。

## 可选检查

在项目根目录运行。以下检查需要已安装 Playwright 和 Chromium 的 Python 环境，结果写入 `out/douyin-check/`。

**卡面、三章操作、存档和后台恢复**

```sh
python3 tools/douyin/check.py
```

**离线试玩、音频与横竖屏切换**

```sh
python3 tools/douyin/check-preview.py
python3 tools/douyin/check-orientation.py
```

**固定机位与单采样抗锯齿**

```sh
python3 tools/douyin/check-performance.py
python3 tools/douyin/check-performance.py fxaa
```

**固定分辨率和动态分辨率下的滑行回放**

```sh
python3 tools/douyin/check-performance.py motion-run
python3 tools/douyin/check-performance.py motion-run-dynamic
```

性能结果适合同一模拟器内比较。单帧提交时间不包含最终显示延迟。固定机位测试覆盖切关和第一章 387 米处的画面。滑行回放从 150 米开始，直到撞上倒木。

**重新生成卡面背景**

```sh
python3 tools/douyin/render-cover.py
```

## 同步与预览

本地修改以本目录下的源文件为准。以下操作需要先用官方 CLI 将原项目拉取到根目录下的 `douyin/`。平台绑定信息不随仓库分发。

**同步到本地绑定工程**。这一步会覆盖两个页面与游戏代码，请先保存尚未回移的修改。保留已回填的素材地址与页面链接。

```sh
npm run douyin:stage
```

**检查绑定状态**。以下命令在同一终端依次执行。

```sh
cd douyin
cli=../tools/douyin/node_modules/.bin/interest-card-cli
"$cli" status --json
```

**上传预览草稿**。确认当前指向目标工程后再执行。

```sh
"$cli" push --message "更新滑雪预览" --json
```

**检查并生成预览**

```sh
"$cli" verify --full --json
"$cli" preview --no-vconsole --json
"$cli" open --print-only --json
```

预览码限创作者调试，有时效。扫码重点检查首屏加载、左右手同时操作、换装与成绩恢复、第二章跳台、第三章风暴、离开重进和持续滑行的发热情况。正式发布请进入创作者中心的 AI 工坊，在项目库打开三峰滑雪，检查图标、名称、简介和分发场景后自行提审。
