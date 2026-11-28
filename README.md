# 🏎️ Car Race Game

A **mobile-first HTML5 car racing game** built with [Phaser 3](https://phaser.io), designed for **YouTube Playables** and web browsers.

---

## 🎮 Game Features

| Feature | Details |
|---|---|
| 🗺️ **4 Map Themes** | City, Beach, Underwater, Sky |
| 🚗 **5 Cars per Level** | Race against AI opponents |
| ⚔️ **Boss Levels** | Every 5th level is a boss fight |
| 🔧 **Garage System** | Engine, Tyres, Car Color upgrades |
| 💰 **In-game Currency** | 90–100 coins per level |
| 🎁 **Surprise Boxes** | Reward every 5 levels |
| ⚡ **Boost Pickups** | Speed boosts on the track |

---

## 🛠️ Tech Stack

- **Phaser 3** (HTML5 Game Framework)
- **Vanilla JavaScript** (ES6)
- **LocalStorage** for save data
- **WebGL / Canvas** rendering

---

## 📁 Project Structure

```
CarRaceGame/
├── index.html              # Entry point
├── css/
│   └── style.css
├── src/
│   ├── main.js             # Phaser config
│   ├── scenes/
│   │   ├── BootScene.js    # Asset preloader
│   │   ├── MainMenuScene.js
│   │   ├── GarageScene.js
│   │   ├── GameScene.js
│   │   ├── BossLevelScene.js
│   │   └── UIScene.js
│   ├── objects/
│   │   ├── Car.js
│   │   ├── Track.js
│   │   └── SurpriseBox.js
│   └── utils/
│       ├── Currency.js
│       └── LevelManager.js
└── assets/
    ├── cars/
    ├── tracks/
    ├── ui/
    └── sounds/
```

---

## 🚀 How to Run Locally

1. Clone the repo
2. Open `index.html` in a browser **via a local server** (e.g. VS Code Live Server)
3. Play!

> ⚠️ Must be served via HTTP/HTTPS — not `file://` — due to asset loading.

---

## 🎯 YouTube Playables

This game is built to be compatible with **YouTube Playables** (HTML5/WebGL format).

---

## 📄 License

MIT
