(function () {
  "use strict";

  var CFG = window.STORE_CONFIG || {};
  var STATUSES = ["تم الاستلام", "قيد التجهيز", "خرج للتوصيل", "تم التسليم"];
  var currency = CFG.currency || "ج.م";

  if (CFG.demoNotice === false) {
    var noteEl = byId("demoNote");
    if (noteEl) noteEl.hidden = true;
  }

  function byId(id) {
    return document.getElementById(id);
  }
  function money(n) {
    return new Intl.NumberFormat("en-US").format(n) + " " + currency;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function fmtDate(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d)) return esc(iso);
    try {
      return new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long", year: "numeric" }).format(d);
    } catch (e) {
      return d.toISOString().slice(0, 10);
    }
  }

  document.title = "متابعة الطلب — " + CFG.factoryName;
  byId("brandName").textContent = CFG.factoryName;
  byId("brandTag").textContent = CFG.tagline || "";
  byId("footName").textContent = CFG.factoryName;
  var raw = String(CFG.whatsappNumber || "");
  var pretty = raw.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})$/, "+$1 $2 $3 $4");
  byId("footPhone").textContent = pretty === raw ? (raw ? "+" + raw : "") : pretty;

  var form = byId("trackForm");
  var input = byId("orderInput");
  var result = byId("result");

  function render(order, code) {
    var idx = STATUSES.indexOf(order.status);
    if (idx < 0) idx = 0;
    var timeline = STATUSES.map(function (s, i) {
      var cls = i < idx ? "done" : i === idx ? "current" : "";
      return '<li class="' + cls + '"><span class="dot"></span><div class="step-text">' + s + "</div></li>";
    }).join("");

    var items = (order.items || []).map(function (it) {
      return "<li><div>" + esc(it.name) +
        ' <span>مقاس <bdi dir="ltr">' + esc(it.size) + "</bdi> · " + it.qty + "</span></div>" +
        "<div>" + money(it.price * it.qty) + "</div></li>";
    }).join("");

    result.innerHTML =
      '<div class="result-card">' +
        '<div class="result-head">' +
          '<div><span class="k">رقم الطلب</span><strong>' + esc(code) + "</strong></div>" +
          '<span class="status-tag">' + esc(order.status) + "</span>" +
        "</div>" +
        (order.sample ? '<span class="sample-tag">طلب تجريبي للعرض</span>' : "") +
        '<ol class="timeline">' + timeline + "</ol>" +
        '<div class="result-items"><h3>المنتجات</h3><ul>' + items + "</ul></div>" +
        '<div class="result-meta">تاريخ الطلب: ' + fmtDate(order.createdAt || order.date) + "</div>" +
      "</div>";
  }

  function notFound(code) {
    result.innerHTML =
      '<div class="result-card">' +
        "<strong>مفيش طلب بالرقم ده.</strong>" +
        '<p class="result-meta">راجع الرقم اللي ظهرلك بعد تأكيد الطلب، أو جرّب واحد من الأرقام التجريبية فوق.' +
        (code ? " — الرقم اللي كتبته: " + esc(code) : "") + "</p>" +
      "</div>";
  }

  function loading() {
    result.innerHTML = '<div class="result-card"><p class="result-meta">بندور على الطلب…</p></div>';
  }

  async function lookup(code) {
    loading();
    var order = await window.OrdersStore.get(code);
    if (!order) notFound(code);
    else render(order, code);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var code = input.value.trim().replace(/\s+/g, "");
    if (!code) {
      result.innerHTML = '<div class="result-card"><strong>اكتب رقم الطلب الأول.</strong></div>';
      input.focus();
      return;
    }
    lookup(code);
  });

  document.querySelectorAll("[data-demo]").forEach(function (b) {
    b.addEventListener("click", function () {
      input.value = b.dataset.demo;
      lookup(b.dataset.demo);
      result.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  });

  var preset = new URLSearchParams(location.search).get("order");
  if (preset) {
    input.value = preset;
    lookup(preset.trim().replace(/\s+/g, ""));
  }
})();
