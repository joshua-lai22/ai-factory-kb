(function () {
  function scheme() {
    return document.body.getAttribute("data-md-color-scheme") === "slate" ? "dark" : "light";
  }
  function setup(frame) {
    function doc() { try { return frame.contentDocument; } catch (e) { return null; } }
    function fit() {
      var d = doc(); if (!d || !d.body) return;
      var h = Math.ceil(d.body.getBoundingClientRect().height);
      var cs = d.defaultView.getComputedStyle(d.documentElement);
      h += (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
      if (h > 200) frame.style.height = (h + 4) + "px";
    }
    function theme() { var d = doc(); if (d) d.documentElement.setAttribute("data-theme", scheme()); }
    function ready() {
      var d = doc(); if (!d || !d.body) return;
      if (!d.getElementById("kb-embed-style")) {
        var st = d.createElement("style"); st.id = "kb-embed-style";
        st.textContent = ".viz-root{min-height:0!important}html,body{overflow:hidden}";
        d.head.appendChild(st);
      }
      var init = frame.getAttribute("data-init");
      if (init && !frame.kbInited) {
        frame.kbInited = true;
        try {
          var o = JSON.parse(init), W = d.defaultView;
          Object.keys(o).forEach(function (id) {
            var el = d.getElementById(id); if (!el) return;
            el.value = o[id];
            el.dispatchEvent(new W.Event("input", { bubbles: true }));
            el.dispatchEvent(new W.Event("change", { bubbles: true }));
          });
        } catch (e) {}
      }
      theme(); fit();
      try { new ResizeObserver(fit).observe(d.body); } catch (e) {}
      var modal = d.getElementById("modalBg");
      if (modal) {
        new MutationObserver(function () {
          if (modal.classList.contains("show")) {
            var top = Math.max(0, -frame.getBoundingClientRect().top) + 24;
            modal.style.paddingTop = top + "px";
          }
        }).observe(modal, { attributes: true, attributeFilter: ["class"] });
      }
    }
    frame.addEventListener("load", ready);
    if (doc() && doc().readyState === "complete") ready();
    new MutationObserver(theme).observe(document.body, { attributes: true, attributeFilter: ["data-md-color-scheme"] });
    window.addEventListener("resize", fit);
  }
  function init() { document.querySelectorAll("iframe.kb-embed").forEach(setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
