# Pocket Binder

English and Japanese Scyther, Raikou, Ampharos, Miltank and Lunatone cards, and cards illustrated by Sekio, Yuu Nishida, Hikaru Koike, Dsuke and Kedamahadaitai Yawarakai, with prices, price history, shop links, and a private list of what you own and what you paid.

- `site/` is the whole website: plain HTML, CSS and JavaScript, with no build step.
- The folders in `site/`, such as `site/scyther/` and `site/sekio/`, hold each collection's cards, pictures and prices. Settings for all of them are in `site/mons.js`.
- `update.py` refreshes prices from [TCGCSV](https://tcgcsv.com). GitHub runs it every day (`.github/workflows/prices.yml`), and the page reads the new prices straight from this repository.
- Netlify hosts the site (`netlify.toml`). Sign-in is Netlify Identity, and `netlify/functions/list.mjs` keeps each person's list private in Netlify Blobs. Where Identity isn't on, lists are saved in the browser.
- `site/lib/identity.js` is Netlify's sign-in library, bundled with `npm run identity`.

To run it on your computer: `python -m http.server 8080 --directory site`, then open http://localhost:8080.

A free fan site. Not affiliated with Nintendo, The Pokémon Company or TCGplayer.
