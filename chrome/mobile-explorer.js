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

  function syncExplorerOpenFlag() {
    var explorer = document.querySelector(".explorer");
    var open = !!explorer && !explorer.classList.contains("collapsed");
    document.body.classList.toggle("chrome-explorer-open", open);
  }

  function moveButton() {
    if (window.innerWidth > 800) return;
    var right = document.querySelector("body > .header .header__right");
    var theme = right && right.querySelector(".theme-toggle");
    var nativeButton = document.querySelector(".explorer .explorer-toggle.mobile-explorer");
    if (!right || !theme || !nativeButton) return;
    if (right.querySelector(".header-explorer")) return;

    var button = nativeButton.cloneNode(true);
    button.removeAttribute("id");
    button.classList.remove("hide-until-loaded");
    button.classList.add("header-explorer");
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
    theme.insertAdjacentElement("afterend", button);
  }

  function moveReaderButton() {
    if (window.innerWidth > 800) return;
    var right = document.querySelector("body > .header .header__right");
    var theme = right && right.querySelector(".theme-toggle");
    var nativeReader = document.querySelector(".sidebar.left .readermode");
    if (!right || !theme || !nativeReader || right.querySelector(".header-readermode")) return;

    var button = nativeReader.cloneNode(true);
    button.removeAttribute("id");
    button.classList.remove("readermode");
    button.classList.add("header-readermode");
    button.setAttribute("aria-label", "阅读模式");
    button.setAttribute("title", "阅读模式");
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
    right.appendChild(button);
  }

  function start() {
    moveButton();
    moveReaderButton();
    collapse();
    syncExplorerOpenFlag();
    setTimeout(function () {
      moveButton();
      moveReaderButton();
      collapse();
      syncExplorerOpenFlag();
    }, 80);
    setTimeout(function () {
      moveButton();
      moveReaderButton();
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
