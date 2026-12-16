// public/js/session.js
// يُستخدم في الصفحة الرئيسية وصفحات الدخول/التسجيل:
// إن كان لدى الزائر جلسة صالحة يتم تحويله مباشرة للوحة الخاصة بحسابه (مدير / موظف / تاجر).
// (السيرفر يقوم بنفس التحقق أيضاً؛ هذا احتياط من جهة المتصفح)
(function () {
  "use strict";
  if (new URLSearchParams(location.search).has("switch")) return;

  fetch("/api/auth/me", { credentials: "same-origin", headers: { Accept: "application/json" } })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (!data || !data.authenticated || !data.redirect) {
        // جلسة قديمة في المتصفح بدون جلسة في السيرفر → تنظيف
        try {
          localStorage.removeItem("user");
        } catch {}
        return;
      }
      if (data.user && data.user.type === "client") return;
      const here = location.pathname.replace(/\.html$/, "");
      const target = data.redirect.replace(/\.html$/, "");
      if (here !== target) location.replace(data.redirect);
    })
    .catch(() => {});
})();
