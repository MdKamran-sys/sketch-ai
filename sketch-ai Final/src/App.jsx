// src/App.jsx — SketchAI Main Application

import { useState, useCallback, useEffect, useRef } from 'react';
import Canvas from './components/Canvas.jsx';
import ResultPanel from './components/ResultPanel.jsx';
import { analyzeSketch, checkHealth, readFileAsBase64 } from './utils/api.js';

const STYLES = [
  'Photorealistic', 'Cinematic', 'Anime', 'Oil Painting',
  'Watercolor', 'Concept Art', 'Pixel Art', 'Dark Fantasy'
];

export default function App() {
  const [tab, setTab] = useState('upload');         // upload | draw
  const [sketch, setSketch] = useState(null);       // { base64, mediaType, preview }
  const [style, setStyle] = useState('Photorealistic');
  const [context, setContext] = useState('');
  const [status, setStatus] = useState('idle');     // idle | analyzing | done | error
  const [result, setResult] = useState(null);
  const [prompt, setPrompt] = useState('');
  const [error, setError] = useState('');
  const [health, setHealth] = useState(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    checkHealth().then(setHealth).catch(() => {});
  }, []);

  const loadFile = useCallback(async (file) => {
    if (!file?.type.startsWith('image/')) return;
    try {
      const data = await readFileAsBase64(file);
      setSketch(data);
      setResult(null);
      setError('');
    } catch { setError('Failed to read file.'); }
  }, []);

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    loadFile(e.dataTransfer.files[0]);
  };

  const analyze = async () => {
    if (!sketch) return;
    setStatus('analyzing');
    setError('');
    try {
      const res = await analyzeSketch({ ...sketch, style, context });
      setResult(res.data);
      setPrompt(res.data.prompt);
      setStatus('done');
    } catch (e) {
      setError(e.message);
      setStatus('error');
    }
  };

  const reset = () => {
    setSketch(null); setResult(null);
    setError(''); setStatus('idle'); setPrompt('');
  };

  // ── Styles ──────────────────────────────────────────────────────────────
  const S = {
    header: {
      borderBottom: '1px solid var(--border)',
      padding: '14px 32px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      background: 'var(--bg)', position: 'sticky', top: 0, zIndex: 100
    },
    logo: { fontFamily: 'var(--display)', fontSize: 18, fontWeight: 900, letterSpacing: '-0.02em', color: 'var(--lime)' },
    tabBtn: (active) => ({
      background: active ? 'var(--lime)' : 'transparent',
      color: active ? '#000' : 'var(--text-2)',
      border: `1px solid ${active ? 'var(--lime)' : 'var(--border)'}`,
      padding: '5px 16px', fontSize: 11, letterSpacing: '0.08em',
      textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'var(--mono)',
      fontWeight: active ? 700 : 400, transition: 'all 0.15s'
    }),
    drop: (active) => ({
      border: `1px dashed ${active ? 'var(--lime)' : 'var(--border-2)'}`,
      background: active ? 'var(--lime-dim)' : 'var(--bg-1)',
      padding: '60px 40px', textAlign: 'center', cursor: 'pointer',
      transition: 'all 0.2s', display: 'flex', flexDirection: 'column',
      alignItems: 'center', gap: 16
    }),
    analyzeBtn: (loading) => ({
      width: '100%', padding: '14px',
      background: loading ? 'var(--bg-3)' : 'var(--lime)',
      color: loading ? 'var(--text-3)' : '#000',
      border: 'none', fontFamily: 'var(--display)', fontWeight: 900,
      fontSize: 13, letterSpacing: '0.06em', textTransform: 'uppercase',
      cursor: loading ? 'not-allowed' : 'pointer', transition: 'all 0.2s',
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
    }),
  };

  const isLoading = status === 'analyzing';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

      {/* ── Header ─────────────────────────────────────────────── */}
      <header style={S.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={S.logo}>SKETCH_AI</span>
          <span style={{
            fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-3)',
            background: 'var(--bg-2)', border: '1px solid var(--border)',
            padding: '2px 8px', letterSpacing: '0.08em'
          }}>AI VISION ENGINE</span>
          {health && (
            <span style={{
              fontSize: 10, color: health.keyConfigured ? 'var(--lime)' : 'var(--orange)',
              fontFamily: 'var(--mono)', letterSpacing: '0.06em'
            }}>
              ● {health.keyConfigured ? 'GEMINI OK' : 'NO GEMINI KEY'}
              {health.imageProvider && (
                <span style={{ color: 'var(--lime)', marginLeft: 8 }}>
                  · IMAGE:{health.imageProvider}
                </span>
              )}
            </span>
          )}
        </div>
        {sketch && (
          <button onClick={reset} style={{
            background: 'transparent', color: 'var(--text-3)',
            border: '1px solid var(--border)', padding: '5px 14px',
            fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase',
            cursor: 'pointer', fontFamily: 'var(--mono)'
          }}>↺ Reset</button>
        )}
      </header>

      {/* ── Main ───────────────────────────────────────────────── */}
      <main style={{ flex: 1, maxWidth: 1200, width: '100%', margin: '0 auto', padding: '32px 24px' }}>

        {!sketch ? (
          /* ── Input screen ── */
          <div className="fade-in">
            {/* Title */}
            <div style={{ marginBottom: 40, borderLeft: '3px solid var(--lime)', paddingLeft: 20 }}>
              <h1 style={{
                fontFamily: 'var(--display)', fontWeight: 900,
                fontSize: 'clamp(28px, 5vw, 56px)', letterSpacing: '-0.03em',
                lineHeight: 1.05, animation: 'glitch 8s infinite'
              }}>
                SKETCH<br />
                <span style={{ color: 'var(--lime)' }}>→ IMAGE</span>
              </h1>
              <p style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--text-3)', marginTop: 12 }}>
                Upload or draw a sketch. Gemini turns it into a rich prompt — then generate a real image<br />
                with Google's image model (Nano Banana). Configure <code style={{ color: 'var(--lime)' }}>GEMINI_API_KEY</code> in <code style={{ color: 'var(--lime)' }}>.env</code>.
              </p>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: 4, marginBottom: 20 }}>
              <button style={S.tabBtn(tab === 'upload')} onClick={() => setTab('upload')}>↑ Upload</button>
              <button style={S.tabBtn(tab === 'draw')}   onClick={() => setTab('draw')}>✏ Draw</button>
            </div>

            {tab === 'upload' ? (
              /* Drop zone */
              <div
                style={S.drop(dragging)}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                onClick={() => fileRef.current.click()}
              >
                <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
                  onChange={e => loadFile(e.target.files[0])} />
                <div style={{
                  width: 64, height: 64, border: `1px solid ${dragging ? 'var(--lime)' : 'var(--border-2)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 28, transition: 'all 0.2s',
                  color: dragging ? 'var(--lime)' : 'var(--text-3)'
                }}>{dragging ? '↓' : '⬡'}</div>
                <div>
                  <p style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 15, letterSpacing: '-0.01em' }}>
                    DROP SKETCH HERE
                  </p>
                  <p style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>
                    or click to browse — PNG, JPG, WebP
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {['pencil', 'wireframe', 'doodle', 'diagram'].map(t => (
                    <span key={t} style={{
                      fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-3)',
                      border: '1px solid var(--border)', padding: '2px 8px'
                    }}>{t}</span>
                  ))}
                </div>
              </div>
            ) : (
              <Canvas onExport={d => { setSketch(d); setResult(null); }} />
            )}
          </div>
        ) : (
          /* ── Result / Analyze screen ── */
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, alignItems: 'start' }} className="fade-in">

            {/* Left */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {/* Preview */}
              <div style={{ border: '1px solid var(--border)', background: 'var(--bg-1)', overflow: 'hidden' }}>
                <div style={{
                  padding: '10px 14px', borderBottom: '1px solid var(--border)',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between'
                }}>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-3)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                    sketch_input.png
                  </span>
                  <button onClick={reset} style={{
                    background: 'transparent', border: 'none', color: 'var(--text-3)',
                    fontFamily: 'var(--mono)', fontSize: 10, cursor: 'pointer',
                    textDecoration: 'underline', letterSpacing: '0.06em'
                  }}>change</button>
                </div>
                <img src={sketch.preview} alt="Sketch" style={{
                  width: '100%', maxHeight: 360, objectFit: 'contain', display: 'block',
                  background: '#111'
                }} />
              </div>

              {/* Style selector */}
              {!result && (
                <div style={{ border: '1px solid var(--border)', background: 'var(--bg-1)', padding: '16px' }} className="fade-in">
                  <span style={{
                    fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--lime)',
                    textTransform: 'uppercase', letterSpacing: '0.1em', display: 'block', marginBottom: 10
                  }}>// Output Style</span>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
                    {STYLES.map(s => (
                      <button key={s} onClick={() => setStyle(s)} style={{
                        background: style === s ? 'var(--lime)' : 'var(--bg-3)',
                        color: style === s ? '#000' : 'var(--text-2)',
                        border: `1px solid ${style === s ? 'var(--lime)' : 'var(--border)'}`,
                        padding: '4px 12px', fontSize: 10, letterSpacing: '0.06em',
                        textTransform: 'uppercase', cursor: 'pointer',
                        fontWeight: style === s ? 700 : 400, transition: 'all 0.15s'
                      }}>{s}</button>
                    ))}
                  </div>

                  <span style={{
                    fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--lime)',
                    textTransform: 'uppercase', letterSpacing: '0.1em', display: 'block', marginBottom: 8
                  }}>// Context (optional)</span>
                  <input
                    type="text"
                    value={context}
                    onChange={e => setContext(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && analyze()}
                    placeholder="e.g. fantasy game character, sci-fi landscape..."
                    style={{
                      width: '100%', background: 'var(--bg)', border: '1px solid var(--border)',
                      color: 'var(--text)', padding: '8px 12px', fontSize: 12,
                      fontFamily: 'var(--mono)', marginBottom: 14
                    }}
                  />

                  <button onClick={analyze} disabled={isLoading} style={S.analyzeBtn(isLoading)}>
                    {isLoading
                      ? <><span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>◌</span> Analyzing...</>
                      : '⚡ Analyze sketch'
                    }
                  </button>

                  {error && (
                    <div style={{
                      marginTop: 10, padding: '10px 12px',
                      background: 'rgba(255,51,51,0.08)', border: '1px solid rgba(255,51,51,0.3)',
                      fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--red)'
                    }}>ERR: {error}</div>
                  )}
                </div>
              )}

              {/* Re-analyze if done */}
              {result && (
                <button onClick={() => { setResult(null); setStatus('idle'); }} style={{
                  background: 'transparent', border: '1px solid var(--border)',
                  color: 'var(--text-2)', padding: '8px', fontSize: 10,
                  letterSpacing: '0.08em', textTransform: 'uppercase',
                  cursor: 'pointer', fontFamily: 'var(--mono)', transition: 'all 0.15s'
                }}
                onMouseEnter={e => e.target.style.borderColor = 'var(--lime)'}
                onMouseLeave={e => e.target.style.borderColor = 'var(--border)'}
                >↺ Re-analyze with different style</button>
              )}
            </div>

            {/* Right */}
            <div>
              {result ? (
                <ResultPanel data={result} prompt={prompt} setPrompt={setPrompt} />
              ) : (
                <div style={{
                  border: '1px dashed var(--border)', minHeight: 300,
                  display: 'flex', flexDirection: 'column', alignItems: 'center',
                  justifyContent: 'center', gap: 12, color: 'var(--text-3)'
                }}>
                  <div style={{ fontSize: 32, animation: isLoading ? 'spin 2s linear infinite' : 'blink 2s infinite' }}>
                    {isLoading ? '◌' : '⬡'}
                  </div>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.1em' }}>
                    {isLoading ? 'AI ANALYZING...' : 'AWAITING_ANALYSIS'}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ── Footer ─────────────────────────────────────────────── */}
      <footer style={{
        borderTop: '1px solid var(--border)', padding: '12px 32px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center'
      }}>
        <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-3)' }}>
          SKETCH_AI v1.0 — Final Year Project · Dept. of CSE
        </span>
        <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-3)' }}>
          By <span style={{ color: 'var(--lime)' }}>Mohammed Kamaran Ahmed</span>
        </span>
      </footer>
    </div>
  );
}
