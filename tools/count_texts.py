"""Count letters and words in the public-domain works listed in works.py.

Usage (from the Game - Taskbard folder):
  python tools/count_texts.py resolve   # match each work to a PG ebook number, write data/resolved.json
  python tools/count_texts.py count     # download (cached) and count, write data/milestones.json + MILESTONES.md

Counting rules are the same ones the app uses while you type:
- letter: any alphabetic character (str.isalpha), so A to Z plus accented letters.
- word: a run of characters between whitespace (space, tab, newline) that
  contains at least one letter. "don't", "well-known" and "word--word" are one word.
The Project Gutenberg header, footer and licence are removed before counting.
Texts are cached in cache/pg and are never shipped with the game; only the counts are.
"""
import csv
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from works import WORKS, COLLECTED  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "cache"
CATALOG = CACHE / "pg_catalog.csv"
DATA = ROOT / "data"
MIRROR = "https://gutenberg.pglaf.org"
UA = "taskbard-counter/0.1"
MAX_YEAR = 1930

# Manual fixes after reviewing the resolve output: display title -> PG ebook number.
PINS = {}

# Some PG files wrap the work in extra editorial text. Count only from the first
# match of the start pattern to the end of the first match of the end pattern.
TRIMS = {
    "The Gettysburg Address": (r"Four score and seven", r"perish from this earth\."),
}


def translator_of(display_author):
    m = re.search(r"\(([^)]*) translation\)", display_author)
    if not m:
        return None
    # last surname of the first translator named
    first = re.split(r" and |, ", m.group(1))[0]
    return first.split()[-1]


def load_catalog():
    rows = {}
    with open(CATALOG, encoding="utf-8", newline="") as f:
        for r in csv.DictReader(f):
            if r.get("Type") != "Text":
                continue
            if "en" not in r.get("Language", "").split("; "):
                continue
            rows[int(r["Text#"])] = r
    return rows


def resolve():
    cat = load_catalog()
    out, problems = [], []
    for shelf, title, author, tmatch, amatch, year in WORKS:
        if year > MAX_YEAR:
            problems.append(f"{title}: year {year} is after {MAX_YEAR}")
        if title in PINS or isinstance(tmatch, (int, list)):
            pg = PINS.get(title, tmatch)
            ids = pg if isinstance(pg, list) else [pg]
            rs = [cat.get(i) for i in ids]
            out.append(dict(shelf=shelf, title=title, author=author, year=year, pg=pg,
                            pg_title=" + ".join(r["Title"].replace("\n", " ") if r else "?" for r in rs),
                            pg_authors=rs[0]["Authors"] if rs[0] else "?", candidates=0))
            continue
        tr = translator_of(author)
        cands = []
        for pg, r in cat.items():
            t, a = r["Title"].lower(), r["Authors"].lower()
            if tmatch.lower() not in t or amatch.lower() not in a:
                continue
            score = 0
            if tr and tr.lower() in a:
                score -= 1000
            if tr and tr.lower() not in a and "translat" in a:
                score += 500
            # prefer short titles (the work itself, not "Notes on ..." or omnibus editions)
            score += len(t)
            cands.append((score, pg, r))
        if not cands:
            problems.append(f"{title}: no catalog match for {tmatch!r} / {amatch!r}")
            continue
        cands.sort(key=lambda c: (c[0], c[1]))
        _, pg, r = cands[0]
        out.append(dict(shelf=shelf, title=title, author=author, year=year, pg=pg,
                        pg_title=r["Title"].replace("\n", " "), pg_authors=r["Authors"], candidates=len(cands)))
    DATA.mkdir(exist_ok=True)
    (DATA / "resolved.json").write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding="utf-8")
    for o in out:
        print(f"{str(o['pg']):>6}  {o['title'][:38]:38}  <- {o['pg_title'][:60]} | {o['pg_authors'][:60]} ({o['candidates']})")
    for p in problems:
        print("PROBLEM:", p)


def mirror_dir(pg):
    s = str(pg)
    parts = list(s[:-1]) if len(s) > 1 else ["0"]
    return f"{MIRROR}/{'/'.join(parts)}/{s}/"


def fetch(pg):
    dest = CACHE / "pg" / f"{pg}.txt"
    if dest.exists() and dest.stat().st_size > 0:
        return dest.read_text(encoding="utf-8")
    base = mirror_dir(pg)
    for name, enc in ((f"{pg}-0.txt", "utf-8"), (f"{pg}.txt", "latin-1"), (f"{pg}-8.txt", "latin-1")):
        try:
            req = urllib.request.Request(base + name, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=120) as resp:
                raw = resp.read()
        except Exception:
            continue
        if raw[:15].lower().startswith(b"<!doctype") or raw[:6].lower() == b"<html>":
            continue
        try:
            text = raw.decode("utf-8")
        except UnicodeDecodeError:
            text = raw.decode(enc, errors="replace")
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(text, encoding="utf-8")
        time.sleep(2)  # be polite to the mirror
        return text
    raise RuntimeError(f"could not download PG {pg} from {base}")


