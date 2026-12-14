(function () {
  "use strict";

  var CFG = window.STORE_CONFIG || {};
  var STATUSES = ["تم الاستلام", "قيد التجهيز", "خرج للتوصيل", "تم التسليم"];
  var currency = CFG.currency || "ج.م";

  function byId(id) {
    return document.getElementById(id);
  }
  function money(n) {
    return new Intl.NumberFormat("en-US").format(n) + " " + currency;
  }

  document.title = "متابعة الطلب — " + CFG.factoryName;
  byId("brandName").textContent = CFG.factoryName;
  byId("brandTag").textContent = CFG.tagline || "";
  byId("footName").textContent = CFG.factoryName;
  var raw = String(CFG.whatsappNumber);
  var pretty = raw.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})$/, "+$1 $2 $3 $4");
  byId("footPhone").textContent = pretty === raw ? "+" + raw : pretty;

  var ordersPromise = fetch("orders.json", { cache: "no-store" })
    .then(function (r) { return r.json(); })
    .catch(function () { return null; });

  var form = byId("trackForm");
  var input = byId("orderInput");
  var result = byId("result");

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function stepIndex(status) {
    var i = STATUSES.indexOf(status);
    return i < 0 ? 0 : i;
  }

  function render(order, code) {
    var idx = stepIndex(order.status);
    var timeline = STATUSES.map(function (s, i) {
      var cls = i < idx ? "done" : i === idx ? "current" : "";
      return '<li class="' + cls + '"><span class="dot"></span><div class="step-text">' + s + "</div></li>";
    }).join("");

    var items = (order.items || []).map(function (it) {
      return "<li><div>" + esc(it.name) +
        ' <span>مقاس <bdi dir="ltr">' + esc(it.size) + "</bdi> · الكمية " + it.qty + "</span></div>" +
        "<div>" + money(it.price * it.qty) + "</div></li>";
    }).join("");

    result.innerHTML =
      '<div class="result-card">' +
        '<div class="result-head">' +
          '<div><span class="label">رقم الطلب</span><strong>' + esc(code) + "</strong></div>" +
          '<span class="badge">' + esc(order.status) + "</span>" +
        "</div>" +
        '<ol class="timeline">' + timeline + "</ol>" +
        '<div class="result-items"><h3>المنتجات</h3><ul>' + items + "</ul></div>" +
        '<div class="result-meta">تاريخ الطلب: ' + esc(order.date || "—") + "</div>" +
      "</div>";
  }

  function notFound(code) {
    result.innerHTML =
      '<div class="result-card not-found">' +
        "<strong>مفيش طلب بالرقم ده.</strong>" +
        "<p>راجع الرقم اللي وصلك على واتساب، أو جرّب واحد من أرقام التجربة اللي فوق.</p>" +
        (code ? '<p class="result-meta">الرقم اللي كتبته: ' + esc(code) + "</p>" : "") +
      "</div>";
  }

  function loading() {
    result.innerHTML = '<div class="result-card"><p class="muted">بندور على الطلب…</p></div>';
  }

  async function lookup(code) {
    loading();
    var data = await ordersPromise;
    if (!data || !data.orders) {
      result.innerHTML =
        '<div class="result-card not-found"><strong>تعذر تحميل بيانات الطلبات.</strong>' +
        "<p>جرّب تحديث الصفحة تاني.</p></div>";
      return;
    }
    var order = data.orders[code];
    if (!order) notFound(code);
    else render(order, code);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var code = input.value.trim().toUpperCase().replace(/\s+/g, "");
    if (!code) {
      result.innerHTML = '<div class="result-card not-found"><strong>اكتب رقم الطلب الأول.</strong></div>';
      input.focus();
      return;
    }
    lookup(code);
  });

  var preset = new URLSearchParams(location.search).get("order");
  if (preset) {
    input.value = preset;
    lookup(preset.trim().toUpperCase().replace(/\s+/g, ""));
  }

  document.querySelectorAll("[data-demo]").forEach(function (b) {
    b.addEventListener("click", function () {
      input.value = b.dataset.demo;
      lookup(b.dataset.demo);
      result.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  });
})();
