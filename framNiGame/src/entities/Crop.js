/**
 * ============================================================
 * Crop.js — Cây Trồng dùng Sprout Lands "Basic Plants.png"
 * ============================================================
 *
 * Spritesheet "Basic Plants.png": 96x32px
 *  5 cây × 2 hàng = 10 frames, mỗi frame 16x16px
 *  Row 0 (y=0):  5 giai đoạn cây 1 (cà rốt/củ cải)
 *  Row 1 (y=16): 5 giai đoạn cây 2 (hoa/bắp cải)
 *  Dùng Row 0:
 *    Frame 0 (x=0)  → SEED (hạt mầm nhú)
 *    Frame 2 (x=32) → SPROUT (cây nhỏ xanh)
 *    Frame 4 (x=64) → MATURE (cây lớn chín đỏ)
 *
 * Logic: GIỮ NGUYÊN — cây không tự lớn, chỉ lớn khi Worker gọi grow()
 * Physics: Không dùng — dùng Geom.Rectangle để check hitbox với Player
 */

const CROP_STAGE = { SEED: 'SEED', SPROUT: 'SPROUT', MATURE: 'MATURE' };
const SCALE = 2.5; // Scale lên vì tile 16x16 quá nhỏ

export default class Crop {
  constructor(scene, x, y) {
    this.scene       = scene;
    this.stage       = CROP_STAGE.SEED;
    this.isTargeted  = false;
    this.isDestroyed = false;

    // Sprite dùng frame 1 (hạt nhú mầm) từ spritesheet plants
    this.sprite = scene.add.image(x, y, 'plants', 1);
    this.sprite.setScale(SCALE).setDepth(3);

    // Hiệu ứng xuất hiện
    this.sprite.setAlpha(0);
    scene.tweens.add({
      targets: this.sprite, alpha: 1,
      scaleX: { from: 0.5, to: SCALE },
      scaleY: { from: 0.5, to: SCALE },
      duration: 300, ease: 'Back.easeOut',
    });
  }

  // Gọi bởi Worker sau khi tưới xong
  grow() {
    if (this.isDestroyed) return;
    if (this.stage === CROP_STAGE.SEED) {
      this.stage = CROP_STAGE.SPROUT;
      this.sprite.setFrame(2); // Frame 2: cây nhỏ xanh
      this._playGrowFX();
    } else if (this.stage === CROP_STAGE.SPROUT) {
      this.stage = CROP_STAGE.MATURE;
      this.sprite.setFrame(3); // Frame 3: cây lớn
      this._playMatureFX();
    }
  }

  // Gọi bởi GameScene khi Player thu hoạch (chỉ khi MATURE)
  destroy() {
    if (this.isDestroyed) return;
    this.isDestroyed = true;
    this.isTargeted  = false;

    // Nổ phần thưởng
    this.scene.tweens.add({
      targets: this.sprite, alpha: 0, scaleX: SCALE + 2, scaleY: SCALE + 2,
      duration: 250, ease: 'Power2',
      onComplete: () => { this.sprite?.destroy(); },
    });
  }

  getBounds() { return this.sprite.getBounds(); }

  _playGrowFX() {
    this.scene.tweens.add({
      targets: this.sprite,
      scaleY: { from: SCALE * 0.5, to: SCALE },
      duration: 280, ease: 'Back.easeOut',
    });
  }

  _playMatureFX() {
    // Nhấp nháy vàng báo hiệu chín
    this.scene.tweens.add({
      targets: this.sprite, alpha: { from: 0.2, to: 1 },
      duration: 100, yoyo: true, repeat: 4,
    });
    // Nhảy lên nhẹ
    this.scene.tweens.add({
      targets: this.sprite,
      y: this.sprite.y - 6,
      duration: 150, yoyo: true, ease: 'Sine.easeOut',
    });
  }
}
