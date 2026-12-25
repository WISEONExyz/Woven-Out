// The page finishes loading first, then the game's code starts. OpenGame calls a game "not answering" when its page
// takes over 20 s to load, and on a slow phone the code plus the drawing prep can take that long (tests/startup.mjs).
const go = () => setTimeout(() => import('./main.js'));
if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
