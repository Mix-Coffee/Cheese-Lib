/* wiki-chrome.js —— Cheese-Lib 顶栏主题与高度同步
 *
 * 只保留独立站真正需要的三件事：
 *   1. 顶栏深浅切换（与 Quartz 共用 localStorage["theme"]）
 *   2. 把顶栏实测高度写进 --chrome-top，避免硬编码在不同屏幕下留缝
 *   3. 页面滚动时同步顶栏状态
 *
 * 旧站点的菜单/底部胶囊逻辑已随底栏一起删除，不再加载 note-player.js。
 */
(function () {
  var KEY = "theme";
  var root = document.documentElement;

  function apply(theme) {
    root.setAttribute("data-theme", theme); // 博客顶栏/图标的主题属性
    root.setAttribute("saved-theme", theme); // Quartz 的主题属性
    if (document.body) {
      document.body.classList.remove("theme-dark", "theme-light");
      document.body.classList.add("theme-" + theme);
    }
    try {
      localStorage.setItem(KEY, theme);
    } catch (e) {
      /* 隐私模式下写不了就算了 */
    }
    document.dispatchEvent(new CustomEvent("themechange", { detail: { theme: theme } }));
  }

  function current() {
    return root.getAttribute("saved-theme") === "dark" ? "dark" : "light";
  }

  function syncChromeVars() {
    var body = document.body;
    if (!body) return;
    var header = document.querySelector("body > .header");
    if (header) {
      body.style.setProperty("--chrome-top", Math.round(header.getBoundingClientRect().height) + "px");
    }
    body.style.setProperty("--chrome-bottom", "0px");
  }

  function syncScrolled() {
    var header = document.querySelector("body > .header");
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > header.offsetHeight - 1);
  }

  function init() {
    var saved = null;
    try {
      saved = localStorage.getItem(KEY);
    } catch (e) {
      /* ignore */
    }
    if (saved !== "dark" && saved !== "light") saved = null;
    apply(saved || current());

    var btn = document.querySelector(".theme-toggle");
    if (btn && !btn.dataset.chromeBound) {
      btn.dataset.chromeBound = "1";
      var toggle = function (e) {
        e.preventDefault();
        e.stopPropagation();
        apply(current() === "dark" ? "light" : "dark");
      };
      btn.addEventListener("click", toggle);
      btn.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") toggle(e);
      });
    }

    // Quartz 自带按钮被 CSS 藏起来，但它的主题状态仍要同步。
    var quartzBtn = document.querySelector(".darkmode");
    if (quartzBtn && quartzBtn.getAttribute("saved-theme") !== current()) {
      quartzBtn.setAttribute("saved-theme", current());
    }

    syncChromeVars();
    syncScrolled();
  }

  if (!window.__chromeResizeBound) {
    window.__chromeResizeBound = true;
    var rt = null;
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        syncChromeVars();
        syncScrolled();
      }, 120);
    });
    window.addEventListener("load", syncChromeVars);
  }

  if (!window.__chromeScrollBound) {
    window.__chromeScrollBound = true;
    window.addEventListener("scroll", syncScrolled, { passive: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
  document.addEventListener("nav", init);
})();
