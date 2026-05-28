/**
 * App.jsx — React root wrapper
 *
 * Phase 2 thay đổi:
 *  - State gameStarted: false → hiển thị StartMenu
 *  - State money: cập nhật qua Phaser game.events 'money-update'
 *  - pixelArt: true → ảnh 16px không bị blur
 *  - Overlay MoneyHUD đè lên canvas khi đang chơi
 *
 * React Bridge (Phaser → React):
 *  gameRef.current.events.emit('money-update', amount)  ← từ GameScene
 *  gameRef.current.events.on('money-update', cb)        ← lắng nghe ở đây
 */

import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import GameScene   from './scenes/GameScene';
import StartMenu   from './components/StartMenu';
import MoneyHUD    from './components/MoneyHUD';

export default function App() {
  const gameRef           = useRef(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [money, setMoney]             = useState(0);

  // ── Khởi tạo Phaser khi gameStarted = true ──
  useEffect(() => {
    if (!gameStarted) return;
    if (gameRef.current) return;  // Guard HMR

    const config = {
      type: Phaser.AUTO,
      parent: 'game-container',

      scale: {
        mode:       Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width:      800,
        height:     600,
      },

      backgroundColor: '#b0c86a',  // Khớp màu cỏ Grass.png tránh viền tối

      // ⭐ Bắt buộc để ảnh 16px không bị blur nhòe
      render: {
        pixelArt:  true,
        antialias: false,
      },

      physics: {
        default: 'arcade',
        arcade:  {
          gravity: { y: 0 },
          debug:   false,
        },
      },

      scene: [GameScene],
    };

    gameRef.current = new Phaser.Game(config);

    // ── Lắng nghe sự kiện tiền từ Phaser (game.events = global emitter) ──
    gameRef.current.events.on('money-update', (amount) => {
      setMoney(amount);
    });

    return () => {
      if (gameRef.current) {
        gameRef.current.events.off('money-update');
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, [gameStarted]);

  // ── Khi chưa bắt đầu: hiển thị StartMenu ──
  if (!gameStarted) {
    return <StartMenu onStart={() => setGameStarted(true)} />;
  }

  // ── Khi đang chơi: canvas Phaser + React HUD đè lên ──
  return (
    <div style={{
      position: 'relative',
      width:    '100vw',
      height:   '100vh',
      overflow: 'hidden',
    }}>
      {/* Mount point cho Phaser canvas */}
      <div id="game-container" style={{ width: '100%', height: '100%' }} />

      {/* HUD tiền vàng đè lên góc trên phải */}
      <MoneyHUD money={money} />
    </div>
  );
}