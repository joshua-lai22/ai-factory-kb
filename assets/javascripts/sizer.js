(function () {
  var notes = {
    1: "單一節點內的 8 顆 GPU 走 NVLink，不需要 E-W 交換器。以下數量是加第二台、要建 E-W 時這一台會用到的料。",
    2: "半個 SU。只跑推論可以先不建 E-W；要跨節點訓練或微調時，兩台 SN5610 各只用掉 8 個 cage。",
    4: "一個完整的 SU。兩台 SN5610 各用掉四分之一的 cage，之後加台只要補收發器與光纖。",
    8: "2 SU。兩台 SN5610 各用掉一半的 cage，還有空間再加 2 SU。",
    12: "3 SU。每台 SN5610 剩 16 個 cage，剛好再放 1 SU。",
    16: "4 SU。兩台 SN5610 的 cage 全部用完，這是兩台做法的上限。再擴充要改成標準的四台設計並重新佈線。"
  };
  var su = { 1: "未滿 1 SU", 2: "半個 SU", 4: "1 SU", 8: "2 SU", 12: "3 SU", 16: "4 SU" };
  function set(id, v) { var el = document.getElementById(id); if (el) el.textContent = v; }
  function render(n) {
    set("o-su", su[n]); set("o-gpu", n * 8); set("o-cage", n * 4);
    set("o-links", n * 16); set("o-bqmj", n * 8); set("o-cb2u", n * 8); set("o-fiber", n * 16);
    set("o-ns", n * 2); set("o-oob", n * 2); set("o-note", notes[n]);
    var bar = document.getElementById("o-bar"); if (bar) bar.style.width = (n * 4 / 64 * 100) + "%";
  }
  function init() {
    var radios = document.querySelectorAll('input[name="nodes"]');
    if (!radios.length) return;
    radios.forEach(function (r) { r.addEventListener("change", function () { render(+r.value); }); });
    var cur = document.querySelector('input[name="nodes"]:checked');
    render(cur ? +cur.value : 4);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
