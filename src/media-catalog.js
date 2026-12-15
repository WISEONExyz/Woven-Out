// The single list of generated media the game knows how to use.
// Shared by the generator scripts (tools/elevenlabs.mjs, tools/fal.mjs) and the game (src/media.js),
// so a line's file name is always the same on both sides. Pure data: safe to import in Node.

// stable key for a spoken line: speaker + short hash of the exact text
export function voiceKey(speaker, text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return `${speaker}-${h.toString(16).padStart(8, '0')}`;
}

// THE MARKET (src/marketboss.js reads its lines from here, so the voice files always match what it says)
export const MARKET_LINES = {
  p1: ["TRUST ME, FAM. WE'RE GOING TO 30 MILLION.", 'THANKS FOR JOINING MY COMMUNITY.', 'SIGNED MERCH FOR MY REAL FANS!'],
  p2: ['Poof. Into thin air.', 'You can\'t hit what you can\'t see.'],
  p3: ["LET'S LAUNCH. LET'S GOOO.", 'SUCKERS!'],
  hit3: '…wait, what?', again: 'HAHA. AGAIN.', p4: "…wait, it's going UP?",
  fans: "We're still here.",
};
// 1v1 Hoops: the ladder and its announcer
export const HOOPS_FOES = ['THE ROOKIE', 'THE HOOPER', 'THE SHOOTER', 'FAKE YOU', 'THE ALGORITHM'];
export const hoopsCall = (foe) => `Next up: ${foe}. First to three.`;
export const HOOPS_OVER = 'Run over. Run it back?';

export const BOSS_LINES = { live: 'You are live on THE SPACE. Everyone, this is the guy.', quotes: ["That handle isn't me!", 'Check the dates!', 'I was playing ball!'] };

// a line as it should be spoken (symbols and short forms spelled out); used by the voice generator and the recording list
export const speakable = (t) => t.replace(/₦\s?([\d,]+)/g, '$1 naira').replace(/\bNFTs?\b/g, (m) => (m.endsWith('s') ? 'N F Ts' : 'N F T')).replace(/\bDM\b/g, 'D M').replace(/\bTEZ\b/g, 'tez').replace(/← → or A \/ D/g, 'the arrow keys or A and D').replace(/\(or ↑ \/ W\)/g, '(or up, or W)').replace(/◀ ▶ ▲ ▼/g, 'the arrow buttons')
  .replace(/◀ ▶/g, 'left and right').replace(/↓/g, 'down').replace(/▲/g, 'the jump button').replace(/▼/g, 'the down button').replace(/⚡/g, 'the dash button').replace(/⟲/g, 'the rewind button').replace(/[←→↑]/g, '');;

// every (speaker, text) pair the game can voice
export function voiceLines(LEVELS, TUTORIAL, extra = {}) {
  const out = [], seen = new Set();
  const add = (speaker, text) => { if (!text) return; const k = voiceKey(speaker, text); if (seen.has(k)) return; seen.add(k); out.push({ id: k, speaker, text }); };
  for (const L of [TUTORIAL, ...LEVELS, ...(extra.SECRET ? [extra.SECRET] : [])]) {
    (L.story || []).forEach((t) => add('me', t));
    (L.signs || []).forEach((t) => add('me', t));
    (L.npcs || []).forEach((n) => n.lines.forEach((t) => add('npc_' + n.sprite, t)));
    (L.lessons || []).forEach((l) => { add('coach', l.text); add('coach', l.touch); });
    if (L.finale && !Array.isArray(L.finale)) add('coach', L.finale.text);
    if (L.kidLines) for (const v of Object.values(L.kidLines)) (Array.isArray(v) ? v : [v]).forEach((t) => add(v === L.kidLines.took ? 'me' : 'kid', t));
    if (Array.isArray(L.finale)) L.finale.forEach(([who, t]) => add(who, t));
    if (L.vault) add('me', L.vault.lore);
    (L.msgs || []).forEach((m) => add('coach', m.truth));
  }
  add('boss', BOSS_LINES.live);
  BOSS_LINES.quotes.forEach((t) => add('me', t));
  add('kid', 'Hey! Over here. Is this the place?');
  for (const v of Object.values(MARKET_LINES)) (Array.isArray(v) ? v : [v]).forEach((t) => add(v === MARKET_LINES.fans ? 'npc' : 'market', t));
  HOOPS_FOES.forEach((f) => add('announcer', hoopsCall(f)));
  add('announcer', HOOPS_OVER);
  if (extra.CLOTH_MESSAGE) add('me', extra.CLOTH_MESSAGE);
  add('me', 'WISE-ONE!');          // the boot jingle chant
  return out;
}

