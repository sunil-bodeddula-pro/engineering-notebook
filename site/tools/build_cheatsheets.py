"""Build a one-page cheat sheet for each track from the pages themselves.

    python3 tools/build_cheatsheets.py          # writes ai/, ai-security/, system-design/, architecture/, lld/ and behavioural/cheatsheet.html
    python3 tools/build_cheatsheets.py --check  # exit 1 if any cheat sheet is out of date (CI runs this)

The groups and their order come from assets/nav.json (every group except "Get started"). Each page becomes one card,
built from what the page already says, so the sheets never drift from the content:
  modules       the memory hook (or, without one, the lede's first sentence) and the first common mistakes
  designs       the deep dives and the trade-offs made
  LLD problems  the memory hook, the patterns used and the first common mistakes
  case studies  the lessons
The coding track keeps its own hand-built cheatsheet.html.
"""
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pagegen  # noqa: E402

TRACKS = {"ai": "AI engineering", "system-design": "System design", "architecture": "Software architecture",
          "lld": "Low-level design", "behavioural": "Behavioural interviews", "ai-security": "AI security", "styles": "Architecture styles", "design-patterns": "Design patterns"}
# A callout shown under the lede of a track's cheat sheet (optional).
NOTES = {"ai-security": '    <div class="callout warn"><strong>AI-prepared, not human-verified</strong>This track was prepared by AI agents from published research, standards and vendor documentation. No human expert has verified it yet: check the page and its primary sources before relying on a card.</div>\n'}

text = lambda s: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s))).strip()
esc = lambda s: html.escape(s, quote=False)


def section(src, sid):
    m = re.search(rf'<h2 id="{sid}">.*?(?=<h2 |</main>)', src, re.S)
    return m.group(0) if m else ""


def first_sentence(s):
    m = re.match(r"(.+?[.!?])(\s|$)", s)
    return (m.group(1) if m else s)[:220]


def card(src):
    """Returns (hook, hook_text, rows[(label, [items])]) for one page, or None if it has nothing to summarise."""
    rows = []
    hook = hook_text = ""
    m = re.search(r'<div class="callout memory"><strong>Memory hook: (.*?)</strong>(.*?)</div>', src, re.S)
    if m:
        hook, hook_text = text(m.group(1)).strip('"“” '), text(m.group(2))
    dds = [text(re.split(r'<span class="tgt">', h)[0]) for h in re.findall(r'<h3 id="dd-[^"]*">(.*?)</h3>', section(src, "hold-up"), re.S)]
    dds = [re.sub(r"^\d+\.\d+\s+", "", d) for d in dds if "whole design" not in d]
    if dds:
        rows.append(("Deep dives", dds))
        m = re.search(r"Trade-offs we made:</strong></p>\s*<ul>(.*?)</ul>", src, re.S)
        if m:
            rows.append(("Trade-offs", [re.split(r"\s\(|:\s", text(x))[0].rstrip(".") for x in re.findall(r"<li>(.*?)</li>", m.group(1), re.S)][:4]))
        return hook, hook_text, rows
    pats = section(src, "patterns")
    if pats:
        rows.append(("Patterns", [text(x) for x in re.findall(r"<tr><td>(.*?)</td>", pats, re.S)]))
    lessons = section(src, "lessons")
    if lessons:
        rows.append(("Lessons", [text(x).rstrip(".") for x in re.findall(r"<li><strong>(.*?)</strong>", lessons, re.S)][:4]))
    if not pats and not lessons and not hook:   # the hook already states the idea; the lede often only sets the scene
        m = re.search(r'<p class="lede">(.*?)</p>', src, re.S)
        if m:
            rows.append(("Key idea", [first_sentence(text(m.group(1)))]))
    mis = re.findall(r'class="callout (?:warn|danger)"><strong>(.*?)</strong>', section(src, "mistakes"), re.S)
    if mis:
        rows.append(("Avoid", [text(x) for x in mis[:3]]))
    if not hook and not rows:
        return None
    return hook, hook_text, rows


STYLE = r"""
  .sheet { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(340px, 100%), 1fr)); gap: 14px; margin-bottom: 28px; }
  .sheet .card { margin: 0; display: flex; flex-direction: column; gap: 4px; }
  .sheet h3 { margin: 0; font-size: 1rem; }
  .sheet h3 a { color: inherit; text-decoration: none; }
  .sheet .n { font: 700 .72rem var(--mono); color: var(--accent); }
  .sheet .hk { font-style: italic; color: var(--accent); font-size: .92rem; margin: 2px 0 0; }
  .sheet .ht { font-size: .84rem; color: var(--ink-2); margin: 0; }
  .sheet dl { margin: 6px 0 0; font-size: .84rem; }
  .sheet dt { font: 700 .7rem var(--sans); letter-spacing: .06em; text-transform: uppercase; color: var(--ink-3); margin-top: 6px; }
  .sheet dd { margin: 2px 0 0; }
  .sheet dd ul { margin: 0; padding-left: 18px; }
  @media print {
    .topbar, .sidenav, footer.site, .no-print, .toc { display: none !important; }
    body { background: #fff; color: #000; font-size: 10.5px; padding-left: 0 !important; }
    .sheet { grid-template-columns: 1fr 1fr; gap: 8px; }
    .card { box-shadow: none; break-inside: avoid; padding: 8px; }
    h2 { break-after: avoid; }
  }
"""

PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cheat sheet: __LABEL__ — InterviewKata</title>
<meta name="description" content="__DESC__">
<!-- inline-assets:start (generated by tools/inline_assets.py from assets/) -->
<!-- inline-assets:end -->
<style>__STYLE__</style>
</head>
<body data-track="__TRACK__">
<!-- site-chrome:start (generated by tools/inline_assets.py from assets/nav.json) -->
<!-- site-chrome:end -->
<div class="page">
  <aside class="toc">
    <h4>On this page</h4>
    <ol>__TOC__
    </ol>
  </aside>
  <main>
    <div class="eyebrow">__LABEL__ · Revise in 10 minutes</div>
    <h1>Cheat sheet: __LABEL__</h1>
    <p class="lede no-print">Every __WHAT__ on one page: its memory hook and the points worth saying out loud. Print it (<kbd>Ctrl/⌘ P</kbd>) and re-read it before a practice session; open the page behind any card when something doesn't come back to you. Built automatically from the pages, so it always matches them.</p>
__NOTE____BODY__
  </main>
</div>
<footer class="site">
<!-- site-footer:start (generated by tools/inline_assets.py from assets/footer.html) -->
<!-- site-footer:end -->
</footer>
</body>
</html>
"""


def build(track, nav):
    t = next(x for x in nav["tracks"] if x["id"] == track)
    body, toc, n = [], [], 0
    for g in t["groups"]:
        if g["title"] == "Get started" or "items" not in g:
            continue
        cards = []
        for label, target in g["items"]:
            path = os.path.join(ROOT, target.split("#")[0])
            if not os.path.exists(path) or target.endswith("index.html"):
                continue
            c = card(open(path, encoding="utf-8").read())
            if not c:
                continue
            hook, hook_text, rows = c
            num, _, title = label.partition(" · ")
            if not title:
                num, title = "", label
            href = os.path.relpath(path, os.path.join(ROOT, track))
            dl = "".join(f"<dt>{esc(k)}</dt><dd>" + (esc(v[0]) if len(v) == 1 else "<ul>" + "".join(f"<li>{esc(x)}</li>" for x in v) + "</ul>") + "</dd>" for k, v in rows if v)
            cards.append(f'    <div class="card"><span class="n">{esc(num)}</span><h3><a href="{href}">{esc(title)}</a></h3>'
                         + (f'<p class="hk">“{esc(hook)}”</p><p class="ht">{esc(hook_text)}</p>' if hook else "")
                         + (f"<dl>{dl}</dl>" if dl else "") + "</div>")
        if cards:
            gid = "g-" + re.sub(r"[^a-z0-9]+", "-", g["title"].lower()).strip("-")
            toc.append(f'\n      <li><a href="#{gid}">{esc(g["title"])}</a></li>')
            body.append(f'    <h2 id="{gid}">{esc(g["title"])}</h2>\n    <div class="sheet">\n' + "\n".join(cards) + "\n    </div>")
            n += len(cards)
    label = TRACKS[track]
    what = {"system-design": "module and worked design", "lld": "module and problem", "architecture": "module and case study", "styles": "style", "design-patterns": "pattern"}.get(track, "module")
    desc = f"Cheat sheet for the {label} track: every {what} on one printable page, with its memory hook and key points."
    out = (PAGE.replace("__STYLE__", STYLE).replace("__LABEL__", esc(label)).replace("__DESC__", esc(desc)).replace("__TRACK__", track)
           .replace("__TOC__", "".join(toc)).replace("__WHAT__", what).replace("__NOTE__", NOTES.get(track, "")).replace("__BODY__", "\n".join(body)))
    return out, n


def main():
    check, stale = "--check" in sys.argv, []
    nav = json.load(open(os.path.join(ROOT, "assets", "nav.json"), encoding="utf-8"))
    for track in TRACKS:
        if not any(x["id"] == track and not x.get("soon") for x in nav["tracks"]):
            continue
        out, n = build(track, nav)
        rel = f"{track}/cheatsheet.html"
        if not pagegen.write_or_check(rel, out, check):
            stale.append(rel)
        if not check:
            print(f"{rel}: {n} cards")
    if check:
        print("cheat sheets: up to date" if not stale else "cheat sheets: stale: " + ", ".join(stale))
        sys.exit(1 if stale else 0)


if __name__ == "__main__":
    main()
