// =============================================
// Car.js — Car object (player & enemy)
// =============================================

class Car {
  constructor(scene, x, y, color = 0xe74c3c, isPlayer = false) {
    this.scene    = scene;
    this.isPlayer = isPlayer;
    this.speed    = isPlayer ? 5 : Phaser.Math.Between(3, 7);
    this.boosted  = false;

    // Visual representation (placeholder until sprites are added)
    this.sprite = scene.add.rectangle(x, y, 40, 70, color);
    scene.physics.add.existing(this.sprite);

    if (isPlayer) {
      this.sprite.body.setCollideWorldBounds(true);
    }
  }

  applyBoost(duration = 3000) {
    this.boosted = true;
    this.scene.time.delayedCall(duration, () => { this.boosted = false; });
  }

  getEffectiveSpeed() {
    return this.boosted ? this.speed * 2 : this.speed;
  }

  destroy() {
    this.sprite.destroy();
  }
}
