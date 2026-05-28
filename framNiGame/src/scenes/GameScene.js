/**
 * ============================================================
 * GameScene.js — Bản Đồ Nông Trại Mở Rộng (Phase 4 Ready)
 * ============================================================
 *
 * Bản đồ: 2400 × 1200 px (rộng x3, cao x2 so với Phase 1)
 * Camera: Bám theo Player (chú mèo)
 *
 * Quy hoạch bản đồ:
 *  ┌──────────────────────────────────────────────────────────┐
 *  │  [Rào gỗ]                                    [Rào gỗ]  │
 *  │  NÔNG TRẠI TRÁI     [NHÀ CHÍNH]    NÔNG TRẠI PHẢI      │
 *  │  (3 workers)        (giữa map)     (3 workers)          │
 *  │  10 farm spots      x=1200,y=600   10 farm spots        │
 *  └──────────────────────────────────────────────────────────┘
 *
 * Assets (Sprout Lands):
 *  - player_walk: Basic Charakter Spritesheet.png (192x192, 48x48/frame)
 *  - plants:      Basic Plants.png (96x32, 16x16/frame)
 *  - tilled_dirt: Tilled_Dirt.png (128x128, 16x16/frame)
 *  - grass_tile:  Grass.png
 *  - fence:       Fences.png
 *
 * Giữ nguyên từ Phase 1:
 *  - Cơ chế hitbox Geom.Rectangle + Intersects
 *  - Cơ chế physics fence (rectangle + physics.add.existing)
 *  - React event bridge (game.events.emit)
 */

import Phaser from 'phaser';
import Player from '../entities/Player';
import Worker from '../entities/Worker';
import Crop   from '../entities/Crop';

// ── Kích thước thế giới game (Thu gọn cho vừa vặn) ──
const WORLD_W = 1200;
const WORLD_H = 800;

// ── Trung tâm nhà chính ──
const HOME_X = WORLD_W / 2;
const HOME_Y = 180;

// ── Farm Zone duy nhất ──
const MAIN_ZONE = { x: 100, y: 350, width: 1000, height: 400 };

// ── Farm Spots: 10 ô đất giữa bản đồ ──
const ALL_SPOTS = [
  [300, 450], [450, 450], [600, 450], [750, 450], [900, 450],
  [300, 600], [450, 600], [600, 600], [750, 600], [900, 600]
];

export default class GameScene extends Phaser.Scene {
  constructor() { super({ key: 'GameScene' }); }

  // ═══════════════════════════════════════════════
  //  PRELOAD
  // ═══════════════════════════════════════════════
  preload() {
    const base = 'Sprout Lands - Sprites - Basic pack';

    // Nhân vật mèo (Player)
    this.load.spritesheet('player_walk',
      `${base}/Characters/Basic Charakter Spritesheet.png`,
      { frameWidth: 48, frameHeight: 48 }
    );

    // Cây trồng (Basic Plants: 96×32, frame 16×16)
    this.load.spritesheet('plants',
      `${base}/Objects/Basic Plants.png`,
      { frameWidth: 16, frameHeight: 16 }
    );

    // Đất trồng (Tilled Dirt: 128×128, frame 16×16)
    this.load.spritesheet('tilled_dirt',
      `${base}/Tilesets/Tilled Dirt.png`,
      { frameWidth: 16, frameHeight: 16 }
    );

    // Nền cỏ (Grass: 176×112)
    this.load.image('grass_tile', `${base}/Tilesets/Grass.png`);

    // Nhà chính (Dùng hình ảnh nguyên khối thay vì tileset)
    this.load.image('house', `${base}/Objects/Free_Chicken_House.png`);

    // Rương vàng
    this.load.spritesheet('chest',
      `${base}/Objects/Chest.png`,
      { frameWidth: 48, frameHeight: 48 }
    );
  }

  // ═══════════════════════════════════════════════
  //  CREATE
  // ═══════════════════════════════════════════════
  create() {
    // ── Dữ liệu game ──
    this.crops         = [];
    this.money         = 0;
    this.occupiedSpots = new Set();

    // ── Physics world bounds ──
    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);

    // ── Nền cỏ phủ toàn bộ bản đồ ──
    this._drawBackground();

