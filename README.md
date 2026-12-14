# sarah-rad.github.io

Personal academic website for Sarah Radway, built with Jekyll and served by GitHub Pages.
Live at **https://sarah-rad.github.io** once published.

## Put it online (one time, ~5 minutes)

1. On GitHub, create a new **public** repository named exactly **`Sarah-rad.github.io`**.
   Don't add a README or license (this folder already has what it needs).
2. Upload these files:
   - **In the browser:** open the new repo, click **"uploading an existing file"**, drag in everything
     from this folder (including the `_data`, `_layouts` and `assets` folders), then **Commit changes**.
   - **Or from a terminal:**
     ```bash
     cd sarah-rad.github.io
     git init
     git add .
     git commit -m "First version of my site"
     git branch -M main
     git remote add origin https://github.com/Sarah-rad/Sarah-rad.github.io.git
     git push -u origin main
     ```
3. In the repo, go to **Settings → Pages**. Under *Build and deployment*, set **Source** to
   *Deploy from a branch*, **Branch** to `main` and folder `/ (root)`, then **Save**.
4. Wait a minute or two, then visit **https://sarah-rad.github.io**.
   The **Actions** tab shows build progress, and any error, if the page doesn't appear.

## Before you publish: fill in these

| What | Where |
|---|---|
| Your CV | Save it as `assets/cv.pdf` (the CV button links there) |
| Headshot | Add e.g. `assets/img/headshot.jpg`, then set `headshot: "/assets/img/headshot.jpg"` in `_config.yml` |
| Google Scholar | Paste your profile URL into `scholar:` in `_config.yml` (the button appears automatically) |
| Paper / video / slides links | Fill each `url: ""` in `_data/publications.yml`; a link only shows once it has a URL |
| Lines marked `# TODO` | In `_data/publications.yml`: a few titles and one author list to double-check |
| News photos (optional) | Add images to `assets/img/news/` and set `image:` on each item in `_data/news.yml` |

PDFs can live in the repo too: put them in `assets/papers/` and use URLs like `/assets/papers/amigo.pdf`.

## Updating the site later

Everything you'll routinely change is in plain text files; edit them on github.com
(pencil icon) and commit. The site rebuilds itself in about a minute.

| To change… | Edit |
|---|---|
| Bio paragraph | `index.html` (search for "Edit your bio here") |
| News | `_data/news.yml` (newest first) |
| Publications | `_data/publications.yml` (`older: true` puts a year under "Show all publications") |
| Talks | `_data/talks.yml` (`older: true` puts a talk under "All talks") |
| Service, teaching, awards | `_data/cv.yml` |
| Research-area cards | `_data/research.yml` |
| Tagline, email, button links, "last updated" | `_config.yml` |
| Colours and fonts | top of `assets/css/style.css` |

YAML tips: keep the indentation exactly as in the examples, and wrap text in "double quotes".
Inside text you can use a little HTML, e.g. `<b>bold</b>`, `<a href="https://…">link</a>`, and
`&amp;` for an ampersand. Wrap your name in `<u>…</u>` in author lists to highlight it.

## Preview on your own computer (optional)

```bash
gem install bundler jekyll
jekyll serve
```
Then open http://localhost:4000.

## Notes

- Your email address is never written into the page as a whole; it's assembled by a tiny script
  when the page loads, which keeps most scrapers away (like the `[dot]` trick on your old site).
- To use a custom domain later, add it in **Settings → Pages → Custom domain**.
