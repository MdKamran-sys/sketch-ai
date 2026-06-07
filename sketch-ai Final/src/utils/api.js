// src/utils/api.js

async function readApiJson(res) {
  const text = await res.text();
  const trimmed = text.trim();
  if (!trimmed || trimmed.startsWith('<')) {
    throw new Error(
      'Server returned HTML instead of JSON. The API is probably not running, or another app is using your API port. Stop all `node` servers, free PORT in .env (see terminal), then run `node start.js` again. Open /api/health — it must show JSON.'
    );
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Bad API response: ${trimmed.slice(0, 160)}`);
  }
}

export async function analyzeSketch({ base64, mediaType, style, context }) {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64: base64, mediaType, style, context }),
  });
  const data = await readApiJson(res);
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data;
}

export async function generateImage({ prompt, negativePrompt }) {
  const res = await fetch('/api/generate-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, negativePrompt }),
  });
  const data = await readApiJson(res);
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data;
}

export async function refinePrompt({ prompt, instruction }) {
  const res = await fetch('/api/refine', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, instruction }),
  });
  const data = await readApiJson(res);
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data;
}

export async function checkHealth() {
  const res = await fetch('/api/health');
  try {
    return await readApiJson(res);
  } catch {
    return { status: 'error', keyConfigured: false };
  }
}

export function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const [header, base64] = reader.result.split(',');
      const mediaType = header.match(/data:([^;]+);/)?.[1] || 'image/png';
      resolve({ base64, mediaType, preview: reader.result });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
