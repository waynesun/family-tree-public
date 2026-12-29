# Make a page for your family's story

**Start here: https://waynesun.github.io/family-tree-public/**

You talk with ChatGPT or Claude about your family. It gives you a file. The website turns that file into a private page with your photos, your relatives' voices and the evidence behind each story. It is free and there is nothing to install.

[See an example](https://waynesun.github.io/family-tree-public/example/) with an invented family.

## For people who work with code

There is no server and no build step. GitHub Pages serves this folder as it is.

| File | What it does |
|---|---|
| `starter.txt` | The message people paste into their chat. It holds the interview, the research rules and the file format |
| `read.js` | Reads a family file and turns it into a page |
| `make.js`, `make.html` | Adds photos, cuts quotes out of recordings, locks the page and saves it as one file, all in the browser |
| `page.js`, `gate.html`, `look.css` | What goes inside every finished page |
| `example/` | The invented Moreau family, in English and French |
| `test.py` | Goes through the whole site in a real browser: `uv run --with playwright python test.py` |

To run your own copy, fork it, turn on Pages for the `main` branch, and change the web address in `starter.txt`. To try it on your computer, run `python -m http.server` in this folder.

Never put your own family's files in a public copy of this project. The website doesn't need them.

A locked page uses AES-GCM, with a key made from the password by PBKDF2 (SHA-256, 600,000 rounds). Anyone who has the file can try passwords offline, so its strength is the strength of the password.

## Credits

Code: MIT licence. Example photos: Detroit Publishing Company Collection, Library of Congress. The example voice is synthetic, made with [Kokoro](https://github.com/hexgrad/kokoro).
