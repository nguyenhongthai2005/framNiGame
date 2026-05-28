/**
 * ============================================================
 * Worker.js — Công Nhân Nông Trại (Nhân vật Da Đen - Tự vẽ)
 * ============================================================
 *
 * Sprite: Tự generate bằng Phaser Graphics
 *  - WORKING:  Nhân vật da đen mặc áo nâu đội mũ rơm
 *  - SLACKING: Nhân vật ngồi xổm, mắt nhắm (ngủ gật)
 *  - PANIC:    Nhân vật đỏ mặt, chạy nhanh random hướng
 *
 * FSM mới (5 trạng thái):
 *  WANDERING ──(có crop)──► MOVING_TO_CROP ──(gần)──► WATERING ──► WANDERING
 *  Bất kỳ ──(motivation=0)──► SLACKING ──(bị đánh)──► WANDERING
 *  Bất kỳ ──(bị đánh khi không SLACKING)──► PANIC ──(4s)──► WANDERING
 *
 * Vùng tuần tra (patrolZone): Worker chỉ lang thang trong zone của mình,
 * không chạy sang zone bên kia. Mỗi Farm Zone (Trái/Phải) có bounds riêng.
 */

import Phaser from 'phaser';

const STATE = {
  WANDERING:      'Wandering',
  MOVING_TO_CROP: 'MovingToCrop',
  WATERING:       'Watering',
  SLACKING:       'Slacking',
  PANIC:          'Panic',
};

const WANDER_SPEED  = 65;
const WORK_SPEED    = 100;
const PANIC_SPEED   = 140;
const WATER_MS      = 1500;
const PANIC_MS      = 4000;
const ARRIVE_DIST   = 24;
const SZ            = 28;  // Kích thước sprite

export default class Worker {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {number} id
   * @param {{ x, y, width, height }} patrolZone  - Vùng tuần tra của worker này
   */
  constructor(scene, x, y, id = 0, patrolZone = null) {
    this.scene      = scene;
    this.id         = id;
    // Vùng được phép lang thang (nếu null → toàn bản đồ)
    this.patrolZone = patrolZone || {
      x: 40, y: 40,
      width:  scene.physics.world.bounds.width  - 80,
      height: scene.physics.world.bounds.height - 80,
    };

    // Keys texture (chia sẻ giữa các worker cùng loại)
    this._texWork  = 'worker_tex_work';
    this._texSlack = 'worker_tex_slack';
    this._texPanic = 'worker_tex_panic';

    // FSM
    this.state       = STATE.WANDERING;
    this.targetCrop  = null;
    this._wanderPt   = null;  // Điểm đang đi tới

    // Motivation
    this.motivation  = 100;

    // Timers / Tweens
    this._slackTween  = null;
    this._waterTimer  = null;
    this._sowTimer    = null;
    this._panicTimer  = null;
    this._panicDirTmr = null;

    this._generateTextures();
    this._buildSprite(x, y);
    this._buildMotivBar();
    this._buildWateringCan();
    this._startMotivTimer();
    this._pickWanderTarget(); // Bắt đầu đi ngay
  }

  // ═══════════════════════════════════════════════
  //  Generate Textures — Nhân vật da đen nông dân
  // ═══════════════════════════════════════════════
  _generateTextures() {
    this._genWorkTex();
    this._genSlackTex();
    this._genPanicTex();
  }

