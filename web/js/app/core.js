// public/js/app/core.js
// النواة المشتركة لكل واجهات النظام: الثيم، طلبات API، التنبيهات، النوافذ، التنسيق.
// يُحمَّل في <head> (بدون defer) ليطبّق الثيم قبل الرسم ويمنع الوميض.
(function () {
  "use strict";

  /* ============================ الثيم ============================ */
  const THEME_KEY = "bs_theme";
  function storedTheme() {
    try {
      return localStorage.getItem(THEME_KEY) || "auto";
    } catch {
      return "auto";
    }
  }
  function effectiveTheme(t = storedTheme()) {
    if (t === "auto") return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    return t;
  }
  function applyTheme(t = storedTheme()) {
    document.documentElement.setAttribute("data-theme", effectiveTheme(t));
    document.documentElement.dataset.themePref = t;
    document.dispatchEvent(new CustomEvent("bs:theme", { detail: effectiveTheme(t) }));
  }
  function setTheme(t) {
    try {
      localStorage.setItem(THEME_KEY, t);
    } catch {}
    applyTheme(t);
  }
  function toggleTheme() {
    setTheme(effectiveTheme() === "dark" ? "light" : "dark");
  }
  applyTheme();
  try {
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => storedTheme() === "auto" && applyTheme());
  } catch {}
  document.documentElement.setAttribute("dir", "rtl");
  document.documentElement.setAttribute("lang", "ar");

  /* ============================ أدوات عامة ============================ */
  const icon = (n, s, c) => (window.BSIcon ? window.BSIcon(n, s, c) : "");

  function esc(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function debounce(fn, ms = 250) {
    let t;
    return (...a) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...a), ms);
    };
  }

  const qs = (sel, root = document) => root.querySelector(sel);
  const qsa = (sel, root = document) => [...root.querySelectorAll(sel)];
  const param = (k) => new URLSearchParams(location.search).get(k);

  function img(u, fallback = "/upload/products.png") {
    if (!u || typeof u !== "string") return fallback;
    const v = u.trim();
    if (!v) return fallback;
    if (/^(https?:|data:|blob:|\/)/i.test(v)) return v;
    return "/" + v;
  }

  /* ============================ التنسيق ============================ */
  const nf = new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 2 });
  const nfc = new Intl.NumberFormat("ar-EG", { notation: "compact", maximumFractionDigits: 1 });
  const fmt = {
    num: (v) => nf.format(Number(v) || 0),
    compact: (v) => (Math.abs(Number(v) || 0) >= 10000 ? nfc.format(Number(v) || 0) : nf.format(Number(v) || 0)),
    money: (v, sym = "") => `${nf.format(Number(v) || 0)}${sym ? " " + sym : ""}`,
    pct: (v) => `${nf.format(Number(v) || 0)}%`,
    parseDate(v) {
      if (!v) return null;
      const s = String(v);
      const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : s.replace(" ", "T") + "Z");
      return isNaN(d) ? null : d;
    },
    date(v) {
      const d = fmt.parseDate(v);
      return d ? d.toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" }) : "—";
    },
    datetime(v) {
      const d = fmt.parseDate(v);
      return d ? d.toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }) : "—";
    },
    ago(v) {
      const d = fmt.parseDate(v);
      if (!d) return "—";
      const s = (Date.now() - d.getTime()) / 1000;
      const rtf = new Intl.RelativeTimeFormat("ar", { numeric: "auto" });
      if (s < 60) return "الآن";
      if (s < 3600) return rtf.format(-Math.round(s / 60), "minute");
      if (s < 86400) return rtf.format(-Math.round(s / 3600), "hour");
      if (s < 86400 * 30) return rtf.format(-Math.round(s / 86400), "day");
      return fmt.date(v);
    },
  };

  const STATUS = {
    pending: ["بانتظار", "warn"],
    processing: ["قيد التجهيز", "info"],
    shipped: ["تم الشحن", "info"],
    delivered: ["تم التسليم", "ok"],
    completed: ["مكتمل", "ok"],
    cancelled: ["ملغي", "bad"],
    rejected: ["مرفوض", "bad"],
    active: ["مفعّل", "ok"],
    approved: ["معتمد", "ok"],
    inactive: ["غير نشط", ""],
    suspended: ["موقوف", "bad"],
    open: ["مفتوحة", "warn"],
    in_progress: ["قيد المعالجة", "info"],
    closed: ["مغلقة", ""],
    low: ["منخفضة", ""],
    medium: ["متوسطة", "info"],
    high: ["مرتفعة", "bad"],
    expired: ["منتهي", "bad"],
    valid: ["ساري", "ok"],
  };
  const statusLabel = (s) => (STATUS[s] ? STATUS[s][0] : s || "—");
  function badge(s, labelOverride) {
    const [label, tone] = STATUS[s] || [s || "—", ""];
    return `<span class="badge ${tone}">${esc(labelOverride || label)}</span>`;
  }

  /* ============================ التنبيهات ============================ */
  function toast(message, type = "info", ms = 3400) {
    let box = qs(".toasts");
    if (!box) {
      box = document.createElement("div");
      box.className = "toasts";
      box.setAttribute("role", "status");
      box.setAttribute("aria-live", "polite");
      document.body.appendChild(box);
    }
    const map = { ok: "circle-check", success: "circle-check", bad: "circle-x", error: "circle-x", warn: "triangle-alert", warning: "triangle-alert", info: "info" };
    const tone = { success: "ok", error: "bad", warning: "warn" }[type] || type;
    const el = document.createElement("div");
    el.className = `toast ${tone}`;
    el.innerHTML = `${icon(map[type] || "info", 20)}<span></span>`;
    el.querySelector("span").textContent = message;
    box.appendChild(el);
    setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => el.remove(), 260);
    }, ms);
  }

  /* ============================ API ============================ */
  function loginPath() {
    const p = location.pathname;
    if (p.startsWith("/admin")) return "/admin/login.html";
    return "/login.html";
  }
  function goLogin() {
    location.href = `${loginPath()}?next=${encodeURIComponent(location.pathname + location.search + location.hash)}`;
  }

  async function api(path, { method = "GET", body, form, quiet = false } = {}) {
    const opts = { method, credentials: "same-origin", headers: { Accept: "application/json" } };
    if (form) opts.body = form;
    else if (body !== undefined) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    let res;
    try {
      res = await fetch(path, opts);
    } catch {
      throw new Error("تعذر الاتصال بالخادم، تحقق من الإنترنت");
    }
    let data = {};
    try {
      data = await res.json();
    } catch {}
    if (res.status === 401 && !quiet && !path.startsWith("/api/auth/")) {
      goLogin();
      throw new Error("انتهت الجلسة، يرجى تسجيل الدخول");
    }
    if (!res.ok || data?.success === false) {
      const err = new Error(data?.error || data?.message || `خطأ (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    } catch {}
    try {
      ["token", "user", "employee_token", "auth_token", "jwt", "bs_me"].forEach((k) => localStorage.removeItem(k));
      sessionStorage.clear();
    } catch {}
    location.href = location.pathname.startsWith("/admin") ? "/admin/login.html" : "/login.html";
  }

  /* ============================ أزرار التحميل ============================ */
  function busy(btn, on, text) {
    if (!btn) return;
    if (on) {
      btn.dataset.html = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = `${icon("refresh-cw", 16, "spin")}<span>${esc(text || "جاري الحفظ…")}</span>`;
    } else {
      btn.disabled = false;
      if (btn.dataset.html) btn.innerHTML = btn.dataset.html;
    }
  }

  /* ============================ النوافذ ============================ */
  function modal({ title = "", icon: ic = null, body = "", size = "", actions = [], onClose = null, dismissable = true } = {}) {
    const wrap = document.createElement("div");
    wrap.className = "modal-wrap";
    wrap.innerHTML = `
      <div class="modal ${size}" role="dialog" aria-modal="true">
        <div class="modal-h"><h3>${ic ? icon(ic, 20) : ""}<span></span></h3>
          <button class="icon-btn" data-x aria-label="إغلاق">${icon("x", 18)}</button></div>
        <div class="modal-b"></div>
        <div class="modal-f"></div>
      </div>`;
    wrap.querySelector(".modal-h span").textContent = title;
    const b = wrap.querySelector(".modal-b");
    if (typeof body === "string") b.innerHTML = body;
    else if (body) b.appendChild(body);
    const f = wrap.querySelector(".modal-f");
    if (!actions.length) f.remove();
    const api = {
      el: wrap,
      body: b,
      close() {
        wrap.classList.remove("open");
        document.removeEventListener("keydown", onKey);
        setTimeout(() => wrap.remove(), 280);
        onClose && onClose();
      },
      setTitle(t) {
        wrap.querySelector(".modal-h span").textContent = t;
      },
      buttons: {},
    };
    for (const a of actions) {
      const btn = document.createElement("button");
      btn.className = `btn ${a.kind || ""}`;
      btn.type = "button";
      btn.innerHTML = `${a.icon ? icon(a.icon, 16) : ""}<span>${esc(a.label)}</span>`;
      btn.addEventListener("click", async () => {
        if (!a.onClick) return api.close();
        try {
          const r = await a.onClick(api, btn);
          if (r !== false && a.close !== false) api.close();
        } catch (err) {
          toast(err.message, "bad");
          busy(btn, false);
        }
      });
      f.appendChild(btn);
      if (a.id) api.buttons[a.id] = btn;
    }
    function onKey(e) {
      if (e.key === "Escape" && dismissable) api.close();
    }
    wrap.addEventListener("mousedown", (e) => {
      if (e.target === wrap && dismissable) api.close();
    });
    wrap.querySelector("[data-x]").addEventListener("click", () => api.close());
    document.addEventListener("keydown", onKey);
    document.body.appendChild(wrap);
    requestAnimationFrame(() => wrap.classList.add("open"));
    setTimeout(() => wrap.querySelector("input:not([type=hidden]):not([type=file]), select, textarea")?.focus({ preventScroll: true }), 220);
    return api;
  }

  function confirm({ title = "تأكيد", message = "", okLabel = "تأكيد", danger = false } = {}) {
    return new Promise((resolve) => {
      let done = false;
      const m = modal({
        title,
        icon: danger ? "triangle-alert" : "circle-help",
        size: "narrow",
        body: `<p class="muted" style="line-height:1.8">${esc(message)}</p>`,
        actions: [
          { label: okLabel, kind: danger ? "danger" : "", onClick: () => { done = true; resolve(true); } },
          { label: "إلغاء", kind: "ghost" },
        ],
        onClose: () => !done && resolve(false),
      });
      return m;
    });
  }

  function prompt({ title = "", label = "", placeholder = "", value = "", okLabel = "حفظ", required = false } = {}) {
    return new Promise((resolve) => {
      let done = false;
      const m = modal({
        title,
        size: "narrow",
        body: `<div class="field"><label>${esc(label)}</label><input class="input" placeholder="${esc(placeholder)}" value="${esc(value)}"></div>`,
        actions: [
          {
            label: okLabel,
            onClick: (api) => {
              const v = api.body.querySelector("input").value.trim();
              if (required && !v) {
                toast("هذا الحقل مطلوب", "warn");
                return false;
              }
              done = true;
              resolve(v);
            },
          },
          { label: "إلغاء", kind: "ghost" },
        ],
        onClose: () => !done && resolve(null),
      });
      m.body.querySelector("input").addEventListener("keydown", (e) => e.key === "Enter" && m.el.querySelector(".modal-f .btn").click());
    });
  }

  function drawer({ title = "", body = "", footer = "" } = {}) {
    const wrap = document.createElement("div");
    wrap.className = "drawer-wrap";
    wrap.innerHTML = `<aside class="drawer" role="dialog" aria-modal="true">
      <div class="modal-h"><h3></h3><button class="icon-btn" data-x aria-label="إغلاق">${icon("x", 18)}</button></div>
      <div class="modal-b"></div>${footer ? `<div class="modal-f">${footer}</div>` : ""}</aside>`;
    wrap.querySelector("h3").textContent = title;
    const b = wrap.querySelector(".modal-b");
    if (typeof body === "string") b.innerHTML = body;
    else if (body) b.appendChild(body);
    const close = () => {
      wrap.classList.remove("open");
      setTimeout(() => wrap.remove(), 300);
      document.removeEventListener("keydown", onKey);
    };
    const onKey = (e) => e.key === "Escape" && close();
    wrap.addEventListener("mousedown", (e) => e.target === wrap && close());
    wrap.querySelector("[data-x]").addEventListener("click", close);
    document.addEventListener("keydown", onKey);
    document.body.appendChild(wrap);
    requestAnimationFrame(() => wrap.classList.add("open"));
    return { el: wrap, body: b, close, footer: wrap.querySelector(".modal-f") };
  }

  /* ============================ مكونات النماذج ============================ */
  /** منطقة رفع صورة مع معاينة. ترجع { file(), reset(url) } */
  function dropzone(el, current = null) {
    el.classList.add("dropzone");
    el.innerHTML = `<div class="preview">${icon("image", 26)}</div>
      <div><b>اختر صورة أو اسحبها هنا</b><small>JPG / PNG / WEBP — حتى 10MB</small></div>
      <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif">`;
    const input = el.querySelector("input");
    const prev = el.querySelector(".preview");
    let file = null;
    const show = (url) => {
      prev.innerHTML = url ? `<img alt="" src="${esc(url)}">` : icon("image", 26);
    };
    if (current) show(img(current));
    el.addEventListener("click", (e) => e.target !== input && input.click());
    input.addEventListener("change", () => {
      file = input.files[0] || null;
      if (file && file.size > 10 * 1024 * 1024) {
        toast("حجم الصورة يتجاوز 10MB", "warn");
        file = null;
        input.value = "";
        return;
      }
      if (file) show(URL.createObjectURL(file));
    });
    el.addEventListener("dragover", (e) => {
      e.preventDefault();
      el.classList.add("drag");
    });
    el.addEventListener("dragleave", () => el.classList.remove("drag"));
    el.addEventListener("drop", (e) => {
      e.preventDefault();
      el.classList.remove("drag");
      const f = e.dataTransfer.files[0];
      if (f && f.type.startsWith("image/")) {
        file = f;
        show(URL.createObjectURL(f));
      }
    });
    return {
      file: () => file,
      reset(url = null) {
        file = null;
        input.value = "";
        show(url ? img(url) : null);
      },
    };
  }

  /** اختيار متعدد على شكل شرائح. ترجع { get(), set(values) } */
  function chips(el, options, selected = []) {
    const sel = new Set(selected.map(String));
    el.classList.add("opts");
    const render = () => {
      el.innerHTML = options
        .map((o) => {
          const v = typeof o === "object" ? o.value : o;
          const l = typeof o === "object" ? o.label : o;
          const sw = typeof o === "object" && o.color ? `<span class="swatch" style="background:${esc(o.color)}"></span>` : "";
          return `<span class="opt ${sel.has(String(v)) ? "on" : ""}" data-v="${esc(v)}" role="checkbox" tabindex="0" aria-checked="${sel.has(String(v))}">${sw}${esc(l)}</span>`;
        })
        .join("");
    };
    el.addEventListener("click", (e) => {
      const o = e.target.closest(".opt");
      if (!o) return;
      const v = o.dataset.v;
      sel.has(v) ? sel.delete(v) : sel.add(v);
      render();
    });
    el.addEventListener("keydown", (e) => {
      if ((e.key === " " || e.key === "Enter") && e.target.classList.contains("opt")) {
        e.preventDefault();
        e.target.click();
      }
    });
    render();
    return {
      get: () => [...sel],
      set(vals) {
        sel.clear();
        (vals || []).forEach((v) => sel.add(String(v)));
        render();
      },
    };
  }

  function emptyState(text = "لا توجد بيانات", sub = "", ic = "inbox") {
    return `<div class="empty"><div class="e-icon">${icon(ic, 28)}</div><b>${esc(text)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</div>`;
  }
  function skeletonRows(cols, rows = 5) {
    return Array.from({ length: rows }, () => `<tr class="loading-row">${Array.from({ length: cols }, () => `<td><div class="skel"></div></td>`).join("")}</tr>`).join("");
  }
  function delta(v) {
    if (v === null || v === undefined) return "";
    const cls = v > 0 ? "up" : v < 0 ? "down" : "flat";
    const arrow = v > 0 ? "▲" : v < 0 ? "▼" : "•";
    return `<span class="delta ${cls}">${arrow} ${Math.abs(v)}%</span>`;
  }

  /** نسخ نص */
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast("تم النسخ", "ok", 1600);
    } catch {
      toast("تعذر النسخ", "warn");
    }
  }

  /** تصدير صفوف إلى CSV */
  function exportCsv(filename, rows) {
    if (!rows.length) return toast("لا توجد بيانات للتصدير", "warn");
    const cols = Object.keys(rows[0]);
    const line = (vals) => vals.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",");
    const csv = "﻿" + [line(cols), ...rows.map((r) => line(cols.map((c) => r[c])))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /** يحوّل عناصر data-i إلى أيقونات: <span data-i> يُستبدل، وأي عنصر آخر تُضاف الأيقونة في بدايته */
  function hydrateIcons(root = document) {
    root.querySelectorAll("[data-i]").forEach((el) => {
      const size = Number(el.dataset.size) || 18;
      if (el.tagName === "SPAN" && !el.childNodes.length) el.outerHTML = icon(el.dataset.i, size);
      else {
        el.insertAdjacentHTML("afterbegin", icon(el.dataset.i, size));
        el.removeAttribute("data-i");
      }
    });
  }

  let readyResolve;
  const ready = new Promise((r) => (readyResolve = r));

  window.BS = {
    api,
    toast,
    esc,
    fmt,
    img,
    icon,
    badge,
    statusLabel,
    debounce,
    qs,
    qsa,
    param,
    modal,
    confirm,
    prompt,
    drawer,
    dropzone,
    chips,
    busy,
    emptyState,
    skeletonRows,
    delta,
    copy,
    exportCsv,
    hydrateIcons,
    logout,
    goLogin,
    theme: { get: storedTheme, effective: effectiveTheme, set: setTheme, toggle: toggleTheme },
    ready,
    _resolveReady: (u) => readyResolve(u),
    user: null,
  };
})();
