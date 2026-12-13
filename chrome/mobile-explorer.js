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

  function ensureSearchButton() {
    if (window.innerWidth > 800) return;
    var holder = document.querySelector(".chrome-explorer-search");
    if (!holder || holder.querySelector(".explorer-search-toggle")) return;
    var nativeButton = document.querySelector(
      ".explorer .explorer-toggle.mobile-explorer"
    );
    if (!nativeButton) return;

    // 不移动原生按钮(Quartz 的 SPA nav 处理会因按钮被搬走而重建出空目录),
    // 在搜索行里放一个独立的克隆按钮。
    var button = nativeButton.cloneNode(true);
    button.removeAttribute("id");
    button.classList.remove("explorer-toggle", "mobile-explorer", "hide-until-loaded");
    button.classList.add("explorer-search-toggle");
    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      var explorer = document.querySelector(".explorer");
      if (!explorer) return;
      explorer.classList.toggle("collapsed");
      syncExplorerOpenFlag();
      button.setAttribute(
        "aria-expanded",
        String(!explorer.classList.contains("collapsed"))
      );
    });
    holder.insertBefore(button, holder.firstChild);
  }

  function syncExplorerOpenFlag() {
    var explorer = document.querySelector(".explorer");
    var open = !!explorer && !explorer.classList.contains("collapsed");
    document.body.classList.toggle("chrome-explorer-open", open);
    if (open) ensureSearchButton();
  }

  var searchObserver = null;
  var searchTimer = 0;

  function scheduleSearchCheck() {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      if (window.innerWidth <= 800) moveSearch();
    }, 50);
  }

  function observeSidebarSearch() {
    if (searchObserver || !window.MutationObserver) return;
    searchObserver = new MutationObserver(scheduleSearchCheck);
    // SPA 换页时 Quartz 可能晚于最后一次 start() 才插入新的 sidebar .search。
    // 监听 DOM,保证新节点一出现就被搬进探索层,避免把标题/按钮往下推。
    searchObserver.observe(document.body, { childList: true, subtree: true });
  }

  function moveSearch() {
    var overlay = document.querySelector(".explorer .explorer-content");
    if (!overlay) return;
    var holder = overlay.querySelector(".chrome-explorer-search");

    // SPA 换页后 Sidebar 会重新渲染出一个新的 .search;旧节点可能还留在
    // 探索层里。必须把「侧栏里、探索层外」的那个新节点搬进来,否则旧节点
    // 占着位置,会把页面标题和探索按钮整体往下推约 49px。
    var searches = Array.from(
      document.querySelectorAll(".sidebar.left .search")
    );
    var outside = searches.find(function (el) {
      return !holder || !holder.contains(el);
    });
    var search = outside || (holder && holder.querySelector(".search"));
    if (!search) return;

    if (window.innerWidth <= 800) {
      if (!holder) {
        holder = document.createElement("div");
        holder.className = "chrome-explorer-search";
        overlay.insertBefore(holder, overlay.firstChild);
      }
      if (outside) {
        Array.from(holder.querySelectorAll(".search")).forEach(function (el) {
          if (el !== outside) el.remove();
        });
        holder.appendChild(outside);
      } else if (search.parentNode !== holder) {
        holder.appendChild(search);
      }
      ensureSearchButton();
    } else if (holder) {
      if (holder.contains(search)) {
        var sidebar = document.querySelector(".sidebar.left");
        var explorer = sidebar && sidebar.querySelector(".explorer");
        if (sidebar) sidebar.insertBefore(search, explorer || sidebar.firstChild);
      }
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
    observeSidebarSearch();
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
