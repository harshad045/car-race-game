// =============================================
// GameScene.js — Main racing gameplay
// =============================================

class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  create() {
    const { width, height } = this.scale;
    const map = LevelManager.getCurrentMap();

    // Background (track color based on map)
    const mapColors = {
      city:       0x2c3e50,
      beach:      0x1abc9c,
      underwater: 0x2980b9,
      sky:        0x85c1e9
    };
    this.add.rectangle(width / 2, height / 2, width, height, mapColors[map] || 0x2c3e50);

    // Map label
    this.add.text(width / 2, 40, `🗺️ ${map.toUpperCase()} ROAD — Level ${LevelManager.currentLevel}`, {
      fontSize: '18px', fill: '#fff', fontFamily: 'Arial'
    }).setOrigin(0.5);

    // Road lines (simple visual)
    for (let i = 0; i < 10; i++) {
      this.add.rectangle(width / 2, 100 + i * 80, 10, 50, 0xffffff, 0.6);
    }

    // Player car
    this.playerCar = this.add.rectangle(width / 2, height - 150, 40, 70, 0xe74c3c);
    this.physics.add.existing(this.playerCar);
    this.playerCar.body.setCollideWorldBounds(true);

    // Enemy cars (5 per level)
    this.enemyCars = [];
    for (let i = 0; i < LevelManager.carsPerLevel; i++) {
      const ex = Phaser.Math.Between(60, width - 60);
      const ey = -100 - i * 160;
      const enemy = this.add.rectangle(ex, ey, 38, 65, 0x3498db);
      this.physics.add.existing(enemy);
      enemy.body.setVelocityY(Phaser.Math.Between(150, 280));
      this.enemyCars.push(enemy);
    }

    // Boost pickup
    this.boostItem = this.add.circle(
      Phaser.Math.Between(80, width - 80), Phaser.Math.Between(200, 500), 18, 0xf1c40f
    );
    this.physics.add.existing(this.boostItem, true);
    this.add.text(this.boostItem.x, this.boostItem.y, '⚡', {
      fontSize: '20px'
    }).setOrigin(0.5);

    // Obstacle
    this.obstacle = this.add.rectangle(
      Phaser.Math.Between(80, width - 80), Phaser.Math.Between(300, 600), 50, 20, 0xe67e22
    );
    this.physics.add.existing(this.obstacle, true);

    // Controls
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd    = this.input.keyboard.addKeys('W,A,S,D');

    // Touch / swipe
    this.input.on('pointermove', (ptr) => {
      if (ptr.isDown) {
        this.playerCar.x = Phaser.Math.Clamp(ptr.x, 25, width - 25);
      }
    });

    // HUD
    this.coinText  = this.add.text(10, 70, `💰 ${Currency.getCoins()}`, {
      fontSize: '18px', fill: '#f1c40f', fontFamily: 'Arial'
    });
    this.speedText = this.add.text(10, 95, '🚗 Speed: 0', {
      fontSize: '16px', fill: '#ecf0f1', fontFamily: 'Arial'
    });

    // Timing
    this.levelTimer   = 0;
    this.levelDuration = 30000; // 30 seconds per level
    this.speed         = 5;
    this.boosted       = false;
    this.finished      = false;

    // Level timer bar
    this.timerBar = this.add.rectangle(width / 2, height - 20, width - 20, 12, 0x2ecc71);
    this.timerBarBg = this.add.rectangle(width / 2, height - 20, width - 20, 12, 0x555555);
    this.timerBarBg.setDepth(0);
    this.timerBar.setDepth(1);
  }

  update(time, delta) {
    if (this.finished) return;

    const { width } = this.scale;
    const spd = this.boosted ? this.speed * 2 : this.speed;

    // Player movement
    if (this.cursors.left.isDown  || this.wasd.A.isDown) this.playerCar.x -= spd;
    if (this.cursors.right.isDown || this.wasd.D.isDown) this.playerCar.x += spd;
    if (this.cursors.up.isDown    || this.wasd.W.isDown) this.playerCar.y -= spd * 0.5;
    if (this.cursors.down.isDown  || this.wasd.S.isDown) this.playerCar.y += spd * 0.5;

    this.playerCar.x = Phaser.Math.Clamp(this.playerCar.x, 25, width - 25);

    this.speedText.setText(`🚗 Speed: ${Math.round(spd * 20)} km/h`);

    // Boost collision
    if (this.boostItem && Phaser.Geom.Intersects.RectangleToRectangle(
      this.playerCar.getBounds(), this.boostItem.getBounds()
    )) {
      this.boostItem.setVisible(false);
      this.boosted = true;
      this.time.delayedCall(3000, () => { this.boosted = false; });
      this.showToast('⚡ BOOST!');
    }

    // Obstacle collision
    if (this.obstacle && Phaser.Geom.Intersects.RectangleToRectangle(
      this.playerCar.getBounds(), this.obstacle.getBounds()
    )) {
      this.obstacle.setFillStyle(0xe74c3c);
      this.cameras.main.shake(300, 0.02);
    }

    // Enemy collision
    for (const enemy of this.enemyCars) {
      if (Phaser.Geom.Intersects.RectangleToRectangle(
        this.playerCar.getBounds(), enemy.getBounds()
      )) {
        this.cameras.main.shake(200, 0.015);
      }
      // Respawn when off screen
      if (enemy.y > this.scale.height + 80) {
        enemy.y = -80;
        enemy.x = Phaser.Math.Between(50, width - 50);
      }
    }

    // Level timer
    this.levelTimer += delta;
    const progress = 1 - (this.levelTimer / this.levelDuration);
    this.timerBar.setScale(Math.max(progress, 0), 1);

    if (this.levelTimer >= this.levelDuration) {
      this.finishLevel();
    }
  }

  finishLevel() {
    if (this.finished) return;
    this.finished = true;

    const reward = LevelManager.getCoinsReward();
    Currency.add(reward);
    LevelManager.nextLevel();

    const { width, height } = this.scale;
    this.add.rectangle(width / 2, height / 2, width - 60, 320, 0x1a1a2e, 0.95).setDepth(10);

    this.add.text(width / 2, height / 2 - 100, '🏁 LEVEL COMPLETE!', {
      fontSize: '28px', fill: '#2ecc71', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(11);

    this.add.text(width / 2, height / 2 - 40, `+${reward} 💰 Coins`, {
      fontSize: '24px', fill: '#f1c40f', fontFamily: 'Arial'
    }).setOrigin(0.5).setDepth(11);

    // Surprise box check
    if (LevelManager.isSurpriseBoxLevel()) {
      this.add.text(width / 2, height / 2 + 10, '🎁 SURPRISE BOX!', {
        fontSize: '22px', fill: '#e74c3c', fontFamily: 'Arial', fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(11);
    }

    const nextBtn = this.add.text(width / 2, height / 2 + 80, 'NEXT LEVEL ➡', {
      fontSize: '22px', fill: '#fff', backgroundColor: '#27ae60',
      padding: { x: 20, y: 10 }, fontFamily: 'Arial'
    }).setOrigin(0.5).setDepth(11).setInteractive({ useHandCursor: true });

    nextBtn.on('pointerdown', () => {
      if (LevelManager.isBossLevel()) {
        this.scene.start('BossLevelScene');
      } else {
        this.scene.restart();
      }
    });
  }

  showToast(msg) {
    const toast = this.add.text(this.scale.width / 2, 160, msg, {
      fontSize: '22px', fill: '#f1c40f', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(20);

    this.tweens.add({
      targets: toast, alpha: 0, y: 120, duration: 1500,
      onComplete: () => toast.destroy()
    });
  }
}
