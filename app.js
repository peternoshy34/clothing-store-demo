(function () {
  "use strict";

  var CFG = window.STORE_CONFIG || {};
  var CART_KEY = "store-demo-cart-v1";
  var currency = CFG.currency || "ج.م";

  function money(n) {
    return new Intl.NumberFormat("en-US").format(n) + " " + currency;
  }
  function byId(id) {
    return document.getElementById(id);
  }
  function productById(id) {
    for (var i = 0; i < CFG.products.length; i++) {
      if (CFG.products[i].id === id) return CFG.products[i];
    }
    return null;
  }
  function waLink(text) {
    return "https://wa.me/" + CFG.whatsappNumber + "?text=" + encodeURIComponent(text);
  }

  /* ---------- header + footer ---------- */
  document.title = CFG.factoryName + " — المتجر";
  byId("brandName").textContent = CFG.factoryName;
  byId("brandTag").textContent = CFG.tagline || "";
  byId("footName").textContent = CFG.factoryName;
  var raw = String(CFG.whatsappNumber);
  var pretty = raw.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})$/, "+$1 $2 $3 $4");
  byId("footPhone").textContent = pretty === raw ? "+" + raw : pretty;

  /* ---------- product grid ---------- */
  var grid = byId("productGrid");
  CFG.products.forEach(function (p) {
    var card = document.createElement("article");
    card.className = "card";
    card.innerHTML =
      '<div class="card-media">' +
        '<img src="' + p.image + '" alt="صورة توضيحية لمنتج ' + p.name + '" loading="lazy" width="400" height="500">' +
        (p.note ? '<span class="card-note">' + p.note + "</span>" : "") +
      "</div>" +
      '<div class="card-body">' +
        "<h3>" + p.name + "</h3>" +
        '<div class="sizes">المقاسات: <bdi dir="ltr">' + p.sizes.join(" · ") + "</bdi></div>" +
        '<div class="price">' + money(p.price) + " <small>للقطعة</small></div>" +
        '<button class="btn btn-primary" type="button">اطلب</button>' +
      "</div>";
    card.querySelector("button").addEventListener("click", function () {
      openSheet(p.id);
    });
    grid.appendChild(card);
  });
  byId("productCount").textContent = CFG.products.length + " منتجات";

  /* ---------- panels ---------- */
  var overlay = byId("overlay");
  var sheet = byId("sheet");
  var cartModal = byId("cartModal");

  function showPanel(panel) {
    sheet.classList.toggle("is-open", panel === sheet);
    cartModal.classList.toggle("is-open", panel === cartModal);
    overlay.classList.add("is-open");
    document.body.classList.add("no-scroll");
    panel.scrollTop = 0;
  }
  function closePanels() {
    sheet.classList.remove("is-open");
    cartModal.classList.remove("is-open");
    overlay.classList.remove("is-open");
    document.body.classList.remove("no-scroll");
  }
  overlay.addEventListener("click", closePanels);
  document.querySelectorAll("[data-close]").forEach(function (b) {
    b.addEventListener("click", closePanels);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closePanels();
  });

  /* ---------- single item order ---------- */
  var current = { id: null, size: null, qty: 1 };

  function quickOrderText(p, size, qty) {
    return [
      "طلب جديد من " + CFG.factoryName,
      "",
      "المنتج: " + p.name,
      "المقاس: " + size,
      "الكمية: " + qty,
      "سعر القطعة: " + money(p.price),
      "الإجمالي: " + money(p.price * qty),
      "",
      "الاسم:",
      "رقم الموبايل:",
      "العنوان:"
    ].join("\n");
  }

  function openSheet(id) {
    var p = productById(id);
    if (!p) return;
    current = { id: p.id, size: p.sizes[0], qty: 1 };
    byId("sheetName").textContent = p.name;
    byId("sheetPrice").textContent = money(p.price) + " للقطعة";
    byId("sheetNote").textContent = p.note || "";
    var img = byId("sheetImg");
    img.src = p.image;
    img.alt = "صورة توضيحية لمنتج " + p.name;
    var box = byId("sheetSizes");
    box.innerHTML = "";
    p.sizes.forEach(function (s) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.textContent = s;
      b.dataset.size = s;
      b.addEventListener("click", function () {
        current.size = s;
        refreshSheet();
      });
      box.appendChild(b);
    });
    refreshSheet();
    showPanel(sheet);
  }

  function refreshSheet() {
    var p = productById(current.id);
    if (!p) return;
    byId("sheetSizes").querySelectorAll(".chip").forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.size === current.size ? "true" : "false");
    });
    byId("qtyValue").textContent = current.qty;
    byId("qtyMinus").disabled = current.qty <= 1;
    byId("qtyPlus").disabled = current.qty >= 20;
    byId("sheetTotal").textContent = money(p.price * current.qty);
    byId("sheetWa").href = waLink(quickOrderText(p, current.size, current.qty));
  }

  byId("qtyMinus").addEventListener("click", function () {
    if (current.qty > 1) current.qty -= 1;
    refreshSheet();
  });
  byId("qtyPlus").addEventListener("click", function () {
    if (current.qty < 20) current.qty += 1;
    refreshSheet();
  });

  /* ---------- cart ---------- */
  var cart = loadCart();

  function loadCart() {
    try {
      var v = JSON.parse(localStorage.getItem(CART_KEY));
      return Array.isArray(v) ? v.filter(function (i) { return productById(i.id); }) : [];
    } catch (e) {
      return [];
    }
  }
  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (e) {}
    updateCount();
  }
  function cartCount() {
    return cart.reduce(function (n, i) { return n + i.qty; }, 0);
  }
  function cartTotal() {
    return cart.reduce(function (n, i) {
      var p = productById(i.id);
      return n + p.price * i.qty;
    }, 0);
  }
  function updateCount() {
    var el = byId("cartCount");
    var n = cartCount();
    el.textContent = n;
    el.dataset.empty = n ? "false" : "true";
  }

  byId("addToCart").addEventListener("click", function () {
    var found = null;
    for (var i = 0; i < cart.length; i++) {
      if (cart[i].id === current.id && cart[i].size === current.size) found = cart[i];
    }
    if (found) found.qty = Math.min(20, found.qty + current.qty);
    else cart.push({ id: current.id, size: current.size, qty: current.qty });
    saveCart();
    renderCart();
    showPanel(cartModal);
  });

  function cartInfo() {
    return {
      name: byId("custName").value.trim(),
      phone: byId("custPhone").value.trim(),
      address: byId("custAddress").value.trim()
    };
  }

  function cartOrderText(info) {
    var lines = ["طلب جديد من " + CFG.factoryName, ""];
    cart.forEach(function (item, i) {
      var p = productById(item.id);
      lines.push(
        i + 1 + ") " + p.name + " — مقاس " + item.size + " — " + item.qty + " × " + money(p.price) + " = " + money(p.price * item.qty)
      );
    });
    lines.push("", "الإجمالي: " + money(cartTotal()), "");
    lines.push("الاسم: " + (info.name || ""));
    lines.push("رقم الموبايل: " + (info.phone || ""));
    lines.push("العنوان: " + (info.address || ""));
    return lines.join("\n");
  }

  function refreshCartLink() {
    byId("cartWa").href = cart.length ? waLink(cartOrderText(cartInfo())) : "#";
  }

  function renderCart() {
    var body = byId("cartBody");
    body.innerHTML = "";
    if (!cart.length) {
      var empty = document.createElement("p");
      empty.className = "cart-empty";
      empty.textContent = "السلة فاضية. اختار منتج من المتجر الأول.";
      body.appendChild(empty);
    }
    cart.forEach(function (item, idx) {
      var p = productById(item.id);
      var line = document.createElement("div");
      line.className = "cart-line";
      line.innerHTML =
        '<img src="' + p.image + '" alt="">' +
        '<div class="cart-line-main"><strong>' + p.name + "</strong>" +
        '<span>مقاس <bdi dir="ltr">' + item.size + "</bdi> · " + money(p.price) + "</span></div>";
      var step = document.createElement("div");
      step.className = "stepper";
      var minus = document.createElement("button");
      minus.type = "button";
      minus.textContent = "−";
      minus.setAttribute("aria-label", "تقليل الكمية");
      minus.disabled = item.qty <= 1;
      minus.addEventListener("click", function () {
        item.qty -= 1;
        saveCart();
        renderCart();
      });
      var out = document.createElement("output");
      out.textContent = item.qty;
      var plus = document.createElement("button");
      plus.type = "button";
      plus.textContent = "+";
      plus.setAttribute("aria-label", "زيادة الكمية");
      plus.disabled = item.qty >= 20;
      plus.addEventListener("click", function () {
        item.qty += 1;
        saveCart();
        renderCart();
      });
      step.appendChild(minus);
      step.appendChild(out);
      step.appendChild(plus);
      line.appendChild(step);
      var rm = document.createElement("button");
      rm.type = "button";
      rm.className = "cart-remove";
      rm.textContent = "حذف";
      rm.addEventListener("click", function () {
        cart.splice(idx, 1);
        saveCart();
        renderCart();
      });
      line.appendChild(rm);
      body.appendChild(line);
    });
    byId("cartTotal").textContent = money(cartTotal());
    refreshCartLink();
  }

  ["custName", "custPhone", "custAddress"].forEach(function (id) {
    byId(id).addEventListener("input", refreshCartLink);
  });

  byId("cartWa").addEventListener("click", function (e) {
    var info = cartInfo();
    var hint = byId("cartHint");
    if (!cart.length) {
      e.preventDefault();
      hint.textContent = "السلة فاضية، اختار منتج الأول.";
      return;
    }
    if (!info.name || info.phone.replace(/\D/g, "").length < 9) {
      e.preventDefault();
      hint.textContent = "اكتب الاسم ورقم الموبايل صح قبل الإرسال.";
      byId(info.name ? "custPhone" : "custName").focus();
      return;
    }
    hint.textContent = "";
  });

  byId("cartBtn").addEventListener("click", function () {
    renderCart();
    showPanel(cartModal);
  });

  updateCount();
  renderCart();
})();
