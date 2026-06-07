// src/components/Canvas.jsx
import { useRef, useEffect, useState, useCallback } from 'react';

const COLORS = ['#f0f0f0', '#c8ff00', '#ff6b1a', '#1af0ff', '#ff3333', '#aa77ff'];
const SIZES  = [2, 5, 12, 22];

export default function Canvas({ onExport }) {
  const ref = useRef(null);
  const [drawing, setDrawing] = useState(false);
  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState('#f0f0f0');
  const [size, setSize] = useState(4);
  const last = useRef(null);

  useEffect(() => {
    const ctx = ref.current.getContext('2d');
    ctx.fillStyle = '#111111';
    ctx.fillRect(0, 0, ref.current.width, ref.current.height);
  }, []);

  const pos = (e) => {
    const r = ref.current.getBoundingClientRect();
    const sx = ref.current.width / r.width;
    const sy = ref.current.height / r.height;
    const src = e.touches ? e.touches[0] : e;
    return { x: (src.clientX - r.left) * sx, y: (src.clientY - r.top) * sy };
  };

  const start = useCallback((e) => { e.preventDefault(); setDrawing(true); last.current = pos(e); }, []);
  const stop  = useCallback(() => { setDrawing(false); last.current = null; }, []);
  const draw  = useCallback((e) => {
    e.preventDefault();
    if (!drawing || !last.current) return;
    const p = pos(e);
    const ctx = ref.current.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.strokeStyle = tool === 'eraser' ? '#111111' : color;
    ctx.lineWidth   = tool === 'eraser' ? size * 4 : size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    last.current = p;
  }, [drawing, color, size, tool]);

  const clear = () => {
    const ctx = ref.current.getContext('2d');
    ctx.fillStyle = '#111111';
    ctx.fillRect(0, 0, ref.current.width, ref.current.height);
  };

  const exportIt = () => {
    const dataUrl = ref.current.toDataURL('image/png');
    onExport({ base64: dataUrl.split(',')[1], mediaType: 'image/png', preview: dataUrl });
  };

  const btnBase = {
    background: 'var(--bg-2)', border: '1px solid var(--border)',
    color: 'var(--text-2)', padding: '4px 10px', fontSize: '10px',
    letterSpacing: '0.08em', textTransform: 'uppercase', transition: 'all 0.15s',
    cursor: 'pointer'
  };
  const btnActive = { ...btnBase, background: 'var(--lime)', color: '#000', border: '1px solid var(--lime)', fontWeight: 700 };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* Toolbar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
        background: 'var(--bg-1)', border: '1px solid var(--border)',
        padding: '8px 12px'
      }}>
        <button style={tool === 'pen' ? btnActive : btnBase} onClick={() => setTool('pen')}>Pen</button>
        <button style={tool === 'eraser' ? btnActive : btnBase} onClick={() => setTool('eraser')}>Eraser</button>

        <div style={{ width: 1, height: 20, background: 'var(--border)' }} />

        {SIZES.map(s => (
          <button key={s} onClick={() => setSize(s)} style={{
            width: s + 14, height: s + 14, borderRadius: '50%',
            background: size === s ? 'var(--lime)' : 'var(--bg-3)',
            border: `1px solid ${size === s ? 'var(--lime)' : 'var(--border)'}`,
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
          }}>
            <div style={{ width: s, height: s, borderRadius: '50%', background: size === s ? '#000' : 'var(--text-3)' }} />
          </button>
        ))}

        <div style={{ width: 1, height: 20, background: 'var(--border)' }} />

        {COLORS.map(c => (
          <button key={c} onClick={() => { setColor(c); setTool('pen'); }} style={{
            width: 20, height: 20, borderRadius: '50%', background: c, cursor: 'pointer',
            border: color === c && tool === 'pen' ? '2px solid #fff' : '1px solid var(--border)',
            boxShadow: color === c && tool === 'pen' ? `0 0 0 2px ${c}` : 'none',
            transition: 'all 0.15s', flexShrink: 0
          }} />
        ))}

        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
          <button onClick={clear} style={{ ...btnBase, color: 'var(--red)', borderColor: 'var(--red)' }}>Clear</button>
          <button onClick={exportIt} style={{
            background: 'var(--lime)', color: '#000', border: '1px solid var(--lime)',
            padding: '4px 14px', fontSize: '11px', fontWeight: 700,
            letterSpacing: '0.08em', textTransform: 'uppercase', cursor: 'pointer'
          }}>Use Sketch →</button>
        </div>
      </div>

      {/* Canvas */}
      <canvas
        ref={ref} width={900} height={500}
        style={{
          width: '100%', aspectRatio: '9/5', background: '#111',
          border: '1px solid var(--border)', cursor: tool === 'eraser' ? 'cell' : 'crosshair',
          touchAction: 'none', display: 'block'
        }}
        onMouseDown={start} onMouseMove={draw} onMouseUp={stop} onMouseLeave={stop}
        onTouchStart={start} onTouchMove={draw} onTouchEnd={stop}
      />
    </div>
  );
}
