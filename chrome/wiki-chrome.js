/* wiki-chrome.js —— Cheese-Lib 顶栏主题与高度同步
 *
 * 只保留独立站真正需要的三件事：
 *   1. 顶栏深浅切换（与 Quartz 共用 localStorage["theme"]）
 *   2. 把顶栏实测高度写进 --chrome-top，避免硬编码在不同屏幕下留缝
 *   3. 页面滚动时同步顶栏状态
 *
 * 主题规则（与 Brew-Lab 保持一致）：
 *   - 每次打开页面都跟随系统的 prefers-color-scheme
 *   - 系统切换时实时更新
 *   - 顶栏主题按钮只切换当前页面，不写 localStorage；重新打开仍跟随系统
 *   - 顺手清掉旧版留下的 theme / cheese-theme-choice，避免旧选择把主题盖住
 *
 * 旧站点的菜单/底部胶囊逻辑已随底栏一起删除，不再加载 note-player.js。
 */
(function () {
  var root = document.documentElement;

  function systemTheme() {
    try {
      return window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    } catch (e) {
      return "light";
    }
  }

  function clearStoredTheme() {
    try {
      localStorage.removeItem("theme");
      localStorage.removeItem("cheese-theme-choice");
    } catch (e) {
      /* 隐私模式下写不了就算了 */
    }
  }

  function apply(theme) {
    theme = theme === "dark" ? "dark" : "light";
    root.setAttribute("data-theme", theme); // 博客顶栏/图标的主题属性
    root.setAttribute("saved-theme", theme); // Quartz 的主题属性
    if (document.body) {
      document.body.classList.remove("theme-dark", "theme-light");
      document.body.classList.add("theme-" + theme);
    }
    var themeButton = document.querySelector(".theme-toggle");
    if (themeButton) {
      themeButton.setAttribute(
        "aria-label",
        theme === "dark" ? "切换到浅色模式" : "切换到深色模式"
      );
    }
    document.dispatchEvent(new CustomEvent("themechange", { detail: { theme: theme } }));
  }

  function current() {
    return root.getAttribute("saved-theme") === "dark" ? "dark" : "light";
  }

  function syncChromeVars() {
    var body = document.body;
    if (!body) return;

    // 顶栏高度由 header-glue.css 固定:
    //   <=684px: 16px 上下 padding -> 56px
    //   >684px : 20px 上下 padding -> 70.8px(取 71)
    // SPA 换页瞬间样式表重建,header 会被量成 53/93 之类的过渡值;
    // 之前的状态只拦截 2616px,93 被放行后 body padding-top 变成 93,
    // 页面标题和探索按钮就会整体下移。这里不再测量过渡 DOM,直接用
    // 站点自己的固定高度,换页前后保持一致。
    var expected = window.innerWidth <= 684 ? 56 : 71;
    body.style.setProperty("--chrome-top", expected + "px");
    body.style.setProperty("--chrome-bottom", "0px");
  }

  function syncChromeVarsSoon() {
    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(syncChromeVars);
      });
    }
    setTimeout(syncChromeVars, 120);
  }

  function syncScrolled() {
    var header = document.querySelector("body > .header");
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > header.offsetHeight - 1);
  }

  function bindSystemTheme() {
    if (window.__chromeSystemThemeBound) return;
    window.__chromeSystemThemeBound = true;

    var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    var onSystemChange = function () {
      apply(systemTheme());
    };
    if (mq) {
      if (mq.addEventListener) mq.addEventListener("change", onSystemChange);
      else if (mq.addListener) mq.addListener(onSystemChange);
    }

    // Safari/Chrome 的往返缓存恢复页面时不会重新执行 DOMContentLoaded，
    // 这里再按当前系统主题校准一次。
    window.addEventListener("pageshow", function (e) {
      if (e.persisted) {
        clearStoredTheme();
        apply(systemTheme());
      }
    });
  }

  function init() {
    bindSystemTheme();
    clearStoredTheme();
    apply(systemTheme());

    var right = document.querySelector("body > .header .header__right");
    var btn = document.querySelector(".theme-toggle");
    if (btn) {
      btn.setAttribute("role", "button");
      if (!btn.hasAttribute("tabindex")) btn.setAttribute("tabindex", "0");
    }
    if (right && !right.dataset.themeBound) {
      right.dataset.themeBound = "1";
      var toggle = function (e) {
        var target = e.target && e.target.closest ? e.target.closest(".theme-toggle") : null;
        if (!target || !right.contains(target)) return;
        e.preventDefault();
        e.stopPropagation();
        apply(current() === "dark" ? "light" : "dark");
      };
      // 捕获阶段监听:点在 SVG/path 上也会命中,不依赖 span/button 自身的事件。
      right.addEventListener("click", toggle, true);
      right.addEventListener(
        "keydown",
        function (e) {
          if (e.key !== "Enter" && e.key !== " ") return;
          var target = e.target && e.target.closest ? e.target.closest(".theme-toggle") : null;
          if (!target || !right.contains(target)) return;
          toggle(e);
        },
        true
      );
    }

    // Quartz 自带按钮被 CSS 藏起来，但它的主题状态仍要同步。
    var quartzBtn = document.querySelector(".darkmode");
    if (quartzBtn && quartzBtn.getAttribute("saved-theme") !== current()) {
      quartzBtn.setAttribute("saved-theme", current());
    }

    syncChromeVars();
    syncChromeVarsSoon();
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
