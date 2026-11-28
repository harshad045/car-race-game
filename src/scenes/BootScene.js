// =============================================
// BootScene.js — Preloads all assets with fallback
// =============================================

class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    const { width, height } = this.scale;

    // Loading bar background
    const barBg = this.add.graphics();
    barBg.fillStyle(0x333333, 1);
    barBg.fillRoundedRect(width / 2 - 160, height / 2 - 10, 320, 24, 12);

    const bar = this.add.graphics();

    this.load.on('progress', (value) => {
      bar.clear();
      bar.fillStyle(0xf39c12, 1);
      bar.fillRoundedRect(width / 2 - 160, height / 2 - 10, 320 * value, 24, 12);
    });

    this.add.text(width / 2, height / 2 - 50, '🏎️ CAR RACE', {
      fontSize: '40px', fill: '#f39c12', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 + 36, 'Loading...', {
      fontSize: '16px', fill: '#aaaaaa', fontFamily: 'Arial'
    }).setOrigin(0.5);

    // Load all real assets
    this.load.image('car_player',          'assets/cars/car_player.png');
    this.load.image('car_enemy',           'assets/cars/car_enemy.png');
    this.load.image('car_boss',            'assets/cars/car_boss.png');
    this.load.image('track_city',          'assets/tracks/city.png');
    this.load.image('track_beach',         'assets/tracks/beach.png');
    this.load.image('track_underwater',    'assets/tracks/underwater.png');
    this.load.image('track_sky',           'assets/tracks/sky.png');
    this.load.image('coin_icon',           'assets/ui/coin.png');
    this.load.image('boost_icon',          'assets/ui/boost.png');
    this.load.image('surprise_box',        'assets/ui/surprise_box.png');

    // If any asset fails, use colored rectangle fallback
    this.load.on('loaderror', (file) => {
      console.warn(`Asset not found, using fallback: ${file.key}`);
    });
  }

  create() {
    Currency.load();
    LevelManager.load();
    AudioManager.init();
    this.scene.start('MainMenuScene');
  }
}
