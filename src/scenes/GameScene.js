// =============================================
// GameScene.js — Main racing gameplay with real sprites & audio
// =============================================

class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  create() {
    const { width, height } = this.scale;
    const map = LevelManager.getCurrentMap();

    AudioManager.resume();

    // ---- TRACK BACKGROUND ----
    const trackKey = `track_${map}`;
    if (this.textures.exists(trackKey)) {
      const bg = this.add.image(width / 2, height / 2, trackKey);
      bg.setDisplaySize(width, height);
    } else {
      const mapColors = { city: 0x2c3e50, beach: 0x1abc9c, underwater: 0x2980b9, sky: 0x85c1e9 };
      this.add.rectangle(width / 2, height / 2, width, height, mapColors[map] || 0x2c3e50);
    }

    // ---- ROAD LINES (overlaid on track) ----
    const laneX = width / 2;
    for (let i = 0; i < 12; i++) {
      this.add.rectangle(laneX, 60 + i * 76, 6, 42, 0xffffff, 0.35);
    }

    // Level label
    this.add.text(width / 2, 28, `🗺️ ${map.toUpperCase()} — Level ${LevelManager.currentLevel}`, {
      fontSize: '16px', fill: '#fff', fontFamily: 'Arial',
      stroke: '#000', strokeThickness: 3
    }).setOrigin(0.5).setDepth(5);

    // ---- PLAYER CAR ----
    if (this.textures.exists('car_player')) {
      this.playerCar = this.physics.add.image(width / 2, height - 150, 'car_player');
      this.playerCar.setDisplaySize(52, 90);
    } else {
      this.playerCar = this.add.rectangle(width / 2, height - 150, 44, 76, 0xe74c3c);
      this.physics.add.existing(this.playerCar);
    }
    this.playerCar.setCollideWorldBounds(true);
    this.playerCar.setDepth(10);

    // ---- ENEMY CARS ----
    this.enemyCars = [];
    const lanePositions = [
      width * 0.2, width * 0.35, width * 0.5, width * 0.65, width * 0.8
    ];
    Phaser.Utils.Array.Shuffle(lanePositions);
    for (let i = 0; i < LevelManager.carsPerLevel; i++) {
      const ex = lanePositions[i % lanePositions.length];
      const ey = -120 - i * 200; // Well spread out vertically
      let enemy;
      if (this.textures.exists('car_enemy')) {
        enemy = this.physics.add.image(ex, ey, 'car_enemy');
        enemy.setDisplaySize(46, 80);
      } else {
        enemy = this.add.rectangle(ex, ey, 42, 72, 0x3498db);
        this.physics.add.existing(enemy);
      }
      enemy.body.setVelocityY(Phaser.Math.Between(130, 260));
      enemy.setDepth(9);
      this.enemyCars.push(enemy);
    }

    // ---- BOOST PICKUP ----
    this.boostX = Phaser.Math.Between(80, width - 80);
    this.boostY = Phaser.Math.Between(220, 500);

    if (this.textures.exists('boost_icon')) {
      this.boostItem = this.physics.add.image(this.boostX, this.boostY, 'boost_icon');
      this.boostItem.setDisplaySize(44, 44);
      this.boostItem.setImmovable(true);
    } else {
      this.boostItem = this.add.circle(this.boostX, this.boostY, 20, 0xf1c40f);
      this.physics.add.existing(this.boostItem, true);
    }
    this.boostItem.setDepth(8);

    // Pulsing tween on boost
    this.tweens.add({
      targets: this.boostItem,
      scaleX: 1.2, scaleY: 1.2,
      yoyo: true, repeat: -1, duration: 500
    });

    // ---- OBSTACLE ----
    this.obstacle = this.add.rectangle(
      Phaser.Math.Between(80, width - 80),
      Phaser.Math.Between(300, 600),
      55, 22, 0xe67e22
    );
    this.physics.add.existing(this.obstacle, true);
    this.obstacle.setDepth(7);

