// src/components/ResultPanel.jsx
import { useState, useEffect } from 'react';
import { refinePrompt, generateImage } from '../utils/api.js';

export default function ResultPanel({ data, prompt, setPrompt }) {
  const [instruction, setInstruction] = useState('');
  const [refining, setRefining] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedNeg, setCopiedNeg] = useState(false);
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState('');
  const [generated, setGenerated] = useState(null); // { src, provider }

  useEffect(() => {
    setGenerated(null);
    setGenError('');
  }, [data]);

  const copy = async (text, setter) => {
    await navigator.clipboard.writeText(text);
    setter(true);
    setTimeout(() => setter(false), 2000);
  };

  const refine = async () => {
    if (!instruction.trim() || refining) return;
    setRefining(true);
    try {
      const res = await refinePrompt({ prompt, instruction });
      setPrompt(res.refined);
      setInstruction('');
    } catch (e) {
      alert(e.message);
    } finally {
      setRefining(false);
    }
  };

  const runGenerateImage = async () => {
    if (!prompt.trim() || genLoading) return;
    setGenLoading(true);
    setGenError('');
    try {
      const res = await generateImage({
        prompt,
        negativePrompt: data.negativePrompt || '',
      });
      const src = `data:${res.mimeType || 'image/png'};base64,${res.imageBase64}`;
      setGenerated({ src, provider: res.provider || 'google' });
    } catch (e) {
      setGenError(e.message || 'Generation failed');
    } finally {
      setGenLoading(false);
    }
  };

  const downloadGenerated = () => {
    if (!generated?.src) return;
    const a = document.createElement('a');
    a.href = generated.src;
    a.download = `sketch-ai-${Date.now()}.png`;
    a.click();
  };

  const labelStyle = {
    fontFamily: 'var(--mono)', fontSize: '10px', textTransform: 'uppercase',
    letterSpacing: '0.12em', color: 'var(--lime)', display: 'block', marginBottom: 8
  };

  const sectionStyle = {
    background: 'var(--bg-1)', border: '1px solid var(--border)', padding: '16px 20px'
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, animation: 'fadeIn 0.4s ease both' }}>

      {/* Description */}
      <div style={sectionStyle}>
        <span style={labelStyle}>// AI Analysis</span>
        <p style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--text)' }}>{data.description}</p>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12 }}>
          {data.tags?.map(t => (
            <span key={t} style={{
              fontSize: 10, padding: '2px 8px', background: 'var(--lime-dim)',
              color: 'var(--lime)', border: '1px solid rgba(200,255,0,0.2)', letterSpacing: '0.06em'
            }}>#{t}</span>
          ))}
          {data.complexity && (
            <span style={{
              fontSize: 10, padding: '2px 8px', background: 'var(--bg-3)',
              color: 'var(--text-2)', border: '1px solid var(--border-2)', letterSpacing: '0.06em',
              marginLeft: 'auto'
            }}>complexity: {data.complexity}</span>
          )}
        </div>
      </div>

      {/* Prompt */}
      <div style={{ ...sectionStyle, background: 'var(--bg-2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <span style={labelStyle}>// Image Prompt</span>
          <button onClick={() => copy(prompt, setCopied)} style={{
            background: copied ? 'var(--lime)' : 'var(--bg-3)',
            color: copied ? '#000' : 'var(--text-2)',
            border: `1px solid ${copied ? 'var(--lime)' : 'var(--border-2)'}`,
            fontSize: 10, padding: '3px 10px', letterSpacing: '0.08em',
            textTransform: 'uppercase', cursor: 'pointer', transition: 'all 0.2s'
          }}>{copied ? '✓ Copied' : 'Copy'}</button>
        </div>
        <textarea
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          rows={5}
          style={{
            width: '100%', background: 'var(--bg)', border: '1px solid var(--border)',
            color: 'var(--text)', fontSize: 12, lineHeight: 1.7, padding: '10px 12px',
            resize: 'vertical', fontFamily: 'var(--mono)'
          }}
        />
        <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <button
            type="button"
            onClick={runGenerateImage}
            disabled={genLoading || !prompt.trim()}
            style={{
              background: genLoading ? 'var(--bg-3)' : 'var(--lime)',
              color: genLoading ? 'var(--text-3)' : '#000',
              border: 'none',
              padding: '8px 14px',
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              cursor: genLoading || !prompt.trim() ? 'not-allowed' : 'pointer',
              fontFamily: 'var(--display)',
            }}
          >
            {genLoading ? 'Rendering…' : '✦ Generate image'}
          </button>
          {generated && (
            <button
              type="button"
              onClick={downloadGenerated}
              style={{
                background: 'var(--bg-3)',
                color: 'var(--text-2)',
                border: '1px solid var(--border-2)',
                padding: '8px 12px',
                fontSize: 10,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                cursor: 'pointer',
                fontFamily: 'var(--mono)',
              }}
            >
              Download PNG
            </button>
          )}
          <span style={{ fontFamily: 'var(--mono)', fontSize: 9, color: 'var(--text-3)' }}>
            Uses Google image API (Nano Banana / Gemini image model)
          </span>
        </div>
        {genError && (
          <div
            style={{
              marginTop: 10,
              padding: '10px 12px',
              background: 'rgba(255,51,51,0.08)',
              border: '1px solid rgba(255,51,51,0.3)',
              fontFamily: 'var(--mono)',
              fontSize: 11,
              color: 'var(--red)',
            }}
          >
            {genError}
          </div>
        )}
        {generated && (
          <div style={{ marginTop: 14 }}>
            <span style={{ ...labelStyle, marginBottom: 6 }}>// Output ({generated.provider})</span>
            <img
              src={generated.src}
              alt="Generated from prompt"
              style={{
                width: '100%',
                maxHeight: 420,
                objectFit: 'contain',
                background: '#0a0a0a',
                border: '1px solid var(--border)',
                display: 'block',
              }}
            />
          </div>
        )}
      </div>

      {/* Negative Prompt */}
      {data.negativePrompt && (
        <div style={sectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ ...labelStyle, color: 'var(--orange)' }}>// Negative Prompt</span>
            <button onClick={() => copy(data.negativePrompt, setCopiedNeg)} style={{
              background: copiedNeg ? 'var(--orange)' : 'var(--bg-3)',
              color: copiedNeg ? '#000' : 'var(--text-2)',
              border: `1px solid ${copiedNeg ? 'var(--orange)' : 'var(--border-2)'}`,
              fontSize: 10, padding: '3px 10px', letterSpacing: '0.08em',
              textTransform: 'uppercase', cursor: 'pointer', transition: 'all 0.2s'
            }}>{copiedNeg ? '✓ Copied' : 'Copy'}</button>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.6 }}>{data.negativePrompt}</p>
        </div>
      )}

      {/* Refine */}
      <div style={sectionStyle}>
        <span style={{ ...labelStyle, color: 'var(--blue)' }}>// Refine Prompt</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            value={instruction}
            onChange={e => setInstruction(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && refine()}
            placeholder="e.g. add dramatic lighting, make it cinematic..."
            style={{
              flex: 1, background: 'var(--bg)', border: '1px solid var(--border)',
              color: 'var(--text)', padding: '8px 12px', fontSize: 12,
              fontFamily: 'var(--mono)'
            }}
          />
          <button onClick={refine} disabled={refining || !instruction.trim()} style={{
            background: refining ? 'var(--bg-3)' : 'var(--blue)',
            color: refining ? 'var(--text-3)' : '#000',
            border: 'none', padding: '8px 16px', fontSize: 11,
            fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase',
            cursor: refining ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap'
          }}>
            {refining ? '...' : 'Refine'}
          </button>
        </div>

        {/* Style suggestions */}
        {data.suggestedStyles?.length > 0 && (
          <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <span style={{ fontSize: 10, color: 'var(--text-3)', alignSelf: 'center' }}>try:</span>
            {data.suggestedStyles.map(s => (
              <button key={s} onClick={() => setInstruction(`Apply this style: ${s}`)} style={{
                background: 'var(--bg-3)', border: '1px solid var(--border-2)',
                color: 'var(--text-2)', fontSize: 10, padding: '3px 10px',
                letterSpacing: '0.06em', cursor: 'pointer', transition: 'all 0.15s'
              }}
              onMouseEnter={e => { e.target.style.borderColor = 'var(--blue)'; e.target.style.color = 'var(--blue)'; }}
              onMouseLeave={e => { e.target.style.borderColor = 'var(--border-2)'; e.target.style.color = 'var(--text-2)'; }}
              >{s}</button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
