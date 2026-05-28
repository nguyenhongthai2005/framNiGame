/**
 * MoneyHUD.jsx — Bảng hiển thị tiền vàng đè lên canvas
 *
 * Absolute positioned, pointer-events none (không chặn click vào game).
 * Nhận giá trị money từ App.jsx (cập nhật qua Phaser event bridge).
 *
 * Props:
 *  money — number: Số tiền vàng hiện tại
 */

import { useState, useEffect, useRef } from 'react';

export default function MoneyHUD({ money }) {
  // Hiệu ứng "+20" nổi lên khi nhận tiền
  const [popup, setPopup]   = useState(null); // {id, show}
  const prevMoneyRef        = useRef(money);
  const popupIdRef          = useRef(0);

  useEffect(() => {
    if (money > prevMoneyRef.current) {
      const gain = money - prevMoneyRef.current;
      const id   = ++popupIdRef.current;
      setPopup({ id, gain });
      // Ẩn popup sau 900ms
      const t = setTimeout(() => setPopup(null), 900);
      return () => clearTimeout(t);
    }
    prevMoneyRef.current = money;
  }, [money]);

  return (
    <div style={S.wrapper}>
      {/* Bảng tiền chính */}
      <div style={S.hud}>
        <span style={S.icon}>💰</span>
        <span style={S.amount}>{money}</span>
        <span style={S.label}>VÀNG</span>
      </div>

      {/* Popup +20 nổi lên */}
      {popup && (
        <div key={popup.id} style={S.popup}>
          +{popup.gain}
        </div>
      )}
    </div>
  );
}

const S = {
  wrapper: {
    position:      'absolute',
    top:           '14px',
    right:         '14px',
    display:       'flex',
    flexDirection: 'column',
    alignItems:    'flex-end',
    pointerEvents: 'none',
    fontFamily:    '"Courier New", Courier, monospace',
  },

  hud: {
    display:       'flex',
    alignItems:    'center',
    gap:           '8px',
    background:    'rgba(8,10,22,0.90)',
    border:        '1px solid #e2b96f',
    borderRadius:  '3px',
    padding:       '7px 14px',
    boxShadow:     '0 0 20px rgba(226,185,111,0.18)',
  },

  icon: {
    fontSize: '16px',
  },

  amount: {
    color:      '#e2b96f',
    fontSize:   '22px',
    fontWeight: 'bold',
    minWidth:   '40px',
    textAlign:  'right',
    transition: 'all 0.2s',
  },

  label: {
    color:         '#5a7aa8',
    fontSize:      '10px',
    letterSpacing: '2px',
    alignSelf:     'flex-end',
    paddingBottom: '2px',
  },

  popup: {
    color:       '#ffe066',
    fontSize:    '16px',
    fontWeight:  'bold',
    marginTop:   '4px',
    textAlign:   'right',
    textShadow:  '0 0 10px rgba(255,224,102,0.8)',
    animation:   'floatUp 0.9s ease forwards',
  },
};
