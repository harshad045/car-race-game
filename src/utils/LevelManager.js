// =============================================
// LevelManager.js — Handles level progression
// =============================================

const MAPS = ['city', 'beach', 'underwater', 'sky'];

const LevelManager = {
  currentLevel: 1,
  totalLevels: 20,
  bossEvery: 5,       // Boss level every 5 levels
  carsPerLevel: 5,
  coinsPerLevel: { min: 90, max: 100 },
  surpriseBoxEvery: 5,

  getCurrentMap() {
    // Map changes every 5 levels
    const mapIndex = Math.floor((this.currentLevel - 1) / 5) % MAPS.length;
    return MAPS[mapIndex];
  },

  isBossLevel() {
    return this.currentLevel % this.bossEvery === 0;
  },

  isSurpriseBoxLevel() {
    return this.currentLevel % this.surpriseBoxEvery === 0;
  },

  getCoinsReward() {
    return Math.floor(
      Math.random() * (this.coinsPerLevel.max - this.coinsPerLevel.min + 1)
    ) + this.coinsPerLevel.min;
  },

  nextLevel() {
    if (this.currentLevel < this.totalLevels) {
      this.currentLevel++;
      this.save();
    }
  },

  save() {
    localStorage.setItem('carrace_level', this.currentLevel);
  },

  load() {
    this.currentLevel = parseInt(localStorage.getItem('carrace_level') || '1', 10);
  }
};