    // ---- CONTROLS ----
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd    = this.input.keyboard.addKeys('W,A,S,D');
    this.input.on('pointermove', (ptr) => {
      if (ptr.isDown) {
        this.playerCar.x = Phaser.Math.Clamp(ptr.x, 28, width - 28);
      }
    });

    // ---- HUD ----
    // HUD shadow background
    this.add.rectangle(width / 2, 58, width, 48, 0x000000, 0.45).setDepth(14);

    this.coinText  = this.add.text(12, 44, `💰 ${Currency.getCoins()}`, {
      fontSize: '17px', fill: '#f1c40f', fontFamily: 'Arial', stroke: '#000', strokeThickness: 2
    }).setDepth(15);

    this.speedText = this.add.text(12, 66, '⚡ 0 km/h', {
      fontSize: '14px', fill: '#ecf0f1', fontFamily: 'Arial', stroke: '#000', strokeThickness: 2
    }).setDepth(15);

    // Mute button
    this.muteBtn = this.add.text(width - 12, 50, '🔊', {
      fontSize: '22px'
    }).setOrigin(1, 0.5).setDepth(15).setInteractive({ useHandCursor: true });
    this.muteBtn.on('pointerdown', () => {
      const muted = AudioManager.toggleMute();
      this.muteBtn.setText(muted ? '🔇' : '🔊');
      if (!muted) AudioManager.startEngine(this.speed / 10);
    });

    // Timer bar
    this.add.rectangle(width / 2, height - 16, width - 20, 10, 0x555555).setDepth(14);
    this.timerBar = this.add.rectangle(width / 2, height - 16, width - 20, 10, 0x2ecc71).setDepth(15);
    this.timerBar.setOrigin(0.5, 0.5);

    // ---- STATE ----
    this.levelTimer    = 0;
    this.levelDuration = 30000;
    this.speed         = 5;
    this.boosted       = false;
    this.finished      = false;

