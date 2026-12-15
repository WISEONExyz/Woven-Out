#!/usr/bin/env node
// Generate the game's artwork with fal: the 18 lost-NFT pieces, story-card illustrations and the title key art.
// Each image is pixelated and palette-reduced to match the game's pixel style, then saved to public/media/img/
// and listed in public/media/manifest.json. Your key stays on your machine and never goes into the build.
//
//   FAL_KEY=... node tools/fal.mjs nfts     # 18 lost NFTs (Wallet + in-world pickups)
//   FAL_KEY=... node tools/fal.mjs story    # one illustration per chapter's story cards (+ Academy)
//   FAL_KEY=... node tools/fal.mjs title    # title-screen key art
//   FAL_KEY=... node tools/fal.mjs all
// Flags: --dry (show prompts, call nothing)  --force (regenerate)  --only=<id,id>  --keep-raw (also save the full-size original)
// Model: FAL_MODEL (default fal-ai/flux/schnell). Needs `npm i -D sharp` once for the pixel filter.
import './env.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LEVELS } from '../src/levels.js';
import { imageJobs } from '../src/media-catalog.js';

const KEY = process.env.FAL_KEY, MODEL = process.env.FAL_MODEL || 'fal-ai/flux/schnell';
const args = process.argv.slice(2), what = args.find((a) => !a.startsWith('--')) || 'all';
const DRY = args.includes('--dry'), FORCE = args.includes('--force'), RAW = args.includes('--keep-raw');
const ONLY = (args.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'public', 'media');
const MAN = path.join(OUT, 'manifest.json');
const manifest = fs.existsSync(MAN) ? JSON.parse(fs.readFileSync(MAN, 'utf8')) : {};
for (const k of ['voice', 'sfx', 'music', 'images', 'credits']) manifest[k] ||= {};
const save = () => { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(MAN, JSON.stringify(manifest, null, 2)); };

if (!KEY && !DRY) { console.error('Set FAL_KEY (or run with --dry to see the plan).'); process.exit(1); }
const H = { Authorization: `Key ${KEY}`, 'Content-Type': 'application/json' };

async function generate(job) {
  const sub = await fetch(`https://queue.fal.run/${MODEL}`, { method: 'POST', headers: H, body: JSON.stringify({ prompt: job.prompt, image_size: job.size, num_images: 1, seed: job.seed, enable_safety_checker: true }) });
  if (!sub.ok) throw new Error(`submit ${job.id} → HTTP ${sub.status}: ${(await sub.text()).slice(0, 300)}`);
  const q = await sub.json();
  for (let i = 0; i < 240; i++) {                    // poll the status URL the API gave us (up to ~4 min)
    const st = await (await fetch(q.status_url, { headers: H })).json();
    if (st.status === 'COMPLETED') break;
    await new Promise((f) => setTimeout(f, 1000));
  }
  const res = await fetch(q.response_url, { headers: H });
  if (!res.ok) throw new Error(`result ${job.id} → HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const j = await res.json(), u = j.images && j.images[0] && j.images[0].url;
  if (!u) throw new Error(`no image for ${job.id}: ${JSON.stringify(j).slice(0, 300)}`);
  return Buffer.from(await (await fetch(u)).arrayBuffer());
}
// pixel filter: shrink to the target size, reduce the palette, store as PNG (scaled up in-game with nearest-neighbour)
async function pixelate(buf, [w, h], colors) {
  const sharp = (await import('sharp')).default;
  return sharp(buf).resize(w, h, { fit: 'cover', kernel: 'lanczos3' }).modulate({ saturation: 1.12 }).png({ palette: true, colors, dither: 0.6 }).toBuffer();
}

const jobs = imageJobs(LEVELS).filter((j) => (what === 'all' || j.kind === what.replace(/s$/, '') || (what === 'nfts' && j.kind === 'nft')) && (!ONLY.length || ONLY.includes(j.id)));
console.log(`fal (${MODEL}): ${jobs.length} images.`);
try {
  for (const [i, job] of jobs.entries()) {
    const rel = `img/${job.id}.png`;
    if (!FORCE && fs.existsSync(path.join(OUT, rel))) { manifest.images[job.id] = rel; continue; }
    console.log(`  ${DRY ? '[dry] ' : ''}${job.id}: ${job.prompt.slice(0, 110)}…`);
    if (DRY) continue;
    job.seed = 1000 + i;
    const raw = await generate(job);
    if (RAW) { fs.mkdirSync(path.join(ROOT, 'media-raw'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'media-raw', job.id + '.jpg'), raw); }
    const png = await pixelate(raw, job.out, job.colors);
    fs.mkdirSync(path.join(OUT, 'img'), { recursive: true }); fs.writeFileSync(path.join(OUT, rel), png);
    manifest.images[job.id] = rel; save();
  }
  if (!DRY) { manifest.credits.fal = true; save(); console.log(`Done. Manifest: ${path.relative(ROOT, MAN)}. Rebuild (npm run build) to ship it.`); }
} catch (e) { console.error(e.message); process.exit(1); }
