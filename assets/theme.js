var SITE_THEME = "spec"; /* The spec sheet. Change this one word to switch every page: spec, spec-light, spec-dark, spec-magenta, spec-green or spec-ink. See THEMES.md. */

/* Sets the theme before the page draws. A ?theme=warm link previews another preset without changing the file. */
(function () {
  var t = SITE_THEME;
  try {  } catch (e) {}
  try {
    var q = new URLSearchParams(location.search).get("theme");
    if (q && /^[a-z0-9-]+$/.test(q)) t = q;
  } catch (e) {}
  document.documentElement.setAttribute("data-theme", t);
})();

document.addEventListener("DOMContentLoaded", function () {
  /* Keep the preview theme on links between pages. */
  var q = null;
  try { q = new URLSearchParams(location.search).get("theme"); } catch (e) {}
  if (q && /^[a-z0-9-]+$/.test(q)) {
    document.querySelectorAll("a[href]").forEach(function (a) {
      var h = a.getAttribute("href");
      if (!h || /^(https?:|mailto:|#)/.test(h)) return;
      var parts = h.split("#");
      parts[0] += (parts[0].indexOf("?") < 0 ? "?" : "&") + "theme=" + q;
      a.setAttribute("href", parts.join("#"));
    });
  }

  /* Theme switcher in the top bar. The choice is remembered in this browser only. */
  var sel = document.getElementById("theme-pick");
  if (sel) {
    sel.value = document.documentElement.getAttribute("data-theme") || "spec";
    sel.addEventListener("change", function () {
      document.documentElement.setAttribute("data-theme", sel.value);
      try { localStorage.setItem("mei-theme", sel.value); } catch (e) {}
    });
  }
});
