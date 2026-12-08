// Copies the game into ./game, and its icon into ./build for the installer.
//
//   node scripts/copy-game.js <path to the boxing repo>
//
// The boxing repo's public/ folder is the whole game. Its dev/ test pages are
// left out. If no path is given, ../gr1 bb is used.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const src = path.resolve(process.argv[2] || path.join(ROOT, '..', 'gr1 bb'));
const pub = path.join(src, 'public');
if (!fs.existsSync(path.join(pub, 'index.html'))) {
  console.error(`No game found at ${pub} (expected public/index.html).`);
  process.exit(1);
}

const game = path.join(ROOT, 'game');
fs.rmSync(game, { recursive: true, force: true });
fs.cpSync(pub, game, {
  recursive: true,
  filter: (from) => path.relative(pub, from).split(path.sep)[0] !== 'dev',
});

fs.mkdirSync(path.join(ROOT, 'build'), { recursive: true });
fs.copyFileSync(path.join(pub, 'icons', 'icon-512.png'), path.join(ROOT, 'build', 'icon.png'));

console.log(`Copied the game from ${pub}`);
