// server/index.js — Sketch → Image AI Backend
// Uses Google Gemini Vision API (FREE tier available)

import express from 'express';
import cors from 'cors';
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '25mb' }));

// Initialize Gemini — override model via GEMINI_MODEL in .env if needed
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
const geminiModelId = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const model = genAI.getGenerativeModel({ model: geminiModelId });

const googleImageModelId = process.env.GOOGLE_IMAGE_MODEL || 'gemini-2.5-flash-image';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterMs(message) {
  const m = String(message).match(/retry in ([\d.]+)\s*s/i);
  if (!m) return null;
  const sec = parseFloat(m[1]);
  if (Number.isNaN(sec)) return null;
  return Math.min(120_000, Math.ceil(sec * 1000) + 750);
}

function isQuotaOrRateLimit(message, httpStatus) {
  const m = String(message).toLowerCase();
  return (
    httpStatus === 429 ||
    m.includes('quota') ||
    m.includes('resource_exhausted') ||
    m.includes('rate limit')
  );
}

function enhanceGoogleImageError(message) {
  const msg = String(message);
  if (/limit:\s*0\b/i.test(msg) || /free_tier/i.test(msg)) {
    return `${msg}

Google shows free-tier limit 0 for this image model — image generation is often paid-only for API keys.
Enable billing / upgrade in Google AI Studio, or use a project with image quota: https://ai.google.dev/pricing
Rate limits: https://ai.google.dev/gemini-api/docs/rate-limits`;
  }
  if (/quota exceeded/i.test(msg)) {
    return `${msg}

Wait for the reset, reduce calls, or enable a paid plan. See https://ai.google.dev/gemini-api/docs/rate-limits`;
  }
  return msg;
}

async function callGoogleImageModelOnce(modelId, promptText) {
  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${process.env.GEMINI_API_KEY}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    }),
  });

  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = json.error?.message || response.statusText || 'Google image request failed.';
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  const parts = json.candidates?.[0]?.content?.parts || [];
  const imagePart = parts.find((part) => part?.inlineData?.data);
  if (!imagePart?.inlineData?.data) {
    throw new Error('Google did not return image data. Check GOOGLE_IMAGE_MODEL and key access.');
  }

  return {
    imageBase64: imagePart.inlineData.data,
    mimeType: imagePart.inlineData.mimeType || 'image/png',
    model: modelId,
  };
}

async function generateImageGoogle(prompt, negativePrompt) {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
    throw new Error('GEMINI_API_KEY is not set.');
  }

  let p = prompt.trim();
  if (negativePrompt?.trim()) p += `\n\nAvoid: ${negativePrompt.trim()}`;
  const maxLen = Math.min(9000, Math.max(500, Number(process.env.GOOGLE_IMAGE_PROMPT_MAX) || 3500));
  if (p.length > maxLen) p = `${p.slice(0, maxLen - 3)}...`;

  const fallbackModels = (process.env.GOOGLE_IMAGE_MODEL_FALLBACK || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const modelIds = [...new Set([googleImageModelId, ...fallbackModels])];

  const maxAttempts = Math.max(1, Math.min(5, Number(process.env.GOOGLE_IMAGE_MAX_RETRIES) || 3));
  let lastMessage = 'Image generation failed.';

  for (const modelId of modelIds) {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await callGoogleImageModelOnce(modelId, p);
      } catch (e) {
        lastMessage = e.message || lastMessage;
        const waitMs = parseRetryAfterMs(lastMessage);
        if (waitMs != null && isQuotaOrRateLimit(lastMessage, e.status) && attempt < maxAttempts - 1) {
          await sleep(waitMs);
          continue;
        }
        if (isQuotaOrRateLimit(lastMessage, e.status) && attempt < maxAttempts - 1) {
          await sleep(2000 * (attempt + 1));
          continue;
        }
        break;
      }
    }
  }

  throw new Error(enhanceGoogleImageError(lastMessage));
}

