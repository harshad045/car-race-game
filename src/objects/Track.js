// =============================================
// Track.js — Track/road generator
// =============================================

class Track {
  constructor(scene, mapType = 'city') {
    this.scene   = scene;
    this.mapType = mapType;

    const mapColors = {
      city:       0x2c3e50,
      beach:      0x1abc9c,
      underwater: 0x2980b9,
      sky:        0x85c1e9
    };

    const { width, height } = scene.scale;
    // Background
    scene.add.rectangle(width / 2, height / 2, width, height, mapColors[mapType] || 0x2c3e50);

    // Road markings
    for (let i = 0; i < 12; i++) {
      scene.add.rectangle(width / 2, 80 + i * 75, 10, 45, 0xffffff, 0.5);
    }
  }
}