  _genWorkTex() {
    if (this.scene.textures.exists(this._texWork)) return;
    const g = this.scene.make.graphics({ add: false });
    const s = SZ;
    const cx = s / 2, cy = s / 2;

    // Chân (nâu đất)
    g.fillStyle(0x5a3a1a, 1);
    g.fillRect(cx - 6, cy + 4, 5, 9);
    g.fillRect(cx + 1, cy + 4, 5, 9);
    // Thân áo nâu nhạt (nông dân)
    g.fillStyle(0xc87941, 1);
    g.fillRect(cx - 7, cy - 5, 14, 11);
    // Tay (da đen)
    g.fillStyle(0x2a1a0a, 1);
    g.fillRect(cx - 11, cy - 4, 5, 7);
    g.fillRect(cx + 6, cy - 4, 5, 7);
    // Đầu (da đen)
    g.fillStyle(0x2a1a0a, 1);
    g.fillCircle(cx, cy - 9, 9);
    // Mũ rơm (vàng nhạt)
    g.fillStyle(0xe8c96a, 1);
    g.fillRect(cx - 11, cy - 16, 22, 5);
    g.fillRect(cx - 7, cy - 19, 14, 5);
    // Mắt (trắng)
    g.fillStyle(0xffffff, 1);
    g.fillCircle(cx - 3, cy - 10, 2);
    g.fillCircle(cx + 3, cy - 10, 2);
    // Đồng tử
    g.fillStyle(0x111111, 1);
    g.fillCircle(cx - 3, cy - 10, 1);
    g.fillCircle(cx + 3, cy - 10, 1);

    g.generateTexture(this._texWork, s, s);
    g.destroy();
  }

  _genSlackTex() {
    if (this.scene.textures.exists(this._texSlack)) return;
    const g = this.scene.make.graphics({ add: false });
    const s = SZ;
    const cx = s / 2, cy = s / 2 + 4; // Thấp xuống (ngồi xổm)

    // Thân ngồi gọn hơn
    g.fillStyle(0xc87941, 1);
    g.fillRect(cx - 8, cy - 2, 16, 10);
    // Chân duỗi ra
    g.fillStyle(0x5a3a1a, 1);
    g.fillRect(cx - 8, cy + 8, 7, 6);
    g.fillRect(cx + 1, cy + 8, 7, 6);
    // Đầu nghiêng (ngủ)
    g.fillStyle(0x2a1a0a, 1);
    g.fillCircle(cx + 3, cy - 11, 9);
    // Mũ rơm nghiêng
    g.fillStyle(0xe8c96a, 1);
    g.fillRect(cx - 6, cy - 18, 18, 5);
    g.fillRect(cx - 2, cy - 21, 12, 5);
    // Mắt nhắm (đường kẻ ngang)
    g.fillStyle(0xffffff, 0.7);
    g.fillRect(cx - 1, cy - 12, 6, 2);
    g.fillRect(cx + 5, cy - 12, 6, 2);
    // Chữ Z
    g.fillStyle(0xffffff, 0.85);
    g.fillRect(cx + 9, cy - 16, 6, 2);
    g.fillRect(cx + 11, cy - 14, 2, 2);
    g.fillRect(cx + 9, cy - 12, 6, 2);

    g.generateTexture(this._texSlack, s, s);
    g.destroy();
  }

  _genPanicTex() {
    if (this.scene.textures.exists(this._texPanic)) return;
    const g = this.scene.make.graphics({ add: false });
    const s = SZ;
    const cx = s / 2, cy = s / 2;

    // Chân dạng chạy
    g.fillStyle(0x5a3a1a, 1);
    g.fillRect(cx - 8, cy + 4, 5, 10);
    g.fillRect(cx + 3, cy + 2, 5, 10);
    // Thân áo đỏ (hoảng loạn)
    g.fillStyle(0xdd3322, 1);
    g.fillRect(cx - 7, cy - 5, 14, 12);
    // Tay giơ lên
    g.fillStyle(0x2a1a0a, 1);
    g.fillRect(cx - 12, cy - 10, 5, 7);
    g.fillRect(cx + 7, cy - 10, 5, 7);
    // Đầu
    g.fillStyle(0x2a1a0a, 1);
    g.fillCircle(cx, cy - 9, 9);
    // Mũ bay (rời ra)
    g.fillStyle(0xe8c96a, 1);
    g.fillRect(cx + 4, cy - 22, 18, 4);
    // Mắt trắng tròn (hoảng sợ)
    g.fillStyle(0xffffff, 1);
    g.fillCircle(cx - 4, cy - 10, 3);
    g.fillCircle(cx + 4, cy - 10, 3);
    g.fillStyle(0x111111, 1);
    g.fillCircle(cx - 4, cy - 11, 1);
    g.fillCircle(cx + 4, cy - 11, 1);
    // Mồ hôi
    g.fillStyle(0x88ddff, 0.9);
    g.fillCircle(cx - 10, cy - 16, 2);
    g.fillCircle(cx + 12, cy - 14, 2);

    g.generateTexture(this._texPanic, s, s);
    g.destroy();
  }

