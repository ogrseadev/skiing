# Three Peaks Skiing · 2027 Lantern Festival

[简体中文](README.md) · **English**

[MIT License](LICENSE) · [Play online](https://ogrsea.com/games/three-peaks/) · [Gameplay and technical guide (Chinese)](GUIDE.zh-CN.md) · [Mountain photo album](demo/三峰纪念册.jpg)

A 3D skiing game built with Three.js. Choose skis or a snowboard, light up **2027** by passing through four numbered lantern gates in order, and collect a souvenir photo on each mountain.

## Play now

[Open the game](https://ogrsea.com/games/three-peaks/) and press Space to start. For offline play, download the [standalone HTML file](demo/index.html) and open it in a WebGL 2 browser. The in-game interface is in Chinese.

| Course | Try this on your first run |
| --- | --- |
| Pine Ridge · 松岭回转 | Jump when the cue turns orange to get a photo with the husky, then collect nine lucky bags. |
| Cloud Leap · 云海飞跃 | Line up before each ramp and fly through all three gold rings in one run. |
| Twilight Canyon · 暮雪峡谷 | Dash through snowballs to keep your shield and reach the finish before the storm. |

**Keyboard** — Select a course with 1, 2 or 3. Steer with ← and →, brake with ↓ and jump with ↑. Press Space to dash, F to change tricks, Esc to pause and R to restart.

**Touch** — Steer with the left joystick. Use the right-hand buttons to jump, brake, dash or change tricks. Large ramps launch you automatically.

## Run from source

We recommend Node.js 22 or later. Install npm, zip and unzip. The commands below work on macOS, Linux and WSL.

**1. Clone the repository** — If you already have a copy, open its root directory.

```sh
git clone https://github.com/ogrseadev/skiing.git
cd skiing
```

**2. Install dependencies and build** — This regenerates the standalone web game and the Xiaohongshu package from source.

```sh
npm ci
npm run build
```

**3. Start the local server**

```sh
npm run preview
```

Open the URL printed after **Preview**. The port can change between runs. Press **Ctrl+C** to stop the server. Run the remaining commands from the repository root.

## Tests

Run the automated tests for physics, collisions, scoring, saved progress and platform integrations.

```sh
npm test
```

Compare results for skis and snowboards at different steering input rates.

```sh
node research/check-chapters.mjs
```

## Other platforms

### Xiaohongshu mini tool

The web build also creates `demo/three-peaks-xhs.zip`. Start the local server and open the **Mini** URL to check the landscape layout. Device testing and platform review are separate steps.

### Douyin interest card

Install the root dependencies first. These commands build a local demo without linking a Douyin account.

```sh
npm ci --prefix tools/douyin --registry https://registry.npmjs.org/ --@open-dy:registry=https://registry.npmjs.org/
npm run douyin:build
```

Open `demo/three-peaks-douyin.html` in your browser. Platform account settings stay local. See the [Douyin integration guide (Chinese)](tools/douyin/README.md).

## Project notes

[Course comparisons](demo/三章雪场对照.jpg) · [Skis and snowboards](demo/单板双板对照.jpg) · [Game design review (Chinese)](research/三峰滑雪发行设计评审.md) · [Asset credits (Chinese)](assets/README.md)

## License

The original code, documentation, synthesized sound effects and music are available under the [MIT License](LICENSE). You may modify, redistribute and use them commercially. Keep the copyright and license notices in copies or substantial portions. See [third-party credits](assets/README.md) for the mountain panorama and dependencies.
