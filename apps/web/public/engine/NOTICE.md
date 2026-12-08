# Stockfish

The files `stockfish-19-single.js` and `stockfish-19-single.wasm` are the Stockfish.js
19.0.1 single-threaded Full build from
https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.1, based on
https://github.com/official-stockfish/Stockfish. They are distributed unchanged
under the GNU General Public License v3 (GPL-3.0).

The legacy `stockfish-19-lite-single.js` and `stockfish-19-lite-single.wasm`
files are also Stockfish.js 19 builds under GPL-3.0. The web app now selects
the Full single-threaded build. The Full WASM binary is downloaded by
`apps/web/scripts/download-engine.mjs` into this directory before development
or production builds; it is intentionally not committed to Git because it is
approximately 95 MiB.

The rest of FenShot's application code remains under its repository license.
