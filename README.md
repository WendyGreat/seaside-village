<p align="center">
  <img src="social-preview.jpg" alt="Seaside Village — a hand-painted 3D world you can roam with webcam gestures" width="100%">
</p>

<h1 align="center">Seaside Village 海边小镇</h1>

<p align="center">
  <b>A tiny, hand-painted 3D world you can walk through with your hands.</b><br>
  No controller. No download. Open the page, allow the webcam, and steer with your palms.
</p>

<p align="center">
  <a href="https://wendygreat.github.io/seaside-village/"><img alt="Play in browser" src="https://img.shields.io/badge/%E2%96%B6%20PLAY-now-2ea44f?style=for-the-badge"></a>
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue?style=for-the-badge">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-r160-000000?style=for-the-badge&logo=three.js">
  <img alt="MediaPipe" src="https://img.shields.io/badge/MediaPipe-hand%20tracking-ff6f00?style=for-the-badge">
</p>

<p align="center">
  🌐 English · 中文 · 日本語 · Español &nbsp;|&nbsp; 📦 single-file app &nbsp;|&nbsp; 🎥 webcam, no install &nbsp;|&nbsp; 📱 works on phones
</p>

---

## 🎮 What is this?

**Seaside Village** is a small open-world toy for the browser: pastel hills, rice terraces, a cliff beach with a lighthouse, a hot-air balloon you can ignite and climb, and a whole miniature town built on top of a giant tree — **Canopy Metropolis**.

The twist is how you move. Point your webcam at yourself and the game reads your hands with MediaPipe. One hand works like an invisible mouse; two hands let you *walk* with your left hand and *look around* with your right. You can also just lean or march in place to step forward. Mouse, keyboard and touch still work exactly as before — gestures are an optional layer, never a requirement.

Everything is one HTML file plus a handful of small modules, built on Three.js (procedural geometry, no external assets) and served straight from GitHub Pages.

### ✨ Highlights

- **Real gesture roaming** — hand tracking at ~30 fps, dt-smoothed, with dead-zone filtering so the camera doesn't jitter while your hand is still.
- **Two zones, one world** — Balloon Valley (rice terraces, mountain road, cliff beach, lighthouse) and Canopy Metropolis (a treehouse market town with café, shops and villagers).
- **Ground-aware walking** — gesture walking is snapped to the terrain height and collides with 1,500+ scene objects, so you can't walk through a house or sink into a hill.
- **Everything is inspectable** — click a stall, a bench, a lantern; a story bubble tells you what it is.
- **Moods** — clear noon, amber dusk, starry night, sunshower with rainbow, forest ambience, cinematic postcard frame.
- **Four languages** — English by default, one-click switch to 中文 / 日本語 / Español (`?lang=zh` also works).
- **Quiet UI** — every panel starts collapsed; click a title to open the one you need. Your choices are remembered.
- **Offline friendly** — no build step, no npm, no server code.

---

## 📸 Screenshots

<table>
<tr>
<td width="50%"><img src="shot-overview.jpg" alt="Balloon over the valley, rice terraces and the coast"><br><sub><b>Balloon Valley</b> — rice terraces, hills and the coastline</sub></td>
<td width="50%"><img src="shot-coast.jpg" alt="Cliff beach with lighthouse and turquoise water"><br><sub><b>Cliff Beach</b> — turquoise water, lighthouse, and the giant tree on the horizon</sub></td>
</tr>
<tr>
<td width="50%"><img src="shot-rice.jpg" alt="Rice terraces and village houses under the canopy tree"><br><sub><b>Rice Terraces</b> — stone houses, golden paddies, the canopy tree</sub></td>
<td width="50%"><img src="shot-gesture.jpg" alt="Gesture Roam panel with movement, sensitivity and camera preview options"><br><sub><b>Gesture Roam</b> — one/two-hand modes, sensitivity, walk or fly</sub></td>
</tr>
<tr>
<td width="50%"><img src="shot-zh.jpg" alt="Chinese interface of the seaside village"><br><sub><b>中文界面</b> — four languages, switched from the top pill</sub></td>
<td width="50%"><img src="shot-mobile.jpg" alt="The world on a phone screen"><br><sub><b>On a phone</b> — the same world, touch controls, collapsible menus</sub></td>
</tr>
</table>

---

## 🖐 Gesture controls

Enable **Gesture Roam** in the bottom-left panel, then press **Enable Gesture**.

| Gesture | What it does |
| --- | --- |
| ☝️ One hand up | Your hand becomes the mouse: move it to look around. Hold still and the view holds still. |
| ✌️ Two hands up | **Left hand walks**, **right hand looks**. Bring them together to slow down, apart to speed up. |
| ↔️ Spread / pinch both hands | Zoom in and out |
| 🚶 Lean or march in place | Step forward (toggle in the panel) |
| ✊ Fist | Stop moving |

