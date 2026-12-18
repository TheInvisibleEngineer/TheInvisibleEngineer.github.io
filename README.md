# Ani Meunier · The Invisible Engineer

Personal site of Ani Meunier: [theinvisibleengineer.github.io](https://theinvisibleengineer.github.io/)

Engineer, independent cross-domain researcher and interaction design researcher. Connects medicine, psychology, food, water, biotech, AI and engineering through universal patterns, with living beings as the reference design. Writer; lyricist and code artist on the label Integer Music Productions.

Research and publications: [ORCID 0009-0000-8370-5708](https://orcid.org/0009-0000-8370-5708). Essays: [Substack](https://substack.com/@theinvisibleengineer).

The map *One body, many languages* in `assets/` is part of the working paper [doi:10.5281/zenodo.25320934](https://doi.org/10.5281/zenodo.25320934) and is licensed [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/); commercial use is welcome under a separate licence, with a share of the revenue donated to charities for underprivileged children and minority groups. © 2026 Ani Meunier.

## How this site is built

- **Static and dependency-free:** two static pages (`index.html` in English, `nl/index.html` in Dutch), one stylesheet (`assets/site.css`) and one script (`assets/site.js`). No framework, no build step, no third-party requests.
- **Progressive enhancement:** the content is complete without JavaScript and without animation. Ambient loops are slow and animate only opacity and transform; one-off effects run once per trigger and return to rest; the hero pauses while out of view; everything is off with `prefers-reduced-motion`.
- **Accessible:** semantic HTML, sufficient contrast in light and dark mode, visible keyboard focus; animated lettering is hidden from assistive technology while the real text stays in the page.
- **Private:** no cookies, analytics or tracking; a language choice is kept in the visitor's own browser. A strict Content Security Policy allows only the site's own files.
- **Machine-readable:** schema.org JSON-LD, `hreflang`, a sitemap and [`llms.txt`](llms.txt) describe the same facts as the pages.

Fonts in `assets/fonts/` (Cormorant Garamond, JetBrains Mono) are self-hosted under the SIL Open Font License. The vines between sections (`assets/vines/`) are generated SVG drawings. The file `4fb0497b6c45300eeb22a4fe1fde49fa.txt` is the [IndexNow](https://www.indexnow.org/) key that lets search engines verify update notifications.
