# Block Universe for Windows

The Windows app version of [Block Universe](https://github.com/beckettbrookshear/boxing): boxing,
airplane dogfights, the dungeon crawl and the Mega Mix world, built for Xbox controllers.

It's a normal Windows app with its own window, a Start menu entry and a desktop shortcut. You
don't need Python or Chrome.

## Install it

1. Open the [Releases page](https://github.com/beckettbrookshear/block-brawlers-app/releases) and
   download **Block-Brawlers-Setup-….exe**. Or get **Block-Brawlers-Portable-….exe** to play
   without installing, or **Block-Universe-Windows-Folder-….zip** for the app as a plain folder:
   right-click it, choose **Extract All**, then double-click **Play Block Universe** inside.
2. Run it. Windows may say **"Windows protected your PC"** because the app isn't signed. Click
   **More info**, then **Run anyway**.
3. Plug in an Xbox controller (USB or Bluetooth) and play.

- **F11** switches fullscreen on and off.
- Saved games are files in `%APPDATA%\Block Brawlers\saves`. They stay there if you uninstall
  or reinstall the app.
- To uninstall, go to **Settings → Apps → Installed apps → Block Brawlers**.

## How it works

The game itself lives in the boxing repo. This repo just wraps it:

- `main.js`: the [Electron](https://www.electronjs.org/) app. It serves the game privately on
  the computer (like `server.py`), saves games as files, and opens the game window.
- `scripts/copy-game.js`: copies the game's `public/` folder into `game/` (without the
  `dev/` test pages).
- `.github/workflows/build.yml`: builds the installer on GitHub's Windows computers, always
  with the latest game from the boxing repo.

## Make a new version

After you push game changes to the boxing repo:

1. Go to **Actions → Build Windows app → Run workflow** to build it. The `.exe` files show up
   under **Artifacts** on that run's page.
2. To publish a Release, change `"version"` in `package.json` (for example to `1.0.1`), then
   push a matching tag:

   ```bash
   git commit -am "Version 1.0.1" && git tag v1.0.1 && git push && git push --tags
   ```

## Build it yourself

You need [Node.js](https://nodejs.org/).

```bash
npm install
node scripts/copy-game.js "../gr1 bb"   # the folder with the boxing repo
npm start                               # play it
npm run dist                            # build the .exe files into dist/ (on Windows)
```
