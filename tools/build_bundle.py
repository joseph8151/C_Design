#!/usr/bin/env python3
"""
CERTO DESIGN — single-file bundle.

Inlines the homepage (CSS, JS, every SVG, and the admin data) into one
self-contained HTML file for previewing or sharing where only a single file
can be hosted. The multi-page site under the repository root stays the
canonical build; this is a snapshot of it.

    python3 tools/build_bundle.py [--fragment]

--fragment omits the <!doctype>/<html>/<head>/<body> wrapper, for hosts that
supply their own document shell.

Output: dist/certo-design.html
"""

import base64
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "public"
DIST = ROOT / "dist"

# The bundle may only reference Google Fonts, so the Korean face is swapped
# from Pretendard (jsDelivr) to the closest grotesque Google serves.
FONT_LINK = (
    '<link rel="preconnect" href="https://fonts.googleapis.com">\n'
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?'
    'family=Manrope:wght@300;400;500;600;700;800&'
    'family=Gothic+A1:wght@300;400;500;700;800&display=swap">'
)


def data_uri(path: Path) -> str:
    b64 = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:image/svg+xml;base64,{b64}"


def build(fragment: bool = False) -> str:
    html = (SITE / "index.html").read_text(encoding="utf-8")
    css = "\n".join(
        (SITE / "assets" / "css" / name).read_text(encoding="utf-8")
        for name in ("base.css", "sections.css")
    )
    js = (SITE / "assets" / "js" / "app.js").read_text(encoding="utf-8")
    site = json.loads((SITE / "data" / "site.json").read_text(encoding="utf-8"))

    # Korean face swap, applied to the token so every rule follows.
    css = css.replace(
        '"Pretendard Variable", Pretendard, "Manrope"',
        '"Gothic A1", "Pretendard Variable", Pretendard, "Manrope"',
    )

    # Every image becomes a data URI — src attributes and the data-img
    # attributes the discipline hover reads from alike.
    for svg in sorted((SITE / "assets" / "img" / "works").glob("*.svg")):
        html = html.replace(f"assets/img/works/{svg.name}", data_uri(svg))

    # Strip the external stylesheet/link/script tags we are replacing.
    html = re.sub(r'\n *<link rel="preconnect"[^>]*>', "", html)
    html = re.sub(r'\n *<link rel="stylesheet" href="https://[^"]*">', "", html)
    html = re.sub(r'\n *<link rel="stylesheet" href="assets/css/[^"]*">', "", html)
    html = re.sub(r'\n *<link rel="icon"[^>]*>', "", html)
    html = re.sub(r'\n *<script src="assets/js/app\.js" defer></script>', "", html)

    # A single file has nowhere to send the other pages' links.
    html = re.sub(r'href="project\.html\?slug=[^"]*"', 'href="#work"', html)
    html = re.sub(r'href="contact\.html"', 'href="#inquiry"', html)

    head_extra = (
        FONT_LINK
        + "\n<style>\n"
        + css
        + "\n</style>"
    )
    body_extra = (
        "<script>window.CERTO_SITE_DATA = "
        + json.dumps({"stats": site.get("stats", [])}, ensure_ascii=False)
        + ";</script>\n<script>\n"
        + js
        + "\n</script>"
    )

    html = html.replace("</head>", head_extra + "\n</head>")
    html = html.replace("</body>", body_extra + "\n</body>")

    if fragment:
        # Keep only what lives between <head> and </body>, minus the shell tags.
        head = re.search(r"<head>(.*?)</head>", html, re.S).group(1)
        body = re.search(r"<body>(.*?)</body>", html, re.S).group(1)
        head = re.sub(r"<meta charset[^>]*>|<meta name=\"viewport\"[^>]*>", "", head)
        # Hosts that show the title in a gallery want the name, not the tagline.
        head = re.sub(r"<title>.*?</title>", "<title>CERTO DESIGN</title>", head, flags=re.S)
        html = head.strip() + "\n" + body.strip() + "\n"

    return html


def main() -> None:
    fragment = "--fragment" in sys.argv
    DIST.mkdir(exist_ok=True)
    out = DIST / ("certo-design.fragment.html" if fragment else "certo-design.html")
    out.write_text(build(fragment), encoding="utf-8")
    print(f"wrote {out.relative_to(ROOT)} ({out.stat().st_size / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
