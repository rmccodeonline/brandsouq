// public/js/app/shell.js
// الهيكل الموحد لكل صفحات النظام: القائمة الجانبية (حاسوب) + القائمة السفلية (جوال) + الشريط العلوي.
// الصفحة تحدد نفسها عبر: <body data-page="orders" data-title="الطلبات" data-portal="admin|employee|merchant">
// ومحتواها داخل <div id="page">…</div>. القائمة تُبنى من إعداد واحد وتُفلتر حسب صلاحيات الحساب.
(function () {
  "use strict";
  const { icon, esc, api, toast } = window.BS;

  /* ============================ إعداد القوائم ============================ */
  // كل مجموعة: id ثابت (لحفظ حالة الطي)، عنوان، أيقونة، وعناصرها.
  // لإضافة صفحة جديدة: أضف عنصراً داخل المجموعة المناسبة فقط، وستظهر تلقائياً في القائمة الجانبية وقائمة الجوال.
  const ADMIN_NAV = [
    {
      id: "home",
      title: "الرئيسية",
      icon: "house",
      items: [
        { key: "dashboard", label: "لوحة التحكم", icon: "layout-dashboard", href: "/admin/dashboard.html", perm: "dashboard.view" },
        { key: "analytics", label: "التحليلات", icon: "chart-pie", href: "/admin/pages/analytics.html", perm: "*staff" },
        { key: "notifications", label: "مركز التنبيهات", icon: "bell", href: "/admin/pages/notifications.html", perm: "*staff", badge: "total" },
      ],
    },
    {
      id: "orders",
      title: "الطلبات والمدفوعات",
      icon: "receipt",
      items: [
        { key: "orders", label: "الطلبات", icon: "receipt", href: "/admin/pages/orders.html", perm: "orders.view", badge: "pending_orders" },
        { key: "bank-transfers", label: "الحوالات البنكية", icon: "banknote", href: "/admin/pages/payments.html", perm: "*admin", badge: "pending_payments" },
        { key: "refunds", label: "طلبات الاسترداد", icon: "undo-2", href: "/admin/pages/refunds.html", perm: "orders.view", badge: "pending_refunds" },
        { key: "wallet", label: "المحافظ", icon: "wallet", href: "/admin/pages/wallet.html", perm: "wallet.view" },
      ],
    },
    {
      id: "customers",
      title: "العملاء والدعم",
      icon: "users",
      items: [
        { key: "clients", label: "العملاء", icon: "users", href: "/admin/pages/Clients.html", perm: "clients.view" },
        { key: "carts", label: "سلات العملاء", icon: "shopping-cart", href: "/admin/pages/carts.html", perm: "carts.view" },
        { key: "support", label: "الدعم الفني", icon: "life-buoy", href: "/admin/pages/support.html", perm: "support.manage", badge: "open_tickets" },
      ],
    },
    {
      id: "catalog",
      title: "الكتالوج",
      icon: "package",
      items: [
        { key: "products", label: "المنتجات", icon: "package", href: "/admin/products/index.html", perm: "products.view", badge: "out_of_stock" },
        { key: "categories", label: "الفئات", icon: "layers", href: "/admin/pages/categories.html", perm: "products.view" },
        { key: "brands", label: "الماركات", icon: "tags", href: "/admin/pages/brands.html", perm: "products.view" },
      ],
    },
    {
      id: "delivery",
      title: "الشحن والتسعير",
      icon: "truck",
      items: [
        { key: "delivery", label: "قواعد التوصيل", icon: "map-pin", href: "/admin/pages/delivery.html", perm: "orders.manage" },
        { key: "couriers", label: "مناديب ومكاتب الشحن", icon: "truck", href: "/admin/pages/couriers.html", perm: "employees.manage" },
        { key: "checkout-rules", label: "قواعد التسعير", icon: "sliders-horizontal", href: "/admin/pages/checkout-rules.html", perm: "orders.manage" },
      ],
    },
    {
      id: "marketing",
      title: "التسويق والتطبيق",
      icon: "megaphone",
      items: [
        { key: "offers", label: "العروض والمجموعات", icon: "badge-percent", href: "/admin/pages/offers.html", perm: "marketing.manage" },
        { key: "coupons", label: "الكوبونات", icon: "ticket", href: "/admin/pages/coupons.html", perm: "marketing.manage" },
        { key: "promo", label: "الكروت الإعلانية", icon: "megaphone", href: "/admin/pages/promo-cards.html", perm: "marketing.manage" },
        { key: "header", label: "الهيدر العلوي", icon: "panel-top", href: "/admin/pages/header_top.html", perm: "marketing.manage" },
        { key: "push", label: "إشعارات التطبيق", icon: "send", href: "/admin/pages/push.html", perm: "notifications.send" },
        { key: "social", label: "النشر الاجتماعي", icon: "share-2", href: "/admin/pages/social.html", perm: "*admin" },
      ],
    },
    {
      id: "partners",
      title: "التجار والموردون",
      icon: "store",
      items: [
        { key: "seller-apps", label: "طلبات كن بائعاً", icon: "briefcase", href: "/admin/pages/seller-applications.html", perm: "merchants.manage", badge: "pending_seller_apps" },
        { key: "merchants", label: "التجار والاعتماد", icon: "store", href: "/admin/pages/merchants.html", perm: "merchants.manage", badge: ["pending_merchants", "pending_products"] },
        { key: "stores", label: "المتاجر", icon: "shopping-bag", href: "/admin/pages/stores.html", perm: "merchants.manage" },
        { key: "suppliers", label: "الموردون", icon: "building-2", href: "/admin/pages/suppliers.html", perm: "merchants.manage" },
      ],
    },
    {
      id: "team",
      title: "الفريق والصلاحيات",
      icon: "user-cog",
      items: [
        { key: "employees", label: "الموظفون والصلاحيات", icon: "user-cog", href: "/admin/pages/employees.html", perm: "employees.manage", badge: "pending_employees" },
        { key: "employee-earnings", label: "أرباح الموظفين", icon: "coins", href: "/admin/pages/employee-earnings.html", perm: "employees.manage" },
        { key: "admins", label: "المدراء", icon: "crown", href: "/admin/pages/admins.html", perm: "*owner" },
        { key: "audit", label: "سجل التدقيق", icon: "scroll-text", href: "/admin/pages/audit.html", perm: "system.manage" },
      ],
    },
    {
      id: "settings",
      title: "الإعدادات",
      icon: "settings",
      items: [
        { key: "settings", label: "إعدادات الموقع", icon: "settings", href: "/admin/pages/settings.html", perm: "settings.manage" },
        { key: "payments", label: "طرق الدفع", icon: "credit-card", href: "/admin/pages/payment_methods.html", perm: "settings.manage" },
        { key: "policies", label: "السياسات", icon: "file-text", href: "/admin/pages/police_page.html", perm: "settings.manage" },
      ],
    },
  ];
  const ADMIN_TABS = ["dashboard", "orders", "products", "analytics", "clients", "employees", "support"];

  const EMPLOYEE_EXTRA = { key: "portal", label: "بوابتي", icon: "briefcase", href: "/employee/index.html", perm: "*employee" };

  const MERCHANT_NAV = [
    {
      id: "m-store",
      title: "متجري",
      icon: "store",
      items: [
        { key: "home", label: "نظرة عامة", icon: "layout-dashboard", href: "#home" },
        { key: "products", label: "منتجاتي", icon: "package", href: "#products", badge: "pending_products" },
        { key: "orders", label: "الطلبات", icon: "receipt", href: "#orders" },
      ],
    },
    {
      id: "m-account",
      title: "الإعدادات",
      icon: "settings",
      items: [
        { key: "stores", label: "متاجري", icon: "shopping-bag", href: "#stores" },
        { key: "profile", label: "حسابي", icon: "circle-user", href: "#profile" },
      ],
    },
  ];
  const MERCHANT_TABS = ["home", "products", "orders", "stores", "profile"];

  /* ============================ الصلاحيات ============================ */
  function allowed(item, user) {
    if (!item.perm) return true;
    if (item.perm === "*staff") return user.role === "admin" || user.type === "employee";
        if (item.perm === "*admin") return user.role === "admin";
    if (item.perm === "*owner") return user.role === "admin" && user.owner;
    if (item.perm === "*employee") return user.type === "employee";
    if (user.role === "admin") return true;
    return (user.permissions || []).includes(item.perm);
  }

  function navFor(portal, user) {
    if (portal === "merchant") return MERCHANT_NAV;
    const groups = ADMIN_NAV.map((g) => ({ ...g, items: g.items.filter((i) => allowed(i, user)) })).filter((g) => g.items.length);
    if (user.type === "employee") groups.unshift({ id: "me", title: "حسابي", icon: "circle-user", items: [EMPLOYEE_EXTRA] });
    return groups;
  }

  /* ============================ البناء ============================ */
  const state = { counts: {}, user: null, portal: "admin", page: "", items: [] };

  function isActive(item) {
    if (item.href.startsWith("#")) return (location.hash || "#home") === item.href;
    return item.key === state.page;
  }

  function badgeCount(item) {
    if (!item.badge) return 0;
    const keys = Array.isArray(item.badge) ? item.badge : [item.badge];
    return keys.reduce((a, k) => a + (Number(state.counts[k]) || 0), 0);
  }

  function linkHtml(item) {
    const n = badgeCount(item);
    return `<a class="nav-link ${isActive(item) ? "active" : ""}" href="${item.href}" data-key="${item.key}" title="${esc(item.label)}">
      ${icon(item.icon, 20)}<span class="label">${esc(item.label)}</span><span class="count ${n ? "" : "hidden"}">${n || ""}</span></a>`;
  }

  /* ---------- طي المجموعات (يُحفظ في المتصفح) ---------- */
  const FOLD_KEY = "bs_nav_folded";
  function foldedSet() {
    try {
      const v = JSON.parse(localStorage.getItem(FOLD_KEY) || "null");
      return Array.isArray(v) ? new Set(v) : null;
    } catch {
      return null;
    }
  }
  function saveFolded(set) {
    try {
      localStorage.setItem(FOLD_KEY, JSON.stringify([...set]));
    } catch {}
  }
  const groupsCount = (groups) => groups.reduce((a, g) => a + g.items.length, 0);

  function isFolded(g, groups) {
    if (g.items.some(isActive)) return false; // مجموعة الصفحة الحالية مفتوحة دائماً
    const saved = foldedSet();
    if (saved) return saved.has(g.id);
    // الافتراضي: الرئيسية مفتوحة فقط في القوائم الطويلة
    return groupsCount(groups) > 12 && g.id !== "home" && g.id !== "me";
  }

  function sectionHtml(g, _i, groups) {
    const folded = isFolded(g, groups);
    const n = g.items.reduce((a, i) => a + badgeCount(i), 0);
    return `<div class="nav-section ${folded ? "folded" : ""}" data-group="${esc(g.id || "")}">
      <button type="button" class="nav-section-title" data-act="fold" aria-expanded="${!folded}">
        ${icon(g.icon || "layout-grid", 15)}<span class="label">${esc(g.title)}</span>
        <span class="g-count ${n ? "" : "hidden"}">${n || ""}</span>${icon("chevron-down", 15)}
      </button>
      <div class="nav-items">${g.items.map(linkHtml).join("")}</div>
    </div>`;
  }

  function roleLabel(u) {
    if (u.type === "merchant") return "تاجر";
    if (u.role === "admin") return u.owner ? "الأدمن الرئيسي" : "مدير";
    return "موظف";
  }
  const initials = (n) => (String(n || "?").trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("") || "?");

  function build(groups) {
    const u = state.user;
    const page = document.getElementById("page");
    const title = document.body.dataset.title || document.title;
    const section = groups.find((g) => g.items.some((i) => i.key === state.page))?.title || "";

    const app = document.createElement("div");
    app.className = "app";
    try {
      if (localStorage.getItem("bs_nav_collapsed") === "1") app.classList.add("collapsed");
    } catch {}

    app.innerHTML = `
      <aside class="app-nav glass" aria-label="القائمة الرئيسية">
        <a class="nav-brand" href="${state.portal === "merchant" ? "#home" : u.type === "employee" ? "/employee/index.html" : "/admin/dashboard.html"}">
          <img class="logo" src="/assets/images/logo.png" alt="" onerror="this.style.visibility='hidden'">
          <div><b>السوق</b><small>${state.portal === "merchant" ? "بوابة التاجر" : "نظام الإدارة"}</small></div>
        </a>
        ${groupsCount(groups) > 8 ? `<label class="nav-search">${icon("search", 16)}<input type="search" placeholder="ابحث في القائمة…" aria-label="ابحث في القائمة" data-nav-search></label>` : ""}
        <nav class="nav-scroll">${groups.map(sectionHtml).join("")}<div class="nav-empty hidden">لا توجد نتائج</div></nav>
        <div class="nav-foot">
          <div class="nav-user">
            <div class="avatar">
  <img src="/assets/images/icon.png" alt="صورة المستخدم">
</div>
            <div class="meta"><b class="truncate">${esc(u.name || u.username)}</b><small>${roleLabel(u)}</small></div>
          </div>
          <button class="nav-link" data-act="logout" style="border:0;background:none;width:100%;cursor:pointer">${icon("log-out", 20)}<span class="label">تسجيل الخروج</span></button>
        </div>
      </aside>
      <div class="app-main">
        <header class="topbar glass">
          <button class="icon-btn hide-sm" data-act="collapse" aria-label="طي القائمة">${icon("panel-right-close", 20)}</button>
          <div class="title"><div class="crumbs">${state.portal === "merchant" ? "بوابة التاجر" : "لوحة الإدارة"}${section ? ` <span class="sep">›</span> ${esc(section)}` : ""}</div><h1 class="truncate">${esc(title)}</h1></div>
          <div class="top-actions">
            ${state.portal !== "merchant" ? `<div style="position:relative"><button class="icon-btn" data-act="notif" aria-label="التنبيهات">${icon("bell", 20)}<span class="dot hidden"></span></button><div class="menu" data-menu="notif" style="inset-inline-end:0;top:50px;width:320px"></div></div>` : ""}
            <button class="icon-btn" data-act="theme" aria-label="تبديل الوضع">${icon(BS.theme.effective() === "dark" ? "sun" : "moon", 20)}</button>
            <div style="position:relative">
              <button class="icon-btn" data-act="user" aria-label="الحساب" style="padding:0;overflow:hidden"><span class="avatar sm">
  <img src="/assets/images/icon.png" alt="صورة المستخدم">
</span></button>
              <div class="menu" data-menu="user" style="inset-inline-end:0;top:50px">
                <div class="m-head"><b>${esc(u.name || "")}</b><small>${roleLabel(u)}${u.username ? " · " + esc(u.username) : ""}</small></div><hr>
                ${state.portal === "merchant" ? `<a href="#profile">${icon("circle-user", 18)} حسابي</a>` : `<a href="/admin/pages/profile.html">${icon("circle-user", 18)} الملف الشخصي</a>`}
                ${u.type === "employee" ? `<a href="/employee/index.html">${icon("briefcase", 18)} بوابة الموظف</a>` : ""}
                <button data-act="theme-auto">${icon("monitor", 18)} الوضع حسب الجهاز</button><hr>
                <button data-act="logout" style="color:var(--bad)">${icon("log-out", 18)} تسجيل الخروج</button>
              </div>
            </div>
          </div>
        </header>
        <main id="content"></main>
      </div>
      <nav class="tabbar" aria-label="القائمة السفلية"></nav>
      <div class="sheet-backdrop"></div>
      <section class="sheet" aria-label="كل الأقسام" aria-hidden="true">
        <div class="sheet-grip"></div>
        <div class="sheet-head"><b>كل الأقسام</b><button class="icon-btn" data-act="sheet-close" aria-label="إغلاق">${icon("x", 18)}</button></div>
        <div class="sheet-body"></div>
      </section>`;

    document.body.prepend(app);
    const content = app.querySelector("#content");
    if (page) {
      BS.hydrateIcons(page);
      content.appendChild(page);
      page.hidden = false;
    }
    state.app = app;
    buildTabs(groups);
    bind(app);
  }

  function buildTabs(groups) {
    const all = groups.flatMap((g) => g.items);
    state.items = all;
    const prefs = state.portal === "merchant" ? MERCHANT_TABS : ADMIN_TABS;
    let primary = [];
    if (state.user.type === "employee") primary.push(all.find((i) => i.key === "portal"));
    for (const k of prefs) {
      const it = all.find((i) => i.key === k);
      if (it && !primary.includes(it)) primary.push(it);
    }
    primary = primary.filter(Boolean).slice(0, state.portal === "merchant" ? 5 : 4);
    // الصفحة الحالية تظهر دائماً في القائمة السفلية
    const cur = all.find(isActive);
    if (cur && !primary.includes(cur) && state.portal !== "merchant") primary[primary.length - 1] = cur;

    const tabbar = state.app.querySelector(".tabbar");
    const showMore = state.portal !== "merchant" || all.length > 5;
    tabbar.style.gridTemplateColumns = `repeat(${primary.length + (showMore && state.portal !== "merchant" ? 1 : 0)}, 1fr)`;
    tabbar.innerHTML =
      primary
        .map((i) => {
          const n = badgeCount(i);
          return `<a class="tab ${isActive(i) ? "active" : ""}" href="${i.href}" data-key="${i.key}">${icon(i.icon, 22)}<span>${esc(i.label)}</span>${n ? `<em class="count">${n}</em>` : ""}</a>`;
        })
        .join("") +
      (state.portal !== "merchant"
        ? `<button class="tab" data-act="sheet" aria-haspopup="dialog">${icon("layout-grid", 22)}<span>المزيد</span>${state.counts.total ? `<em class="count">${state.counts.total}</em>` : ""}</button>`
        : "");

    state.app.querySelector(".sheet-body").innerHTML = groups
      .map(
        (g) => `<div class="sheet-group-title">${icon(g.icon || "layout-grid", 16)}<span>${esc(g.title)}</span></div>
        <div class="sheet-grid">${g.items
          .map((i) => {
            const n = badgeCount(i);
            return `<a class="sheet-item ${isActive(i) ? "active" : ""}" href="${i.href}">${icon(i.icon, 22)}<span>${esc(i.label)}</span>${n ? `<em class="count">${n}</em>` : ""}</a>`;
          })
          .join("")}</div>`,
      )
      .join("") +
      `<div class="sheet-grid" style="margin-top:14px">
        <button class="sheet-item" data-act="theme">${icon("moon", 22)}<span>الوضع الليلي</span></button>
        ${state.portal !== "merchant" ? `<a class="sheet-item" href="/admin/pages/profile.html">${icon("circle-user", 22)}<span>ملفي</span></a>` : ""}
        <button class="sheet-item" data-act="logout" style="color:var(--bad)">${icon("log-out", 22)}<span>خروج</span></button>
      </div>`;
  }

  function openSheet(open) {
    const s = state.app.querySelector(".sheet");
    const b = state.app.querySelector(".sheet-backdrop");
    s.classList.toggle("open", open);
    b.classList.toggle("open", open);
    s.setAttribute("aria-hidden", String(!open));
    document.body.style.overflow = open ? "hidden" : "";
  }

  function closeMenus(except) {
    state.app.querySelectorAll(".menu.open").forEach((m) => m !== except && m.classList.remove("open"));
  }

  function bind(app) {
    app.addEventListener("click", async (e) => {
      const t = e.target.closest("[data-act]");
      if (!t) {
        if (!e.target.closest(".menu")) closeMenus();
        if (e.target.closest(".sheet-item[href]")) openSheet(false);
        return;
      }
      const act = t.dataset.act;
      if (act === "logout") return BS.logout();
      if (act === "theme") {
        BS.theme.toggle();
        app.querySelectorAll('[data-act="theme"].icon-btn').forEach((b) => (b.innerHTML = icon(BS.theme.effective() === "dark" ? "sun" : "moon", 20)));
        return;
      }
      if (act === "theme-auto") {
        BS.theme.set("auto");
        return toast("سيتبع الوضع إعدادات جهازك", "info", 1800);
      }
      if (act === "collapse") {
        app.classList.toggle("collapsed");
        try {
          localStorage.setItem("bs_nav_collapsed", app.classList.contains("collapsed") ? "1" : "0");
        } catch {}
        t.innerHTML = icon(app.classList.contains("collapsed") ? "panel-right-open" : "panel-right-close", 20);
        return;
      }
      if (act === "fold") {
        const sec = t.closest(".nav-section");
        if (app.classList.contains("collapsed") || sec.classList.contains("searching")) return;
        sec.classList.toggle("folded");
        t.setAttribute("aria-expanded", String(!sec.classList.contains("folded")));
        saveFolded(new Set([...app.querySelectorAll(".nav-section.folded")].map((x) => x.dataset.group)));
        return;
      }
      if (act === "sheet") return openSheet(true);
      if (act === "sheet-close") return openSheet(false);
      if (act === "user" || act === "notif") {
        const m = app.querySelector(`[data-menu="${act}"]`);
        closeMenus(m);
        m.classList.toggle("open");
        if (act === "notif" && m.classList.contains("open")) renderNotif(m);
      }
    });
    app.querySelector(".sheet-backdrop").addEventListener("click", () => openSheet(false));
    // البحث داخل القائمة الجانبية
    const search = app.querySelector("[data-nav-search]");
    if (search) {
      const norm = (v) => String(v || "").toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim();
      search.addEventListener("input", () => {
        const q = norm(search.value);
        let any = false;
        app.querySelectorAll(".app-nav .nav-section").forEach((sec) => {
          const title = norm(sec.querySelector(".nav-section-title .label")?.textContent);
          let hits = 0;
          sec.querySelectorAll(".nav-link").forEach((a) => {
            const ok = !q || title.includes(q) || norm(a.textContent).includes(q);
            a.classList.toggle("hidden", !ok);
            if (ok) hits++;
          });
          sec.classList.toggle("hidden", !hits);
          sec.classList.toggle("searching", !!q);
          if (hits) any = true;
        });
        app.querySelector(".nav-empty").classList.toggle("hidden", any);
      });
      search.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          const first = app.querySelector(".app-nav .nav-link:not(.hidden)");
          if (first) location.href = first.getAttribute("href");
        }
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        openSheet(false);
        closeMenus();
      }
    });
    // سحب القائمة للأسفل لإغلاقها
    const sheet = app.querySelector(".sheet");
    let startY = null;
    sheet.addEventListener("touchstart", (e) => {
      if (sheet.querySelector(".sheet-body").scrollTop <= 0) startY = e.touches[0].clientY;
    }, { passive: true });
    sheet.addEventListener("touchmove", (e) => {
      if (startY === null) return;
      const dy = e.touches[0].clientY - startY;
      if (dy > 0) sheet.style.transform = `translateY(${dy}px)`;
    }, { passive: true });
    sheet.addEventListener("touchend", (e) => {
      if (startY === null) return;
      const dy = e.changedTouches[0].clientY - startY;
      sheet.style.transform = "";
      startY = null;
      if (dy > 90) openSheet(false);
    });
    // روابط الهاش (بوابة التاجر/الموظف)
    window.addEventListener("hashchange", refreshActive);
    document.addEventListener("bs:theme", () => app.querySelectorAll('[data-act="theme"].icon-btn').forEach((b) => (b.innerHTML = icon(BS.theme.effective() === "dark" ? "sun" : "moon", 20))));
  }

  function refreshActive() {
    if (!state.app) return;
    state.app.querySelectorAll(".nav-link[data-key], .tab[data-key]").forEach((a) => {
      const item = state.items.find((i) => i.key === a.dataset.key);
      if (item) a.classList.toggle("active", isActive(item));
    });
    openSheet(false);
  }

  function renderNotif(m) {
    const items = state.notifs || [];
    m.innerHTML = `<div class="m-head"><b>التنبيهات</b><small>${items.length ? "عناصر تحتاج انتباهك" : "لا توجد تنبيهات حالياً"}</small></div>
      ${items.map((n) => `<a class="notif-item" href="${n.href}"><span class="n-count ${n.level}">${n.count}</span><span>${esc(n.label)}</span></a>`).join("")}
      <hr><a href="/admin/pages/notifications.html">${icon("bell", 18)} عرض مركز التنبيهات</a>`;
  }

  function applyCounts() {
    if (!state.app) return;
    state.app.querySelectorAll(".nav-link[data-key]").forEach((a) => {
      const item = state.items.find((i) => i.key === a.dataset.key);
      const n = item ? badgeCount(item) : 0;
      const c = a.querySelector(".count");
      if (c) {
        c.textContent = n || "";
        c.classList.toggle("hidden", !n);
      }
    });
    state.app.querySelectorAll(".app-nav .nav-section").forEach((sec) => {
      const n = [...sec.querySelectorAll(".nav-link[data-key]")].reduce((a, el) => {
        const it = state.items.find((i) => i.key === el.dataset.key);
        return a + (it ? badgeCount(it) : 0);
      }, 0);
      const c = sec.querySelector(".g-count");
      if (c) {
        c.textContent = n || "";
        c.classList.toggle("hidden", !n);
      }
    });
    const dot = state.app.querySelector('[data-act="notif"] .dot');
    if (dot) {
      dot.textContent = state.counts.total > 99 ? "99+" : state.counts.total || "";
      dot.classList.toggle("hidden", !state.counts.total);
    }
    buildTabs(navFor(state.portal, state.user));
  }

  async function loadCounts() {
    if (state.portal === "merchant") return;
    try {
      const d = await api("/api/admin/notifications", { quiet: true });
      state.notifs = d.items || [];
      state.counts = { total: d.total || 0 };
      for (const i of state.notifs) state.counts[i.key] = i.count;
      applyCounts();
    } catch {}
  }
  BS.refreshCounts = loadCounts;
  /** تعيين العدادات يدوياً (بوابة التاجر) */
  BS.setCounts = (obj) => {
    Object.assign(state.counts, obj);
    applyCounts();
  };

  /* ============================ التشغيل ============================ */
  async function start() {
    state.portal = document.body.dataset.portal || "admin";
    state.page = document.body.dataset.page || "";
    let me;
    try {
      const r = await fetch("/api/auth/me", { credentials: "same-origin", headers: { Accept: "application/json" } });
      me = await r.json();
    } catch {
      me = null;
    }
    if (!me || !me.authenticated) return BS.goLogin();
    const user = me.user;
    if (state.portal === "merchant" && user.type !== "merchant") return location.replace(me.redirect || "/");
    if (state.portal !== "merchant" && !(user.role === "admin" || user.type === "employee")) return location.replace(me.redirect || "/");

    state.user = user;
    BS.user = user;
    BS.can = (perm) => user.role === "admin" || (user.permissions || []).includes(perm);
    build(navFor(state.portal, user));
    if (BS.param("denied")) toast("ليس لديك صلاحية للوصول لتلك الصفحة", "warn");
    BS._resolveReady(user);
    loadCounts();
    setInterval(() => !document.hidden && loadCounts(), 90000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();