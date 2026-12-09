# -*- coding: utf-8 -*-
"""data.js와 index.html의 전체 문장 목록·개수를 content.py에서 생성한다.

    python3 tools/build.py
"""
import html
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))

import content  # noqa: E402


def build():
    themes, groups, total = [], [], 0
    for key, label, color, soft, cells in content.THEMES:
        if len(cells) != 25:
            raise SystemExit("%s 테마 문장이 25개가 아닙니다: %d" % (key, len(cells)))
        if len(set(cells)) != 25:
            raise SystemExit("%s 테마에 중복 문장이 있습니다." % key)
        total += 25
        themes.append({
            "key": key,
            "label": label,
            "color": color,
            "soft": soft,
            "cells": cells,
            "grades": [[n, t] for n, t in content.GRADES[key]],
        })
        rows = "\n".join("<li>%s</li>" % html.escape(c) for c in cells)
        groups.append('<h3>%s <span>25</span></h3>\n<ol class="sentences">%s</ol>' % (label, rows))

    data = {
        "key": content.SITE_KEY,
        "storageKey": content.STORAGE_KEY,
        "themes": themes,
    }
    (ROOT / "data.js").write_text(
        "window.BINGO=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )

    html_path = ROOT / "index.html"
    doc = html_path.read_text(encoding="utf-8")
    start, end = "<!--SENTENCES_START-->", "<!--SENTENCES_END-->"
    if start in doc and end in doc:
        head, rest = doc.split(start, 1)
        _, tail = rest.split(end, 1)
        doc = head + start + "\n" + "\n".join(groups) + "\n" + end + tail
    doc = doc.replace("{{COUNT}}", str(total))
    html_path.write_text(doc, encoding="utf-8")

    print("themes:", ", ".join("%s=%d" % (t["key"], len(t["cells"])) for t in themes))
    print("total sentences: %d" % total)
    print("wrote data.js, index.html")


if __name__ == "__main__":
    build()
