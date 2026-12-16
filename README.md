# codex-zubair_portfolio

Personal portfolio website for **Zubair Alam — AI Software Engineer**, live at [codexzubair.com](https://codexzubair.com).

## Structure

Static site (no build step), deployed via GitHub Pages.

```
index.html          # Homepage — hero, trust strip, stats, selected work, apps, about, expertise, writing, contact
styles.css          # Main styles
pages.css           # Shared styles for blog & project subpages
main.js             # Nav, counters, reveal animations
blog/
  index.html        # Blog listing with filters and search
  *.html            # Blog posts
research/
  index.html        # Research notes listing
  *.html            # Individual research notes
projects/
  *.html            # Project case studies
sitemap.xml         # SEO sitemap
robots.txt          # Crawler rules
CNAME               # codexzubair.com
```

## Support chat

The 24/7 business chat is the shared widget built from the ryzadev.com chat
codebase and served from:

```
https://ryzadev.com/chat/codex-chat.js
```

Every page loads it with `data-site="codexzubair"` and
`data-api="https://ryzadev.com/api/chat"`. The widget injects its own styles in a
shadow root, so there is no local `chat.js` or `chat.css` to maintain. When the
widget is rebuilt, bump the `?v=` query in the script tag so browsers fetch the
new bundle. The API must allow `https://codexzubair.com` in CORS.

## Adding a blog post

1. Copy an existing post in `blog/`, update the `<title>`, meta description, `og:` tags, canonical URL, and JSON-LD.
2. Add a card to `blog/index.html` and a matching card to the homepage `#writing` section.
3. Add the URL to `sitemap.xml`.

## Deploy

Push to `main` — GitHub Pages serves the repo root. See [DEPLOY.md](DEPLOY.md) for DNS/custom-domain setup.