  // ═══════════════════════════════════════════════
  //  Khởi tạo các phần tử
  // ═══════════════════════════════════════════════
  _buildSprite(x, y) {
    this.sprite = this.scene.physics.add.sprite(x, y, this._texWork);
    this.sprite.setDepth(4).setCollideWorldBounds(true);
    this.sprite.body.setSize(SZ - 8, SZ - 8);
  }

  _buildMotivBar() {
    this._motivBar = this.scene.add.graphics().setDepth(7);
  }

  _buildWateringCan() {
    // Dùng tile_0114 nếu có, fallback generate
    const key = this.scene.textures.exists('watering_can') ? 'watering_can' : null;
    if (key) {
      this._wateringCan = this.scene.add.image(
        this.sprite.x, this.sprite.y - SZ, key
      ).setScale(2).setDepth(8).setVisible(false).setAngle(-40);
    } else {
      // Vẽ bình nước đơn giản bằng code
      if (!this.scene.textures.exists('watering_can_gen')) {
        const g = this.scene.make.graphics({ add: false });
        g.fillStyle(0x4488cc, 1);
        g.fillCircle(10, 10, 9);
        g.fillStyle(0x6699cc, 0.5);
        g.fillCircle(8, 8, 4);
        g.fillStyle(0x2266aa, 1);
        g.fillRect(18, 8, 10, 4);
        g.generateTexture('watering_can_gen', 30, 20);
        g.destroy();
      }
      this._wateringCan = this.scene.add.image(
        this.sprite.x, this.sprite.y - SZ, 'watering_can_gen'
      ).setScale(1.5).setDepth(8).setVisible(false).setAngle(-30);
    }
  }

  // ═══════════════════════════════════════════════
  //  Timers
  // ═══════════════════════════════════════════════
  _startMotivTimer() {
    this._motivTimer = this.scene.time.addEvent({
      delay: 1000, loop: true, callbackScope: this,
      callback: () => {
        if (this.state === STATE.SLACKING || this.state === STATE.PANIC) return;
        this.motivation = Math.max(0, this.motivation - 1);
        if (this.motivation <= 0) this._transitionTo(STATE.SLACKING);
      },
    });
  }

  // ═══════════════════════════════════════════════
  //  Wander — Chọn điểm ngẫu nhiên trong patrol zone
  // ═══════════════════════════════════════════════
  _pickWanderTarget() {
    const z = this.patrolZone;
    this._wanderPt = {
      x: Phaser.Math.Between(z.x, z.x + z.width),
      y: Phaser.Math.Between(z.y, z.y + z.height),
    };
  }

  // ═══════════════════════════════════════════════
  //  FSM: Chuyển trạng thái
  // ═══════════════════════════════════════════════
  _transitionTo(newState) {
    if (this.state === newState) return;
    this._cleanupState();
    this.state = newState;

    switch (newState) {
      case STATE.WANDERING:
        this.sprite.setTexture(this._texWork).setAlpha(1);
        this.targetCrop = null;
        this._pickWanderTarget(); // Bắt đầu đi ngay
        break;

      case STATE.MOVING_TO_CROP:
        this.sprite.setTexture(this._texWork).setAlpha(1);
        break;

      case STATE.WATERING:
        this._startWatering();
        break;

      case STATE.SLACKING:
        this.sprite.setTexture(this._texSlack);
        this._slackTween = this.scene.tweens.add({
          targets: this.sprite, alpha: { from: 1, to: 0.4 },
          duration: 600, yoyo: true, repeat: -1,
        });
        break;

      case STATE.PANIC:
        this._startPanic();
        break;
    }
  }

