// =============================================
// UIScene.js — Persistent HUD overlay
// =============================================

class UIScene extends Phaser.Scene {
  constructor() {
    super({ key: 'UIScene', active: false });
  }

  create() {
    // This scene runs on top of GameScene for HUD elements
    // Extended HUD features can be added here
  }
}
