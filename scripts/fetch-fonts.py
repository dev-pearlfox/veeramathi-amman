#!/usr/bin/env python3
"""Rebuilds fonts/*.css and fonts/*.woff2 from Google Fonts, so no page needs to call Google at run time.

Run it again only when a page needs a new weight or family (add it to PAGES below), then commit the result.
All four families are SIL Open Font License 1.1: free to host and share (see fonts/README.txt).
Only the latin, latin-ext and tamil parts are kept; the site shows no Greek, Cyrillic, Vietnamese or Devanagari.
Each page loads ONE css file, with exactly the families and weights it asked Google for before.

    python3 scripts/fetch-fonts.py
"""
import hashlib, os, re, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "fonts")
KEEP = {"latin", "latin-ext", "tamil"}
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"  # asks for woff2
GOOGLE = "https://fonts.googleapis.com/css2?"
PAGES = {
    "dashboard": "family=Inter:wght@400;500;600;700;800&family=Poppins:wght@400;500&family=Noto+Sans+Tamil:wght@500;600;700;800&family=Noto+Serif+Tamil:wght@800&display=swap",
    "accounts": "family=Noto+Sans+Tamil:wght@500;700;800&family=Poppins:wght@400;500;600;700;800&display=swap",
    "members": "family=Noto+Sans+Tamil:wght@700;800&family=Poppins:wght@400;500;600;700;800&display=swap",
    "noticeboard": "family=Poppins:wght@400;500;600;700&display=swap",
    "missing-phones": "family=Noto+Sans+Tamil:wght@500;700;800&family=Poppins:wght@400;500;600;700&display=swap",
}

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA})) as r:
        return r.read()

os.makedirs(OUT, exist_ok=True)
for page, query in PAGES.items():
    css = get(GOOGLE + query).decode()
    blocks = re.findall(r"/\* ([\w-]+) \*/\s*(@font-face \{.*?\})", css, re.S)
    kept = []
    for subset, block in blocks:
        if subset not in KEEP:
            continue
        url = re.search(r"url\((https://[^)]+\.woff2)\)", block).group(1)
        family = re.search(r"font-family: '([^']+)'", block).group(1).lower().replace(" ", "-")
        name = f"{family}-{subset}-{hashlib.md5(url.encode()).hexdigest()[:6]}.woff2"
        path = os.path.join(OUT, name)
        if not os.path.exists(path):
            with open(path, "wb") as f:
                f.write(get(url))
        kept.append(f"/* {subset} */\n" + block.replace(url, name))
    header = f"/* {page}: self-hosted copy of what Google Fonts served for this page (SIL Open Font License). Rebuilt by scripts/fetch-fonts.py. */\n"
    with open(os.path.join(OUT, page + ".css"), "w") as f:
        f.write(header + "\n".join(kept) + "\n")
    print(page, len(kept), "font faces")
