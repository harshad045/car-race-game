// =============================================
// main.js — Phaser 3 Game Config & Boot
// =============================================

const GAME_WIDTH  = 480;
const GAME_HEIGHT = 854;

const config = {
  type: Phaser.AUTO,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  parent: 'game-container',
  backgroundColor: '#1a1a2e',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 },
      debug: false
    }
  },
  scene: [
    BootScene,
    MainMenuScene,
    GarageScene,
    GameScene,
    BossLevelScene,
    UIScene
  ]
};

const game = new Phaser.Game(config);