  _cleanupState() {
    if (this._slackTween)  { this._slackTween.stop();    this._slackTween  = null; }
    if (this._waterTimer)  { this._waterTimer.destroy();  this._waterTimer  = null; }
    if (this._panicTimer)  { this._panicTimer.destroy();  this._panicTimer  = null; }
    if (this._panicDirTmr) { this._panicDirTmr.destroy(); this._panicDirTmr = null; }
    this._wateringCan.setVisible(false);
    if (this.sprite.body) this.sprite.body.setVelocity(0, 0);
    if (this.state !== STATE.WATERING && this.targetCrop) {
      this.targetCrop.isTargeted = false;
      this.targetCrop = null;
    }
  }

  // ═══════════════════════════════════════════════
  //  Trạng thái WATERING
  // ═══════════════════════════════════════════════
  _startWatering() {
    this.sprite.body.setVelocity(0, 0);
    this._wateringCan.setVisible(true);
    this._waterTimer = this.scene.time.delayedCall(WATER_MS, () => {
      this._wateringCan.setVisible(false);
      this._waterTimer = null;
      if (this.targetCrop && !this.targetCrop.isDestroyed) {
        this.targetCrop.isTargeted = false;
        this.targetCrop.grow();
        this.targetCrop = null;
      }
      this._transitionTo(STATE.WANDERING);
    });
  }

  // ═══════════════════════════════════════════════
  //  Trạng thái PANIC — Chạy loạn 4 giây
  // ═══════════════════════════════════════════════
  _startPanic() {
    this.sprite.setTexture(this._texPanic).setAlpha(1);

    // Chạy random hướng ngay
    this._setPanicVelocity();

    // Đổi hướng mỗi 0.5 giây
    this._panicDirTmr = this.scene.time.addEvent({
      delay: 500, loop: true, callbackScope: this,
      callback: this._setPanicVelocity,
    });

    // Sau PANIC_MS giây, trở lại bình thường
    this._panicTimer = this.scene.time.delayedCall(PANIC_MS, () => {
      this._transitionTo(STATE.WANDERING);
    });

    // Hiệu ứng camera shake nhỏ
    this.scene.cameras.main.shake(200, 0.004);
  }

  _setPanicVelocity() {
    const angle = Math.random() * Math.PI * 2;
    this.sprite.body.setVelocity(
      Math.cos(angle) * PANIC_SPEED,
      Math.sin(angle) * PANIC_SPEED
    );
    // Lật ảnh theo hướng chạy
    this.sprite.setFlipX(this.sprite.body.velocity.x < 0);
  }

