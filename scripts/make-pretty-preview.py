#!/usr/bin/env python3
"""给 Quartz 产物补上本地预览用的干净 URL 副本。

Quartz 把每页输出成 <slug>.html，站内链接却是没有后缀的 /a/b/c。
Cloudflare Pages 自带 clean-URLs，本地静态预览不会补，所以生成 a/b/c/index.html 副本。

副本比原页面深一层目录，Quartz 的相对资源路径会解析错；在副本里注入
<base href="../"> 把相对路径锚回原目录。base href 会让页内 #锚点按上级目录解析，
因此同时把 <a href="#..."> 改成「当前页面绝对路径 + #...」。

用法: python make-pretty-preview.py <目录>
"""
import re
import sys
from pathlib import Path
from urllib.parse import quote

SKIP = {"index.html", "404.html"}
HEAD = re.compile(r"<head[^>]*>", re.I)
ANCHOR = re.compile(r'(<a\b[^>]*?\bhref=(["\']))#([^"\']*)\2', re.I)


def add_base(html):
    if re.search(r"<base\b", html, re.I):
        return html
    m = HEAD.search(html)
    if not m:
        return html
    return html[: m.end()] + '<base href="../">' + html[m.end():]


def absolutize_anchors(html, url_path):
    """把同页 #锚点 改成当前页面绝对路径，避免被 base href 带到父目录。"""
    return ANCHOR.sub(
        lambda m: "%s%s#%s%s" % (m.group(1), url_path, m.group(3), m.group(2)),
        html,
    )


def main(argv):
    if not argv:
        print("用法: make-pretty-preview.py <目录>")
        return 2
    root = Path(argv[0]).resolve()
    if not root.is_dir():
        print("目录不存在: %s" % root)
        return 1
    made = 0
    for page in sorted(root.rglob("*.html")):
        if page.name in SKIP:
            continue
        if page.parent.name == page.stem:      # 已经是 x/x/index.html 这种
            continue
        target = page.parent / page.stem / "index.html"
        if target.exists():
            target.unlink()
        target.parent.mkdir(parents=True, exist_ok=True)
        url_path = "/" + quote(target.parent.relative_to(root).as_posix(), safe="/") + "/"
        html = page.read_text(encoding="utf-8", errors="replace")
        target.write_text(add_base(absolutize_anchors(html, url_path)), encoding="utf-8")
        made += 1
    print("  + 预览干净 URL:%d 个(已注入 base href，并修正页内锚点)" % made)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
