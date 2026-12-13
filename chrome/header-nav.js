/* header-nav.js —— 顶栏两个箭头：浏览器后退/前进，并在不可用时置灰 */
(function () {
  var back = null;
  var fwd = null;
  var installed = false;
  var useNative = false;
  var KEY = "__cheese_nav_index";
  var MAX = "__cheese_nav_max";
  var index = 0;
  var max = 0;

  function paint(el, off) {
    if (!el) return;
    el.classList.toggle("is-off", !!off);
    el.setAttribute("aria-disabled", off ? "true" : "false");
    el.setAttribute("tabindex", off ? "-1" : "0");
  }

  function update() {
    if (!back || !fwd) return;
    var canBack, canFwd;
    if (useNative) {
      canBack = !!window.navigation.canGoBack;
      canFwd = !!window.navigation.canGoForward;
    } else {
      canBack = index > 0;
      canFwd = index < max;
    }
    paint(back, !canBack);
    paint(fwd, !canFwd);
  }

  function readFallbackState() {
    var s = history.state;
    if (s && typeof s[KEY] === "number") {
      index = s[KEY];
      max = typeof s[MAX] === "number" ? s[MAX] : index;
      return;
    }
    index = 0;
    max = 0;
    var next = Object.assign({}, s || {});
    next[KEY] = 0;
    next[MAX] = 0;
    history.replaceState(next, "", location.href);
  }

  function installFallback() {
    var rawPush = history.pushState;
    var rawReplace = history.replaceState;

    history.pushState = function (state, title, url) {
      index += 1;
      max = index;
      var next = Object.assign({}, state || {});
      next[KEY] = index;
      next[MAX] = max;
      rawPush.call(history, next, title, url);
      update();
    };

    history.replaceState = function (state, title, url) {
      var next = Object.assign({}, state || {});
      next[KEY] = index;
      next[MAX] = max;
      rawReplace.call(history, next, title, url);
    };

    window.addEventListener("popstate", function (event) {
      var s = event.state;
      if (s && typeof s[KEY] === "number") {
        index = s[KEY];
        max = Math.max(max, typeof s[MAX] === "number" ? s[MAX] : index);
      } else {
        index = 0;
        max = 0;
        var base = Object.assign({}, s || {});
        base[KEY] = 0;
        base[MAX] = 0;
        history.replaceState(base, "", location.href);
      }
      update();
    });
  }

  function install() {
    if (installed) return;
    installed = true;
    useNative = !!(
      window.navigation &&
      typeof window.navigation.canGoBack === "boolean" &&
      typeof window.navigation.canGoForward === "boolean"
    );
    if (useNative) {
      window.navigation.addEventListener("currententrychange", update);
      window.addEventListener("popstate", update);
      return;
    }
    readFallbackState();
    installFallback();
  }

  function bind(el, dir) {
    if (!el || el.dataset.headerNavBound === "1") return;
    el.dataset.headerNavBound = "1";
    el.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (el.classList.contains("is-off")) return;
      if (dir === "back") history.back();
      else history.forward();
    });
    el.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      e.stopPropagation();
      if (el.classList.contains("is-off")) return;
      if (dir === "back") history.back();
      else history.forward();
    });
  }

  function init() {
    back = document.querySelector("body > .header .nav-back");
    fwd = document.querySelector("body > .header .nav-fwd");
    if (!back || !fwd) return;
    install();
    bind(back, "back");
    bind(fwd, "fwd");
    update();
  }

  init();
  document.addEventListener("nav", init);
  document.addEventListener("nav", function () {
    setTimeout(function () {
      var center = document.querySelector("#quartz-body > .center");
      if (center) center.scrollTop = 0;
    }, 0);
  });
  window.addEventListener("popstate", update);
})();
