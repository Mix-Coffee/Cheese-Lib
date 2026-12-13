#!/usr/bin/env python3
"""把站点顶栏注入 Quartz 页面。

这里只处理顶栏，不依赖博客页脚、底栏或内容子目录，
也不依赖 <header> 的具体引号写法。

用法:
  python3 scripts/inject-header.py public
  python3 scripts/inject-header.py public --check
"""
from __future__ import annotations

import glob
import hashlib
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HEADER_FILE = ROOT / "chrome" / "header.html"
STYLES = ("css/wiki-chrome.css", "css/header-glue.css")
SCRIPTS = ("js/wiki-chrome.js", "js/mobile-explorer.js", "js/header-nav.js")


def asset_version(public: Path, rel: str) -> str:
    path = public / rel
    try:
        return hashlib.sha1(path.read_bytes()).hexdigest()[:8]
    except OSError:
        return "0"


def inject(html: str, header: str, links: str, scripts: str) -> str | None:
    if "</head>" not in html or "</body>" not in html:
        return None
    html = html.replace("</head>", links + "</head>", 1)
    html = re.sub(
        r"(<body\b[^>]*>)",
        lambda m: m.group(1) + header,
        html,
        count=1,
    )
    html = html.replace("</body>", scripts + "</body>", 1)
    return html


def main() -> int:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    check_only = "--check" in sys.argv
    public = Path(args[0] if args else "public").resolve()

    if not HEADER_FILE.exists():
        raise SystemExit(f"缺少顶栏快照: {HEADER_FILE}")
    header = HEADER_FILE.read_text(encoding="utf-8").strip()
    if "<header" not in header or "</header>" not in header:
        raise SystemExit("顶栏快照里没有完整的 <header>…</header>")

    pages = sorted(glob.glob(str(public / "**" / "*.html"), recursive=True))
    if not pages:
        print(f"没有可注入的页面: {public}")
        return 0

    # data-persist 是 Quartz SPA 的约定:换页时保留 head 里的这个节点,
    # 否则我们的两个样式表会被短暂卸载,顶栏/标题/探索按钮会在换页时闪动。
    links = "".join(
        f'<link rel="stylesheet" href="/{rel}?v={asset_version(public, rel)}" data-persist>'
        for rel in STYLES
    )
    scripts = "".join(
        f'<script src="/{rel}?v={asset_version(public, rel)}" defer data-persist></script>'
        for rel in SCRIPTS
    )

    done = skipped = 0
    for path in pages:
        p = Path(path)
        html = p.read_text(encoding="utf-8")
        if re.search(r'<header\b[^>]*class=["\']?header["\']?[^>]*>', html):
            skipped += 1
            continue
        out = inject(html, header, links, scripts)
        if out is None:
            skipped += 1
            continue
        if not check_only:
            p.write_text(out, encoding="utf-8")
        done += 1

    print(f"顶栏 {len(header)} 字节;样式 {len(STYLES)} 个,脚本 {len(SCRIPTS)} 个")
    print(f"{'待注入' if check_only else '注入完成'}: {done} 页,跳过 {skipped} 页")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
