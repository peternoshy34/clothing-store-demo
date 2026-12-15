(function () {
  "use strict";

  var CFG = window.STORE_CONFIG || {};
  var CART_KEY = "store-cart-v2";
  var currency = CFG.currency || "ج.م";
  /* وضع النسخة التجريبية: مفيش أي إرسال للمصنع ولا فتح واتساب */
  var DEMO = CFG.demoMode !== false;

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
  if (!DEMO) {
    var demoBar = byId("demoNote");
    if (demoBar) demoBar.hidden = true;
  }

  byId("brandName").textContent = CFG.factoryName;
  byId("brandTag").textContent = CFG.tagline || "";
  byId("footName").textContent = CFG.factoryName;
  var raw = String(CFG.whatsappNumber || "");
  var pretty = raw.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})$/, "+$1 $2 $3 $4");
  byId("footPhone").textContent = pretty === raw ? (raw ? "+" + raw : "") : pretty;

  /* ---------- grid (index) ---------- */
  function setActiveTab(cat) {
    document.querySelectorAll(".tab[data-cat]").forEach(function (t) {
      t.classList.toggle("is-active", t.dataset.cat === cat);
    });
  }

  if (byId("productGrid")) {
    document.title = CFG.factoryName + " — المتجر";
    var cat = new URLSearchParams(location.search).get("cat") || "all";
    var known = (CFG.categories || []).some(function (c) { return c.id === cat; });
    if (!known) cat = "all";
    setActiveTab(cat);
    var shown = CFG.products.filter(function (p) { return cat === "all" || p.cat === cat; });
    var grid = byId("productGrid");
    shown.forEach(function (p) {
      var el = document.createElement("a");
      el.className = "product";
      el.href = "product.html?p=" + encodeURIComponent(p.id);
      el.innerHTML =
        '<div class="product-media"><img src="' + p.image + '" alt="صورة توضيحية لمنتج ' + p.name + '" loading="lazy" width="400" height="500"></div>' +
        '<div class="product-body">' +
          "<h3>" + p.name + "</h3>" +
          '<p class="product-meta">المقاسات <bdi dir="ltr">' + p.sizes.join(" · ") + "</bdi></p>" +
          '<p class="product-price">' + money(p.price) + "</p>" +
          '<span class="btn btn-outline">اطلب</span>' +
        "</div>";
      grid.appendChild(el);
    });
    byId("productCount").textContent = shown.length + " قطع";
  }

  /* ---------- cart ---------- */
  var cart = loadCart();
  var checkout = [];
  var current = { id: null, size: null, qty: 1 };

  function loadCart() {
    try {
      var v = JSON.parse(localStorage.getItem(CART_KEY));
      return Array.isArray(v) ? v.filter(function (i) { return productById(i.id); }) : [];
    } catch (e) {
      return [];
    }
  }
  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {}
    byId("cartCount").textContent = cart.reduce(function (n, i) { return n + i.qty; }, 0);
  }
  function totalOf(items) {
    return items.reduce(function (n, i) {
      var p = productById(i.id);
      return n + (p ? p.price * i.qty : 0);
    }, 0);
  }
  function linesOf(items) {
    return items.map(function (i) {
      var p = productById(i.id);
      return { id: p.id, name: p.name, size: i.size, qty: i.qty, price: p.price };
    });
  }

  /* ---------- product page ---------- */
  var page = byId("productPage");
  if (page) {
    var pid = new URLSearchParams(location.search).get("p");
    var prod = productById(pid);
    if (!prod) {
      byId("ppMissing").hidden = false;
      byId("ppBody").hidden = true;
    } else {
      current = { id: prod.id, size: prod.sizes[0], qty: 1 };
      document.title = prod.name + " — " + CFG.factoryName;
      var img = byId("ppImg");
      img.src = prod.image;
      img.alt = "صورة توضيحية لمنتج " + prod.name;
      setActiveTab(prod.cat || "all");
      byId("ppName").textContent = prod.name;
      byId("ppDesc").textContent = prod.desc || "";
      byId("ppPrice").textContent = money(prod.price) + " للقطعة";
      var box = byId("ppSizes");
      box.innerHTML = "";
      prod.sizes.forEach(function (s) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "chip";
        b.textContent = s;
        b.dataset.size = s;
        b.addEventListener("click", function () {
          current.size = s;
          refreshProduct();
        });
        box.appendChild(b);
      });
      refreshProduct();
    }
  }

  function refreshProduct() {
    var p = productById(current.id);
    if (!p) return;
    byId("ppSizes").querySelectorAll(".chip").forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.size === current.size ? "true" : "false");
    });
    byId("qtyValue").textContent = current.qty;
    byId("qtyMinus").disabled = current.qty <= 1;
    byId("qtyPlus").disabled = current.qty >= 20;
    byId("ppTotal").textContent = money(p.price * current.qty);
  }
  if (byId("qtyMinus")) {
    byId("qtyMinus").addEventListener("click", function () {
      if (current.qty > 1) current.qty -= 1;
      refreshProduct();
    });
    byId("qtyPlus").addEventListener("click", function () {
      if (current.qty < 20) current.qty += 1;
      refreshProduct();
    });
  }

  /* ---------- panel ---------- */
  var overlay = byId("overlay");
  var panel = byId("panel");
  var views = { cart: byId("viewCart"), form: byId("viewForm"), done: byId("viewDone") };

  function showView(name) {
    Object.keys(views).forEach(function (k) {
      views[k].hidden = k !== name;
    });
    byId("panelTitle").textContent = name === "cart" ? "السلة" : name === "form" ? "بيانات التوصيل" : "تأكيد الطلب";
    panel.classList.add("is-open");
    overlay.classList.add("is-open");
    document.body.classList.add("locked");
    panel.scrollTop = 0;
  }
  function closePanel() {
    panel.classList.remove("is-open");
    overlay.classList.remove("is-open");
    document.body.classList.remove("locked");
  }
  overlay.addEventListener("click", closePanel);
  document.querySelectorAll("[data-close]").forEach(function (b) {
    b.addEventListener("click", closePanel);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closePanel();
  });

  /* ---------- order message ---------- */
  function orderMessage(order) {
    var lines = [];
    lines.push("طلب جديد — " + CFG.factoryName);
    lines.push("رقم الطلب: " + order.orderNumber);
    var d = new Date(order.createdAt);
    if (!isNaN(d)) {
      try {
        lines.push("التاريخ: " + new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long", year: "numeric" }).format(d));
      } catch (e) {}
    }
    lines.push("");
    lines.push("المنتجات:");
    order.items.forEach(function (it, i) {
      lines.push((i + 1) + ") " + it.name);
      lines.push("   المقاس: " + it.size + " · الكمية: " + it.qty + " · السعر: " + money(it.price) + " · الإجمالي: " + money(it.price * it.qty));
    });
    lines.push("");
    lines.push("الإجمالي: " + money(order.total));
    lines.push("");
    lines.push("بيانات العميل:");
    lines.push("الاسم: " + order.customer.name);
    lines.push("الموبايل: " + order.customer.phone);
    lines.push("العنوان: " + order.customer.address);
    if (order.note) {
      lines.push("");
      lines.push("ملاحظات: " + order.note);
    }
    return lines.join("\n");
  }

  /* ---------- cart UI ---------- */
  function renderCart() {
    var list = byId("cartList");
    list.innerHTML = "";
    if (!cart.length) {
      var empty = document.createElement("p");
      empty.className = "cart-empty";
      empty.textContent = "السلة فاضية. اختار منتج من المتجر الأول.";
      list.appendChild(empty);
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
      list.appendChild(line);
    });
    byId("cartTotal").textContent = money(totalOf(cart));
  }

  function addCurrentToCart() {
    if (!current.id) return;
    var found = null;
    cart.forEach(function (i) {
      if (i.id === current.id && i.size === current.size) found = i;
    });
    if (found) found.qty = Math.min(20, found.qty + current.qty);
    else cart.push({ id: current.id, size: current.size, qty: current.qty });
    saveCart();
    renderCart();
    showView("cart");
  }

  byId("addToCart").addEventListener("click", addCurrentToCart);
  byId("orderNow").addEventListener("click", function () {
    if (!current.id) return;
    checkout = [{ id: current.id, size: current.size, qty: current.qty }];
    startCheckout();
  });

  /* ---------- checkout ---------- */
  function startCheckout() {
    if (!checkout.length) return;
    byId("formTotal").textContent = money(totalOf(checkout));
    byId("formError").textContent = "";
    showView("form");
    setTimeout(function () { byId("custName").focus(); }, 260);
  }

  byId("toForm").addEventListener("click", function () {
    if (!cart.length) return;
    checkout = cart.map(function (i) { return { id: i.id, size: i.size, qty: i.qty }; });
    startCheckout();
  });

  byId("backToCart").addEventListener("click", function () {
    renderCart();
    showView("cart");
  });

  byId("orderForm").addEventListener("submit", async function (e) {
    e.preventDefault();
    var name = byId("custName").value.trim();
    var phone = byId("custPhone").value.trim();
    var address = byId("custAddress").value.trim();
    var note = byId("custNote").value.trim();
    var err = byId("formError");

    if (name.length < 3) {
      err.textContent = "اكتب الاسم بالكامل.";
      byId("custName").focus();
      return;
    }
    if (phone.replace(/\D/g, "").length < 9) {
      err.textContent = "اكتب رقم موبايل صحيح.";
      byId("custPhone").focus();
      return;
    }
    if (address.length < 8) {
      err.textContent = "اكتب العنوان بالتفصيل.";
      byId("custAddress").focus();
      return;
    }
    err.textContent = "";

    var btn = byId("submitOrder");
    btn.disabled = true;
    btn.textContent = "بيتم تأكيد الطلب…";

    /* نفتح تاب واتساب من نفس ضغطة الزرار، قبل أي انتظار، عشان المتصفح ميمنعوش.
       في الوضع التجريبي مفيش أي فتح خالص. */
    var waTab = null;
    if (!DEMO) {
      try {
        waTab = window.open("", "_blank");
      } catch (e1) {
        waTab = null;
      }
    }

    var order;
    try {
      order = await window.OrdersStore.create({
        customer: { name: name, phone: phone, address: address },
        note: note,
        items: linesOf(checkout),
        total: totalOf(checkout)
      });
    } catch (e2) {
      if (waTab && !waTab.closed) waTab.close();
      err.textContent = "حصلت مشكلة في تسجيل الطلب، جرّب تاني.";
      btn.disabled = false;
      btn.textContent = "تأكيد الطلب";
      return;
    }

    var waBtn = byId("doneWa");
    if (DEMO) {
      /* وضع تجريبي: مفيش واتساب ولا إشعار، والرسالة بتقول إنه مرجع محلي */
      if (waBtn) {
        waBtn.hidden = true;
        waBtn.removeAttribute("href");
      }
      byId("doneWaHint").hidden = true;
      byId("doneLabel").textContent = "طلب تجريبي — رقم مرجعي";
      byId("doneNote").textContent = "الرقم ده مرجع على الجهاز ده بس. الطلب مش بيتبعت للمصنع، ومفيش تأكيد توصيل في النسخة التجريبية.";
    } else {
      window.notifyOwner(order);
      var link = waLink(orderMessage(order));
      if (waBtn) {
        waBtn.hidden = false;
        waBtn.href = link;
      }
      if (waTab && !waTab.closed) {
        try {
          waTab.location.href = link;
        } catch (e3) {}
        byId("doneWaHint").hidden = true;
      } else {
        byId("doneWaHint").hidden = false;
      }
    }

    byId("doneNumber").textContent = order.orderNumber;
    byId("doneTotal").textContent = money(order.total);
    byId("doneTrack").href = "track.html?order=" + order.orderNumber;
    var list = byId("doneItems");
    list.innerHTML = "";
    order.items.forEach(function (it) {
      var li = document.createElement("li");
      li.innerHTML = "<div>" + it.name + ' <span>مقاس <bdi dir="ltr">' + it.size + "</bdi> · " + it.qty + "</span></div>" +
        "<div>" + money(it.price * it.qty) + "</div>";
      list.appendChild(li);
    });

    if (cart.length && checkout.length === cart.length) {
      cart = [];
      saveCart();
      renderCart();
    }
    checkout = [];
    btn.disabled = false;
    btn.textContent = "تأكيد الطلب";
    showView("done");
  });

  byId("cartBtn").addEventListener("click", function () {
    renderCart();
    showView("cart");
  });

  saveCart();
  renderCart();
})();