// ─── POST /api/analyze ──────────────────────────────────────────────────────
app.post('/api/analyze', async (req, res) => {
  try {
    const { imageBase64, mediaType = 'image/png', style, context } = req.body;

    if (!imageBase64) return res.status(400).json({ error: 'No image provided.' });

    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
      return res.status(401).json({
        error: 'Gemini API key not configured. Open .env and add your GEMINI_API_KEY.',
        setup: 'https://aistudio.google.com/app/apikey'
      });
    }

    const styleText = style ? `Desired output style: ${style}.` : 'Use a photorealistic style.';
    const contextText = context ? `User context: ${context}` : '';

    const prompt = `You are an expert AI prompt engineer specializing in image generation.

Analyze this sketch carefully and respond ONLY with a valid JSON object (no markdown, no explanation):

{
  "description": "2-3 sentence description of what you see in the sketch",
  "prompt": "Highly detailed image generation prompt optimized for DALL-E/Midjourney/Stable Diffusion",
  "negativePrompt": "Things to avoid in the generated image",
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
  "suggestedStyles": ["Style Option 1", "Style Option 2", "Style Option 3"],
  "complexity": "simple|moderate|complex",
  "dominantElements": ["element1", "element2", "element3"]
}

${styleText}
${contextText}

Make the prompt extremely detailed with lighting, atmosphere, composition, and technical quality descriptors.`;

    const imagePart = {
      inlineData: {
        data: imageBase64,
        mimeType: mediaType,
      },
    };

    const result = await model.generateContent([prompt, imagePart]);
    const text = result.response.text().trim();

    // Strip markdown fences if present
    const clean = text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);

    res.json({ success: true, data: parsed });
  } catch (e) {
    console.error('Analyze error:', e);
    if (e.message?.includes('API key')) {
      res.status(401).json({ error: 'Invalid Gemini API key.', setup: 'https://aistudio.google.com/app/apikey' });
    } else if (e instanceof SyntaxError) {
      res.status(500).json({ error: 'AI returned malformed response. Try again.' });
    } else {
      res.status(500).json({ error: e.message || 'Analysis failed.' });
    }
  }
});

// ─── POST /api/refine ───────────────────────────────────────────────────────
app.post('/api/refine', async (req, res) => {
  try {
    const { prompt: originalPrompt, instruction } = req.body;

    if (!originalPrompt || !instruction) {
      return res.status(400).json({ error: 'prompt and instruction required.' });
    }

    const result = await model.generateContent(
      `You are an expert at refining AI image generation prompts.

Original prompt: "${originalPrompt}"
Refinement instruction: "${instruction}"

Rewrite the prompt incorporating the instruction. Keep what works, improve as asked.
Return ONLY the refined prompt text — no quotes, no explanation, no formatting.`
    );

    const refined = result.response.text().trim();
    res.json({ success: true, refined });
  } catch (e) {
    console.error('Refine error:', e);
    res.status(500).json({ error: e.message || 'Refinement failed.' });
  }
});

// ─── POST /api/generate-image ───────────────────────────────────────────────
// Text-to-image via Google's Gemini image model (Nano Banana family).
app.post('/api/generate-image', async (req, res) => {
  try {
    const { prompt, negativePrompt } = req.body;
    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'prompt is required.' });
    }
    const out = await generateImageGoogle(prompt, negativePrompt);
    res.json({ success: true, provider: 'google', ...out });
  } catch (e) {
    console.error('Generate image error:', e);
    res.status(500).json({ error: e.message || 'Image generation failed.' });
  }
});

// ─── GET /api/health ────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  const keySet = !!(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here');
  res.json({
    status: 'ok',
    engine: 'vision-ai',
    keyConfigured: keySet,
    imageProvider: keySet ? 'google' : null,
    imageModel: googleImageModelId,
  });
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`\n  🚀  Backend running → http://127.0.0.1:${PORT}`);
  console.log(`  🤖  AI Vision Engine ready\n`);
});
