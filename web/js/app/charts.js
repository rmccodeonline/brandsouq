// public/js/app/charts.js
// رسوم بيانية SVG خفيفة بلا مكتبات خارجية: خطي/مساحي، أعمدة أفقية، أعمدة زمنية، شريط نسب.
// كل رسم: تلميح عند التمرير/اللمس، مفتاح ألوان للسلاسل المتعددة، وزر "عرض كجدول" (إتاحة).
(function () {
  "use strict";
  const { esc, fmt } = window.BS;
  const NS = "http://www.w3.org/2000/svg";
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const registry = new Set();

  function niceMax(v) {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / p;
    const m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return m * p;
  }
  const short = (v) => fmt.compact(v);
  function dayLabel(d) {
    const dt = new Date(d + "T00:00:00Z");
    return isNaN(dt) ? d : dt.toLocaleDateString("ar-EG", { day: "numeric", month: "short", timeZone: "UTC" });
  }

  function frame(el, { legend = [], table = null }) {
    el.classList.add("chart");
    el.innerHTML = "";
    const head = document.createElement("div");
    head.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap";
    const lg = document.createElement("div");
    lg.className = "legend";
    for (const l of legend) {
      const s = document.createElement("span");
      const i = document.createElement("i");
      if (l.rect) i.className = "rect";
      i.style.background = l.color;
      s.appendChild(i);
      s.appendChild(document.createTextNode(l.label));
      lg.appendChild(s);
    }
    head.appendChild(lg);
    let tableEl = null;
    if (table) {
      const btn = document.createElement("button");
      btn.className = "table-toggle";
      btn.type = "button";
      btn.textContent = "عرض كجدول";
      btn.addEventListener("click", () => {
        const showing = !tableEl.hidden;
        tableEl.hidden = showing;
        svgBox.hidden = !showing;
        btn.textContent = showing ? "عرض كجدول" : "عرض كرسم";
      });
      head.appendChild(btn);
    }
    el.appendChild(head);
    const svgBox = document.createElement("div");
    svgBox.style.position = "relative";
    el.appendChild(svgBox);
    if (table) {
      tableEl = document.createElement("div");
      tableEl.hidden = true;
      tableEl.style.maxHeight = "320px";
      tableEl.style.overflow = "auto";
      const t = document.createElement("table");
      t.className = "chart-table";
      const thead = document.createElement("tr");
      for (const h of table.head) {
        const th = document.createElement("th");
        th.textContent = h;
        thead.appendChild(th);
      }
      t.appendChild(thead);
      for (const row of table.rows) {
        const tr = document.createElement("tr");
        for (const c of row) {
          const td = document.createElement("td");
          td.textContent = c;
          tr.appendChild(td);
        }
        t.appendChild(tr);
      }
      tableEl.appendChild(t);
      el.appendChild(tableEl);
    }
    const tip = document.createElement("div");
    tip.className = "chart-tip";
    svgBox.appendChild(tip);
    return { box: svgBox, tip };
  }

  function svg(w, h) {
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", `0 0 ${w} ${h}`);
    s.setAttribute("role", "img");
    // اتجاه LTR داخلي لتثبيت المحاذاة (النص العربي يُعرض صحيحاً عبر خوارزمية bidi)
    s.setAttribute("direction", "ltr");
    s.style.direction = "ltr";
    return s;
  }
  function node(tag, attrs = {}, parent) {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  }
  function text(parent, x, y, str, cls, anchor = "middle") {
    const t = node("text", { x, y, class: cls, "text-anchor": anchor }, parent);
    t.textContent = str;
    return t;
  }

  function placeTip(tip, box, x, y, title, rows) {
    tip.innerHTML = "";
    const tt = document.createElement("div");
    tt.className = "t-title";
    tt.textContent = title;
    tip.appendChild(tt);
    for (const r of rows) {
      const row = document.createElement("div");
      row.className = "t-row";
      const k = document.createElement("span");
      k.className = "t-key";
      k.style.background = r.color;
      const b = document.createElement("b");
      b.textContent = r.value;
      const l = document.createElement("span");
      l.className = "muted";
      l.textContent = r.label;
      row.append(k, b, l);
      tip.appendChild(row);
    }
    tip.classList.add("show");
    const bw = box.clientWidth;
    const tw = tip.offsetWidth;
    let left = x + 14;
    if (left + tw > bw) left = x - tw - 14;
    tip.style.left = Math.max(0, left) + "px";
    tip.style.top = Math.max(0, y - 10) + "px";
  }

  /* ============================ خطي / مساحي ============================ */
  function line(el, opts) {
    const draw = () => {
      const { data = [], series = [], x = "day", height = 240, format = short, area = true } = opts;
      const colors = series.map((s, i) => css(s.color || `--s${i + 1}`));
      const { box, tip } = frame(el, {
        legend: series.length > 1 ? series.map((s, i) => ({ label: s.name, color: colors[i] })) : [],
        table: { head: ["التاريخ", ...series.map((s) => s.name)], rows: data.map((d) => [dayLabel(d[x]), ...series.map((s) => format(d[s.key]))]) },
      });
      const W = Math.max(320, box.clientWidth || el.clientWidth || 600);
      const H = height;
      const P = { t: 12, r: 8, b: 26, l: 46 };
      const iw = W - P.l - P.r;
      const ih = H - P.t - P.b;
      const max = niceMax(Math.max(1, ...data.flatMap((d) => series.map((s) => Number(d[s.key]) || 0))));
      const s = svg(W, H);
      // المحور يبدأ من اليسار رياضياً لكن القراءة RTL: الأحدث على اليسار
      const X = (i) => P.l + (data.length <= 1 ? iw / 2 : iw - (i / (data.length - 1)) * iw);
      const Y = (v) => P.t + ih - (v / max) * ih;
      for (let g = 0; g <= 4; g++) {
        const v = (max / 4) * g;
        const y = Y(v);
        node("line", { x1: P.l, x2: W - P.r, y1: y, y2: y, class: g === 0 ? "axis-line" : "grid-line" }, s);
        text(s, P.l - 8, y + 4, short(v), "tick", "end");
      }
      const step = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(iw / 70))));
      data.forEach((d, i) => {
        if (i % step === 0 || i === data.length - 1) text(s, X(i), H - 6, dayLabel(d[x]), "tick");
      });
      series.forEach((ser, si) => {
        const pts = data.map((d, i) => [X(i), Y(Number(d[ser.key]) || 0)]);
        if (!pts.length) return;
        const dPath = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("");
        if (area && series.length === 1) {
          node("path", { d: `${dPath}L${pts[pts.length - 1][0]},${Y(0)}L${pts[0][0]},${Y(0)}Z`, fill: colors[si], opacity: 0.1 }, s);
        }
        node("path", { d: dPath, fill: "none", stroke: colors[si], "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round", class: "mark" }, s);
        const last = pts[pts.length - 1];
        node("circle", { cx: last[0], cy: last[1], r: 4, fill: colors[si], stroke: css("--bg"), "stroke-width": 2 }, s);
      });
      const cross = node("line", { y1: P.t, y2: P.t + ih, class: "crosshair", opacity: 0 }, s);
      const dots = series.map((_, si) => node("circle", { r: 4.5, fill: colors[si], stroke: css("--bg"), "stroke-width": 2, opacity: 0 }, s));
      const hit = node("rect", { x: P.l, y: P.t, width: iw, height: ih, class: "hit", tabindex: 0 }, s);
      const at = (clientX) => {
        const r = s.getBoundingClientRect();
        const px = ((clientX - r.left) / r.width) * W;
        let i = Math.round(((iw - (px - P.l)) / iw) * (data.length - 1));
        return Math.max(0, Math.min(data.length - 1, i));
      };
      const show = (i) => {
        if (!data[i]) return;
        const cx = X(i);
        cross.setAttribute("x1", cx);
        cross.setAttribute("x2", cx);
        cross.setAttribute("opacity", 1);
        series.forEach((ser, si) => {
          dots[si].setAttribute("cx", cx);
          dots[si].setAttribute("cy", Y(Number(data[i][ser.key]) || 0));
          dots[si].setAttribute("opacity", 1);
        });
        const r = s.getBoundingClientRect();
        placeTip(tip, box, (cx / W) * r.width, (P.t / H) * r.height, dayLabel(data[i][x]), series.map((ser, si) => ({ color: colors[si], label: ser.name, value: format(data[i][ser.key]) })));
      };
      const hide = () => {
        cross.setAttribute("opacity", 0);
        dots.forEach((d) => d.setAttribute("opacity", 0));
        tip.classList.remove("show");
      };
      let kb = data.length - 1;
      hit.addEventListener("pointermove", (e) => show(at(e.clientX)));
      hit.addEventListener("pointerdown", (e) => show(at(e.clientX)));
      hit.addEventListener("pointerleave", hide);
      hit.addEventListener("focus", () => show((kb = 0)));
      hit.addEventListener("blur", hide);
      hit.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft") show((kb = Math.min(data.length - 1, kb + 1)));
        if (e.key === "ArrowRight") show((kb = Math.max(0, kb - 1)));
      });
      box.insertBefore(s, tip);
    };
    register(el, draw);
  }

  /* ============================ أعمدة أفقية (ترتيب) ============================ */
  function bars(el, opts) {
    const draw = () => {
      const { data = [], format = (v) => fmt.num(v), color = "--s1", valueLabel = "القيمة", max: forcedMax } = opts;
      const c = css(color);
      const { box, tip } = frame(el, { table: { head: ["البند", valueLabel], rows: data.map((d) => [d.label, format(d.value)]) } });
      if (!data.length) {
        box.insertAdjacentHTML("afterbegin", `<div class="empty" style="padding:24px">لا توجد بيانات في هذه الفترة</div>`);
        return;
      }
      const W = Math.max(300, box.clientWidth || 500);
      const rowH = 34;
      const labelW = Math.min(170, W * 0.36);
      const valW = 64;
      const H = data.length * rowH + 4;
      const s = svg(W, H);
      const max = forcedMax || Math.max(1, ...data.map((d) => Number(d.value) || 0));
      const bw = W - labelW - valW - 8;
      data.forEach((d, i) => {
        const y = i * rowH + 6;
        const v = Number(d.value) || 0;
        const len = Math.max(v > 0 ? 3 : 0, (v / max) * bw);
        // RTL: التسمية يميناً والعمود يمتد لليسار
        const xr = W - labelW;
        const label = String(d.label ?? "");
        text(s, W, y + 15, label.length > 22 ? label.slice(0, 21) + "…" : label, "cat-label", "end");
        node("rect", { x: xr - 8 - bw, y: y + 4, width: bw, height: 16, rx: 4, fill: css("--chart-grid") }, s);
        const bar = node("path", { d: barPath(xr - 8 - len, y + 4, len, 16), fill: c, class: "mark" }, s);
        text(s, xr - 14 - len, y + 16, format(v), "bar-label", "end");
        const hit = node("rect", { x: 0, y, width: W, height: rowH, class: "hit", tabindex: 0 }, s);
        const show = () => {
          bar.setAttribute("opacity", 0.8);
          const r = s.getBoundingClientRect();
          placeTip(tip, box, ((xr - len) / W) * r.width, ((y + 4) / H) * r.height, label, [{ color: c, label: valueLabel, value: format(v) }]);
        };
        const hide = () => {
          bar.removeAttribute("opacity");
          tip.classList.remove("show");
        };
        hit.addEventListener("pointerenter", show);
        hit.addEventListener("pointerleave", hide);
        hit.addEventListener("focus", show);
        hit.addEventListener("blur", hide);
      });
      box.insertBefore(s, tip);
    };
    register(el, draw);
  }
  // عمود بنهاية دائرية 4px عند طرف القيمة (يسار) ومربع عند خط الأساس (يمين)
  function barPath(x, y, w, h) {
    const r = Math.min(4, w / 2, h / 2);
    if (w <= 0) return "";
    return `M${x + w},${y}H${x + r}Q${x},${y} ${x},${y + r}V${y + h - r}Q${x},${y + h} ${x + r},${y + h}H${x + w}Z`;
  }

  /* ============================ أعمدة رأسية (ساعات/فئات قصيرة) ============================ */
  function columns(el, opts) {
    const draw = () => {
      const { data = [], format = (v) => fmt.num(v), color = "--s1", valueLabel = "العدد", height = 200 } = opts;
      const c = css(color);
      const { box, tip } = frame(el, { table: { head: ["الفترة", valueLabel], rows: data.map((d) => [d.label, format(d.value)]) } });
      const W = Math.max(300, box.clientWidth || 500);
      const H = height;
      const P = { t: 10, r: 6, b: 24, l: 36 };
      const iw = W - P.l - P.r;
      const ih = H - P.t - P.b;
      const max = niceMax(Math.max(1, ...data.map((d) => Number(d.value) || 0)));
      const s = svg(W, H);
      for (let g = 0; g <= 3; g++) {
        const y = P.t + ih - (g / 3) * ih;
        node("line", { x1: P.l, x2: W - P.r, y1: y, y2: y, class: g === 0 ? "axis-line" : "grid-line" }, s);
        text(s, P.l - 6, y + 4, short((max / 3) * g), "tick", "end");
      }
      const slot = iw / Math.max(1, data.length);
      const bw = Math.min(24, slot - 2);
      const step = Math.max(1, Math.ceil(data.length / Math.floor(iw / 34)));
      data.forEach((d, i) => {
        const v = Number(d.value) || 0;
        const h = (v / max) * ih;
        const x = P.l + iw - (i + 1) * slot + (slot - bw) / 2;
        const y = P.t + ih - h;
        const r = Math.min(4, bw / 2, h);
        const bar = node("path", { d: h > 0 ? `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + bw - r}Q${x + bw},${y} ${x + bw},${y + r}V${y + h}Z` : "", fill: c, class: "mark" }, s);
        if (i % step === 0) text(s, x + bw / 2, H - 6, d.label, "tick");
        const hit = node("rect", { x: x - (slot - bw) / 2, y: P.t, width: slot, height: ih, class: "hit", tabindex: 0 }, s);
        const show = () => {
          bar.setAttribute("opacity", 0.8);
          const rr = s.getBoundingClientRect();
          placeTip(tip, box, ((x + bw) / W) * rr.width, (y / H) * rr.height, d.label, [{ color: c, label: valueLabel, value: format(v) }]);
        };
        const hide = () => {
          bar.removeAttribute("opacity");
          tip.classList.remove("show");
        };
        hit.addEventListener("pointerenter", show);
        hit.addEventListener("pointerleave", hide);
        hit.addEventListener("focus", show);
        hit.addEventListener("blur", hide);
      });
      box.insertBefore(s, tip);
    };
    register(el, draw);
  }

  /* ============================ شريط نسب (جزء من كل) ============================ */
  // tone: ok | warn | bad | info | neutral  ← تُستخدم لألوان الحالة مع التسمية دائماً
  function share(el, { data = [], format = (v) => fmt.num(v) }) {
    const draw = () => {
      const total = data.reduce((a, d) => a + (Number(d.value) || 0), 0);
      el.innerHTML = "";
      if (!total) {
        el.innerHTML = `<div class="empty" style="padding:24px">لا توجد بيانات في هذه الفترة</div>`;
        return;
      }
      const toneVar = { ok: "--ok", warn: "--warn", bad: "--bad", info: "--info", neutral: "--faint" };
      const colorOf = (d, i) => css(d.tone ? toneVar[d.tone] : `--s${(i % 3) + 1}`);
      const bar = document.createElement("div");
      bar.className = "stackbar";
      bar.setAttribute("role", "img");
      const lg = document.createElement("div");
      lg.className = "stack-legend";
      data.forEach((d, i) => {
        const v = Number(d.value) || 0;
        if (!v) return;
        const seg = document.createElement("span");
        seg.style.flex = String(v);
        seg.style.background = colorOf(d, i);
        seg.title = `${d.label}: ${format(v)}`;
        bar.appendChild(seg);
        const row = document.createElement("div");
        row.className = "row";
        const sw = document.createElement("span");
        sw.className = "sw";
        sw.style.background = colorOf(d, i);
        const g = document.createElement("span");
        g.className = "grow";
        g.textContent = d.label;
        const b = document.createElement("b");
        b.textContent = format(v);
        const p = document.createElement("span");
        p.className = "muted";
        p.style.minWidth = "48px";
        p.style.textAlign = "left";
        p.textContent = `${Math.round((v / total) * 100)}%`;
        row.append(sw, g, b, p);
        lg.appendChild(row);
      });
      el.append(bar, lg);
    };
    register(el, draw);
  }

  /* ============================ خط مصغر داخل KPI ============================ */
  function spark(el, values, color = "--s1") {
    const draw = () => {
      const W = 120;
      const H = 34;
      const max = Math.max(1, ...values);
      const s = svg(W, H);
      s.style.width = "100%";
      s.style.height = H + "px";
      const pts = values.map((v, i) => [W - (i / Math.max(1, values.length - 1)) * W, H - 3 - (v / max) * (H - 6)]);
      node("path", { d: pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(""), fill: "none", stroke: css(color), "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" }, s);
      el.innerHTML = "";
      el.appendChild(s);
    };
    register(el, draw);
  }

  function register(el, draw) {
    el._draw = draw;
    registry.add(el);
    draw();
  }
  const redrawAll = () => registry.forEach((el) => (el.isConnected ? el._draw() : registry.delete(el)));
  document.addEventListener("bs:theme", () => setTimeout(redrawAll, 30));
  let rt;
  window.addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(redrawAll, 150);
  });

  window.BSCharts = { line, bars, columns, share, spark, redrawAll };
})();
