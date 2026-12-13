/* mobile-explorer.js —— 独立站没有底部胶囊,恢复 Quartz 自己的移动端探索入口。
 * 旧站点页面把移动端探索按钮藏在底部胶囊里,并让它默认展开;
 * 独立站不注入底栏,所以这里让目录默认收起,按钮由 header-glue.css 恢复可见。
 */
(function () {
  function collapse() {
    if (window.innerWidth > 800) return;
    var explorer = document.querySelector(".explorer");
    if (!explorer || explorer.dataset.chromeMobileInit === "1") return;
    explorer.dataset.chromeMobileInit = "1";
    explorer.classList.add("collapsed");
  }

  function placeExplorerButton(open) {
    if (window.innerWidth > 800) return;
    var explorer = document.querySelector(".explorer");
    var button = document.querySelector(".explorer .explorer-toggle.mobile-explorer");
    var holder = document.querySelector(".chrome-explorer-search");
    if (!explorer || !button) return;

    if (open && holder) {
      if (button.parentNode !== holder) {
        holder.insertBefore(button, holder.firstChild);
      }
    } else if (button.parentNode !== explorer) {
      var content = explorer.querySelector(".explorer-content");
      explorer.insertBefore(button, content || explorer.firstChild);
    }
  }

  function syncExplorerOpenFlag() {
    var explorer = document.querySelector(".explorer");
    var open = !!explorer && !explorer.classList.contains("collapsed");
    document.body.classList.toggle("chrome-explorer-open", open);
    placeExplorerButton(open);
  }

  var searchHome = null;
  var searchNext = null;

  function moveSearch() {
    var overlay = document.querySelector(".explorer .explorer-content");
    if (!overlay) return;
    var holder = overlay.querySelector(".chrome-explorer-search");
    var search =
      (holder && holder.querySelector(".search")) ||
      document.querySelector(".sidebar.left .search");
    if (!search) return;

    if (window.innerWidth <= 800) {
      if (!holder) {
        holder = document.createElement("div");
        holder.className = "chrome-explorer-search";
        overlay.insertBefore(holder, overlay.firstChild);
      }
      if (!searchHome) {
        searchHome = search.parentNode;
        searchNext = search.nextSibling;
      }
      if (search.parentNode !== holder) holder.appendChild(search);
    } else if (search.parentNode === holder) {
      if (searchHome) searchHome.insertBefore(search, searchNext);
      placeExplorerButton(false);
      holder.remove();
    }
  }

  function moveButton() {
    if (window.innerWidth > 800) return;
    var nativeButton = document.querySelector(
      ".explorer .explorer-toggle.mobile-explorer"
    );
    if (!nativeButton || nativeButton.dataset.chromeExplorerBound === "1") return;
    nativeButton.dataset.chromeExplorerBound = "1";
    nativeButton.addEventListener("click", function () {
      setTimeout(syncExplorerOpenFlag, 0);
    });
  }

  function moveReaderButton() {
    var right = document.querySelector("body > .header .header__right");
    var theme = right && right.querySelector(".theme-toggle");
    var nativeReader = document.querySelector(".sidebar.left .readermode");
    if (!right || !theme || !nativeReader) return;

    var slot = right.querySelector(".header-reader-slot");
    var existing = right.querySelector(".header-readermode");
    if (existing) {
      if (slot) slot.remove();
      return;
    }

    var button = nativeReader.cloneNode(true);
    button.removeAttribute("id");
    button.classList.remove("readermode");
    button.classList.add("header-readermode");
    button.setAttribute("aria-label", "阅读模式");
    button.setAttribute("title", "阅读模式");
    button.setAttribute(
      "aria-pressed",
      String(document.documentElement.getAttribute("reader-mode") === "on")
    );
    button.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      var current = document.querySelector(".sidebar.left .readermode") || nativeReader;
      current.click();
      button.setAttribute(
        "aria-pressed",
        String(document.documentElement.getAttribute("reader-mode") === "on")
      );
    });
    if (slot) slot.replaceWith(button);
    else theme.insertAdjacentElement("afterend", button);
  }

  function start() {
    moveButton();
    moveReaderButton();
    moveSearch();
    collapse();
    syncExplorerOpenFlag();
    setTimeout(function () {
      moveButton();
      moveReaderButton();
      moveSearch();
      collapse();
      syncExplorerOpenFlag();
    }, 80);
    setTimeout(function () {
      moveButton();
      moveReaderButton();
      moveSearch();
      collapse();
      syncExplorerOpenFlag();
    }, 300);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
  window.addEventListener("load", start);
  document.addEventListener("nav", function () {
    setTimeout(start, 80);
  });
})();