// how each speaker should sound (voice ids come from env vars in the generator; see MEDIA.md)
export const SPEAKERS = {
  me: { env: 'ELEVEN_VOICE_ME', settings: { stability: 0.45, similarity_boost: 0.8, style: 0.25 } },
  kid: { env: 'ELEVEN_VOICE_KID', settings: { stability: 0.35, similarity_boost: 0.75, style: 0.4 } },
  coach: { env: 'ELEVEN_VOICE_COACH', settings: { stability: 0.6, similarity_boost: 0.75, style: 0.1 } },
  boss: { env: 'ELEVEN_VOICE_BOSS', settings: { stability: 0.3, similarity_boost: 0.7, style: 0.6 } },
  npc: { env: 'ELEVEN_VOICE_NPC', settings: { stability: 0.5, similarity_boost: 0.75, style: 0.3 } },
  market: { env: 'ELEVEN_VOICE_MARKET', fallback: 'ELEVEN_VOICE_BOSS', settings: { stability: 0.25, similarity_boost: 0.7, style: 0.75 } },   // THE MARKET: a hype-man livestreamer
  announcer: { env: 'ELEVEN_VOICE_ANNOUNCER', fallback: 'ELEVEN_VOICE_COACH', settings: { stability: 0.4, similarity_boost: 0.75, style: 0.5 } },   // 1v1 Hoops
};

// sound effects: game sfx name → prompt (replaces the synth version when the file exists)
export const SFX = [
  { name: 'possess', text: 'glitchy digital account takeover, data stream warping, short sci-fi zap', sec: 0.9 },
  { name: 'unpossess', text: 'short digital pop and logout chime, reversed glitch', sec: 0.6 },
  { name: 'revertStart', text: 'tape rewind whoosh, time reversing, rising sweep', sec: 1.2 },
  { name: 'scam', text: 'cash register in reverse, coins draining away, sad low wah', sec: 1.0 },
  { name: 'nft', text: 'magical sparkle chime with soft shimmer, item discovered', sec: 1.0 },
  { name: 'boss', text: 'live broadcast stinger, crowd murmur and microphone feedback swell', sec: 2.0 },
  { name: 'stomp', text: 'cartoon squash stomp with a rubbery boing', sec: 0.4 },
  { name: 'pound', text: 'heavy ground slam, crunchy debris, short bass thud', sec: 0.7 },
  { name: 'win', text: 'triumphant short 8-bit fanfare with warm synth chord', sec: 2.0 },
  { name: 'dragon', text: 'distant dragon roar echoing across a night sky', sec: 2.2 },
];

// music: one loop per chapter theme + specials. Instrumental, loop-friendly.
export const MUSIC = [
  { key: 'btc', prompt: 'Warm hopeful Afrobeats-influenced chiptune, Lagos sunset, bright plucked synths and talking-drum rhythm, 104 bpm, seamless loop, instrumental' },
  { key: 'tezos', prompt: 'Dreamy night-time synthwave with sparkling arpeggios, blue and hopeful, gentle four-on-the-floor, 110 bpm, seamless loop, instrumental' },
  { key: 'setup', prompt: 'Tense dark purple synth music, paranoid pulsing bass, distant voices murmuring, suspense, 96 bpm, seamless loop, instrumental' },
  { key: 'air', prompt: 'Breezy upbeat daytime chiptune with airy flutes and claps, optimistic, 118 bpm, seamless loop, instrumental' },
  { key: 'chains', prompt: 'Driving electronic music with glassy digital clicks, determined mood, 124 bpm, seamless loop, instrumental' },
  { key: 'cyber', prompt: 'Calm focused lo-fi electronic with warm Rhodes chords and matrix-like digital textures, reflective, 88 bpm, seamless loop, instrumental' },
  { key: 'boss', prompt: 'Intense boss battle chiptune with live-broadcast stingers, aggressive drums, purple synth leads, 140 bpm, seamless loop, instrumental' },
  { key: 'title', prompt: 'Short nostalgic chiptune theme, a young Nigerian artist starting a journey, warm and bittersweet, 100 bpm, seamless loop, instrumental' },
  { key: 'future', prompt: 'Mysterious hopeful ambient music with West African kora and soft synth pads, sunrise over an unknown future, 84 bpm, seamless loop, instrumental' },
  { key: 'court', prompt: 'Hype Afrobeats streetball music, Lagos street court at night, crowd cheers and sneaker squeaks, punchy drums, 122 bpm, seamless loop, instrumental' },
  { key: 'market', prompt: 'Over-the-top livestream hype boss music, glitchy trap drums, crowd airhorns and chat notification blips, cocky and rising, 146 bpm, seamless loop, instrumental' },
  { key: 'finale', prompt: 'Tender emotional piano and soft synth pads, reunion with your younger self, hopeful swelling ending, 80 bpm, seamless loop, instrumental' },
];
export const MUSIC_MS = 75000;