  // ═══════════════════════════════════════════════
  //  Tick WANDERING — Đi liên tục không nghỉ
  // ═══════════════════════════════════════════════
  _tickWandering() {
    // Ưu tiên cao hơn: tìm crop cần tưới
    const crops = this.scene.getCropsNeedingWater();
    if (crops.length > 0) {
      this.targetCrop = this._getNearestCrop(crops);
      this.targetCrop.isTargeted = true;
      this._transitionTo(STATE.MOVING_TO_CROP);
      return;
    }

    // Đi về phía wanderPt
    if (!this._wanderPt) { this._pickWanderTarget(); return; }

    const dx   = this._wanderPt.x - this.sprite.x;
    const dy   = this._wanderPt.y - this.sprite.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < 16) {
      // Đến nơi → chọn điểm mới NGAY LẬP TỨC (không nghỉ!)
      this._pickWanderTarget();
    } else {
      this.sprite.body.setVelocity(
        (dx / dist) * WANDER_SPEED,
        (dy / dist) * WANDER_SPEED
      );
      this.sprite.setFlipX(dx < 0);
    }
  }

  // ═══════════════════════════════════════════════
  //  Tick MOVING_TO_CROP
  // ═══════════════════════════════════════════════
  _tickMovingToCrop() {
    if (!this.targetCrop || this.targetCrop.isDestroyed) {
      this.targetCrop = null;
      this._transitionTo(STATE.WANDERING);
      return;
    }
    const dx   = this.targetCrop.sprite.x - this.sprite.x;
    const dy   = this.targetCrop.sprite.y - this.sprite.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < ARRIVE_DIST) {
      this.sprite.body.setVelocity(0, 0);
      this._transitionTo(STATE.WATERING);
    } else {
      this.sprite.body.setVelocity(
        (dx / dist) * WORK_SPEED,
        (dy / dist) * WORK_SPEED
      );
      this.sprite.setFlipX(dx < 0);
    }
  }

  // ═══════════════════════════════════════════════
  //  Helper
  // ═══════════════════════════════════════════════
  _getNearestCrop(crops) {
    let nearest = null, minSq = Infinity;
    const sx = this.sprite.x, sy = this.sprite.y;
    for (const c of crops) {
      const d = (c.sprite.x - sx) ** 2 + (c.sprite.y - sy) ** 2;
      if (d < minSq) { minSq = d; nearest = c; }
    }
    return nearest;
  }

  // ═══════════════════════════════════════════════
  //  Vẽ Motivation Bar mỗi frame
  // ═══════════════════════════════════════════════
  _drawMotivBar() {
    const BW = 26, BH = 3;
    const bx = this.sprite.x - BW / 2;
    const by = this.sprite.y - this.sprite.displayHeight / 2 - 9;
    const fill = (this.motivation / 100) * BW;

    this._motivBar.clear();
    this._motivBar.fillStyle(0x000000, 0.7);
    this._motivBar.fillRect(bx, by, BW, BH);
    const color = this.motivation > 50 ? 0x44ee44 : this.motivation > 25 ? 0xeecc22 : 0xee4444;
    this._motivBar.fillStyle(color, 1);
    this._motivBar.fillRect(bx, by, fill, BH);

    // Icon trạng thái
    if (this.state === STATE.PANIC) {
      this._motivBar.fillStyle(0xff4400, 0.8);
      this._motivBar.fillCircle(bx + BW + 6, by + 1, 3);
    } else if (this.state === STATE.SLACKING) {
      this._motivBar.fillStyle(0x8888ff, 0.8);
      this._motivBar.fillCircle(bx + BW + 6, by + 1, 3);
    }
  }

  _updateWateringCan() {
    if (!this._wateringCan.visible) return;
    this._wateringCan.setPosition(this.sprite.x + 12, this.sprite.y - SZ / 2 - 4);
  }

  // ═══════════════════════════════════════════════
  //  PUBLIC
  // ═══════════════════════════════════════════════
  update() {
    this._drawMotivBar();
    this._updateWateringCan();

    switch (this.state) {
      case STATE.WANDERING:      this._tickWandering();      break;
      case STATE.MOVING_TO_CROP: this._tickMovingToCrop();   break;
      case STATE.WATERING:  /* timer */                      break;
      case STATE.SLACKING:  this.sprite.body.setVelocity(0,0); break;
      case STATE.PANIC:     /* timer + panicDirTmr */        break;
    }
  }

  /** Bị Player đánh trúng */
  onHit() {
    if (this.state === STATE.SLACKING) {
      // Đánh thức
      this.motivation = 100;
      this._transitionTo(STATE.WANDERING);
    } else if (this.state !== STATE.PANIC) {
      // Chạy hoảng loạn
      this._transitionTo(STATE.PANIC);
    }
    // Flash
    this.scene.tweens.add({
      targets: this.sprite, alpha: { from: 0.1, to: 1 },
      duration: 70, yoyo: true, repeat: 3,
    });
  }

  get isSlacking()      { return this.state === STATE.SLACKING; }
  get motivationValue() { return this.motivation; }
  get currentState()    { return this.state; }

  destroy() {
    [this._motivTimer, this._waterTimer, this._panicTimer, this._panicDirTmr]
      .forEach(t => t && t.destroy());
    if (this._slackTween) this._slackTween.stop();
    [this.sprite, this._motivBar, this._wateringCan].forEach(o => o && o.destroy());
  }
}
