# 🎨 SketchAI — Sketch to Image Prompt Generator

> Final Year Project — Department of Computer Science & Engineering  
> By **Mohammed Kamaran Ahmed**

---

## ⚡ One-Click Start (after setup)

```bash
node start.js
```

Browser opens automatically. Both servers start together.

---

## 🛠 First-Time Setup in Cursor

### Step 1 — Open project in Cursor
```
File → Open Folder → select sketch-ai folder
```

### Step 2 — Open Terminal in Cursor
```
Terminal → New Terminal  (or Ctrl + `)
```

### Step 3 — Get your API Key (Free)
1. Go to → https://aistudio.google.com/app/apikey
2. Sign in with Google account (free, no credit card)
3. Click "Create API Key" and copy it

### Step 4 — Add API key to .env
The .env file is auto-created on first run. Open it in Cursor:
```
GEMINI_API_KEY=paste_your_key_here
```

### Step 5 — Run
```bash
node start.js
```

---

## What node start.js does automatically

- Installs all dependencies (first run only)
- Creates .env file if missing
- Starts backend server (port 3001)
- Starts frontend (port 5173)
- Opens browser automatically

---

## Project Structure

```
sketch-ai/
├── start.js              <- ONE-CLICK LAUNCHER
├── server/
│   └── index.js          <- Express REST API + Vision AI
├── src/
│   ├── App.jsx           <- Main UI
│   ├── components/
│   │   ├── Canvas.jsx    <- In-browser drawing canvas
│   │   └── ResultPanel.jsx <- AI results + prompt editor
│   └── utils/api.js      <- API helper functions
├── .env                  <- Your API key (auto-created)
└── package.json
```

---

## How to Use

1. Upload a sketch or Draw directly in the browser canvas
2. Select output style (Photorealistic, Anime, Concept Art, etc.)
3. Add optional context
4. Click Analyze & Generate Prompt
5. Copy prompt into any image generator (DALL-E, Midjourney, etc.)
6. Use Refine Prompt to adjust with plain English

---

## Troubleshooting

| Problem | Fix |
|---|---|
| KEY NOT SET in header | Open .env, paste API key, restart |
| Port already in use | Close other terminals or restart |
| npm install fails | Check internet connection |
| Browser doesn't open | Visit http://localhost:5173 manually |

---

*Department of Computer Science & Engineering*  
*Mohammed Kamaran Ahmed*
