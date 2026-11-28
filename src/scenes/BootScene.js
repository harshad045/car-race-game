// =============================================
// BootScene.js — Preloads all assets
// =============================================

class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    // Loading bar UI
    const bar = this.add.graphics();
    const bg  = this.add.graphics();

    bg.fillStyle(0x222222, 1);
    bg.fillRect(90, 400, 300, 20);

    this.load.on('progress', (value) => {
      bar.clear();
      bar.fillStyle(0xf39c12, 1);
      bar.fillRect(90, 400, 300 * value, 20);
    });

    this.add.text(240, 370, 'Loading...', {
      fontSize: '20px', fill: '#ffffff', fontFamily: 'Arial'
    }).setOrigin(0.5);

    // ---- Placeholder colored rectangles as stand-in assets ----
    // Replace these with actual sprite sheets / images later

    // Cars (5 car colors)
    this.load.image('car_player',  'assets/cars/car_player.png');
    this.load.image('car_enemy',   'assets/cars/car_enemy.png');
    this.load.image('car_boss',    'assets/cars/car_boss.png');

    // Tracks
    this.load.image('track_city',       'assets/tracks/city.png');
    this.load.image('track_beach',      'assets/tracks/beach.png');
    this.load.image('track_underwater', 'assets/tracks/underwater.png');
    this.load.image('track_sky',        'assets/tracks/sky.png');

    // UI
    this.load.image('btn_start',    'assets/ui/btn_start.png');
    this.load.image('btn_garage',   'assets/ui/btn_garage.png');
    this.load.image('btn_settings', 'assets/ui/btn_settings.png');
    this.load.image('surprise_box', 'assets/ui/surprise_box.png');
    this.load.image('coin_icon',    'assets/ui/coin.png');
    this.load.image('boost_icon',   'assets/ui/boost.png');
  }

  create() {
    Currency.load();
    LevelManager.load();
    this.scene.start('MainMenuScene');
  }
}
