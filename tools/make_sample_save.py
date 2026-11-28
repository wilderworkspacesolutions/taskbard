"""Write a realistic sample save for store screenshots (dev only).

Usage: python tools/make_sample_save.py
Writes %APPDATA%/taskbard/taskbard-sample-save.json, which `electron . --sample`
loads instead of your real save.
"""
import json
import os
import random
from datetime import date, datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
random.seed(11)

milestones = sorted(json.loads((ROOT / "data" / "milestones.json").read_text(encoding="utf-8"))["milestones"], key=lambda m: m["words"])
today = date.today()
start = today - timedelta(days=110)

days, words, letters = {}, 0, 0
running = []
for i in range(111):
    d = start + timedelta(days=i)
    weekday = d.weekday()
    if d != today and random.random() < (0.12 if weekday < 5 else 0.45):
        continue
    w = int(random.gauss(2600 if weekday < 5 else 900, 1200))
    w = max(120, w)
    l = int(w * random.uniform(4.25, 4.55))
    days[d.isoformat()] = {"l": l, "w": w}
    words += w
    letters += l
    running.append((d, words, letters))

unlocked = {}
for m in milestones:
    for d, w, l in running:
        by = "words" if w >= m["words"] else ("letters" if l >= m["letters"] else None)
        if by:
            unlocked[m["id"]] = {"at": datetime(d.year, d.month, d.day, 15, 30).isoformat() + "Z", "by": by}
            break

save = {
    "version": 1,
    "created": datetime(start.year, start.month, start.day, 9, 0).isoformat() + "Z",
    "edition": 1,
    "totals": {"letters": letters, "words": words},
    "edition_totals": {"letters": letters, "words": words},
    "days": days,
    "unlocked": unlocked,
    "editions": [],
    "settings": {"paused": False, "sound": True, "toasts": True, "startWithWindows": True},
}
out = Path(os.environ["APPDATA"]) / "taskbard" / "taskbard-sample-save.json"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(save), encoding="utf-8")
print(f"{words:,} words, {len(unlocked)} books -> {out}")