Fine tuning in the panel: **Walk / Fly**, **Auto / One hand / Two hands**, turn sensitivity, move speed, **Calibrate**, **Land** (snap to ground), **Reset view**. The camera preview can be shown or hidden.

> The webcam feed never leaves your machine — hand landmarks are computed locally in the browser, and nothing is uploaded or recorded.

---

## 🚀 Play / run it

**Online:** <https://wendygreat.github.io/seaside-village/>

**Locally** (the webcam needs a secure origin, so open it over `localhost`, not `file://`):

```bash
# any static server works
python -m http.server 8000
# then open http://localhost:8000
```

On Windows you can just double-click **`start-windows.bat`** — it starts a local server on port 8124 and opens the page in an app window with Chrome or Edge.

**Keyboard & mouse (always available):** drag to orbit, scroll to zoom, `W A S D` to walk, `Q E` to rise and fall, `Shift` to sprint, `H` to hide the UI.

---

## 🗂 Project structure

```
index.html          the whole world (Three.js scene, materials, story data)
gesture-roam.js     webcam hand tracking → camera movement (this is the fun part)
i18n.js             EN / 中文 / 日本語 / ES dictionary + live DOM translation
panels.js           collapsible menu layer, remembers state in localStorage
donate.js           the "buy me a milk tea" button and dialog
*.jpg, *.png        screenshots and payment images
start-windows.bat   one-click local launcher for Windows
```

---

## 🧩 How the gesture layer works

1. `navigator.mediaDevices.getUserMedia` → a video element → MediaPipe **Pose** landmarks (wrists 15/16, shoulders 11/12).
2. Landmark deltas are normalised and smoothed with a `dt * 18` filter; low-visibility points are ignored.
3. The smoothed offset is turned into a yaw/pitch angular velocity, which is applied to the orbit camera each frame — so gesture movement and mouse dragging share the same camera rig instead of fighting over it.
4. Walking height is sampled from `terrainHeight(x, z)` and checked against scene meshes, so you land on the ground instead of inside a wall.

No pointer lock, no extra permissions, no telemetry.

---

## 🌏 Languages

|  |  |
| --- | --- |
| English | default on first visit |
| 中文 | 顶部语言胶囊切换 |
| 日本語 | 上部の言語ピルで切り替え |
| Español | cambia desde la cápsula superior |

Add your own by dropping a dictionary into `i18n.js` — the switcher picks it up automatically.

---

## ☕ Support

If this little world made you smile, you can buy the developer a milk tea — the button lives in the bottom-right corner of the page (Alipay / WeChat Pay / PayPal, entirely optional; the game is free either way).

---

## 📄 License

MIT — see [LICENSE](LICENSE). Use it, remix it, ship it, just keep the copyright notice.

---

## 中文简介

**海边小镇（Seaside Village）** 是一个跑在浏览器里的迷你 3D 开放世界：粉彩山谷、稻田梯田、带灯塔的悬崖海滩，一只能点火升空的热气球，还有建在巨树顶上的树冠小镇 **Canopy Metropolis**。

它的特别之处在于**怎么走路**：打开摄像头，游戏用 MediaPipe 读取你的手。一只手当鼠标用——手移动视角就转，手停住画面就稳；两只手可以「左手走、右手看」，也可以靠身体前倾或原地踏步前进。鼠标、键盘、触屏依旧完整保留，体感只是可选的一层，随时可以关掉。

- 真实体感漫游：约 30fps 手部追踪，带死区与平滑，手不动画面不会抖
- 贴地行走：体感走路会贴合地形高度，并对 1500+ 个场景物体做避障，不会穿墙或陷进山体
- 所有物体都能点：摊位、长椅、灯笼，点一下弹出一段小故事
- 氛围切换：晴朗正午 / 琥珀黄昏 / 星夜灯火 / 太阳雨与彩虹 / 森林声景 / 电影明信片
- 四国语言：默认英文，一键切中文、日本語、Español
- 界面克制：所有面板首次进入都收起，点标题才展开，选择会被记住
- 单文件、免安装、可离线；摄像头画面不出本机，不上传、不录制

**在线试玩：** <https://wendygreat.github.io/seaside-village/> — 本地运行请用 `localhost`（摄像头需要安全来源），Windows 双击 `start-windows.bat` 即可。

---

<p align="center">
  <sub>Made with Three.js + MediaPipe · one hand-painted world · <b>keywords:</b> three.js game, webcam gesture control, hand tracking game, webgl open world, browser game, mediapipe pose, gesture driven camera, indie web game, 体感游戏, 手势控制, 3D 小镇</sub>
</p>