/* public/js/app/map-picker.js
 * منتقي موقع على الخريطة يُستخدم في صفحات المكاتب والمتاجر وقواعد التوصيل وبوابة التاجر.
 *
 * الخريطة: MapLibre GL (خرائط متجهية Vector تُرسم بكرت الشاشة — سلسة مثل خرائط Google)
 * مع طبقات OpenFreeMap المجانية (بيانات OpenStreetMap، بدون مفتاح API وبدون حدود استخدام).
 * البحث عن مكان: Photon (مجاني، مبني على OpenStreetMap).
 *
 *   const picker = await BSMap.picker(containerEl, { lat, lng, onChange(p) {} });
 *   picker.get() → {lat, lng} | null      picker.set(lat, lng)
 *   picker.view({lat,lng}, zoom)          picker.fitTo([{lat,lng}, ...], maxZoom)
 *   picker.addMarker(p, {color, title}) → {remove()}
 *   picker.drawRoute(geojsonLine | null)  picker.map() → خريطة MapLibre
 * يقبل أيضاً لصق الإحداثيات من خرائط Google بصيغة "15.36, 44.19".
 */
(function () {
  const VER = "5.6.0";
  const LIB_JS = `https://unpkg.com/maplibre-gl@${VER}/dist/maplibre-gl.js`;
  const LIB_CSS = `https://unpkg.com/maplibre-gl@${VER}/dist/maplibre-gl.css`;
  // تشكيل الحروف العربية في أسماء الشوارع والمدن
  const RTL_PLUGIN = "https://unpkg.com/@mapbox/mapbox-gl-rtl-text@0.3.0/dist/mapbox-gl-rtl-text.js";
  const STYLE = "https://tiles.openfreemap.org/styles/liberty";
  const SEARCH = "https://photon.komoot.io/api/";
  const YEMEN = { lat: 15.3694, lng: 44.191, zoom: 6 };
  let loading = null;

  function loadCss(href) {
    if (document.querySelector(`link[href="${href}"]`)) return;
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = href;
    document.head.appendChild(css);
  }

  function load() {
    if (window.maplibregl) return Promise.resolve(window.maplibregl);
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      loadCss(LIB_CSS);
      const s = document.createElement("script");
      s.src = LIB_JS;
      s.onload = () => {
        try {
          if (maplibregl.getRTLTextPluginStatus?.() === "unavailable") Promise.resolve(maplibregl.setRTLTextPlugin(RTL_PLUGIN, true)).catch(() => {});
        } catch { /* بدون الإضافة تبقى الخريطة تعمل */ }
        resolve(window.maplibregl);
      };
      s.onerror = () => {
        loading = null;
        reject(new Error("تعذر تحميل الخريطة، تحقق من الاتصال"));
      };
      document.head.appendChild(s);
    });
    return loading;
  }

  function valid(lat, lng) {
    const a = Number(lat), b = Number(lng);
    return lat !== null && lat !== undefined && lat !== "" && lng !== null && lng !== undefined && lng !== "" && Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180 && !(a === 0 && b === 0)
      ? { lat: Math.round(a * 1e6) / 1e6, lng: Math.round(b * 1e6) / 1e6 }
      : null;
  }

  function parsePair(text) {
    const m = String(text || "").match(/(-?\d+(?:\.\d+)?)\s*[,،\s]\s*(-?\d+(?:\.\d+)?)/);
    return m ? valid(m[1], m[2]) : null;
  }

  const escHtml = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  function dot(color) {
    const d = document.createElement("div");
    d.style.cssText = `width:16px;height:16px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.35)`;
    return d;
  }

  async function searchPlaces(q, near) {
    const u = new URL(SEARCH);
    u.searchParams.set("q", q);
    u.searchParams.set("limit", "6");
    if (near) { u.searchParams.set("lat", near.lat); u.searchParams.set("lon", near.lng); }
    const r = await fetch(u.toString());
    if (!r.ok) return [];
    const j = await r.json();
    return (j.features || []).map((f) => {
      const p = f.properties || {};
      const [lng, lat] = f.geometry?.coordinates || [];
      return { lat, lng, name: p.name || p.street || "", sub: [p.city || p.district, p.state, p.country].filter(Boolean).join("، ") };
    }).filter((x) => valid(x.lat, x.lng));
  }

  async function picker(el, { lat = null, lng = null, height = 280, onChange = null, readonly = false, label = "" } = {}) {
    el.innerHTML = `
      <div style="position:relative">
        <div class="bs-map" style="height:${height}px;border-radius:14px;overflow:hidden;border:1px solid var(--line-strong);background:var(--glass-soft);display:grid;place-items:center;color:var(--muted)">جارٍ تحميل الخريطة…</div>
        ${readonly ? "" : `<div class="bs-map-search" style="position:absolute;top:10px;inset-inline-start:10px;inset-inline-end:54px;z-index:2">
          <input class="input bs-map-q" style="width:100%;box-shadow:0 2px 10px rgba(0,0,0,.15)" placeholder="ابحث عن مكان، شارع أو حي…">
          <div class="bs-map-res" style="display:none;margin-top:4px;background:var(--surface,#fff);border:1px solid var(--line);border-radius:12px;max-height:220px;overflow:auto;box-shadow:0 6px 18px rgba(0,0,0,.15)"></div>
        </div>`}
      </div>
      ${readonly ? "" : `<div style="display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap">
        <input class="input ltr bs-map-coords" style="flex:1;min-width:180px" placeholder="اضغط على الخريطة أو الصق الإحداثيات: 15.3694, 44.1910">
        <button type="button" class="btn ghost xs bs-map-clear">مسح</button>
      </div>
      <div class="hint muted" style="font-size:12px;margin-top:4px">${label || "اضغط على الخريطة أو اسحب الدبوس أو ابحث بالاسم لتحديد الموقع بدقة."}</div>`}`;
    const box = el.querySelector(".bs-map");
    const input = el.querySelector(".bs-map-coords");
    let current = valid(lat, lng);
    let map = null, marker = null, gl = null;
    let styleReady = false, pendingRoute;

    const show = () => { if (input) input.value = current ? `${current.lat}, ${current.lng}` : ""; };
    const emit = () => { show(); if (onChange) onChange(current); };

    function view(p, zoom) {
      if (!map || !p) return;
      map.easeTo({ center: [p.lng, p.lat], zoom: zoom ?? Math.max(map.getZoom(), 15), duration: 600 });
    }

    function place(p, pan = true) {
      current = p;
      if (!map) return;
      if (!p) { if (marker) { marker.remove(); marker = null; } return; }
      if (!marker) {
        marker = new gl.Marker({ color: "#1456c8", draggable: !readonly }).setLngLat([p.lng, p.lat]).addTo(map);
        marker.on("dragend", () => { const ll = marker.getLngLat(); current = valid(ll.lat, ll.lng); emit(); });
      } else marker.setLngLat([p.lng, p.lat]);
      if (pan) view(p);
    }

    function setRoute(geo) {
      if (!map) return;
      if (!styleReady) { pendingRoute = geo; return; }
      const data = geo ? { type: "Feature", properties: {}, geometry: geo } : { type: "FeatureCollection", features: [] };
      const src = map.getSource("bs-route");
      if (src) { src.setData(data); return; }
      map.addSource("bs-route", { type: "geojson", data });
      map.addLayer({ id: "bs-route-casing", type: "line", source: "bs-route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ffffff", "line-width": 8 } });
      map.addLayer({ id: "bs-route", type: "line", source: "bs-route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#1a73e8", "line-width": 5 } });
    }

    show();
    try {
      gl = await load();
      box.innerHTML = "";
      box.style.display = "block";
      const start = current || YEMEN;
      map = new gl.Map({
        container: box,
        style: STYLE,
        center: [start.lng, start.lat],
        zoom: current ? 15 : YEMEN.zoom,
        attributionControl: { compact: true },
        dragRotate: false,
        pitchWithRotate: false,
        fadeDuration: 0,
      });
      map.touchZoomRotate.disableRotation();
      map.addControl(new gl.NavigationControl({ showCompass: false }), "top-right");
      if (!readonly && "geolocation" in navigator) {
        const geo = new gl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: false, showUserLocation: false });
        geo.on("geolocate", (e) => { place(valid(e.coords.latitude, e.coords.longitude), false); emit(); });
        map.addControl(geo, "top-right");
      }
      map.on("load", () => { styleReady = true; if (pendingRoute !== undefined) setRoute(pendingRoute); });
      if (current) place(current, false);
      if (!readonly) map.on("click", (e) => { place(valid(e.lngLat.lat, e.lngLat.lng), false); emit(); });
      // داخل النوافذ المنبثقة يتغير الحجم بعد الفتح
      setTimeout(() => map.resize(), 250);
    } catch (e) {
      box.textContent = e.message;
    }

    if (input) {
      input.addEventListener("change", () => { const p = parsePair(input.value); if (input.value.trim() && !p) { if (window.BS) BS.toast("صيغة الإحداثيات غير صحيحة", "warn"); show(); return; } place(p); emit(); });
      el.querySelector(".bs-map-clear").addEventListener("click", () => { place(null); emit(); });
    }

    // البحث بالاسم
    const q = el.querySelector(".bs-map-q");
    const res = el.querySelector(".bs-map-res");
    if (q && res) {
      let t = null, seq = 0;
      const hide = () => { res.style.display = "none"; };
      q.addEventListener("input", () => {
        clearTimeout(t);
        const text = q.value.trim();
        const pair = parsePair(text);
        if (pair) { hide(); return; }
        if (text.length < 2) { hide(); return; }
        t = setTimeout(async () => {
          const my = ++seq;
          let items = [];
          try {
            const c = map ? map.getCenter() : null;
            items = await searchPlaces(text, c ? { lat: c.lat, lng: c.lng } : YEMEN);
          } catch { items = []; }
          if (my !== seq) return;
          res.innerHTML = items.length
            ? items.map((x, i) => `<div data-i="${i}" style="padding:9px 12px;cursor:pointer;border-bottom:1px solid var(--line)"><b style="font-size:13px">${escHtml(x.name || x.sub)}</b><div class="muted" style="font-size:11.5px">${escHtml(x.sub)}</div></div>`).join("")
            : `<div class="muted" style="padding:10px 12px;font-size:12.5px">لا توجد نتائج</div>`;
          res.style.display = "block";
          res.onclick = (e) => {
            const row = e.target.closest("[data-i]");
            if (!row) return;
            const it = items[Number(row.dataset.i)];
            hide();
            q.value = it.name || it.sub;
            place(valid(it.lat, it.lng), false);
            view(current, 16);
            emit();
          };
        }, 350);
      });
      q.addEventListener("keydown", (e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        const pair = parsePair(q.value);
        if (pair) { hide(); place(pair); emit(); }
      });
      q.addEventListener("blur", () => setTimeout(hide, 200));
    }

    return {
      get: () => current,
      set: (a, b) => { place(valid(a, b)); show(); },
      map: () => map,
      view,
      fitTo(points, maxZoom = 14) {
        const pts = (points || []).map((p) => valid(p?.lat, p?.lng)).filter(Boolean);
        if (!map || !pts.length) return;
        if (pts.length === 1) return view(pts[0], maxZoom);
        const b = new gl.LngLatBounds();
        pts.forEach((p) => b.extend([p.lng, p.lat]));
        map.fitBounds(b, { padding: 40, maxZoom, duration: 600 });
      },
      addMarker(p, opts = {}) {
        if (!map || !p) return null;
        const m = new gl.Marker({ element: dot(opts.color || "#1456c8") }).setLngLat([p.lng, p.lat]).addTo(map);
        if (opts.title) { m.getElement().title = opts.title; m.setPopup(new gl.Popup({ offset: 12, closeButton: false }).setText(opts.title)); }
        return m;
      },
      drawRoute: setRoute,
      refresh: () => map && map.resize(),
    };
  }

  window.BSMap = { picker, load, valid, parsePair, search: searchPlaces, YEMEN };
})();
