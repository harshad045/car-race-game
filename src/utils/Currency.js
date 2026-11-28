// =============================================
// Currency.js — Manages in-game coins/paisa
// =============================================

const Currency = {
  coins: 0,

  add(amount) {
    this.coins += amount;
    this.save();
    console.log(`Coins: ${this.coins}`);
  },

  spend(amount) {
    if (this.coins >= amount) {
      this.coins -= amount;
      this.save();
      return true;
    }
    return false; // Not enough coins
  },

  getCoins() {
    return this.coins;
  },

  save() {
    localStorage.setItem('carrace_coins', this.coins);
  },

  load() {
    this.coins = parseInt(localStorage.getItem('carrace_coins') || '0', 10);
  }
};
