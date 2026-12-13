#!/usr/bin/env bash
# scripts/wiki-sync.sh —— 按白名单同步笔记到构建目录
#
# 输出目录默认是仓库内 content/；正式构建请用 WIKI_CONTENT_DIR 指到仓库外的临时目录。
#
# 凭据（二选一）：
#   OBSIDIAN_DEPLOY_KEY = 只读 deploy key 的私钥全文（CI 环境变量注入）
#   CHEESELIB_DEPLOY_KEY = 旧变量名，仍兼容
#   不设置时：用当前 ssh-agent / 默认密钥（本机调试用）
#
# 内容源地址通过 OBSIDIAN_REPO 指定；未设置时只发布首页，不拉取笔记。
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MANIFEST="${1:-$ROOT/content.manifest}"
DEST="${WIKI_CONTENT_DIR:-$ROOT/content}"
REPO="${OBSIDIAN_REPO:-${CHEESELIB_REPO:-}}"
DEPLOY_KEY="${OBSIDIAN_DEPLOY_KEY:-${CHEESELIB_DEPLOY_KEY:-}}"

# 安全护栏：DEST 每次都会被 rm -rf；拒绝仓库根、家目录和根目录。
case "$DEST" in
  "/"|"$HOME"|"$HOME/"|"$ROOT"|"$ROOT/")
    echo "拒绝清理危险目录: $DEST" >&2
    exit 1
    ;;
esac

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# ---- 1. 凭据：私钥写到临时文件（0600），只活到本次构建结束 ----
if [ -n "$DEPLOY_KEY" ]; then
  printf '%s\n' "$DEPLOY_KEY" > "$TMP/id"
  chmod 600 "$TMP/id"
  export GIT_SSH_COMMAND="ssh -i $TMP/id -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o UserKnownHostsFile=/dev/null"
fi

# ---- 2. 读白名单 ----
mapfile -t PATHS < <(sed 's/#.*//' "$MANIFEST" | sed 's/^[[:space:]]*//; s/[[:space:]]*$//' | grep -v '^$' || true)

# 目标目录每次都重建；白名单为空时就只剩首页
rm -rf "$DEST"
mkdir -p "$DEST"

# ---- 3. 首页：仓库里那份公开的 home.md 当作 content/index.md ----
if [ -f "$ROOT/home.md" ]; then
  cp "$ROOT/home.md" "$DEST/index.md"
  echo "  + 首页 home.md → index.md"
fi

if [ "${#PATHS[@]}" -eq 0 ]; then
  echo "白名单为空：本次不发布任何笔记，/ 只有首页"
  exit 0
fi

if [ -z "$REPO" ]; then
  echo "白名单非空，但未设置内容源地址（OBSIDIAN_REPO）" >&2
  exit 1
fi

# ---- 4. 稀疏克隆：只取白名单里的目录，不拉整库历史 ----
echo "== 拉取白名单目录（${#PATHS[@]} 条）=="
git clone --depth 1 --filter=blob:none --sparse "$REPO" "$TMP/repo" >/dev/null 2>&1
git -C "$TMP/repo" sparse-checkout set "${PATHS[@]}" >/dev/null

# ---- 5. 复制到目标目录 ----
for p in "${PATHS[@]}"; do
  p="${p%/}"
  if [ -e "$TMP/repo/$p" ]; then
    cp -R "$TMP/repo/$p" "$DEST/"
    echo "  + $p"
  else
    echo "  ! 白名单路径在仓库里不存在，已跳过: $p" >&2
  fi
done
echo "== 已就绪 $(find "$DEST" -name '*.md' | wc -l) 篇 =="
