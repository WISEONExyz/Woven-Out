// Generated-media path (ElevenLabs voice / sfx / music, fal images) with stand-in files served in place of
// public/media/. Checks that the game finds and uses each kind, and that the soundtrack reacts to play.
import sharp from 'sharp';
import { start } from './lib.mjs';
import { LEVELS, TUTORIAL } from '../src/levels.js';
import { voiceKey, BOSS_LINES, MARKET_LINES, hoopsCall, HOOPS_FOES } from '../src/media-catalog.js';

const wav = (sec, f) => { const sr = 22050, n = Math.floor(sr * sec), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin((i / sr) * f * 6.283) * 6000), 44 + i * 2); return b; };
const png = (w, h, c) => sharp({ create: { width: w, height: h, channels: 3, background: c } }).png().toBuffer();
const story1 = voiceKey('me', LEVELS[0].story[0]);
const files = { 'voice/v.wav': wav(0.5, 440), 'sfx/s.wav': wav(0.2, 880), 'music/m.wav': wav(3, 220), 'img/nft.png': await png(48, 48, '#ff00aa'), 'img/story.png': await png(320, 180, '#2244ff'), 'img/title.png': await png(480, 270, '#ffaa00') };
const manifest = { voice: {}, sfx: { stomp: 'sfx/s.wav', possess: 'sfx/s.wav' }, music: {}, images: { title: 'img/title.png', 'story-1': 'img/story.png', 'nft-1-0': 'img/nft.png' }, credits: { elevenlabs: true, fal: true, ownVoice: true, ownArt: true } };
for (const L of [TUTORIAL, ...LEVELS]) for (const t of L.story) manifest.voice[voiceKey('me', t)] = 'voice/v.wav';
manifest.voice[voiceKey('boss', BOSS_LINES.live)] = 'voice/v.wav';
for (const v of Object.values(MARKET_LINES)) for (const t of [v].flat()) manifest.voice[voiceKey(v === MARKET_LINES.fans ? 'npc' : 'market', t)] = 'voice/v.wav';
for (const f of HOOPS_FOES) manifest.voice[voiceKey('announcer', hoopsCall(f))] = 'voice/v.wav';   // (no 'market' music: it must fall back to the boss loop)
for (const k of ['btc', 'tezos', 'setup', 'air', 'chains', 'cyber', 'title', 'boss', 'finale']) manifest.music[k] = 'music/m.wav';

