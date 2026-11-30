/* ui-kit.js
   Shared, accessible building blocks for the Safety and Civic tabs:
   large buttons, forms, bottom sheets, segmented controls, badges.
   No brand content and no business logic lives in this file.
   Written in plain ES2015 so it also runs in older in-app browsers. */
(function () {
  "use strict";

  var ICONS = {
    pin: '<svg viewBox="0 0 24 24"><path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    warn: '<svg viewBox="0 0 24 24"><path d="M12 3l10 18H2L12 3z"/><path d="M12 10v5M12 18h.01"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-8-4.8-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6.2-8 11-8 11z"/></svg>',
    calendar: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A15 15 0 013 6a2 2 0 012-2z"/></svg>',
    shield: '<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8.5-8 9-4.5-.5-8-4-8-9V6l8-3z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.2 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3z"/></svg>'
  };

  /* ---------- tiny DOM helper (text is always set with textContent) ---------- */
  function h(tag, props, kids) {
    var node = document.createElement(tag);
    props = props || {};
    Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "class") node.className = v;
      else if (k === "text") node.textContent = v;
      else if (k === "html") node.innerHTML = v; // static, trusted strings only (icons)
      else if (k.indexOf("on") === 0 && typeof v === "function") node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? "" : v);
    });
    (kids || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }

  /* ---------- namespaced storage (never throws) ---------- */
  function store(ns) {
    return {
      get: function (k, d) {
        try { var v = localStorage.getItem(ns + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; }
      },
      set: function (k, v) {
        try { localStorage.setItem(ns + k, JSON.stringify(v)); } catch (e) {}
      }
    };
  }

  function ago(ts) {
    var m = Math.max(0, Math.round((Date.now() - ts) / 60000));
    if (m < 1) return "Just now";
    if (m < 60) return m + " min ago";
    var hrs = Math.round(m / 60);
    if (hrs < 24) return hrs + (hrs === 1 ? " hour ago" : " hours ago");
    var d = Math.round(hrs / 24);
    return d === 1 ? "Yesterday" : d + " days ago";
  }

  /* ---------- South African phone numbers ---------- */
  function normalisePhone(s) {
    var d = String(s || "").replace(/[^\d+]/g, "");
    if (d.indexOf("+27") === 0) d = "0" + d.slice(3);
    else if (d.indexOf("27") === 0 && d.length === 11) d = "0" + d.slice(2);
    return d;
  }
  function validPhone(s) { return /^0\d{9}$/.test(normalisePhone(s)); }
  function validEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || "")); }

  /* ---------- toast (re-uses the app's own toast element) ---------- */
  var toastTimer = null;
  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 3200);
  }

  /* ---------- bottom sheet ---------- */
  var openWrap = null;

  function removeSheet() {
    if (!openWrap) return;
    if (openWrap.parentNode) openWrap.parentNode.removeChild(openWrap);
    openWrap = null;
    document.body.classList.remove("kit-lock");
  }

  function closeSheet(fromPop) {
    if (!openWrap) return;
    removeSheet();
    if (!fromPop && history.state && history.state.kitSheet) history.back();
  }

  window.addEventListener("popstate", function () { if (openWrap) removeSheet(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && openWrap) closeSheet(false); });

  function sheet(opts) {
    if (openWrap) removeSheet();
    var api = {};
    var body = h("div", { class: "kit-sheet-body" });
    var closeBtn = h("button", { class: "kit-sheet-close", type: "button", "aria-label": "Close", onclick: function () { api.close(); } },
      [h("span", { class: "kit-ico", html: ICONS.close }), "Close"]);
    var card = h("div", { class: "kit-sheet", role: "dialog", "aria-modal": "true", "aria-label": opts.title, tabindex: "-1" },
      [h("div", { class: "kit-sheet-head" }, [h("h2", { text: opts.title }), closeBtn]), body]);
    var wrap = h("div", { class: "kit-sheet-wrap " + (opts.brand || "") }, [card]);
    wrap.addEventListener("click", function (e) { if (e.target === wrap) api.close(); });
    document.body.appendChild(wrap);
    document.body.classList.add("kit-lock");
    openWrap = wrap;
    try { history.pushState({ kitSheet: 1 }, ""); } catch (e) {}
    card.focus();
    api.body = body;
    api.card = card;
    api.close = function () { closeSheet(false); if (opts.onClose) opts.onClose(); };
    return api;
  }

  /* ---------- form controls ---------- */
  var uid = 0;
  function nextId(name) { uid += 1; return "kit-" + name + "-" + uid; }

  function field(o) {
    var id = nextId(o.name);
    var input = o.multiline
      ? h("textarea", { id: id, name: o.name, rows: o.rows || 4, placeholder: o.placeholder || "", maxlength: o.maxlength })
      : h("input", { id: id, name: o.name, type: o.type || "text", placeholder: o.placeholder || "", autocomplete: o.autocomplete || "off", inputmode: o.inputmode, maxlength: o.maxlength });
    var err = h("div", { class: "kit-error", role: "alert" });
    var node = h("div", { class: "kit-field" }, [
      h("label", { for: id }, [o.label, o.required ? h("span", { class: "kit-req", text: " *" }) : h("span", { class: "kit-opt", text: " (optional)" })]),
      o.help ? h("div", { class: "kit-help", text: o.help }) : null,
      input,
      err
    ]);
    return {
      node: node,
      input: input,
      value: function () { return input.value.trim(); },
      error: function (m) { err.textContent = m || ""; node.classList.toggle("has-error", !!m); }
    };
  }

  function choice(o) {
    var value = o.value || "";
    var buttons = [];
    var err = h("div", { class: "kit-error", role: "alert" });
    var group = h("div", { class: "kit-choices", role: "radiogroup", "aria-label": o.label });
    function paint() {
      buttons.forEach(function (b) {
        var on = b.getAttribute("data-value") === value;
        b.classList.toggle("on", on);
        b.setAttribute("aria-checked", on ? "true" : "false");
      });
    }
    function set(v) { value = v; paint(); err.textContent = ""; if (o.onChange) o.onChange(v); }
    o.options.forEach(function (opt) {
      var b = h("button", { type: "button", class: "kit-choice", role: "radio", "aria-checked": "false", onclick: function () { set(opt.value); } }, [opt.label]);
      b.setAttribute("data-value", opt.value);
      buttons.push(b);
      group.appendChild(b);
    });
    paint();
    var node = h("div", { class: "kit-field" }, [
      h("div", { class: "kit-label" }, [o.label, o.required ? h("span", { class: "kit-req", text: " *" }) : null]),
      group,
      err
    ]);
    return {
      node: node,
      value: function () { return value; },
      set: function (v) { value = v; paint(); },
      error: function (m) { err.textContent = m || ""; }
    };
  }

  function checkbox(o) {
    var id = nextId(o.name);
    var input = h("input", { type: "checkbox", id: id, name: o.name });
    var err = h("div", { class: "kit-error", role: "alert" });
    var node = h("div", { class: "kit-field kit-check" }, [
      h("label", { class: "kit-check-row", for: id }, [input, h("span", { text: o.label })]),
      err
    ]);
    return {
      node: node,
      checked: function () { return input.checked; },
      error: function (m) { err.textContent = m || ""; }
    };
  }

  function segmented(o) {
    var value = o.value;
    var btns = [];
    var node = h("div", { class: "kit-seg", role: "tablist", "aria-label": o.label });
    function paint() {
      btns.forEach(function (b) {
        var on = b.getAttribute("data-value") === value;
        b.classList.toggle("on", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
    }
    o.options.forEach(function (opt) {
      var b = h("button", { type: "button", role: "tab", "aria-selected": "false", onclick: function () {
        if (value === opt.value) return;
        value = opt.value;
        paint();
        if (o.onChange) o.onChange(value);
      } }, [opt.label]);
      b.setAttribute("data-value", opt.value);
      btns.push(b);
      node.appendChild(b);
    });
    paint();
    return { node: node, value: function () { return value; }, set: function (v) { value = v; paint(); } };
  }

  function badge(text, kind, icon) {
    return h("span", { class: "kit-badge " + (kind || "") }, [
      icon ? h("span", { class: "kit-ico", html: ICONS[icon] }) : null,
      text
    ]);
  }

  function busy(btn, on, label) {
    if (on) { btn.setAttribute("data-label", btn.textContent); btn.textContent = label || "Please wait…"; btn.disabled = true; }
    else { btn.textContent = btn.getAttribute("data-label") || btn.textContent; btn.disabled = false; }
  }

  /* ---------- lead delivery ----------
     With no endpoint configured the lead is only queued on this device (preview mode).
     With an endpoint (a form service, Google Apps Script web app, webhook...) it is POSTed as JSON.
     "text/plain" keeps the request "simple" so no CORS preflight is needed. */
  function sendLead(brand, endpoint, payload) {
    var lead = {};
    Object.keys(payload).forEach(function (k) { lead[k] = payload[k]; });
    lead.brand = brand;
    lead.ref = brand.slice(0, 3).toUpperCase() + "-" + Math.random().toString(36).slice(2, 7).toUpperCase();
    lead.createdAt = new Date().toISOString();
    var s = store("bolo.leads." + brand + ".");
    if (!endpoint) {
      return new Promise(function (resolve) {
        setTimeout(function () {
          var q = s.get("queue", []);
          q.push(lead);
          s.set("queue", q);
          resolve({ ok: true, simulated: true, ref: lead.ref });
        }, 900);
      });
    }
    return fetch(endpoint, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(lead) })
      .then(function (r) {
        if (!r.ok) throw new Error("http " + r.status);
        return { ok: true, simulated: false, ref: lead.ref };
      });
  }

  window.BoloUI = {
    h: h, ICONS: ICONS, store: store, ago: ago, toast: toast,
    normalisePhone: normalisePhone, validPhone: validPhone, validEmail: validEmail,
    sheet: sheet, closeSheet: closeSheet,
    field: field, choice: choice, checkbox: checkbox, segmented: segmented, badge: badge, busy: busy,
    sendLead: sendLead
  };
})();
