// =============================================
// MainMenuScene.js — Start, Garage, Settings
// =============================================

class MainMenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainMenuScene' });
  }

  create() {
    const { width, height } = this.scale;

    // Background
    this.add.rectangle(width / 2, height / 2, width, height, 0x1a1a2e);

    // Title
    this.add.text(width / 2, 160, '🏎️ CAR RACE', {
      fontSize: '48px',
      fill: '#f39c12',
      fontFamily: 'Arial',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    this.add.text(width / 2, 220, `Level ${LevelManager.currentLevel}`, {
      fontSize: '22px',
      fill: '#ecf0f1',
      fontFamily: 'Arial'
    }).setOrigin(0.5);

    // Coin display
    this.add.text(width / 2, 260, `💰 ${Currency.getCoins()} Coins`, {
      fontSize: '20px',
      fill: '#f1c40f',
      fontFamily: 'Arial'
    }).setOrigin(0.5);

    // START Button
    const startBtn = this.add.text(width / 2, 420, '▶  START', {
      fontSize: '32px',
      fill: '#ffffff',
      backgroundColor: '#27ae60',
      padding: { x: 30, y: 15 },
      fontFamily: 'Arial',
      fontStyle: 'bold'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    startBtn.on('pointerdown', () => {
      if (LevelManager.isBossLevel()) {
        this.scene.start('BossLevelScene');
      } else {
        this.scene.start('GameScene');
      }
    });

    startBtn.on('pointerover', () => startBtn.setStyle({ fill: '#f1c40f' }));
    startBtn.on('pointerout',  () => startBtn.setStyle({ fill: '#ffffff' }));

    // GARAGE Button
    const garageBtn = this.add.text(width / 2, 530, '🔧  GARAGE', {
      fontSize: '26px',
      fill: '#ffffff',
      backgroundColor: '#2980b9',
      padding: { x: 25, y: 12 },
      fontFamily: 'Arial'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    garageBtn.on('pointerdown', () => this.scene.start('GarageScene'));
    garageBtn.on('pointerover', () => garageBtn.setStyle({ fill: '#f1c40f' }));
    garageBtn.on('pointerout',  () => garageBtn.setStyle({ fill: '#ffffff' }));

    // SETTINGS Button
    const settingsBtn = this.add.text(width / 2, 620, '⚙️  SETTINGS', {
      fontSize: '22px',
      fill: '#bdc3c7',
      fontFamily: 'Arial'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    settingsBtn.on('pointerdown', () => console.log('Settings - Coming Soon'));
  }
}
