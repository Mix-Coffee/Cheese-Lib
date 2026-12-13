#!/usr/bin/env python3
"""从站点首页生成顶栏快照。

只在本地手动运行；生成结果 chrome/header.html 提交到仓库，
部署构建时不需要访问来源站点。

用法:
  HEADER_SITE_URL=https://example.com \
  python3 scripts/sync-brew-header.py path/to/public/index.html chrome/header.html
"""
from __future__ import annotations

import os
import re
import sys
from pathlib import Path

SITE = os.environ.get("HEADER_SITE_URL", "").rstrip("/")


def main() -> int:
    if len(sys.argv) != 3:
        raise SystemExit("用法: sync-brew-header.py <public/index.html> <输出 header.html>")
    src = Path(sys.argv[1])
    dst = Path(sys.argv[2])

    if not SITE:
        raise SystemExit("请设置 HEADER_SITE_URL 环境变量")
    html = src.read_text(encoding="utf-8")
    m = re.search(r"<header\b[^>]*class=[\"']?header[\"']?[^>]*>.*?</header>", html, re.S)
    if not m:
        raise SystemExit("没找到 <header class=header>")
    header = m.group(0)

    # 顶栏菜单整块删除,独立站不再保留菜单图标/下拉
    header = re.sub(r"<nav\b[^>]*class=[\"']?menu[\"']?[^>]*>.*?</nav>\s*", "", header, count=1, flags=re.S)

    # 音乐按钮整块删除,不再加载 note-player.js
    header = re.sub(r'<span class="header-note\b.*?</span>\s*', "", header, count=1, flags=re.S)

    # 主题切换做成真实 button:Safari 对 span 内部 SVG 的 click 不稳定,
    # 也给键盘/辅助技术一个明确的按钮语义。
    header = re.sub(
        r'<span class="theme-toggle not-selectable">(.*?)</span>',
        r'<button type="button" class="theme-toggle not-selectable" aria-label="切换深浅模式" title="切换深浅模式">\1</button>',
        header,
        count=1,
        flags=re.S,
    )

    # 预留阅读模式按钮的位置:JS/插件还没就绪时也不会让右侧图标组位移。
    header = re.sub(
        r'(<button type="button" class="theme-toggle[^"]*"[^>]*>.*?</button>)',
        r'\1<span class="header-reader-slot" aria-hidden="true"></span>',
        header,
        count=1,
        flags=re.S,
    )

    # 两个箭头改为浏览器后退/前进语义
    header = header.replace('aria-label="上一级" title="上一级"', 'aria-label="后退" title="后退"')
    header = header.replace('aria-label="下一级" title="下一级"', 'aria-label="前进" title="前进"')

    # 箭头 SVG 写死尺寸/描边:SPA 换页的瞬间样式表可能短暂缺失,
    # 没有 width/height 的 SVG 会以默认 300x150 渲染,闪出巨大箭头。
    header = header.replace(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">',
        '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
    )

    # Cheese-Lib 菜单项留在本站根目录;其余站内根路径都回到博客。
    header = header.replace('href="/cheese-lib/"', 'href="__CHEESE_LIB_ROOT__"')
    header = re.sub(r'href="/(?!/)', f'href="{SITE}/', header)
    header = header.replace("__CHEESE_LIB_ROOT__", "/")

    # 防止 Quartz SPA 接管顶栏链接
    header = re.sub(r"<a\b", '<a data-router-ignore="1"', header)

    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text(header.strip() + "\n", encoding="utf-8")
    print(f"写入 {dst} ({len(header)} 字节)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
