// =============================================
// GarageScene.js — Car upgrades & accessories
// =============================================

const ACCESSORIES = [
  { id: 'engine_v1',   name: 'Engine V1',    basePrice: 30,  ability: 'Speed +10%' },
  { id: 'tyre_sport',  name: 'Sport Tyre',   basePrice: 30,  ability: 'Grip +10%'  },
  { id: 'colour_red',  name: 'Red Paint',    basePrice: 30,  ability: 'Style'      },
  { id: 'colour_blue', name: 'Blue Paint',   basePrice: 30,  ability: 'Style'      },
  { id: 'boost_turbo', name: 'Turbo Boost',  basePrice: 45,  ability: 'Boost +20%' },
];

class GarageScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GarageScene' });
    this.purchaseCounts = {};
  }

  create() {
    const { width, height } = this.scale;

    // Load purchase history
    const saved = JSON.parse(localStorage.getItem('carrace_purchases') || '{}');
    this.purchaseCounts = saved;

    // Background
    this.add.rectangle(width / 2, height / 2, width, height, 0x0d0d0d);

    // Title
    this.add.text(width / 2, 60, '🔧 GARAGE', {
      fontSize: '36px', fill: '#f39c12', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5);

    // Coin display
    this.coinText = this.add.text(width / 2, 110, `💰 ${Currency.getCoins()} Coins`, {
      fontSize: '20px', fill: '#f1c40f', fontFamily: 'Arial'
    }).setOrigin(0.5);

    // Accessories list
    ACCESSORIES.forEach((item, index) => {
      const y = 200 + index * 110;
      const count = this.purchaseCounts[item.id] || 0;
      const price = item.basePrice + count * 15;

      this.add.text(30, y, item.name, {
        fontSize: '20px', fill: '#ecf0f1', fontFamily: 'Arial'
      });
      this.add.text(30, y + 28, item.ability, {
        fontSize: '14px', fill: '#95a5a6', fontFamily: 'Arial'
      });

      const priceText = this.add.text(30, y + 50, `Price: ${price} coins`, {
        fontSize: '14px', fill: '#e74c3c', fontFamily: 'Arial'
      });

      const buyBtn = this.add.text(width - 40, y + 20, 'BUY', {
        fontSize: '18px', fill: '#fff', backgroundColor: '#27ae60',
        padding: { x: 14, y: 8 }, fontFamily: 'Arial'
      }).setOrigin(1, 0).setInteractive({ useHandCursor: true });

      buyBtn.on('pointerdown', () => {
        const currentCount = this.purchaseCounts[item.id] || 0;
        const currentPrice = item.basePrice + currentCount * 15;

        if (Currency.spend(currentPrice)) {
          this.purchaseCounts[item.id] = currentCount + 1;
          localStorage.setItem('carrace_purchases', JSON.stringify(this.purchaseCounts));
          const newPrice = item.basePrice + (currentCount + 1) * 15;
          priceText.setText(`Price: ${newPrice} coins`);
          this.coinText.setText(`💰 ${Currency.getCoins()} Coins`);
          this.showToast(`✅ ${item.name} purchased!`);
        } else {
          this.showToast('❌ Not enough coins!');
        }
      });
    });

    // Back button
    const backBtn = this.add.text(width / 2, height - 50, '← BACK', {
      fontSize: '22px', fill: '#bdc3c7', fontFamily: 'Arial'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    backBtn.on('pointerdown', () => this.scene.start('MainMenuScene'));
  }

  showToast(msg) {
    const toast = this.add.text(this.scale.width / 2, this.scale.height - 120, msg, {
      fontSize: '18px', fill: '#fff', backgroundColor: '#2c3e50',
      padding: { x: 16, y: 10 }, fontFamily: 'Arial'
    }).setOrigin(0.5).setAlpha(1);

    this.tweens.add({
      targets: toast, alpha: 0, duration: 2000, delay: 800,
      onComplete: () => toast.destroy()
    });
  }
}
