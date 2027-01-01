# 1 Trillion Dirt

A 2D pixel digging game for the browser. Open the page, send the invite link (or share the room code) and dig together. No account needed.

- `index.html`, `items.js`, `gimmicks.js`, `game.js`: the game
- `online.js`: room codes and player connections, built from `src/online.src.js` with [Trystero](https://github.com/dmotz/trystero) 0.27.1 and esbuild

Players in the same room connect directly to each other, so their devices can see each other's internet address. Progress is saved in each browser.
