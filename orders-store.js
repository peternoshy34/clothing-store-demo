/* =========================================================
   طبقة البيانات — كل الطلبات بتعدي من هنا
   دلوقتي بتتخزن على جهاز العميل (localStorage) عشان التجربة تشتغل كاملة.
   ========================================================= */
(function () {
  "use strict";

  var CFG = window.STORE_CONFIG || {};
  var ORDERS_KEY = "store-orders-v1";
  var SEQ_KEY = "store-order-seq-v1";
  var FIRST_NUMBER = 20000;

  function readAll() {
    try {
      return JSON.parse(localStorage.getItem(ORDERS_KEY)) || {};
    } catch (e) {
      return {};
    }
  }
  function writeAll(all) {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(all));
  }
  function nextNumber() {
    var n = parseInt(localStorage.getItem(SEQ_KEY) || String(FIRST_NUMBER), 10) + 1;
    localStorage.setItem(SEQ_KEY, String(n));
    return String(n);
  }

  /* ===== نقطة التبديل لقاعدة بيانات حقيقية =====
     لما يبقى في سيرفر، بدّل جسم create و get بنداء API
     (مثال: POST /api/orders و GET /api/orders/:number)،
     والباقي في الموقع مش هيتغير. */
  var OrdersStore = {
    async create(order) {
      var all = readAll();
      var number = nextNumber();
      var record = Object.assign({}, order, {
        orderNumber: number,
        createdAt: new Date().toISOString(),
        status: "تم الاستلام",
        sample: false
      });
      all[number] = record;
      writeAll(all);
      return record;
    },

    async get(number) {
      var all = readAll();
      if (all[number]) return all[number];
      try {
        var res = await fetch("orders.json", { cache: "no-store" });
        var data = await res.json();
        return (data.orders || {})[number] || null;
      } catch (e) {
        return null;
      }
    }
  };

  /* ===== إشعار المصنع على واتساب عبر ويبهوك =====
     مقفول افتراضيًا لحد ما يتربط (شوف config.js). */
  function notifyOwner(order) {
    var n = CFG.notifications || {};
    if (!n.enabled || !n.url) return Promise.resolve(false);
    var payload = {
      store: CFG.factoryName,
      ownerWhatsApp: CFG.whatsappNumber,
      orderNumber: order.orderNumber,
      createdAt: order.createdAt,
      status: order.status,
      customer: order.customer,
      items: order.items,
      total: order.total
    };
    return fetch(n.url, {
      method: n.method || "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify(payload)
    })
      .then(function () { return true; })
      .catch(function () { return false; });
  }

  window.OrdersStore = OrdersStore;
  window.notifyOwner = notifyOwner;
})();
