/**
 * StartMenu.jsx — Màn hình chờ bắt đầu game
 *
 * Style: Pixel art dungeon fantasy — nền tối, lưới xanh mờ,
 * tên game lớn màu vàng đồng, nút bắt đầu sang trọng.
 *
 * Props:
 *  onStart — callback () => void khi nhấn nút Bắt đầu
 */

export default function StartMenu({ onStart }) {
  return (
    <div style={S.overlay}>
      {/* Lưới pixel art nền */}
      <div style={S.grid} />

      {/* Các hạt sáng trang trí góc */}
      <div style={{ ...S.corner, top: 12, left: 12 }} />
      <div style={{ ...S.corner, top: 12, right: 12 }} />
      <div style={{ ...S.corner, bottom: 12, left: 12 }} />
      <div style={{ ...S.corner, bottom: 12, right: 12 }} />

      <div style={S.panel}>
        {/* Nhãn nhỏ trên cùng */}
        <div style={S.badge}>⚔  KENNEY TINY DUNGEON  ⚔</div>

        {/* Tên game */}
        <h1 style={S.title}>FARM<br />NI GAME</h1>
        <p style={S.subtitle}>Đồn điền hầm ngục — Quản lý Orc tưới cây kiếm vàng</p>

        <div style={S.divider} />

        {/* Hướng dẫn */}
        <div style={S.instructions}>
          <Row icon="🕹️" text="WASD — Di chuyển Hiệp sĩ" />
          <Row icon="⚔️" text="SPACE — Vung đòn / Thu hoạch Rương vàng" />
          <Row icon="🟢" text="Orc làm việc → tự đi gieo hạt & tưới cây" />
          <Row icon="🪣" text="Orc tưới nước → cây mới lớn lên được" />
          <Row icon="💀" text="Orc lười (đỏ) → chạy tới chém để đánh thức" />
          <Row icon="💰" text="Thu hoạch Rương vàng → nhận +20 vàng" />
          <Row icon="🧱" text="Rào gãy mỗi 10 giây — cẩn thận Worker trốn!" />
        </div>

        <div style={S.divider} />

        {/* Nút bắt đầu */}
        <button
          style={S.btn}
          onClick={onStart}
          onMouseEnter={e => {
            e.currentTarget.style.background = '#e2b96f';
            e.currentTarget.style.color = '#0a0a1a';
            e.currentTarget.style.boxShadow = '0 0 24px rgba(226,185,111,0.6)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = '#e2b96f';
            e.currentTarget.style.boxShadow = 'none';
          }}
        >
          ▶  BẮT ĐẦU GAME
        </button>

        <p style={S.hint}>Nhấn nút để bắt đầu cuộc phiêu lưu của bạn</p>
      </div>
    </div>
  );
}

/** Dòng hướng dẫn nhỏ */
function Row({ icon, text }) {
  return (
    <div style={{ display: 'flex', gap: '10px', alignItems: 'baseline', lineHeight: '1.9' }}>
      <span style={{ fontSize: '14px', minWidth: '22px' }}>{icon}</span>
      <span style={{ color: '#c8cfe8', fontSize: '13px' }}>{text}</span>
    </div>
  );
}

/* ─── Styles ─── */
const S = {
  overlay: {
    position:       'fixed',
    inset:          0,
    background:     '#080c18',
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'center',
    fontFamily:     '"Courier New", Courier, monospace',
    overflow:       'hidden',
    userSelect:     'none',
  },

  grid: {
    position:        'absolute',
    inset:           0,
    backgroundImage: `
      linear-gradient(rgba(80,120,220,0.06) 1px, transparent 1px),
      linear-gradient(90deg, rgba(80,120,220,0.06) 1px, transparent 1px)
    `,
    backgroundSize: '32px 32px',
    pointerEvents:  'none',
  },

  corner: {
    position:  'absolute',
    width:     '40px',
    height:    '40px',
    border:    '2px solid #e2b96f44',
    pointerEvents: 'none',
  },

  panel: {
    position:     'relative',
    background:   'rgba(8,12,24,0.96)',
    border:       '2px solid #e2b96f',
    borderRadius: '4px',
    padding:      '36px 48px 32px',
    textAlign:    'center',
    maxWidth:     '480px',
    width:        '92%',
    boxShadow:    '0 0 60px rgba(226,185,111,0.12), inset 0 0 60px rgba(0,0,0,0.5)',
  },

  badge: {
    color:         '#5a7aa8',
    fontSize:      '10px',
    letterSpacing: '3px',
    marginBottom:  '14px',
  },

  title: {
    color:         '#e2b96f',
    fontSize:      '54px',
    margin:        '0 0 8px',
    lineHeight:    1.05,
    textShadow:    '0 0 30px rgba(226,185,111,0.35)',
    letterSpacing: '6px',
    fontWeight:    'bold',
  },

  subtitle: {
    color:         '#5a7aa8',
    fontSize:      '12px',
    margin:        '0 0 20px',
    letterSpacing: '0.5px',
  },

  divider: {
    height:     '1px',
    background: 'linear-gradient(90deg, transparent, #e2b96f55, transparent)',
    margin:     '18px 0',
  },

  instructions: {
    textAlign: 'left',
    padding:   '0 4px',
  },

  btn: {
    background:     'transparent',
    color:          '#e2b96f',
    border:         '2px solid #e2b96f',
    padding:        '12px 36px',
    fontSize:       '15px',
    fontFamily:     '"Courier New", Courier, monospace',
    fontWeight:     'bold',
    letterSpacing:  '3px',
    cursor:         'pointer',
    transition:     'all 0.15s ease',
    borderRadius:   '2px',
    marginTop:      '4px',
  },

  hint: {
    color:         '#3a4a6a',
    fontSize:      '11px',
    marginTop:     '12px',
    letterSpacing: '0.5px',
  },
};
