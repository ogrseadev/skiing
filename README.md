# 三峰滑雪 · 2027 新春灯会

**简体中文** · [English](README.en.md)

[MIT 开源协议](LICENSE) · [在线试玩](https://ogrsea.com/games/three-peaks/) · [玩法与技术指南](GUIDE.zh-CN.md) · [雪山纪念册](demo/三峰纪念册.jpg)

一款用 Three.js 制作的 3D 滑雪游戏。选单板或双板，穿过四道数字灯门点亮 **2027**，在三座雪山各留下一张纪念照。

## 直接试玩

打开[网页版](https://ogrsea.com/games/three-peaks/)，按空格出发。离线试玩可下载[单文件快照](demo/index.html)，用支持 WebGL 2 的浏览器打开。游戏界面为中文。

| 雪道 | 第一趟可以试试 |
| --- | --- |
| 松岭回转 | 等起跳提示变橙，和哈士奇一起腾空，再收集 9 个福包 |
| 云海飞跃 | 在上跳台前对准金环，争取一趟穿过三个环 |
| 暮雪峡谷 | 用冲刺撞碎雪球，保留护盾，在风暴前抵达终点 |

**键盘**　1 / 2 / 3 选章，← / → 转弯，↓ 减速，↑ 跳跃，空格冲刺，F 切换花式，Esc 暂停，R 重来。

**触屏**　左手滑动摇杆转向，右手控制跳跃、减速、冲刺和花式。滑到大跳台时会自动起跳。

## 从源码运行

建议使用 Node.js 22 或更高版本。需要 npm、zip 和 unzip。以下命令适用于 macOS、Linux 或 WSL。

**1. 克隆仓库**　已有本地副本可直接进入项目根目录。

```sh
git clone https://github.com/ogrseadev/skiing.git
cd skiing
```

**2. 安装依赖并构建**　构建会用当前源码重新生成离线网页和小红书候选包。

```sh
npm ci
npm run build
```

**3. 启动本地预览**

```sh
npm run preview
```

打开终端中 **Preview** 后面的地址。端口每次可能不同。用 **Ctrl+C** 停止服务。后续命令在项目根目录执行。

## 测试

运行自动化测试，覆盖滑行物理、碰撞、计分、存档和平台适配。

```sh
npm test
```

比较单板和双板在不同转向频率下的通关成绩。

```sh
node research/check-chapters.mjs
```

## 其他平台

### 小红书小工具

上面的构建步骤会生成 `demo/three-peaks-xhs.zip`。启动预览服务后，打开终端中 **Mini** 后面的地址测试横屏布局。真机验证和平台提审需另行完成。

### 抖音兴趣卡

先完成根目录的依赖安装。以下命令只构建本地试玩版，无需绑定抖音账号。

```sh
npm ci --prefix tools/douyin --registry https://registry.npmjs.org/ --@open-dy:registry=https://registry.npmjs.org/
npm run douyin:build
```

打开 `demo/three-peaks-douyin.html` 试玩。平台绑定信息不随仓库分发，详见[抖音适配指南](tools/douyin/README.md)。

## 项目资料

[雪场对照](demo/三章雪场对照.jpg) · [单板与双板](demo/单板双板对照.jpg) · [发行设计评审](research/三峰滑雪发行设计评审.md) · [素材来源与授权](assets/README.md)

## 开源许可

项目原创代码、文档和程序生成的音效及配乐采用 [MIT 许可证](LICENSE)。欢迎修改、分发或商用。分发代码或其实质性部分时，请保留版权和许可声明。第三方组件和雪山照片遵循[各自的许可](assets/README.md)。