// images (fal): lost-NFT artworks, story-card illustrations, title key art
const NFT_STYLE = {
  'Lost Souls': 'ghostly hand-drawn little soul creatures, ink outlines, glowing eyes',
  'Life of Seun': 'slice-of-life illustration of a young man in Lagos, warm colours',
  'Holographic Daniels': 'iridescent holographic portrait, chrome rainbow sheen',
  FIXXIES: 'colourful quirky character on a fixie bike, bold flat shapes',
  'The Collab': 'two artists collaborating, split-style artwork, gold frame',
  'AI Track: Suno': 'album cover for an AI-made song, sound waves and neon',
  'Summer Drop': 'purple-green gradient abstract digital artwork',
  'Dope Grandma Badge': 'cool grandmother wearing sunglasses, badge design',
  'Blue Drop': 'blue minimal abstract digital artwork, circles',
  'Red Peak': 'red snowy mountain abstract digital artwork',
  'Toll Receipt': 'funny paper receipt for an enormous toll fee',
  'Podcast Ticket': 'ticket for a podcast live show, microphone motif',
  'Mod Badge': 'shield badge for a stream moderator, ban hammer',
  'Wiser (self-portrait)': 'stylised self-portrait of a young Nigerian digital artist in an orange cap and dark hoodie, thoughtful',
};
const nftStyle = (name) => NFT_STYLE[Object.keys(NFT_STYLE).find((k) => name.startsWith(k))] || 'abstract digital artwork';
export const PIXEL = 'pixel art, limited palette, crisp pixels, clean composition, no text, no watermark';
export function imageJobs(LEVELS) {
  const jobs = [];
  for (const L of LEVELS) (L.nfts || []).forEach((n, i) => jobs.push({ id: `nft-${L.id}-${i}`, kind: 'nft', prompt: `${n.name}: ${nftStyle(n.name)}, square artwork, ${PIXEL}`, size: 'square', out: [48, 48], colors: 32 }));
  const SCENES = {
    1: 'a young man in an orange cap looking at a phone at sunset on a Lagos street, a single gold coin glowing, hopeful',
    2: 'a digital artist at a desk at night drawing colourful characters on a tablet, aurora in the window, excited',
    3: 'a lone figure outside at night while a giant purple glowing live-audio orb accuses him to a crowd of silhouettes, tense',
    4: 'a bright windy day on a hill, kites and hot-air balloons, a young man making music on a laptop, optimistic',
    5: 'blue night city with floating glowing cubes linked by light, a determined young man walking forward',
    6: 'a calm young man with headphones in a dark room lit by green code, studying, reflective, wiser',
  };
  for (const L of LEVELS) jobs.push({ id: `story-${L.id}`, kind: 'story', prompt: `${SCENES[L.id]}, wide cinematic scene, ${PIXEL}`, size: 'landscape_16_9', out: [320, 180], colors: 48 });
  jobs.push({ id: 'story-0', kind: 'story', prompt: `a training ground for a platformer hero, practice dummies, doors and signs, sunny, wide scene, ${PIXEL}`, size: 'landscape_16_9', out: [320, 180], colors: 48 });
  jobs.push({ id: 'title', kind: 'title', prompt: `key art: a young Nigerian man in an orange cap and dark hoodie climbing out of a deep trench toward a sunrise over a pixel city, red candles and scam envelopes falling behind him, epic and hopeful, ${PIXEL}`, size: 'landscape_16_9', out: [480, 270], colors: 64 });
  return jobs;
}
