// start.js — ONE CLICK LAUNCHER for Sketch → Image AI
// Run: node start.js

import { execSync, spawn } from 'child_process';
import { existsSync, writeFileSync } from 'fs';
import { createServer } from 'net';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT_CLIENT = 5173;

// ── Colors ──────────────────────────────────────────────────────────────────
const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  green: '\x1b[32m',
  cyan: '\x1b[36m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  magenta: '\x1b[35m',
  dim: '\x1b[2m',
};

const log = (msg) => console.log(msg);
const ok  = (msg) => console.log(`${c.green}✔${c.reset}  ${msg}`);
const info = (msg) => console.log(`${c.cyan}→${c.reset}  ${msg}`);
const warn = (msg) => console.log(`${c.yellow}⚠${c.reset}  ${msg}`);
const err  = (msg) => console.log(`${c.red}✖${c.reset}  ${msg}`);

// ── Banner ───────────────────────────────────────────────────────────────────
log('');
log(`${c.bold}${c.magenta}  ███████╗██╗  ██╗███████╗████████╗ ██████╗██╗  ${c.reset}`);
log(`${c.bold}${c.magenta}  ██╔════╝██║ ██╔╝██╔════╝╚══██╔══╝██╔════╝██║  ${c.reset}`);
log(`${c.bold}${c.magenta}  ███████╗█████╔╝ █████╗     ██║   ██║     ██║  ${c.reset}`);
log(`${c.bold}${c.magenta}  ╚════██║██╔═██╗ ██╔══╝     ██║   ██║     ██║  ${c.reset}`);
log(`${c.bold}${c.magenta}  ███████║██║  ██╗███████╗   ██║   ╚██████╗███████╗${c.reset}`);
log(`${c.bold}${c.magenta}  ╚══════╝╚═╝  ╚═╝╚══════╝   ╚═╝    ╚═════╝╚══════╝${c.reset}`);
log('');
log(`${c.bold}  🎨  Sketch → Image AI  ${c.dim}| Final Year Project — Dept. of CSE${c.reset}`);
log(`${c.dim}  By Mohammed Kamaran Ahmed${c.reset}`);
log(`${c.dim}  ─────────────────────────────────────────────────${c.reset}`);
log('');

// ── Step 1: Check Node version ───────────────────────────────────────────────
const nodeVer = parseInt(process.version.slice(1).split('.')[0]);
if (nodeVer < 18) {
  err(`Node.js 18+ required. You have ${process.version}`);
  err('Download from: https://nodejs.org');
  process.exit(1);
}
ok(`Node.js ${process.version}`);

// ── Step 2: Install dependencies if needed ───────────────────────────────────
if (!existsSync(path.join(__dirname, 'node_modules'))) {
  info('Installing dependencies (first run only)...');
  try {
    execSync('npm install', { stdio: 'inherit', cwd: __dirname });
    ok('Dependencies installed');
  } catch {
    err('npm install failed. Check your internet connection.');
    process.exit(1);
  }
} else {
  ok('Dependencies ready');
}

// ── Step 3: Create .env if missing ───────────────────────────────────────────
const envPath = path.join(__dirname, '.env');
if (!existsSync(envPath)) {
  writeFileSync(envPath,
`# Sketch → Image AI — Environment
# Get your FREE Gemini API key at:
# https://aistudio.google.com/app/apikey

GEMINI_API_KEY=your_gemini_api_key_here
# Optional: override model (default: gemini-2.5-flash)
# GEMINI_MODEL=gemini-2.5-flash

# Image generation with Google (Nano Banana / Gemini image model)
# GOOGLE_IMAGE_MODEL=gemini-2.5-flash-image
# Shorter prompt = fewer input tokens (helps free tier): GOOGLE_IMAGE_PROMPT_MAX=2800
# Optional extra model to try if first fails: GOOGLE_IMAGE_MODEL_FALLBACK=
# Retries when API says "retry in Ns": GOOGLE_IMAGE_MAX_RETRIES=3
# If you see "limit: 0" / quota errors, enable billing: https://ai.google.dev/pricing

PORT=3001
`);
  warn('.env file created — open it and add your Gemini API key!');
  warn('Get a FREE key at: https://aistudio.google.com/app/apikey');
  log('');
} else {
  ok('.env file found');
}

// ── Step 4: Check API key ─────────────────────────────────────────────────────
// Lazy import dotenv
const dotenv = await import('dotenv');
dotenv.config();

const PORT_SERVER = Number(process.env.PORT) || 3001;

if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
  warn('API_KEY not set in .env file!');
  warn('1. Open .env in Cursor');
  warn('2. Get free key → https://aistudio.google.com/app/apikey');
  warn('3. Paste key and save, then run again');
  log('');
  log(`${c.dim}  The app will still launch but API calls will fail until the key is set.${c.reset}`);
  log('');
}

// ── Step 5: Check ports ───────────────────────────────────────────────────────
function checkPort(port) {
  return new Promise((resolve) => {
    const s = createServer();
    s.once('error', () => resolve(false));
    s.once('listening', () => { s.close(); resolve(true); });
    s.listen(port, '127.0.0.1');
  });
}

const serverFree = await checkPort(PORT_SERVER);
const clientFree = await checkPort(PORT_CLIENT);

if (!serverFree) {
  err(`Port ${PORT_SERVER} is already in use — the API backend cannot start.`);
  err('Without the backend, /api calls return HTML and you will see: Unexpected token \'<\'.');
  err(`Free the port (PowerShell):  netstat -ano | findstr :${PORT_SERVER}`);
  err('Then kill the PID:                taskkill /PID <number> /F');
  err(`Or set a different PORT in .env (e.g. 3002), save, and run again.`);
  process.exit(1);
}
if (!clientFree) warn(`Port ${PORT_CLIENT} busy — Vite may pick another port; use the URL it prints.`);

// ── Step 6: Launch servers ────────────────────────────────────────────────────
log('');
info('Starting backend server...');
info('Starting frontend dev server...');
log('');

const serverProc = spawn('node', ['server/index.js'], {
  cwd: __dirname,
  stdio: 'inherit',
  env: { ...process.env }
});

// Small delay then start vite
await new Promise(r => setTimeout(r, 1500));

const clientProc = spawn('npx', ['vite', '--open'], {
  cwd: __dirname,
  stdio: 'inherit',
  shell: true,
  env: { ...process.env }
});

// ── Step 7: Show final message ────────────────────────────────────────────────
await new Promise(r => setTimeout(r, 2000));

log('');
log(`${c.bold}${c.green}  ✅  App is running!${c.reset}`);
log(`${c.dim}  ─────────────────────────────────────────────────${c.reset}`);
log(`${c.bold}     Frontend:  ${c.cyan}http://localhost:${PORT_CLIENT}${c.reset} ${c.dim}(if busy, use the Local URL Vite printed above)${c.reset}`);
log(`${c.bold}     Backend:   ${c.cyan}http://127.0.0.1:${PORT_SERVER}${c.reset}`);
log(`${c.dim}     Health:    http://127.0.0.1:${PORT_SERVER}/api/health (should be JSON)${c.reset}`);
log('');
log(`${c.dim}  Press Ctrl+C to stop both servers${c.reset}`);
log('');

// ── Cleanup on exit ───────────────────────────────────────────────────────────
process.on('SIGINT', () => {
  log('');
  info('Shutting down...');
  serverProc.kill();
  clientProc.kill();
  process.exit(0);
});

serverProc.on('exit', (code) => {
  if (code !== 0) err(`Server exited with code ${code}`);
});
