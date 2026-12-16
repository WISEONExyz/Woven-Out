// Node: the draft jam page in SUBMISSION.md fits OpenGame's limits and uses no crypto words (AGENTS.md, Content rules).
import { readFileSync } from 'node:fs';
const md = readFileSync(new URL('../SUBMISSION.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
let failed = 0;
const check = (ok, label) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`); if (!ok) failed++; };
const block = (name) => { const m = md.match(new RegExp(`<!-- ${name}:start -->\\n([\\s\\S]*?)\\n<!-- ${name}:end -->`)); return m ? m[1].trim() : ''; };
const after = (label) => { const m = md.match(new RegExp(`\\*\\*${label}:\\*\\*\\s*\\n?([^\\n]+)`)); return m ? m[1].trim() : ''; };
const BANNED = /\b(crypto\w*|bitcoin|btc|ethereum|eth|tezos|tez|nfts?|tokens?|wallets?|airdrops?|blockchains?|web3|defi|mint(ed|ing)?|memecoins?|gas|fud|transactions?|telegram|pump|dump|holders?|rug ?pull)\b/i;

const title = after('Title'), tagline = after('Tagline'), desc = block('description'), ev = block('evidence');
check(title === 'Woven Out', `the title is "Woven Out" (${title})`);
check(tagline.length >= 10 && tagline.length <= 120, `the tagline is short (${tagline.length} chars)`);
check(desc.length >= 40 && desc.length <= 1000, `the description fits OpenGame's 40-1000 characters (${desc.length})`);
check(ev.length > 200 && ev.length <= 2000, `the ElevenLabs evidence fits 2000 characters (${ev.length})`);
for (const [name, text] of [['tagline', tagline], ['description', desc], ['evidence', ev]]) {
  const hit = text.replace(/media-catalog\.js|elevenlabs\.mjs/g, '').match(BANNED);
  check(!hit, `no crypto words in the ${name}${hit ? ` (found "${hit[0]}")` : ''}`);
}
check(/--track platformer/.test(md), 'the form names the Platformer track');
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
