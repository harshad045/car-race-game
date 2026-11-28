// =============================================
// BossLevelScene.js — Special boss level (1 car)
// =============================================

class BossLevelScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BossLevelScene' });
  }

  create() {
    const { width, height } = this.scale;

    // Dramatic background
    this.add.rectangle(width / 2, height / 2, width, height, 0x1a0a0a);

    this.add.text(width / 2, 60, `⚔️ BOSS LEVEL ${LevelManager.currentLevel}`, {
      fontSize: '30px', fill: '#e74c3c', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5);

    this.add.text(width / 2, 110, 'Defeat the Boss Car!', {
      fontSize: '18px', fill: '#ecf0f1', fontFamily: 'Arial'
    }).setOrigin(0.5);

    // Road
    for (let i = 0; i < 10; i++) {
      this.add.rectangle(width / 2, 160 + i * 75, 10, 40, 0xffffff, 0.4);
    }

    // Boss car
    this.bossCar = this.add.rectangle(width / 2, 200, 55, 90, 0x8e44ad);
    this.physics.add.existing(this.bossCar);
    this.bossCar.body.setVelocityY(100);

    // Boss HP bar
    this.bossHP     = 5;
    this.bossHPMax  = 5;
    this.bossHPBg   = this.add.rectangle(width / 2, 155, 200, 14, 0x555555).setDepth(5);
    this.bossHPBar  = this.add.rectangle(width / 2 - 100, 155, 200, 14, 0xe74c3c).setDepth(6).setOrigin(0, 0.5);

    // Player car
    this.playerCar = this.add.rectangle(width / 2, height - 140, 40, 70, 0xe67e22);
    this.physics.add.existing(this.playerCar);
    this.playerCar.body.setCollideWorldBounds(true);

    // Player bullets
    this.bullets = this.physics.add.group();
    this.lastShot = 0;

    // Controls
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd    = this.input.keyboard.addKeys('W,A,S,D,SPACE');

    // Touch
    this.input.on('pointermove', (ptr) => {
      if (ptr.isDown) {
        this.playerCar.x = Phaser.Math.Clamp(ptr.x, 25, width - 25);
      }
    });
    this.input.on('pointerdown', () => this.shoot());

    this.finished = false;
  }

  update(time, delta) {
    if (this.finished) return;

    const { width } = this.scale;
    const spd = 5;

    // Player movement
    if (this.cursors.left.isDown  || this.wasd.A.isDown) this.playerCar.x -= spd;
    if (this.cursors.right.isDown || this.wasd.D.isDown) this.playerCar.x += spd;
    this.playerCar.x = Phaser.Math.Clamp(this.playerCar.x, 25, width - 25);

    // Shoot
    if (this.wasd.SPACE.isDown && time - this.lastShot > 400) {
      this.shoot();
      this.lastShot = time;
    }

    // Boss movement (side to side)
    if (this.bossCar.x <= 50 || this.bossCar.x >= width - 50) {
      this.bossCar.body.setVelocityX(-this.bossCar.body.velocity.x);
    }
    if (this.bossCar.body.velocity.x === 0) {
      this.bossCar.body.setVelocityX(80);
    }

    // Bullet hits boss
    this.bullets.getChildren().forEach((bullet) => {
      if (bullet.active && Phaser.Geom.Intersects.RectangleToRectangle(
        bullet.getBounds(), this.bossCar.getBounds()
      )) {
        bullet.destroy();
        this.hitBoss();
      }
      if (bullet.y < -20) bullet.destroy();
    });

    // Boss hits player
    if (Phaser.Geom.Intersects.RectangleToRectangle(
      this.playerCar.getBounds(), this.bossCar.getBounds()
    )) {
      this.cameras.main.shake(300, 0.03);
    }
  }

  shoot() {
    const bullet = this.add.rectangle(this.playerCar.x, this.playerCar.y - 50, 8, 20, 0xf1c40f);
    this.physics.add.existing(bullet);
    bullet.body.setVelocityY(-500);
    this.bullets.add(bullet);
  }

  hitBoss() {
    this.bossHP--;
    const pct = this.bossHP / this.bossHPMax;
    this.bossHPBar.setScale(pct, 1);
    this.cameras.main.shake(150, 0.02);

    if (this.bossHP <= 0) {
      this.bossDefeated();
    }
  }

  bossDefeated() {
    if (this.finished) return;
    this.finished = true;

    const reward = 200;
    Currency.add(reward);
    LevelManager.nextLevel();

    const { width, height } = this.scale;
    this.add.rectangle(width / 2, height / 2, width - 40, 340, 0x1a1a2e, 0.95).setDepth(10);

    this.add.text(width / 2, height / 2 - 110, '🏆 BOSS DEFEATED!', {
      fontSize: '30px', fill: '#f1c40f', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(11);

    this.add.text(width / 2, height / 2 - 50, `+${reward} 💰 Bonus Coins`, {
      fontSize: '22px', fill: '#2ecc71', fontFamily: 'Arial'
    }).setOrigin(0.5).setDepth(11);

    this.add.text(width / 2, height / 2, '🎁 New Car Unlocked!', {
      fontSize: '20px', fill: '#e74c3c', fontFamily: 'Arial'
    }).setOrigin(0.5).setDepth(11);

    const contBtn = this.add.text(width / 2, height / 2 + 90, 'CONTINUE ➡', {
      fontSize: '22px', fill: '#fff', backgroundColor: '#8e44ad',
      padding: { x: 20, y: 10 }, fontFamily: 'Arial'
    }).setOrigin(0.5).setDepth(11).setInteractive({ useHandCursor: true });

    contBtn.on('pointerdown', () => this.scene.start('MainMenuScene'));
  }
}
