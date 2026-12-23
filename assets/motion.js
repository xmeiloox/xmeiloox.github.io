/* Motion layer: scroll reveals, drawn lines, counters, flow diagrams, reading progress.
   Everything is skipped for visitors who ask for reduced motion. */
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("js");

  function ready(fn) { if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn); }

  ready(function () {
    /* Label table cells from their header so tables can stack on phones. */
    document.querySelectorAll("table.idx").forEach(function (t) {
      var h = t.querySelector("thead tr") || t.rows[0]; if (!h) return;
      t.querySelectorAll("tbody tr").forEach(function (r) {
        Array.prototype.forEach.call(r.cells, function (c, i) { if (h.cells[i] && !c.hasAttribute("data-l")) c.setAttribute("data-l", h.cells[i].textContent); });
      });
    });
    /* Mark the things that reveal on scroll. */
    var auto = "[data-reveal], .sh, .proof, .cards>.card, .cases>a, .grid>div, .slots>*, .roles6>a, .quotes>blockquote, .creds>div, table.idx, .fig, .flowbox, .rows, .exp>div, .tools6>*, .rv-auto";
    document.querySelectorAll(auto).forEach(function (el, i) {
      if (el.closest(".hero6")) return;
      el.classList.add("rv");
      var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      if (sib % 4) el.classList.add("d" + (sib % 4));
    });

    /* Builder hook: [data-draw] on svg shapes means draw that shape. */
    document.querySelectorAll("[data-draw]").forEach(function (el) {
      if (el.tagName.toLowerCase() === "svg") { el.classList.add("draw"); el.querySelectorAll("path,line,polyline,rect,circle").forEach(function (p) { p.classList.add("ln"); }); }
      else { el.classList.add("ln"); var s = el.closest("svg"); if (s) s.classList.add("draw"); }
    });
    /* Measure every drawn line so it can stroke itself in. */
    document.querySelectorAll("svg.draw .ln").forEach(function (p) {
      var len = 1200;
      try { len = Math.ceil(p.getTotalLength()) + 2; } catch (e) {}
      p.style.setProperty("--len", len);
    });

    var flows = document.querySelectorAll(".flow");
    var counters = document.querySelectorAll("[data-count], .proof b");

    if (reduce || !("IntersectionObserver" in window)) {
      document.querySelectorAll(".rv, svg.draw").forEach(function (el) { el.classList.add("seen", "is-on"); });
      document.querySelectorAll("[data-flow] [data-step]").forEach(function (s) { s.classList.add("lit"); });
      flows.forEach(function (f) { f.querySelectorAll(".st").forEach(function (s) { s.classList.add("done"); }); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        el.classList.add("seen", "is-on");
        if (el.matches(".proof b, [data-count]")) count(el);
        io.unobserve(el);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.01 });
    document.querySelectorAll(".rv, svg.draw").forEach(function (el) { io.observe(el); });
    counters.forEach(function (el) { prepCount(el); io.observe(el); });

    /* Flow diagrams run while on screen. */
    var fio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var f = e.target;
        if (e.isIntersecting && !f._run) { f._run = true; runFlow(f); }
        if (!e.isIntersecting) f._run = false;
      });
    }, { threshold: 0.35 });
    flows.forEach(function (f) { f.style.setProperty("--n", f.querySelectorAll(".st").length); fio.observe(f); });
    document.querySelectorAll("[data-flow]").forEach(function (f) { fio.observe(f); });

    /* Reading progress rule. */
    var bar = document.createElement("div");
    bar.className = "progress"; bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);
    var tick = false;
    window.addEventListener("scroll", function () {
      if (tick) return; tick = true;
      requestAnimationFrame(function () {
        var h = document.documentElement.scrollHeight - innerHeight;
        bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, scrollY / h) : 0) + ")";
        tick = false;
      });
    }, { passive: true });
  });

  /* Counters: every number inside the element counts up from zero, keeping its symbols. */
  function prepCount(el) {
    if (el._parts) return;
    var txt = el.textContent;
    el.setAttribute("aria-label", txt);
    el._final = txt;
    el._parts = txt.split(/(\d[\d,]*\.?\d*)/);
  }
  function count(el) {
    prepCount(el);
    var parts = el._parts, t0 = null, dur = 1300;
    function fmt(s, k) {
      var dec = (s.split(".")[1] || "").length, n = parseFloat(s.replace(/,/g, "")) * k;
      var out = n.toFixed(dec);
      if (/,/.test(s)) out = Number(out).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
      return out;
    }
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur), k = 1 - Math.pow(1 - p, 3);
      el.textContent = parts.map(function (s, i) { return i % 2 ? fmt(s, k) : s; }).join("");
      if (p < 1) requestAnimationFrame(step); else el.textContent = el._final;
    }
    requestAnimationFrame(step);
  }

  /* Flow: light each step in order; a step marked human holds longer, waiting for approval. */
  function runFlow(f) {
    if (f.hasAttribute("data-flow")) return runDataFlow(f);
    var st = f.querySelectorAll(".st"), i = 0;
    function reset() { st.forEach(function (s) { s.classList.remove("on", "done"); }); }
    function next() {
      if (!f._run) { reset(); st.forEach(function (s) { s.classList.add("done"); }); return; }
      if (i > 0) { st[i - 1].classList.remove("on"); st[i - 1].classList.add("done"); }
      if (i >= st.length) { setTimeout(function () { if (!f._run) return; reset(); i = 0; next(); }, 2600); return; }
      st[i].classList.add("on");
      var hold = st[i].classList.contains("human") ? 2600 : 900;
      i++;
      setTimeout(next, hold);
    }
    reset(); next();
  }

  /* Builder flows: <ol data-flow><li data-step> ... <li data-step="approve">; .lit in turn, .hold at the approval step. */
  function runDataFlow(f) {
    var st = f.querySelectorAll("[data-step]"), i = 0;
    function reset() { st.forEach(function (s) { s.classList.remove("lit", "hold"); }); }
    function next() {
      if (!f._run) { st.forEach(function (s) { s.classList.add("lit"); s.classList.remove("hold"); }); return; }
      if (i > 0) st[i - 1].classList.remove("hold");
      if (i >= st.length) { setTimeout(function () { if (!f._run) return; reset(); i = 0; next(); }, 2400); return; }
      var s = st[i], ap = s.getAttribute("data-step") === "approve";
      s.classList.add("lit"); if (ap) s.classList.add("hold");
      i++; setTimeout(next, ap ? 2400 : 700);
    }
    reset(); next();
  }
})();
