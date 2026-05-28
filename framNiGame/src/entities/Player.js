/**
 * ============================================================
 * Player.js — Chú Mèo Chủ Đồn Điền (Sprout Lands)
 * ============================================================
 *
 * Spritesheet: "Basic Charakter Spritesheet.png" — 192x192px
 *  4 hàng × 4 cột, mỗi frame 48x48px
 *  Row 0 (y=0):   đi xuống   (facing down)
 *  Row 1 (y=48):  đi lên     (facing up)
 *  Row 2 (y=96):  đi sang trái
 *  Row 3 (y=144): đi sang phải
 *
 * Logic hitbox: GIỮ NGUYÊN (Geom.Rectangle + Intersects)
 * Camera offset: Sprite dùng world coordinates, camera follow từ GameScene
 */

import Phaser from 'phaser';

const FRAME_W   = 48;
const FRAME_H   = 48;
const BODY_W    = 20;  // Physics body nhỏ hơn sprite (chỉ phần chân)
const BODY_H    = 20;
const SPEED     = 130;
const ATK_CD    = 380;  // Cooldown tấn công (ms)
const HITBOX_W  = 44;
const HITBOX_H  = 26;

export default class Player {
  constructor(scene, x, y) {
    this.scene          = scene;
    this.facing         = 'down';
    this.lastAttackTime = 0;

    this._buildSprite(x, y);
    this._buildAnimations();

    this.keys = scene.input.keyboard.addKeys({
      up:     Phaser.Input.Keyboard.KeyCodes.W,
      down:   Phaser.Input.Keyboard.KeyCodes.S,
      left:   Phaser.Input.Keyboard.KeyCodes.A,
      right:  Phaser.Input.Keyboard.KeyCodes.D,
      attack: Phaser.Input.Keyboard.KeyCodes.SPACE,
    });
  }

  // ─────────────────────────────────────────────
  _buildSprite(x, y) {
    this.sprite = this.scene.physics.add.sprite(x, y, 'player_walk', 0);
    this.sprite.setDepth(5);
    this.sprite.setCollideWorldBounds(true);

    // Body offset: canh giữa phần thân dưới của sprite 48x48
    this.sprite.body.setSize(BODY_W, BODY_H);
    this.sprite.body.setOffset((FRAME_W - BODY_W) / 2, FRAME_H - BODY_H - 2);
  }

  // ─────────────────────────────────────────────
  _buildAnimations() {
    const scene = this.scene;

    // Phaser tự tính frame từ spritesheet đã khai báo frameWidth/Height
    const dirs = [
      { key: 'walk_down',  start: 0,  end: 3  },
      { key: 'walk_up',    start: 4,  end: 7  },
      { key: 'walk_left',  start: 8,  end: 11 },
      { key: 'walk_right', start: 12, end: 15 },
    ];

    dirs.forEach(({ key, start, end }) => {
      if (!scene.anims.exists(key)) {
        scene.anims.create({
          key,
          frames:    scene.anims.generateFrameNumbers('player_walk', { start, end }),
          frameRate: 8,
          repeat:    -1,
        });
      }
    });

    // Idle — frame đầu của từng hướng
    ['down','up','left','right'].forEach((dir, i) => {
      const key = `idle_${dir}`;
      if (!scene.anims.exists(key)) {
        scene.anims.create({
          key,
          frames:    [{ key: 'player_walk', frame: i * 4 }],
          frameRate: 1,
        });
      }
    });
  }

  // ─────────────────────────────────────────────
  _spawnHitbox() {
    const { x, y } = this.sprite;
    const isVert   = this.facing === 'up' || this.facing === 'down';
    const hw       = isVert ? HITBOX_W : HITBOX_H;
    const hh       = isVert ? HITBOX_H : HITBOX_W;
    const reach    = BODY_H / 2 + hh / 2 + 6;

    const offsets = {
      up:    [0, -reach],
      down:  [0,  reach],
      left:  [-reach, 0],
      right: [ reach, 0],
    };
    const [ox, oy] = offsets[this.facing];
    const hx = x + ox, hy = y + oy;

    // Visual flash màu vàng
    const vis = this.scene.add.rectangle(hx, hy, hw, hh, 0xffee00, 0.55)
      .setStrokeStyle(2, 0xff9900, 1).setDepth(10);

    this.activeHitbox = new Phaser.Geom.Rectangle(hx - hw/2, hy - hh/2, hw, hh);
    this.scene.events.emit('player-attack', this.activeHitbox);

    this.scene.time.delayedCall(220, () => {
      vis.destroy();
      this.activeHitbox = null;
    });
  }

  // ─────────────────────────────────────────────
  update() {
    const { keys, sprite } = this;
    const body = sprite.body;
    let moving = false;

    body.setVelocity(0, 0);

    if (keys.left.isDown) {
      body.setVelocityX(-SPEED); this.facing = 'left'; moving = true;
    } else if (keys.right.isDown) {
      body.setVelocityX(SPEED);  this.facing = 'right'; moving = true;
    }
    if (keys.up.isDown) {
      body.setVelocityY(-SPEED); this.facing = 'up'; moving = true;
    } else if (keys.down.isDown) {
      body.setVelocityY(SPEED);  this.facing = 'down'; moving = true;
    }

    if (body.velocity.x !== 0 && body.velocity.y !== 0)
      body.velocity.normalize().scale(SPEED);

    // Animation
    if (moving) sprite.play(`walk_${this.facing}`, true);
    else        sprite.play(`idle_${this.facing}`, true);

    // Attack
    const now = this.scene.time.now;
    if (Phaser.Input.Keyboard.JustDown(keys.attack) && now - this.lastAttackTime > ATK_CD) {
      this.lastAttackTime = now;
      this._spawnHitbox();
    }
  }
}