START = re.compile(r"^\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG.*$", re.M | re.I)
END = re.compile(r"^\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG.*$", re.M | re.I)
OLD_START = re.compile(r"^.*\*END\*? ?THE SMALL PRINT.*$", re.M | re.I)
OLD_END = re.compile(r"^\s*End of (the )?Project Gutenberg.*$", re.M | re.I)


def strip_boilerplate(text):
    text = text.replace("\ufeff", "")
    s, e = START.search(text), END.search(text)
    # older files: header ends with the "small print" block, footer starts "End of (the) Project Gutenberg"
    s = s or OLD_START.search(text)
    e = e or OLD_END.search(text)
    if not s or not e:
        raise RuntimeError("Gutenberg START/END markers not found")
    body = text[s.end():e.start()]
    # drop the volunteer credit lines at the very top ("Produced by ...")
    lines = body.splitlines()
    while lines and (not lines[0].strip() or lines[0].lower().startswith(("produced by", "e-text prepared", "etext scanned", "etext prepared", "transcribed by"))):
        lines.pop(0)
    return "\n".join(lines)


def count(text):
    letters = sum(1 for ch in text if ch.isalpha())
    words = sum(1 for tok in text.split() if any(ch.isalpha() for ch in tok))
    return letters, words


def count_all():
    resolved = json.loads((DATA / "resolved.json").read_text(encoding="utf-8"))
    results = []
    for o in resolved:
        ids = o["pg"] if isinstance(o["pg"], list) else [o["pg"]]
        letters = words = 0
        try:
            for i in ids:
                body = strip_boilerplate(fetch(i))
                if o["title"] in TRIMS:
                    a, b = TRIMS[o["title"]]
                    sm = re.search(a, body)
                    em = re.search(b, body[sm.start():])
                    body = body[sm.start():sm.start() + em.end()]
                l, w = count(body)
                letters, words = letters + l, words + w
        except Exception as ex:
            print(f"PROBLEM {o['title']} (PG {o['pg']}): {ex}")
            continue
        results.append(dict(o, letters=letters, words=words))
        print(f"{str(o['pg']):>6}  {o['title'][:40]:40} {words:>10,} words {letters:>12,} letters")
    by_title = {r["title"]: r for r in results}
    for shelf, title, author, parts in COLLECTED:
        missing = [p for p in parts if p not in by_title]
        if missing:
            print("PROBLEM collected", title, "missing", missing)
            continue
        results.append(dict(shelf=shelf, title=title, author=author, year=max(by_title[p]["year"] for p in parts),
                            pg=[i for p in parts for i in (by_title[p]["pg"] if isinstance(by_title[p]["pg"], list) else [by_title[p]["pg"]])],
                            parts=parts,
                            letters=sum(by_title[p]["letters"] for p in parts),
                            words=sum(by_title[p]["words"] for p in parts)))
    results.sort(key=lambda r: r["words"])
    milestones = [dict(id=re.sub(r"[^a-z0-9]+", "-", r["title"].lower()).strip("-"), shelf=r["shelf"], title=r["title"],
                       author=r["author"], year=r["year"], source_pg=r["pg"], words=r["words"], letters=r["letters"])
                  for r in results]
    meta = dict(source="Project Gutenberg (www.gutenberg.org), counted by tools/count_texts.py",
                rules="letter = alphabetic character; word = whitespace-separated run containing a letter; PG header, footer and licence removed",
                counted=time.strftime("%Y-%m-%d"), milestones=milestones)
    (DATA / "milestones.json").write_text(json.dumps(meta, indent=1, ensure_ascii=False), encoding="utf-8")
    md = ["# Taskbard milestones (review table)", "",
          f"Counted {meta['counted']} from Project Gutenberg plain text. {meta['rules']}.", "",
          "| # | Words | Letters | Work | Author | Shelf | Year | PG ebook |", "|---|---:|---:|---|---|---|---|---|"]
    for i, m in enumerate(milestones, 1):
        pg = m["source_pg"]
        pg = ", ".join(map(str, pg)) if isinstance(pg, list) else str(pg)
        md.append(f"| {i} | {m['words']:,} | {m['letters']:,} | {m['title']} | {m['author']} | {m['shelf']} | {m['year']} | {pg} |")
    (ROOT / "MILESTONES.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    print(f"\n{len(milestones)} milestones written")


if __name__ == "__main__":
    {"resolve": resolve, "count": count_all}[sys.argv[1]]()
