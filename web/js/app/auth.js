// public/js/app/auth.js
// منطق صفحات المصادقة (دخول الإدارة، الدخول الموحّد، الإعداد، التسجيل): إظهار كلمة المرور، الثيم، الإرسال.
(function () {
  "use strict";
  const { icon, toast, esc } = window.BS;

  function hydrate() {
    BS.hydrateIcons(document);
    // زر إظهار/إخفاء كلمة المرور
    document.querySelectorAll(".pw-wrap").forEach((w) => {
      const input = w.querySelector("input");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("aria-label", "إظهار كلمة المرور");
      btn.innerHTML = icon("eye", 18);
      btn.addEventListener("click", () => {
        input.type = input.type === "password" ? "text" : "password";
        btn.innerHTML = icon(input.type === "password" ? "eye" : "lock", 18);
      });
      w.appendChild(btn);
    });
    // زر الثيم العائم
    const t = document.createElement("button");
    t.className = "icon-btn theme-float glass";
    t.setAttribute("aria-label", "تبديل الوضع");
    const paint = () => (t.innerHTML = icon(BS.theme.effective() === "dark" ? "sun" : "moon", 20));
    paint();
    t.addEventListener("click", () => {
      BS.theme.toggle();
      paint();
    });
    document.body.appendChild(t);
    // مؤشر قوة كلمة المرور
    document.querySelectorAll("[data-strength]").forEach((input) => {
      const bar = document.querySelector(input.dataset.strength);
      input.addEventListener("input", () => {
        const v = input.value;
        let s = 0;
        if (v.length >= 8) s++;
        if (v.length >= 12) s++;
        if (/\d/.test(v) && /[A-Za-z؀-ۿ]/.test(v)) s++;
        if (/[^A-Za-z0-9؀-ۿ]/.test(v)) s++;
        bar.style.width = `${(s / 4) * 100}%`;
        bar.style.background = ["var(--bad)", "var(--bad)", "var(--warn)", "var(--ok)", "var(--ok)"][s];
      });
    });
  }

  function safeNext() {
    const next = BS.param("next");
    return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
  }

  /** تسجيل الدخول. portal: "staff" لصفحة الإدارة أو undefined للموحّد */
  function bindLogin(form, { portal } = {}) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const identifier = form.identifier.value.trim();
      const password = form.password.value;
      if (!identifier || !password) return toast("أدخل بيانات الدخول", "warn");
      const btn = form.querySelector("[type=submit]");
      BS.busy(btn, true, "جاري التحقق…");
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identifier, password, portal }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) {
          BS.busy(btn, false);
          return toast(data.message || data.error || "بيانات الدخول غير صحيحة", res.status === 403 ? "warn" : "bad");
        }
        try {
          // توافق مع أي صفحات تعتمد على التوكن المحلي
          localStorage.setItem("token", data.token);
          localStorage.setItem("user", JSON.stringify(data.user));
          sessionStorage.clear();
        } catch {}
        toast("تم تسجيل الدخول، جاري التحويل…", "ok", 1500);
        setTimeout(() => location.replace(safeNext() || data.redirect || "/"), 450);
      } catch {
        BS.busy(btn, false);
        toast("تعذر الاتصال بالخادم", "bad");
      }
    });
  }

  window.BSAuth = { hydrate, bindLogin, safeNext };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", hydrate);
  else hydrate();
})();