    // ── Khu đất trồng ──
    this._drawFarmZones();

    // ── Nhà chính ở giữa ──
    this._buildCentralHouse();

    // ── Player (chú mèo) — spawn ở lối vào nhà ──
    this.player = new Player(this, HOME_X, HOME_Y + 120);

    // ── Workers ──
    this._spawnWorkers();

    // ── Colliders ──
    this._setupColliders();

    // ── Attack overlap ──
    this._setupAttackOverlap();

    // ── Timer tự động mọc hạt giống (chuyển từ Worker sang Scene) ──
    this.time.addEvent({
      delay: 4000, loop: true, callbackScope: this,
      callback: () => {
        const spot = this.getFreeSowingSpot();
        if (spot) this.addCrop(spot[0], spot[1]);
      },
    });

    // ── Camera theo Player ──
    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
    this.cameras.main.startFollow(this.player.sprite, true, 0.1, 0.1);
    this.cameras.main.setZoom(1.2); // Giảm zoom xuống 1.2 cho thoáng

    // ── HUD Worker (camera-fixed) ──
    this._buildWorkerHUD();

    // ── Tutorial ──
    this._buildTutorial();
  }

  // ═══════════════════════════════════════════════
  //  UPDATE
  // ═══════════════════════════════════════════════
  update() {
    this.player.update();
    this.workers.forEach(w => w.update());
    this._updateWorkerHUD();
  }

  // ═══════════════════════════════════════════════
  //  PUBLIC API cho Worker
  // ═══════════════════════════════════════════════
  getCropsNeedingWater() {
    return this.crops.filter(c => !c.isDestroyed && !c.isTargeted && c.stage !== 'MATURE');
  }

  getFreeSowingSpot() {
    const available = ALL_SPOTS.filter(([x,y]) => !this.occupiedSpots.has(`${x},${y}`));
    if (!available.length) return null;
    return Phaser.Utils.Array.GetRandom(available);
  }

  addCrop(x, y) {
    const crop = new Crop(this, x, y);
    this.crops.push(crop);
    this.occupiedSpots.add(`${x},${y}`);
  }

  removeCrop(crop) {
    if (crop.isDestroyed) return;
    const key = `${Math.round(crop.sprite.x)},${Math.round(crop.sprite.y)}`;
    this.crops = this.crops.filter(c => c !== crop);
    this.occupiedSpots.delete(key);
    this.money += 20;
    this.game.events.emit('money-update', this.money);
    crop.destroy();
  }

  // ═══════════════════════════════════════════════
  //  PRIVATE: Dựng cảnh quan
  // ═══════════════════════════════════════════════

  /** Nền cỏ phủ toàn bộ thế giới */
  _drawBackground() {
    this.add.tileSprite(WORLD_W/2, WORLD_H/2, WORLD_W, WORLD_H, 'grass_tile')
      .setDepth(0);
  }

  /** Khu đất trồng: vẽ nền đất nâu sẫm */
  _drawFarmZones() {
    const gfx = this.add.graphics().setDepth(1);
    gfx.fillStyle(0x6b4c30, 0.3); // Nền mờ cho cả khu
    gfx.fillRoundedRect(MAIN_ZONE.x, MAIN_ZONE.y, MAIN_ZONE.width, MAIN_ZONE.height, 16);

    // Tilled dirt tại mỗi ô trồng (Vẽ bằng code cho đẹp, không bị lỗi frame ảnh)
    ALL_SPOTS.forEach(([x, y]) => {
      gfx.fillStyle(0x5a3b22, 0.8);
      gfx.fillRoundedRect(x - 24, y - 24, 48, 48, 8);
      // Điểm xuyết vài hạt đất
      gfx.fillStyle(0x4a2b12, 1);
      gfx.fillCircle(x - 10, y - 10, 2);
      gfx.fillCircle(x + 12, y + 8, 3);
      gfx.fillCircle(x - 5, y + 15, 2);
    });
  }

  /** Nhà gỗ trung tâm */
  _buildCentralHouse() {
    const house = this.add.image(HOME_X, HOME_Y, 'house');
    house.setScale(2.5).setDepth(2);
  }

  /** Workers: 3 Nông dân da đen */
  _spawnWorkers() {
    this.workers = [
      new Worker(this, 300, 450, 0, MAIN_ZONE),
      new Worker(this, 600, 500, 1, MAIN_ZONE),
      new Worker(this, 900, 450, 2, MAIN_ZONE),
    ];
  }

  // ═══════════════════════════════════════════════
  //  PRIVATE: Colliders (giữ nguyên cơ chế Phase 1)
  // ═══════════════════════════════════════════════
  _setupColliders() {
    const ps  = this.player.sprite;
    const wss = this.workers.map(w => w.sprite);

    for (let i = 0; i < wss.length; i++)
      for (let j = i+1; j < wss.length; j++)
        this.physics.add.collider(wss[i], wss[j]);
    wss.forEach(ws => this.physics.add.collider(ps, ws));
  }

  _setupAttackOverlap() {
    this.events.on('player-attack', (hitboxRect) => {
      // Check Worker hit
      this.workers.forEach(w => {
        const b = w.sprite.getBounds();
        if (Phaser.Geom.Intersects.RectangleToRectangle(hitboxRect, b)) w.onHit();
      });
      // Check Crop thu hoạch
      [...this.crops].forEach(crop => {
        if (crop.isDestroyed || crop.stage !== 'MATURE') return;
        if (Phaser.Geom.Intersects.RectangleToRectangle(hitboxRect, crop.getBounds()))
          this.removeCrop(crop);
      });
    });
  }
  // ═══════════════════════════════════════════════
  //  HUD (cố định theo camera, không cuộn theo map)
  // ═══════════════════════════════════════════════
  _buildWorkerHUD() {
    const bg = this.add.rectangle(120, 72, 230, 80, 0x000000, 0.65)
      .setOrigin(0.5).setStrokeStyle(1,0xffffff,0.15).setDepth(20)
      .setScrollFactor(0);

    this.add.text(16, 16, '👷 WORKERS (3)', {
      fontSize: '11px', fontFamily: 'monospace', color: '#e2b96f', fontStyle: 'bold',
    }).setDepth(21).setScrollFactor(0);

    this._workerTexts = this.workers.map((w, i) =>
      this.add.text(16, 32 + i * 14, this._workerLabel(w), {
        fontSize: '10px', fontFamily: 'monospace', color: '#e0e0e0',
      }).setDepth(21).setScrollFactor(0)
    );
  }

  _workerLabel(w) {
    const filled = Math.round(w.motivationValue / 10);
    const bar    = '█'.repeat(filled) + '░'.repeat(10 - filled);
    const stIcon = { Wandering:'🚶', MovingToCrop:'🏃', Watering:'🚿', Slacking:'💀', Panic:'😱' };
    return `W${w.id} ${stIcon[w.currentState] || '?'} ${bar}`;
  }

  _updateWorkerHUD() {
    this.workers.forEach((w, i) => this._workerTexts[i].setText(this._workerLabel(w)));
  }

  /** Tutorial popup — ẩn sau 8 giây */
  _buildTutorial() {
    const cam = this.cameras.main;
    // Đặt ở giữa màn hình (dùng scrollFactor=0)
    const lines = [
      'WASD: Di chuyển Mèo  |  SPACE: Vung đòn / Thu hoạch',
      'Worker 🚶 lang thang, tự đi gieo hạt & tưới nước',
      '💀 Lười biếng → chém đánh thức  |  😱 Trúng đòn → chạy loạn!',
    ];

    const panel = this.add.rectangle(
      cam.width / 2, cam.height - 70, 640, 60, 0x000000, 0.8
    ).setStrokeStyle(1, 0xe2b96f, 0.7).setDepth(30).setScrollFactor(0);

    const texts = lines.map((line, i) =>
      this.add.text(cam.width/2, cam.height - 82 + i*18, line, {
        fontSize: '11px', fontFamily: 'monospace',
        color: ['#7fb8e8','#8fe87f','#f8b878'][i],
      }).setOrigin(0.5, 0).setDepth(31).setScrollFactor(0)
    );

    const closeAll = () => [panel, ...texts].forEach(o => o.destroy());
    this.input.keyboard.once('keydown', closeAll);
    this.time.delayedCall(8000, closeAll);
  }
}
