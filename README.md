# Seleta website

Static site for [Seleta](https://seleta.emedeiros.me/), hosted on GitHub Pages. There is no build step.

## Preview locally

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open [localhost:8765](http://localhost:8765/). Paths start at the root, so open it through the server and not as a file.

## Pages

Home, About, Support, Privacy, License and 404 share the header, footer, tab bar and icons. Keep them in sync across the HTML files, and mark the current page with `aria-current="page"`. The app links to `/support/` and `/privacy/`.

After changing a style or script, raise its `?v=` number in every page.

## Languages

English (`en`), Brazilian Portuguese (`pt-BR`), Spanish (`es`), French (`fr`), German (`de`) and Dutch (`nl`), like the app. `?lang=de` links to a language. Otherwise the site uses the visitor's earlier choice, then the browser language, then English.

- English lives in the HTML, on elements with `data-i18n` (content) or `data-i18n-aria` (accessibility label).
- `locales.js` holds the other five, and the English texts that only scripts show. Add every new key to all languages.
- Support answers and the deletion notice use the wording of the app (`Localizable.xcstrings`). Update both together.

## Look

Brushed metal and glass, in light and dark. Photos carry the color; controls are ink. Colors are variables at the top of `style.css`. Glass bends what is behind it in Chromium browsers; the others show a blur. Reduced motion and reduced transparency are respected.

## Support form

`support/contact.js` and `contact.css` are shared with the other apps' websites. Messages go through Cloudflare Turnstile to `support-api.emedeiros.me`, which must allow the `seleta` app and `https://seleta.emedeiros.me`, as must the Turnstile widget.

## Images

- `img/phone-*` and `img/ipad-*`: captures of the app in English, taken on a simulator with demonstration photos.
- `img/shore-*`, `img/lion-*`, `img/lagoon.jpg`: photos from Pexels. [CREDITS.md](CREDITS.md) lists the author of every photo, including those inside the app captures, and what was changed.
- `img/seleta-*.svg`: from the Seleta repository, `marketing/logo/`.
- `img/share.jpg`: the link preview, 1200 × 630.
