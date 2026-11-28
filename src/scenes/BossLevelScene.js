// =============================================
// BossLevelScene.js — Boss fight with real sprites & audio
// =============================================

class BossLevelScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BossLevelScene' });
  }

  create() {
    const { width, height } = this.scale;
    AudioManager.resume();

    // Dark dramatic background
    this.add.rectangle(width / 2, height / 2, width, height, 0x0a0010);

    // Red vignette overlay
    const vignette = this.add.graphics();
    vignette.fillStyle(0x8e0000, 0.15);
    vignette.fillRect(0, 0, width, height);

    // Road lines
    for (let i = 0; i < 12; i++) {
      this.add.rectangle(width / 2, 60 + i * 76, 6, 42, 0xffffff, 0.2);
    }

    this.add.text(width / 2, 32, `⚔️ BOSS LEVEL ${LevelManager.currentLevel}`, {
      fontSize: '26px', fill: '#e74c3c', fontFamily: 'Arial', fontStyle: 'bold',
      stroke: '#000', strokeThickness: 4
    }).setOrigin(0.5).setDepth(5);

    this.add.text(width / 2, 68, 'Defeat the Boss!  SPACE or Tap to shoot', {
      fontSize: '13px', fill: '#ecf0f1', fontFamily: 'Arial', stroke: '#000', strokeThickness: 2
    }).setOrigin(0.5).setDepth(5);

    // ---- BOSS CAR ----
    if (this.textures.exists('car_boss')) {
      this.bossCar = this.physics.add.image(width / 2, 200, 'car_boss');
      this.bossCar.setDisplaySize(66, 110);
      this.bossCar.setFlipY(true); // Facing down toward player
    } else {
      this.bossCar = this.add.rectangle(width / 2, 200, 55, 90, 0x8e44ad);
      this.physics.add.existing(this.bossCar);
    }
    this.bossCar.setDepth(10);
    this.bossCar.body.setVelocityX(90);

    // Boss HP bar
    this.bossHP    = 5;
    this.bossHPMax = 5;
    this.add.rectangle(width / 2, 148, 210, 16, 0x333333).setDepth(14);
    this.bossHPBar = this.add.rectangle(width / 2 - 100, 148, 200, 12, 0xe74c3c)
      .setDepth(15).setOrigin(0, 0.5);

    this.bossHPText = this.add.text(width / 2, 148, `❤️ ${this.bossHP}/${this.bossHPMax}`, {
      fontSize: '13px', fill: '#fff', fontFamily: 'Arial'
    }).setOrigin(0.5).setDepth(16);

    // ---- PLAYER CAR ----
    if (this.textures.exists('car_player')) {
      this.playerCar = this.physics.add.image(width / 2, height - 140, 'car_player');
      this.playerCar.setDisplaySize(52, 90);
    } else {
      this.playerCar = this.add.rectangle(width / 2, height - 140, 44, 76, 0xe67e22);
      this.physics.add.existing(this.playerCar);
    }
    this.playerCar.setCollideWorldBounds(true);
    this.playerCar.setDepth(10);

    // Bullets group
    this.bullets  = this.physics.add.group();
    this.lastShot = 0;

    // ---- HUD ----
    this.add.rectangle(width / 2, 58, width, 48, 0x000000, 0.45).setDepth(13);
    this.coinText = this.add.text(12, 48, `💰 ${Currency.getCoins()}`, {
      fontSize: '17px', fill: '#f1c40f', fontFamily: 'Arial', stroke: '#000', strokeThickness: 2
    }).setDepth(14);

    // Mute button
    this.muteBtn = this.add.text(width - 12, 50, '🔊', { fontSize: '22px' })
      .setOrigin(1, 0.5).setDepth(14).setInteractive({ useHandCursor: true });
    this.muteBtn.on('pointerdown', () => {
      const muted = AudioManager.toggleMute();
      this.muteBtn.setText(muted ? '🔇' : '🔊');
    });

    // ---- CONTROLS ----
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd    = this.input.keyboard.addKeys('W,A,S,D,SPACE');

    this.input.on('pointermove', (ptr) => {
      if (ptr.isDown) this.playerCar.x = Phaser.Math.Clamp(ptr.x, 28, width - 28);
    });
    this.input.on('pointerdown', () => this.shoot());

    this.finished = false;
  }

  update(time, delta) {
    if (this.finished) return;
    const { width } = this.scale;

    // Player movement
    const spd = 5;
    if (this.cursors.left.isDown  || this.wasd.A.isDown) this.playerCar.x -= spd;
    if (this.cursors.right.isDown || this.wasd.D.isDown) this.playerCar.x += spd;
    this.playerCar.x = Phaser.Math.Clamp(this.playerCar.x, 28, width - 28);

    // Shoot on SPACE
    if (Phaser.Input.Keyboard.JustDown(this.wasd.SPACE)) this.shoot();

    // Boss bounces left-right
    if (this.bossCar.x <= 40 || this.bossCar.x >= width - 40) {
      this.bossCar.body.setVelocityX(-this.bossCar.body.velocity.x);
    }

    // Boss slowly moves down
    this.bossCar.y = Phaser.Math.Clamp(this.bossCar.y + 0.3, 160, 320);

    // Check bullet hits boss
    this.bullets.getChildren().forEach((bullet) => {
      if (!bullet.active) return;
      if (Phaser.Geom.Intersects.RectangleToRectangle(bullet.getBounds(), this.bossCar.getBounds())) {
        bullet.destroy();
        this.hitBoss();
      }
      if (bullet.y < -20) bullet.destroy();
    });

    // Boss hits player
    if (Phaser.Geom.Intersects.RectangleToRectangle(
      this.playerCar.getBounds(), this.bossCar.getBounds()
    )) {
      this.cameras.main.shake(280, 0.025);
      AudioManager.playCrash();
    }
  }

  shoot() {
    if (this.finished) return;
    AudioManager.playShoot();

    const bullet = this.add.rectangle(this.playerCar.x, this.playerCar.y - 55, 7, 22, 0xf1c40f);
    bullet.setDepth(12);
    this.physics.add.existing(bullet);
    bullet.body.setVelocityY(-520);
    this.bullets.add(bullet);

    // Muzzle flash
    const flash = this.add.circle(this.playerCar.x, this.playerCar.y - 60, 10, 0xffffff, 0.9).setDepth(13);
    this.time.delayedCall(80, () => flash.destroy());
  }

  hitBoss() {
    this.bossHP--;
    AudioManager.playBossHit();

    const pct = this.bossHP / this.bossHPMax;
    this.bossHPBar.setScale(pct, 1);
    this.bossHPText.setText(`❤️ ${this.bossHP}/${this.bossHPMax}`);
    this.cameras.main.shake(140, 0.018);

    // Boss flash red on hit
    this.tweens.add({
      targets: this.bossCar, alpha: 0.3, yoyo: true, duration: 100, repeat: 1
    });

    if (this.bossHP <= 0) this.bossDefeated();
  }

  bossDefeated() {
    if (this.finished) return;
    this.finished = true;
    AudioManager.playBossDefeated();

    const reward = 200;
    Currency.add(reward);
    LevelManager.nextLevel();

    const { width, height } = this.scale;

    // Explosion effect on boss
    this.cameras.main.shake(500, 0.04);
    this.bossCar.setVisible(false);

    for (let i = 0; i < 12; i++) {
      const ex = this.add.circle(
        this.bossCar.x + Phaser.Math.Between(-50, 50),
        this.bossCar.y + Phaser.Math.Between(-50, 50),
        Phaser.Math.Between(8, 24), 0xf39c12
      ).setDepth(20);
      this.tweens.add({ targets: ex, alpha: 0, scale: 2.5, duration: 600, onComplete: () => ex.destroy() });
    }

    this.time.delayedCall(700, () => {
      this.add.rectangle(width / 2, height / 2, width - 30, 360, 0x0d0d2e, 0.97)
        .setDepth(25).setStrokeStyle(2, 0xf39c12);

      this.add.text(width / 2, height / 2 - 130, '🏆 BOSS DEFEATED!', {
        fontSize: '30px', fill: '#f1c40f', fontFamily: 'Arial', fontStyle: 'bold',
        stroke: '#000', strokeThickness: 4
      }).setOrigin(0.5).setDepth(26);

      this.add.text(width / 2, height / 2 - 70, `+${reward} 💰 Bonus Coins`, {
        fontSize: '22px', fill: '#2ecc71', fontFamily: 'Arial'
      }).setOrigin(0.5).setDepth(26);

      this.add.text(width / 2, height / 2 - 25, '🚗 New Car Unlocked!', {
        fontSize: '20px', fill: '#e74c3c', fontFamily: 'Arial', fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(26);

      this.add.text(width / 2, height / 2 + 20, `Total Coins: 💰 ${Currency.getCoins()}`, {
        fontSize: '18px', fill: '#f1c40f', fontFamily: 'Arial'
      }).setOrigin(0.5).setDepth(26);

      const contBtn = this.add.text(width / 2, height / 2 + 100, 'CONTINUE ➡', {
        fontSize: '24px', fill: '#fff', backgroundColor: '#8e44ad',
        padding: { x: 24, y: 12 }, fontFamily: 'Arial', fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(26).setInteractive({ useHandCursor: true });

      contBtn.on('pointerdown', () => this.scene.start('MainMenuScene'));

      const menuBtn = this.add.text(width / 2, height / 2 + 158, '🏠 Main Menu', {
        fontSize: '17px', fill: '#95a5a6', fontFamily: 'Arial'
      }).setOrigin(0.5).setDepth(26).setInteractive({ useHandCursor: true });
      menuBtn.on('pointerdown', () => this.scene.start('MainMenuScene'));
    });
  }
}
