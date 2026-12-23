<div align="center">

# Wikirace

Get from one Wikipedia article to another by clicking links. Race the clock, a friend or a bot.

[![Play it](https://img.shields.io/badge/Play%20it-a84b00?style=for-the-badge)](https://anasarfeen123.github.io/Wikirace/)

[![Tests](https://github.com/Anasarfeen123/Wikirace/actions/workflows/test.yml/badge.svg)](https://github.com/Anasarfeen123/Wikirace/actions/workflows/test.yml) [![Licence: MIT](https://img.shields.io/badge/licence-MIT-59636e)](LICENSE)

![The race screen: a Wikipedia article, with your route and the bot's down the side](docs/preview.png)

</div>

- **Today's race** is the same for everyone. You can also shuffle, or type any two articles.
- **Challenge a friend:** sharing a race copies your result with a link to the same race.
- **Race the bot:** it runs on your device and shows its best-scoring links at every step.
- **No account, and no server of ours.** Your browser reads articles straight from Wikipedia. Your past races stay on your device.

## How the bot picks a link

A small language model ([all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2)) turns every link's title into a list of numbers that stands for its meaning. The bot takes the link closest to the target, with a few adjustments that stop it going in circles. It never reads the page or plans ahead, so it can wander.

Racing it downloads the model (23 MB, once) from Hugging Face, and the software that runs it from jsDelivr.

## Working on it

You need Node 22 and Python 3.

```bash
npm start    # http://localhost:8000
npm test
```

The game is in [`docs/`](docs), with no build step. GitHub Pages publishes it from `main`.

## The workshop

[`workshop/`](workshop) has the Python bot and full notes from *Wikirace.ai*, a beginner AI workshop for the Microsoft Innovation Club. To run the bot (Python 3.10 or newer):

```bash
cd workshop
bash setup.sh                  # setup.bat on Windows
source .venv/bin/activate      # .venv\Scripts\activate on Windows
python embedding_bot.py --start "Banana" --stop "Black hole"
```

To write your own bot, run `python bot_terminal.py --bot` and send it one JSON command per line. The commands are listed at the top of [`bot_terminal.py`](workshop/bot_terminal.py).

## Licence

Code: [MIT](LICENSE). Articles: Wikipedia contributors, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Typefaces: Libertinus Serif and Source Sans 3, SIL Open Font License. Not affiliated with Wikimedia.
