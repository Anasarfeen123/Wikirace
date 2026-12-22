# Wikirace

Two separate parts:

- `docs/`: the game at https://anasarfeen123.github.io/Wikirace/. Plain HTML, CSS and JavaScript with no build step or server. GitHub Pages serves this folder from `main`.
- `workshop/`: the Python bot and notes for the Microsoft Innovation Club workshop. The notes refer to commands and file names, so keep both in step.

## The game

- `race.js` holds the rules and has no page or network code. Test changes to it in `tests/`.
- `wiki.js` is the only file that talks to Wikipedia. It keeps only the attributes it needs, so take care when allowing more.
- `bot.js` plays the race and `bot-worker.js` runs the language model.
- Always compare titles after redirects: `article()` and `lookUp()` return the real title.
- A page that loads from a new site needs that site in the Content-Security-Policy in `index.html`.

Run `npm start`, `npm test`, and after editing `articles.js`, `npm run check-articles`.

## The bot protocol

`workshop/bot_terminal.py --bot` reads and writes one JSON object per line. Other bots depend on its shape.
