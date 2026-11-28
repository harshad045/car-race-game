// =============================================
// SurpriseBox.js — Reward box every 5 levels
// =============================================

class SurpriseBox {
  constructor(scene, x, y) {
    this.scene = scene;

    this.box = scene.add.rectangle(x, y, 50, 50, 0xf39c12);
    scene.add.text(x, y, '🎁', { fontSize: '28px' }).setOrigin(0.5);
    scene.physics.add.existing(this.box, true);
  }

  static getRandomReward() {
    const rewards = [
      { type: 'coins',  amount: 50,  label: '+50 💰 Coins' },
      { type: 'coins',  amount: 100, label: '+100 💰 Coins' },
      { type: 'tyre',   amount: 1,   label: '🛞 Free Tyre!' },
      { type: 'boost',  amount: 1,   label: '⚡ Boost Pack!' },
    ];
    return Phaser.Utils.Array.GetRandom(rewards);
  }

  destroy() {
    this.box.destroy();
  }
}
