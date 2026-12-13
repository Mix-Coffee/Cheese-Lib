#!/usr/bin/env bash
# scripts/build.sh —— Cheese-Lib 独立 Quartz 站点构建入口
#
# 1) 从内容源仓库拉白名单笔记到仓库外临时目录
# 2) 从 network-proxy-guide 拉「网络代理指南」系列
# 3) Quartz 渲染到 OUTPUT_DIR
# 4) 注入站点顶栏（只注入顶栏，不注入底栏）
# 5) 给产物补本地预览用的干净 URL 副本
#
# OUTPUT_DIR 默认是仓库内 public/；外层 work/build.sh 会把它指到项目 output/public。
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

PY="${PYTHON:-python3}"
PROXY_REPO="${PROXY_REPO:-https://github.com/Mix-Coffee/network-proxy-guide.git}"
OUTPUT_DIR="${OUTPUT_DIR:-$ROOT/public}"

# 允许相对路径，但统一解析成绝对路径，避免 npx 和预览服务在不同 cwd 下解析不一致。
case "$OUTPUT_DIR" in
  /*) : ;;
  *) OUTPUT_DIR="$ROOT/$OUTPUT_DIR" ;;
esac
mkdir -p "$OUTPUT_DIR"
OUTPUT="$(cd "$OUTPUT_DIR" && pwd)"
if [ "$OUTPUT" = "/" ] || [ "$OUTPUT" = "$ROOT" ]; then
  echo "拒绝使用危险输出目录: $OUTPUT" >&2
  exit 1
fi

WIKI_TMP=""
if [ -n "${WIKI_CONTENT_DIR:-}" ]; then
  WORK="$WIKI_CONTENT_DIR"
else
  WORK="$(mktemp -d)"
  WIKI_TMP="$WORK"
fi
cleanup() {
  if [ -n "$WIKI_TMP" ]; then
    rm -rf "$WIKI_TMP"
  fi
}
trap cleanup EXIT
export WIKI_CONTENT_DIR="$WORK"

echo "== [1/5] 知识库白名单 =="
bash scripts/wiki-sync.sh

if [ "${NO_PROXY_GUIDE:-0}" != "1" ]; then
  echo "== [2/5] 网络代理指南 =="
  TMP_PROXY="$(mktemp -d)"
  trap 'rm -rf "$TMP_PROXY"; cleanup' EXIT
  git clone --quiet --depth 1 --filter=blob:none --sparse "$PROXY_REPO" "$TMP_PROXY"
  git -C "$TMP_PROXY" sparse-checkout set docs
  PROXY_DIR="$WORK/网络代理指南"
  mkdir -p "$PROXY_DIR"
  cp -R "$TMP_PROXY/docs/." "$PROXY_DIR/"
  SHA="$(git -C "$TMP_PROXY" rev-parse --short HEAD)"

  {
    printf -- '---\ntitle: 网络代理指南\n---\n\n'
    printf '> 本系列来自 [Mix-Coffee/network-proxy-guide](https://github.com/Mix-Coffee/network-proxy-guide)(fork 自 [ihmily/network-proxy-guide](https://github.com/ihmily/network-proxy-guide))。\n'
    printf '> 原作者:科学上网完全指南 · 许可:[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh)\n\n'
    cat "$PROXY_DIR/index.md" 2>/dev/null || true
  } > "$PROXY_DIR/.index.tmp"
  mv "$PROXY_DIR/.index.tmp" "$PROXY_DIR/index.md"

  "$PY" scripts/convert-mkdocs.py "$PROXY_DIR"
  "$PY" scripts/fix-book-order.py "$PROXY_DIR"
  rm -rf "$TMP_PROXY"
  trap cleanup EXIT
  echo "  + docs/ -> 网络代理指南/($SHA)"
fi

echo "== [3/5] Quartz -> $OUTPUT =="
if [ ! -d node_modules ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  npm ci --include=dev --no-audit --no-fund
else
  echo "  node_modules 已就绪，跳过安装"
fi
if ! npx quartz plugin install --from-config; then
  echo "WARN: 插件同步失败，继续使用现有 node_modules" >&2
fi
rm -rf "$OUTPUT"
mkdir -p "$OUTPUT"
npx quartz build -d "$WIKI_CONTENT_DIR" -o "$OUTPUT"

if [ "${NO_CHROME:-0}" != "1" ]; then
  echo "== [4/5] 顶栏 =="
  mkdir -p "$OUTPUT/css" "$OUTPUT/js" "$OUTPUT/fonts"
  cp chrome/wiki-chrome.css chrome/header-glue.css "$OUTPUT/css/"
  cp chrome/wiki-chrome.js chrome/mobile-explorer.js chrome/header-nav.js "$OUTPUT/js/"
  cp -a chrome/fonts/. "$OUTPUT/fonts/"
  "$PY" scripts/inject-header.py "$OUTPUT"
fi

if [ "${NO_PRETTY:-0}" != "1" ]; then
  echo "== [5/5] 干净 URL 副本 =="
  "$PY" scripts/make-pretty-preview.py "$OUTPUT"
fi

echo "== 完成: $OUTPUT =="