    // Start engine sound
    AudioManager.startEngine(0.5);
  }

  update(time, delta) {
    if (this.finished) return;

    const { width } = this.scale;
    const spd = this.boosted ? this.speed * 2.2 : this.speed;

    // Player movement
    if (this.cursors.left.isDown  || this.wasd.A.isDown) this.playerCar.x -= spd;
    if (this.cursors.right.isDown || this.wasd.D.isDown) this.playerCar.x += spd;
    if (this.cursors.up.isDown    || this.wasd.W.isDown) this.playerCar.y -= spd * 0.5;
    if (this.cursors.down.isDown  || this.wasd.S.isDown) this.playerCar.y += spd * 0.5;
    this.playerCar.x = Phaser.Math.Clamp(this.playerCar.x, 28, width - 28);

    const kmh = Math.round(spd * 22);
    this.speedText.setText(`⚡ ${kmh} km/h`);
    AudioManager.updateEngineSpeed(spd / 12);

    // Boost collision
    if (this.boostItem && this.boostItem.active && Phaser.Geom.Intersects.RectangleToRectangle(
      this.playerCar.getBounds(), this.boostItem.getBounds()
    )) {
      this.boostItem.setVisible(false);
      this.boostItem.setActive(false);
      this.boosted = true;
      AudioManager.playBoost();
      this.showToast('⚡ BOOST!', '#f1c40f');
      this.time.delayedCall(3000, () => { this.boosted = false; });
    }

    // Obstacle collision
    if (this.obstacle && Phaser.Geom.Intersects.RectangleToRectangle(
      this.playerCar.getBounds(), this.obstacle.getBounds()
    )) {
      this.cameras.main.shake(220, 0.018);
      AudioManager.playCrash();
      this.showToast('💥 Watch out!', '#e74c3c');
    }

    // Enemy cars
    for (const enemy of this.enemyCars) {
      if (Phaser.Geom.Intersects.RectangleToRectangle(
        this.playerCar.getBounds(), enemy.getBounds()
      )) {
        this.cameras.main.shake(180, 0.014);
        AudioManager.playCrash();
      }
      if (enemy.y > this.scale.height + 100) {
        enemy.y = -100;
        enemy.x = Phaser.Math.Between(50, width - 50);
      }
    }

    // Level timer
    this.levelTimer += delta;
    const progress = Math.max(1 - this.levelTimer / this.levelDuration, 0);
    this.timerBar.setScale(progress, 1);

    // Change timer bar color as time runs out
    if (progress < 0.3) {
      this.timerBar.setFillStyle(0xe74c3c);
    } else if (progress < 0.6) {
      this.timerBar.setFillStyle(0xf39c12);
    }

    if (this.levelTimer >= this.levelDuration) {
      this.finishLevel();
    }
  }

  finishLevel() {
    if (this.finished) return;
    this.finished = true;
    AudioManager.stopEngine();
    AudioManager.playLevelComplete();

    const reward = LevelManager.getCoinsReward();
    Currency.add(reward);
    LevelManager.nextLevel();
    this.coinText.setText(`💰 ${Currency.getCoins()}`);

    const { width, height } = this.scale;

    // Panel
    this.add.rectangle(width / 2, height / 2, width - 40, 340, 0x0d0d2e, 0.96)
      .setDepth(20).setStrokeStyle(2, 0xf39c12);

    this.add.text(width / 2, height / 2 - 120, '🏁 LEVEL COMPLETE!', {
      fontSize: '28px', fill: '#2ecc71', fontFamily: 'Arial', fontStyle: 'bold',
      stroke: '#000', strokeThickness: 3
    }).setOrigin(0.5).setDepth(21);

    this.add.text(width / 2, height / 2 - 65, `+${reward} 💰 Coins`, {
      fontSize: '24px', fill: '#f1c40f', fontFamily: 'Arial'
    }).setOrigin(0.5).setDepth(21);

    this.add.text(width / 2, height / 2 - 25, `Level ${LevelManager.currentLevel - 1} → ${LevelManager.currentLevel}`, {
      fontSize: '18px', fill: '#bdc3c7', fontFamily: 'Arial'
    }).setOrigin(0.5).setDepth(21);

    if (LevelManager.isSurpriseBoxLevel()) {
      AudioManager.playSurpriseBox();
      this.add.text(width / 2, height / 2 + 15, '🎁 SURPRISE BOX UNLOCKED!', {
        fontSize: '20px', fill: '#e74c3c', fontFamily: 'Arial', fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(21);
    }

    const nextBtn = this.add.text(width / 2, height / 2 + 90, 'NEXT LEVEL ➡', {
      fontSize: '22px', fill: '#fff', backgroundColor: '#27ae60',
      padding: { x: 22, y: 12 }, fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(21).setInteractive({ useHandCursor: true });

    nextBtn.on('pointerdown', () => {
      if (LevelManager.isBossLevel()) {
        this.scene.start('BossLevelScene');
      } else {
        this.scene.restart();
      }
    });

    const menuBtn = this.add.text(width / 2, height / 2 + 145, '🏠 Main Menu', {
      fontSize: '17px', fill: '#95a5a6', fontFamily: 'Arial'
    }).setOrigin(0.5).setDepth(21).setInteractive({ useHandCursor: true });
    menuBtn.on('pointerdown', () => this.scene.start('MainMenuScene'));
  }

  showToast(msg, color = '#ffffff') {
    const toast = this.add.text(this.scale.width / 2, 160, msg, {
      fontSize: '22px', fill: color, fontFamily: 'Arial', fontStyle: 'bold',
      stroke: '#000', strokeThickness: 3
    }).setOrigin(0.5).setDepth(25);

    this.tweens.add({
      targets: toast, alpha: 0, y: 120, duration: 1400,
      onComplete: () => toast.destroy()
    });
  }

  shutdown() {
    AudioManager.stopEngine();
  }
}