const T = await start({ save: { unlocked: 7, best: {}, tutorialDone: true, nfts: { 1: [0] }, music: 0.5, sfx: 0.8 }, setup: (page) => page.route('**/media/**', (r) => {
  const rel = new URL(r.request().url()).pathname.split('/media/')[1];
  if (rel === 'manifest.json') return r.fulfill({ contentType: 'application/json', body: JSON.stringify(manifest) });
  const b = files[rel]; return b ? r.fulfill({ body: b, contentType: rel.endsWith('.png') ? 'image/png' : 'audio/wav' }) : r.fulfill({ status: 404 });
}) });
const { page, ev, wait, until, check, finish, skipStory, shot } = T;
await page.keyboard.press('KeyA'); await wait(300);   // a gesture so the browser allows audio
check(await until(() => !!window.__trenches.media.manifest, 4000), 'the game finds public/media/manifest.json');
check((await page.textContent('#mediaCredits')).includes('ElevenLabs') && (await page.textContent('#mediaCredits')).includes('fal'), 'title screen credits ElevenLabs and fal');
check(/Voice: AOWISEONE.*Artwork: AOWISEONE/.test(await page.textContent('#mediaCredits')), 'title screen credits AOWISEONE for his own recordings and artwork');
check(await ev(() => getComputedStyle(document.getElementById('title')).getPropertyValue('--art').includes('title.png')), 'fal key art sits behind the title screen');
check(await until(() => window.__trenches.media.track && window.__trenches.media.track.key === 'title', 4000), 'the title plays its generated music loop');
// story card: narrated, illustrated
await ev(() => window.__trenches.startLevel(0)); await wait(200);
check(await until((k) => window.__trenches.media.lastVoice === k, 3000, story1) || await ev((k) => window.__trenches.media.lastVoice === k, story1), 'story cards are read aloud (ElevenLabs voice)');
check(await ev(() => getComputedStyle(document.getElementById('story')).getPropertyValue('--art').includes('story.png')), 'the story card shows its fal illustration');
await shot('70-media-story');
await skipStory(); await until(() => window.__trenches.state === 'play');
check(await until(() => window.__trenches.media.track && window.__trenches.media.track.key === 'btc', 4000), 'each chapter plays its own generated loop');
// sfx: a generated stomp replaces the synth
const egg = await ev(() => { const w = window.__trenches.world, e = w.ents.find((e) => e.t === 'egg'); w.p.x = e.x; w.p.y = e.y - 30; w.p.vy = 50; return true; });
check(await until(() => window.__trenches.media.lastSfx === 'stomp', 3000), 'a generated sound effect replaces the synth stomp');
// adaptive: possession = phone-speaker filter, death = tape stop, revert = music backwards
await ev(() => { const w = window.__trenches.world; w.p.possess = { kind: 'egg', t: 5, max: 6 }; });
await wait(200);
check(await ev(() => window.__trenches.media.fx.hpf > 300 && window.__trenches.media.fx.lpf < 3000), 'possessing a scammer squeezes the music through a phone speaker');
await ev(() => { const w = window.__trenches.world; w.p.possess = null; w.coins = 99; });
await page.keyboard.press('ArrowRight'); await wait(600);
await page.keyboard.down('KeyR'); await wait(300);
check(await ev(() => window.__trenches.world.reverting && window.__trenches.media.track.rev === true), 'rewinding time plays the music backwards');
await page.keyboard.up('KeyR'); await wait(200);
await ev(() => { window.__trenches.world.p.dead = 1; });
await wait(200);
check(await ev(() => window.__trenches.media.track.rev === false && window.__trenches.media.fx.rate < 0.5), 'falling tape-stops the music');
await ev(() => { window.__trenches.world.p.dead = 0; });
// bear market sinks the song
await ev(() => window.__trenches.startLevel(3)); await skipStory(); await until(() => window.__trenches.state === 'play');
await ev(() => { const w = window.__trenches.world; w.freeze = 0; w.p.x = w.L.marketAt * 16 + 20; w.p.y = 13 * 16; w.p.vy = 0; w.p.hurt = 1e6; }); await wait(100);   // the market opens after the studio
await ev(() => { window.__trenches.world.market.t = 7.5; }); await wait(300);
check(await ev(() => window.__trenches.media.fx.rate < 1 && window.__trenches.media.fx.lpf < 2000), 'a bear market slows and darkens the music');
await ev(() => { window.__trenches.world.market.t = 0.5; }); await wait(300);
check(await ev(() => window.__trenches.media.fx.rate > 1), 'a bull run lifts it');
// boss: its own loop and the voiced LIVE line
await ev(() => window.__trenches.startLevel(2)); await skipStory(); await until(() => window.__trenches.state === 'play');
await ev(() => { const w = window.__trenches.world; w.p.x = w.boss.trig + 20; w.p.hurt = 999; });
check(await until(() => window.__trenches.media.track && window.__trenches.media.track.key === 'boss', 4000), 'THE SPACE switches to the boss loop');
check(await until((k) => window.__trenches.media.lastVoice === k, 3000, voiceKey('boss', BOSS_LINES.live)) || await ev((k) => window.__trenches.media.lastVoice === k, voiceKey('boss', BOSS_LINES.live)), 'THE SPACE speaks when it goes live');
// fal NFT art in the Wallet
await ev(() => window.__trenches.wallet()); await wait(300);
check(await ev(() => !!document.querySelector('#walletGrid .nft.got img[src*="nft.png"]')), 'the Wallet shows the fal artwork for a recovered NFT');
await shot('71-media-wallet');
// THE MARKET: voiced lines, and the boss loop when there is no market loop
await ev(() => window.__trenches.startLevel(4)); await skipStory(); await until(() => window.__trenches.state === 'play');
await ev(() => { const w = window.__trenches.world; w.p.hurt = 1e9; w.freeze = 0; w.p.x = w._mtrig + 3 * 16; w.p.y = 12 * 16 - 15; });
check(await until(() => window.__trenches.world.mboss.active, 3000) && await until(() => window.__trenches.media.track && window.__trenches.media.track.key === 'boss', 4000), 'THE MARKET plays the boss loop when no market loop was generated');
check(await until((k) => window.__trenches.media.lastVoice === k, 9000, voiceKey('market', MARKET_LINES.p1[0])), 'THE MARKET speaks its lines (ElevenLabs voice), his opening line once the banner fades');   // the banner waits for the year card, then shows 2.6 s
// 1v1 Hoops: the announcer calls each opponent
await ev(() => window.__trenches.modes()); await wait(200); await page.click('#modeGrid .hoops');
check(await until((k) => window.__trenches.media.lastVoice === k, 3000, voiceKey('announcer', hoopsCall(HOOPS_FOES[0]))), 'the Hoops announcer calls THE ROOKIE');
await finish();
