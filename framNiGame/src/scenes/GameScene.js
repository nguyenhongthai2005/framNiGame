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

    // Vật thể trang trí cỏ (đá, bụi cỏ, hoa, nấm...): 144×80, frame 16×16
    this.load.spritesheet('grass_objects',
      `${base}/Objects/Basic Grass Biom things 1.png`,
      { frameWidth: 16, frameHeight: 16 }
    );

    // Hàng rào gỗ: 64×64, frame 16×16
    this.load.spritesheet('fences',
      `${base}/Tilesets/Fences.png`,
      { frameWidth: 16, frameHeight: 16 }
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

    // ── Trang trí cảnh quan (đá, cỏ dại, hoa...) ──
    this._drawDecorations();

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

  /** Nền cỏ phủ toàn bộ thế giới — seamless blended meadow */
  _drawBackground() {
    // Scale 2 → mỗi tile 16px hiển thị 32px trên màn
    const TILE_SCALE = 2;
    const tileSize = 16 * TILE_SCALE;
    // Thêm padding để tránh viền tối ở mép
    const PAD = 4;
    const cols = Math.ceil(WORLD_W / tileSize) + PAD;
    const rows = Math.ceil(WORLD_H / tileSize) + PAD;
    const offX = -PAD * tileSize / 2;
    const offY = -PAD * tileSize / 2;
    
    const map = this.make.tilemap({ tileWidth: 16, tileHeight: 16, width: cols, height: rows });
    const tileset = map.addTilesetImage('grass_tile', 'grass_tile', 16, 16);
    const layer = map.createBlankLayer('bg', tileset, offX, offY);
    
    // === Grass.png 176×112 = 11 cols × 7 rows ===
    // Phân tích RGB variance → nhóm tiles theo độ sáng:
    //   Sáng nhất (var=0-4):  12, 55, 56, 57, 67, 68       rgb~(191-192, 211-212, 112)
    //   Trung bình (var=6-24): 9, 16, 17, 19, 20, 27, 28, 30, 49, 50, 58, 59, 66, 69, 70, 71
    //   Đậm hơn (var=31-45):  1, 5, 6, 8, 11, 13, 15, 18, 23, 26, 29, 31, 32, 38, 39, 41, 42, 43, 48, 51, 52, 53
    
    // Dùng 3 nhóm trộn mềm — phần lớn là sáng/trung bình
    const brightTiles  = [12, 55, 56, 57, 67, 68];                     // sáng nhất
    const mediumTiles  = [9, 16, 17, 19, 20, 27, 28, 49, 50, 66, 71]; // trung bình
    const detailTiles  = [58, 59, 69, 70];                              // trung bình có chi tiết nhỏ (hoa cỏ)
    
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        // Simplex-like noise: dùng sin/cos pha trộn để tạo vùng sáng/tối mềm
        const noise = Math.sin(x * 0.7 + y * 0.3) * 0.3 
                    + Math.cos(x * 0.4 - y * 0.6) * 0.3 
                    + Math.random() * 0.4;
        
        if (noise > 0.55) {
          layer.putTileAt(Phaser.Math.RND.pick(brightTiles), x, y);
        } else if (noise > 0.2) {
          layer.putTileAt(Phaser.Math.RND.pick(mediumTiles), x, y);
        } else {
          layer.putTileAt(Phaser.Math.RND.pick(brightTiles), x, y);
        }
      }
    }
    
    // Rải 6% tile chi tiết hoa/cỏ nhỏ 
    for (let i = 0; i < cols * rows * 0.06; i++) {
      const rx = Phaser.Math.Between(0, cols - 1);
      const ry = Phaser.Math.Between(0, rows - 1);
      layer.putTileAt(Phaser.Math.RND.pick(detailTiles), rx, ry);
    }
    
    layer.setScale(TILE_SCALE).setDepth(0);
  }

  /** Khu đất trồng: dùng sprite pixel art */
  _drawFarmZones() {
    ALL_SPOTS.forEach(([x, y]) => {
      // Dùng frame 13 (ô đất nâu đã xới) — scale 2 cho pixel nhỏ hơn
      const dirt = this.add.sprite(x, y, 'tilled_dirt', 13);
      dirt.setScale(2).setDepth(1);
    });
  }

  /** Nhà gỗ trung tâm */
  _buildCentralHouse() {
    const house = this.add.image(HOME_X, HOME_Y, 'house');
    house.setScale(2.5).setDepth(2);
  }

  /**
   * Rải vật thể trang trí lên map
   * Spritesheet grass_objects: 144×80 = 9 cols × 5 rows = 45 frames (16×16)
   *
   * Frame map (đã xác minh bằng RGB analysis):
   * ─────────────────────────────────────────────────
   * TREES (2×2 composite, xanh lá đậm):
   *   Cây xanh lớn 1: TL=0, TR=1, BL=9, BR=10   (rgb~149-157, green dominant, 100-200px fill)
   *   Cây xanh lớn 2: TL=2, TR=3, BL=11, BR=12   (rgb~157-160, similar)
   *   Cây hồng (2×1): Top=4(~154px), Bot=13(~108px)  (green+brown trunk, pink canopy)
   *
   * SMALL OBJECTS (pink/red, ít pixel fill):
   *   5: Nấm hồng      (rgb 172,111,130  93px)
   *   6: Nấm/hoa hồng  (rgb 176,116,133  68px)
   *   7: Quả nho/berry  (rgb 133,95,148   33px) — tím
   *   8: Chùm berry     (rgb 133,95,148   66px) — tím
   *
   * PLANT DETAILS:
   *   14: Bụi cây nhỏ   (rgb 128,159,132  30px) — xanh, ít px
   *   15: Bụi cây nhỏ   (rgb 128,159,132  60px) — xanh
   *   16: Cỏ/lá nhỏ     (rgb 126,135,128  38px)
   *   17: Bụi/cỏ dày    (rgb 149,158,148  111px) — xanh xám, đầy
   *
   * FRUITS/FLOWERS:
   *   18: Cherry nhỏ     (rgb 174,106,123  26px) — đỏ/hồng
   *   19: Quả mọng       (rgb 151,116,123  39px)
   *   20: Bông hoa hồng  (rgb 183,146,152  134px) — hồng nhạt, nhiều px
   *   21: Hoa/nấm nâu    (rgb 184,142,111  49px)
   *   22: Bí ngô         (rgb 189,148,114  70px) — cam/nâu
   *   23: Hướng dương     (rgb 184,142,109  109px) — vàng/nâu
   *   24: Cỏ xanh nhỏ    (rgb 152,158,93   32px)
   *   25: Cỏ xanh TB     (rgb 160,166,97   65px)
   *   26: Hoa vàng lớn   (rgb 181,162,96   130px) — vàng
   *
   * ROCKS & STONES:
   *   27: Đá to (trái)   (rgb 142,155,132  200px) — xám/xanh, đầy
   *   28: Đá to (phải)   (rgb 140,175,137  200px) — xám/xanh, đầy
   *   29: Đá nhỏ đỏ      (rgb 162,94,118   14px)
   *   30: Sỏi nhỏ        (rgb 139,111,121  24px)
   *   31: Đá vừa xám     (rgb 178,144,152  160px) — xám nhạt, nhiều px
   *   32: Đá xanh rêu    (rgb 120,141,138  86px)
   *
   * GRASS CLUSTERS:
   *   33: Cỏ khô nhỏ     (rgb 161,145,120  32px) — nâu/vàng
   *   34: Cỏ khô TB      (rgb 165,151,120  65px)
   *   35: Bụi cỏ xanh    (rgb 118,148,94   88px) — xanh đậm
   *   36: Cỏ cao xanh    (rgb 153,187,143  137px) — xanh nhạt, cao
   *   37: Bụi rậm        (rgb 134,146,120  129px) — xanh đậm
   *   38: Cỏ cao variant  (rgb 155,190,144  145px)
   *   39: Lùm cỏ dày     (rgb 129,155,126  195px) — nhiều px nhất
   *   40: Hoa/lá nhỏ     (rgb 185,142,104  27px) — nâu/cam
   *   41: Đá/cỏ mix      (rgb 160,168,157  129px) — xám
   *   42: Sỏi xám        (rgb 151,158,149  48px)
   *   43: Cỏ lá xanh     (rgb 156,180,123  82px) — xanh lá
   *   44: Cỏ lá xanh lớn (rgb 157,181,123  125px)
   */
  _drawDecorations() {
    // Vùng cấm đặt decoration
    const EXCLUSION_ZONES = [
      { x: HOME_X - 70, y: HOME_Y - 70, w: 140, h: 140 },
    ];
    ALL_SPOTS.forEach(([sx, sy]) => {
      EXCLUSION_ZONES.push({ x: sx - 28, y: sy - 28, w: 56, h: 56 });
    });

    const isExcluded = (px, py) =>
      EXCLUSION_ZONES.some(z => px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h);

    // ── Helper: đặt sprite đơn ──
    const place = (frame, x, y, scale, depth = 1) => {
      const obj = this.add.image(x, y, 'grass_objects', frame);
      obj.setScale(scale).setDepth(depth);
      return obj;
    };

    // ── Helper: rải ngẫu nhiên ──
    const scatter = (frame, count, scaleMin, scaleMax, depth = 1, flipRandom = true) => {
      for (let i = 0; i < count; i++) {
        let px, py, attempts = 0;
        do {
          px = Phaser.Math.Between(40, WORLD_W - 40);
          py = Phaser.Math.Between(40, WORLD_H - 40);
          attempts++;
        } while (isExcluded(px, py) && attempts < 40);
        if (attempts >= 40) continue;
        const s = Phaser.Math.FloatBetween(scaleMin, scaleMax);
        const obj = place(frame, px, py, s, depth);
        if (flipRandom && Math.random() > 0.5) obj.setFlipX(true);
      }
    };

    // ── Helper: đặt cây composite 2×2 (4 frame ghép) ──
    const placeTree = (tl, tr, bl, br, x, y, scale, depth = 3) => {
      const half = 8 * scale; // nửa tile sau scale
      place(tl, x - half, y - half, scale, depth);
      place(tr, x + half, y - half, scale, depth);
      place(bl, x - half, y + half, scale, depth);
      place(br, x + half, y + half, scale, depth);
    };

    // ═══════════════════════════════════════════
    //  CÂY LỚN (composite 2×2, depth cao)
    // ═══════════════════════════════════════════
    // Cây xanh lớn 1 — góc trên trái
    placeTree(0, 1, 9, 10,  150, 150, 2.5, 3);
    // Cây xanh lớn 2 — giữa map bên trái
    placeTree(2, 3, 11, 12,  250, 420, 2.2, 3);
    // Thêm 1 cây ở góc dưới phải
    placeTree(0, 1, 9, 10,  950, 680, 2.0, 3);

    // Cây hồng nhỏ (2 frame dọc: top=4, bot=13)
    const placePinkTree = (x, y, scale) => {
      place(4, x, y - 8*scale, scale, 3);
      place(13, x, y + 8*scale, scale, 3);
    };
    placePinkTree(800, 320, 2.2);
    placePinkTree(420, 680, 2.0);

    // ═══════════════════════════════════════════
    //  ĐÁ LỚN (frames 27, 28 — xám/xanh rêu, ~200px fill)
    // ═══════════════════════════════════════════
    scatter(27, 3, 2, 2.5, 1);
    scatter(28, 3, 2, 2.5, 1);

    // ĐÁ VỪA (frame 31 — xám nhạt, 160px fill)
    scatter(31, 4, 1.8, 2.2, 1);

    // ĐÁ XÉT RÊU (frame 32 — xanh rêu, 86px)
    scatter(32, 3, 1.8, 2.2, 1);

    // SỎI NHỎ (frame 30 — 24px, rất nhỏ)
    scatter(30, 6, 1.5, 2, 1);

    // ĐÁ/CỎ MIX (frame 41 — xám, 129px)
    scatter(41, 3, 1.5, 2, 1);

    // SỎI XÁM NHỎ (frame 42 — 48px)
    scatter(42, 5, 1.5, 2, 1);

    // ═══════════════════════════════════════════
    //  BỤI CỎ & CỎ DẠI
    // ═══════════════════════════════════════════
    // Cỏ cao xanh (frames 36, 38 — xanh nhạt, 137-145px)
    scatter(36, 6, 1.8, 2.3, 1);
    scatter(38, 5, 1.8, 2.3, 1);

    // Bụi rậm xanh đậm (frame 37 — 129px)
    scatter(37, 5, 1.8, 2.2, 1);

    // Lùm cỏ dày (frame 39 — 195px, nhiều pixel nhất)
    scatter(39, 4, 1.8, 2.2, 1);

    // Bụi cỏ xanh đậm (frame 35 — 88px)
    scatter(35, 5, 1.8, 2.2, 1);

    // Cỏ lá xanh (frames 43, 44 — 82-125px)
    scatter(43, 5, 1.5, 2, 1);
    scatter(44, 5, 1.5, 2, 1);

    // Bụi cây nhỏ (frames 14, 15 — xanh, ít px)
    scatter(14, 4, 1.5, 2, 1);
    scatter(15, 4, 1.5, 2, 1);

    // Cỏ/lá nhỏ (frame 16, 17)
    scatter(17, 5, 1.5, 2, 1);

    // ═══════════════════════════════════════════
    //  HOA & NẤM & QUẢ
    // ═══════════════════════════════════════════
    // Nấm hồng (frame 5 — 93px)
    scatter(5, 3, 1.5, 2, 1);

    // Quả berry tím (frames 7, 8)
    scatter(7, 3, 1.5, 2, 1);
    scatter(8, 3, 1.5, 2, 1);

    // Hướng dương (frame 23 — vàng/nâu, 109px)
    scatter(23, 3, 1.5, 2, 1);

    // Hoa vàng lớn (frame 26 — 130px)
    scatter(26, 2, 1.5, 2, 1);

    // Bí ngô (frame 22 — cam/nâu)
    scatter(22, 2, 1.5, 2, 1);

    // Cỏ xanh nhỏ (frame 24, 25)
    scatter(24, 4, 1.5, 2, 1);
    scatter(25, 4, 1.5, 2, 1);

    // Cỏ khô (frames 33, 34 — nâu/vàng)
    scatter(33, 3, 1.5, 2, 1);
    scatter(34, 3, 1.5, 2, 1);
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
