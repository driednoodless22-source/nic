(function (g) {
  const CATS = ["เครื่องประดับ", "ของตกแต่งบ้าน", "ผ้าและงานเย็บ", "เซรามิก", "เทียนและสบู่", "อื่นๆ"];
  const ph = (c, e) => "data:image/svg+xml;utf8," + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500"><rect width="100%" height="100%" fill="${c}"/><text x="50%" y="58%" text-anchor="middle" font-size="130">${e}</text></svg>`);

  function seed(x) {
    const db = x.db;
    if (db.users.length) return;
    const mk = (name, email, role, extra = {}) => {
      const salt = x.rand();
      const u = { id: x.rand(), name, email, role, salt, hash: x.hash("1234" + salt), createdAt: new Date().toISOString(), ...extra };
      db.users.push(u); return u;
    };
    mk("ผู้ดูแลระบบ", "admin@demo.com", "admin");
    const a = mk("คุณนิดา", "seller@demo.com", "seller", { shopName: "บ้านฝ้ายสาน" });
    const c = mk("คุณอาร์ม", "seller2@demo.com", "seller", { shopName: "ครามมือ" });
    mk("คุณมะลิ", "buyer@demo.com", "buyer");
    mk("คุณต้นกล้า", "pending@demo.com", "buyer", { application: { status: "pending", shopName: "ต้นกล้างานไม้", about: "แกะสลักช้อนไม้และเขียงไม้มะม่วง", phone: "0812345678", at: new Date().toISOString() } });
    [[a, "ผ้าเช็ดหน้าปักมือ", 120, "ผ้าและงานเย็บ", "ผ้าฝ้ายออร์แกนิก ปักลายใบไม้ ขนาด 30x30 ซม.", "#efe9df", "🧵", 10],
     [a, "กระเป๋าผ้าลินินย้อมธรรมชาติ", 390, "ผ้าและงานเย็บ", "ย้อมด้วยใบมะม่วง ใส่ของได้พอดี A4 ซักมือได้", "#e4dccd", "👜", 4],
     [c, "แก้วเซรามิกปั้นมือ", 280, "เซรามิก", "เคลือบด้าน จุ 250 มล. แต่ละใบลายไม่เหมือนกัน", "#dfe6e6", "☕", 6],
     [c, "เทียนหอมไขถั่วเหลือง", 190, "เทียนและสบู่", "กลิ่นไม้ซีดาร์ เผาไหม้ได้ประมาณ 30 ชั่วโมง", "#f1e8d9", "🕯️", 12],
     [c, "ต่างหูดินเผาทรงใบไม้", 150, "เครื่องประดับ", "เบาสบายหู ตะขอสแตนเลสไม่ก่อให้เกิดการแพ้", "#ead9cf", "🌿", 8],
    ].forEach(([s, name, price, category, description, col, em, stock]) =>
      db.products.push({ id: x.rand(), sellerId: s.id, sellerName: s.shopName, name, price, category, description, image: ph(col, em), stock }));
  }

  const pv = (b) => {
    if (!b.name || !String(b.name).trim()) return "กรุณากรอกชื่อสินค้า";
    if (b.price === "" || b.price == null || isNaN(b.price) || +b.price < 0) return "ราคาต้องเป็นตัวเลขที่ไม่ติดลบ";
    if (String(b.image || "").length > 45000) return "รูปภาพใหญ่เกินไป กรุณาเลือกรูปที่เล็กลง";
  };
  const pc = (b) => ({
    name: String(b.name).trim().slice(0, 120), price: +b.price,
    category: CATS.includes(b.category) ? b.category : "อื่นๆ",
    description: String(b.description || "").slice(0, 1000), image: String(b.image || ""),
    stock: Math.max(0, parseInt(b.stock) || 0),
  });

  function handle(x, m, path, q, b, token) {
    const db = x.db, me = db.users.find((u) => u.id === db.sessions[token]) || null;
    const R = (data, status = 200) => ({ status, data }), E = (t, s = 400) => R({ error: t }, s);
    const pub = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, shopName: u.shopName || "", application: u.application || null });
    const s = path.split("/").filter(Boolean), r = s[0], id = s[1];
    const login = (u) => { const t = x.rand() + x.rand(); db.sessions[t] = u.id; return R({ token: t, user: pub(u) }); };

    // ---- บัญชี ----
    if (r === "register" && m === "POST") {
      const name = String(b.name || "").trim(), email = String(b.email || "").trim().toLowerCase();
      if (!name) return E("กรุณากรอกชื่อ");
      if (!/^\S+@\S+\.\S+$/.test(email)) return E("รูปแบบอีเมลไม่ถูกต้อง");
      if (String(b.password || "").length < 4) return E("รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร");
      if (db.users.some((u) => u.email === email)) return E("อีเมลนี้ถูกใช้แล้ว", 409);
      const salt = x.rand();
      const u = { id: x.rand(), name, email, role: "buyer", salt, hash: x.hash(b.password + salt), createdAt: new Date().toISOString() }; // สมัครใหม่เป็นผู้ใช้ทั่วไปเสมอ
      db.users.push(u); return login(u);
    }
    if (r === "login" && m === "POST") {
      const u = db.users.find((u) => u.email === String(b.email || "").trim().toLowerCase());
      if (!u || u.hash !== x.hash(String(b.password || "") + u.salt)) return E("อีเมลหรือรหัสผ่านไม่ถูกต้อง", 401);
      return login(u);
    }
    if (r === "logout") { delete db.sessions[token]; return R({ ok: true }); }
    if (r === "me") return R(me ? pub(me) : null);

    // ---- ผู้ใช้ทั่วไปสมัครเป็นผู้ขาย ----
    if (r === "seller" && id === "apply" && m === "POST") {
      if (!me) return E("กรุณาเข้าสู่ระบบ", 401);
      if (me.role !== "buyer") return E("บัญชีนี้สมัครเป็นผู้ขายไม่ได้", 403);
      if (me.application && me.application.status === "pending") return E("คำขอของคุณกำลังรอการอนุมัติ");
      const shopName = String(b.shopName || "").trim(), phone = String(b.phone || "").trim();
      if (!shopName) return E("กรุณากรอกชื่อร้าน");
      if (!phone) return E("กรุณากรอกเบอร์โทร");
      me.application = { status: "pending", shopName: shopName.slice(0, 60), about: String(b.about || "").slice(0, 500), phone: phone.slice(0, 30), at: new Date().toISOString() };
      return R(pub(me));
    }

    // ---- แอดมิน ----
    if (r === "admin") {
      if (!me || me.role !== "admin") return E("เฉพาะแอดมินเท่านั้น", 403);
      if (id === "overview" && m === "GET") return R({
        stats: { users: db.users.filter((u) => u.role !== "admin").length, sellers: db.users.filter((u) => u.role === "seller").length,
          products: db.products.length, orders: db.orders.length, revenue: db.orders.reduce((t, o) => t + o.total, 0) },
        applications: db.users.filter((u) => u.application && u.application.status === "pending").map(pub),
        users: db.users.map(pub), products: db.products, orders: db.orders.slice().reverse() });
      if (id === "applications" && m === "POST") {
        const u = db.users.find((u) => u.id === s[2]);
        if (!u || !u.application || u.application.status !== "pending") return E("ไม่พบคำขอที่รออนุมัติ", 404);
        if (s[3] === "approve") { u.role = "seller"; u.shopName = u.application.shopName; u.application = null; }
        else if (s[3] === "reject") u.application = { ...u.application, status: "rejected" };
        else return E("ไม่พบ API", 404);
        return R(pub(u));
      }
    }

    // ---- สินค้า ----
    if (r === "products") {
      if (!id && m === "GET") {
        const l = db.products.filter((p) =>
          (p.name + p.description + p.sellerName).toLowerCase().includes((q.q || "").toLowerCase()) &&
          (!q.category || p.category === q.category) && (!q.min || p.price >= +q.min) && (!q.max || p.price <= +q.max) &&
          (q.mine !== "1" || (me && p.sellerId === me.id))).reverse();
        if (q.sort === "price_asc") l.sort((a, c) => a.price - c.price);
        if (q.sort === "price_desc") l.sort((a, c) => c.price - a.price);
        return R(l);
      }
      if (!id && m === "POST") {
        if (!me) return E("กรุณาเข้าสู่ระบบ", 401);
        if (me.role !== "seller") return E("ต้องสมัครเป็นผู้ขายและได้รับอนุมัติก่อนจึงจะลงขายสินค้าได้", 403);
        const e = pv(b); if (e) return E(e);
        const p = { id: x.rand(), sellerId: me.id, sellerName: me.shopName || me.name, ...pc(b) };
        db.products.push(p); return R(p, 201);
      }
      const i = db.products.findIndex((p) => p.id === id);
      if (i < 0) return E("ไม่พบสินค้า", 404);
      const p = db.products[i];
      if (m === "GET") return R(p);
      const owner = me && p.sellerId === me.id;
      if (m === "PUT") {
        if (!owner) return E("แก้ไขได้เฉพาะสินค้าของร้านตัวเอง", 403);
        const e = pv(b); if (e) return E(e); db.products[i] = { ...p, ...pc(b) }; return R(db.products[i]);
      }
      if (m === "DELETE") {
        if (!owner && !(me && me.role === "admin")) return E("ลบได้เฉพาะสินค้าของร้านตัวเอง (หรือแอดมิน)", 403);
        db.products.splice(i, 1); return R({ ok: true });
      }
    }

    // ---- คำสั่งซื้อ ----
    if (r === "orders") {
      if (!me) return E("กรุณาเข้าสู่ระบบ", 401);
      if (m === "GET") {
        const l = db.orders.slice().reverse();
        if (q.as === "all") return me.role === "admin" ? R(l) : E("เฉพาะแอดมินเท่านั้น", 403);
        if (q.as === "seller") {
          if (me.role !== "seller") return E("เฉพาะผู้ขายเท่านั้น", 403);
          return R(l.map((o) => {
            const it = o.items.filter((i) => i.sellerId === me.id);
            return it.length ? { ...o, items: it, total: it.reduce((t, i) => t + i.price * i.qty, 0) } : null;
          }).filter(Boolean));
        }
        return R(l.filter((o) => o.buyerId === me.id)); // ประวัติที่ตัวเองซื้อ
      }
      if (m === "POST") {
        if (me.role === "admin") return E("บัญชีแอดมินสั่งซื้อไม่ได้", 403);
        const c = b.customer || {};
        if (!c.name || !c.phone || !c.address || !(b.items || []).length) return E("กรุณากรอกชื่อ เบอร์โทร ที่อยู่ และเลือกสินค้าอย่างน้อย 1 ชิ้น");
        const lines = [];
        for (const it of b.items) {
          const p = db.products.find((p) => p.id === it.id), n = +it.qty;
          if (!p || !(n > 0) || p.stock < n) return E(`สินค้า "${p ? p.name : ""}" มีไม่พอ`);
          if (p.sellerId === me.id) return E("ซื้อสินค้าของร้านตัวเองไม่ได้");
          lines.push({ productId: p.id, name: p.name, price: p.price, qty: n, sellerId: p.sellerId, sellerName: p.sellerName });
        }
        lines.forEach((l) => (db.products.find((p) => p.id === l.productId).stock -= l.qty));
        const o = { id: x.rand(), buyerId: me.id, buyerName: me.name, customer: { name: c.name, phone: c.phone, address: c.address },
          items: lines, total: lines.reduce((t, l) => t + l.price * l.qty, 0), createdAt: new Date().toISOString() };
        db.orders.push(o); return R(o, 201);
      }
    }
    return E("ไม่พบ API", 404);
  }

  const api = { CATS, seed, handle };
  g.ShopCore = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

const CONFIG = window.CONFIG || {};
const REMOTE = /^https:\/\/script\.google\.com\//.test(CONFIG.SHEETS_URL || "");
const CTX = { db: null, rand: () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4), hash: (s) => { let h = 5381; for (const c of s) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return "h" + h; } };
const fresh = () => ({ users: [], products: [], orders: [], sessions: {} });
const persist = () => { try { localStorage.setItem("demo_db", JSON.stringify(CTX.db)); } catch (e) {} };
const reqParts = (url, init) => { const u = new URL(url, "http://x"); return { method: init.method || "GET", path: u.pathname.replace(/^\/api/, ""), query: Object.fromEntries(u.searchParams), body: init.body ? JSON.parse(init.body) : {}, token: (init.headers || {}).Authorization || "" }; };
if (REMOTE) {
  // ส่งทุกคำขอไปที่ Google Apps Script (ใส่ token ใน body เพื่อไม่ให้เบราว์เซอร์ส่ง preflight)
  window.transport = async (url, init = {}) => {
    let r;
    try { r = await (await fetch(CONFIG.SHEETS_URL, { method: "POST", body: JSON.stringify(reqParts(url, init)) })).json(); }
    catch (e) { throw new Error("เชื่อมต่อ Google Sheet ไม่สำเร็จ ตรวจสอบลิงก์ใน config.js และการตั้งค่าสิทธิ์ Anyone"); }
    return { ok: r.status < 400, json: async () => r.data };
  };
} else {
  try { CTX.db = JSON.parse(localStorage.getItem("demo_db")); } catch (e) {}
  if (!CTX.db || !CTX.db.users || !CTX.db.users.some((u) => u.role === "admin")) CTX.db = fresh();
  ShopCore.seed(CTX);
  window.transport = async (url, init = {}) => {
    const q = reqParts(url, init), r = ShopCore.handle(CTX, q.method, q.path, q.query, q.body, q.token);
    if (q.method !== "GET") persist();
    return { ok: r.status < 400, json: async () => r.data };
  };
}
const $ = (s) => document.querySelector(s);
const baht = (n) => "฿" + Number(n).toLocaleString("th-TH");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const PH = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="100%" height="100%" fill="#efe9df"/></svg>');
const img = (p, c = "") => `<img class="${c}" src="${esc(p.image) || PH}" alt="${esc(p.name)}" onerror="this.onerror=null;this.src='${PH}'">`;
const CATS = ["เครื่องประดับ", "ของตกแต่งบ้าน", "ผ้าและงานเย็บ", "เซรามิก", "เทียนและสบู่", "อื่นๆ"];
const ROLE_TH = { buyer: "ผู้ใช้ทั่วไป", seller: "ผู้ขาย", admin: "แอดมิน" };
const AREA = { shop: "user", orders: "user", apply: "user", seller: "seller", admin: "admin" };
const AREA_TH = { user: "ส่วนผู้ใช้", seller: "ส่วนผู้ขาย", admin: "ส่วนแอดมิน" };
const call = window.transport || ((u, i) => fetch(u, i));
const D = $("#dlg");
let token = "", user = null, cart = [], view = "shop", mine = [];
const store = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
try { token = localStorage.getItem("tk") || ""; cart = JSON.parse(localStorage.getItem("cart") || "[]"); } catch (e) {}

let busy = 0;
async function api(p, o = {}) {
  document.body.classList.add("busy"); busy++;
  try { return await api0(p, o); } finally { if (--busy <= 0) document.body.classList.remove("busy"); }
}
async function api0(p, o = {}) {
  const r = await call("/api" + p, { method: o.method || "GET", headers: { "Content-Type": "application/json", Authorization: token }, body: o.body ? JSON.stringify(o.body) : undefined });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || "เกิดข้อผิดพลาด");
  return d;
}
function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 2800); }
const openDlg = (h) => { $("#dlgBody").innerHTML = h; if (!D.open) D.showModal(); };
const closeDlg = () => D.close();
const saveCart = () => { store("cart", JSON.stringify(cart)); nav(); };
const canBuy = (p) => p.stock > 0 && user?.role !== "admin" && p.sellerId !== user?.id;

function nav() {
  const n = cart.reduce((s, i) => s + i.qty, 0), r = user?.role, a = user?.application;
  $("#nav").innerHTML = `<button class="tl" onclick="go('shop')">ร้านค้า</button>` +
    (r && r !== "admin" ? `<button class="tl" onclick="go('orders')">คำสั่งซื้อของฉัน</button>` : "") +
    (r === "buyer" ? `<button class="tl" onclick="go('apply')">${a?.status === "pending" ? "คำขอเป็นผู้ขาย (รออนุมัติ)" : "สมัครเป็นผู้ขาย"}</button>` : "") +
    (r === "seller" ? `<button class="tl" onclick="go('seller')">ศูนย์ผู้ขาย</button>` : "") +
    (r === "admin" ? `<button class="tl" onclick="go('admin')">ศูนย์แอดมิน</button>` : "") +
    (r !== "admin" ? `<button class="tl" onclick="showCart()">ตะกร้า (${n})</button>` : "") +
    (user ? `<span class="who">${esc(user.shopName || user.name)}<span class="badge">${ROLE_TH[r]}</span></span><button class="tl" onclick="logout()">ออกจากระบบ</button>`
      : `<button class="tl" onclick="authDlg('login')">เข้าสู่ระบบ</button><button class="btn sm" onclick="authDlg('register')">สมัครสมาชิก</button>`);
}
window.go = async (v) => {
  if (token && (!user || v !== "shop")) { try { user = await api("/me"); } catch (e) {} }
  if (!user) token = "";
  if ((v === "orders" || v === "apply" || v === "seller") && !user) { authDlg("login"); return toast("กรุณาเข้าสู่ระบบก่อน"); }
  if (v === "seller" && user.role !== "seller") { toast(user.role === "admin" ? "ส่วนผู้ขายสำหรับผู้ขายเท่านั้น" : "ต้องสมัครเป็นผู้ขายและได้รับอนุมัติก่อน"); v = user.role === "admin" ? "admin" : "apply"; }
  if (v === "admin" && user?.role !== "admin") { toast("ส่วนแอดมินสำหรับผู้ดูแลระบบเท่านั้น"); v = "shop"; }
  if ((v === "orders" || v === "apply") && user.role === "admin") { toast("บัญชีแอดมินไม่มีหน้านี้"); v = "admin"; }
  view = v; nav();
  document.body.dataset.area = AREA[v]; $("#area").textContent = AREA_TH[AREA[v]];
  $("#shopView").hidden = v !== "shop"; $("#page").hidden = v === "shop";
  try { await ({ shop: loadProducts, seller: renderSeller, admin: renderAdmin, orders: renderOrders, apply: renderApply })[v](); } catch (e) { toast(e.message); }
  window.scrollTo(0, 0);
};
window.quick = async (email) => {
  if (token) { try { await api("/logout", { method: "POST" }); } catch (e) {} }
  try {
    const r = await api("/login", { method: "POST", body: { email, password: "1234" } });
    token = r.token; user = r.user; store("tk", token); cart = []; saveCart(); toast("เข้าสู่ระบบเป็น " + (user.shopName || user.name));
    go(user.role === "admin" ? "admin" : user.role === "seller" ? "seller" : "shop");
  } catch (e) { toast(e.message); }
};

/* ================= ส่วนผู้ใช้: ร้านค้า ================= */
async function loadProducts() {
  const q = new URLSearchParams({ q: $("#q").value, category: $("#category").value, min: $("#min").value, max: $("#max").value, sort: $("#sort").value });
  const list = await api("/products?" + q);
  $("#info").textContent = `พบ ${list.length} รายการ`;
  $("#grid").innerHTML = list.length ? list.map((p) => `<article class="card">
    <div onclick="showDetail('${p.id}')">${img(p, "pic")}</div><h3>${esc(p.name)}</h3><div class="by">โดย ${esc(p.sellerName)}</div>
    <div class="row2"><span class="price">${baht(p.price)}</span>${p.stock <= 0 ? '<span class="sold">หมดแล้ว</span>' : p.sellerId === user?.id ? '<span class="muted">ของร้านคุณ</span>' : canBuy(p) ? `<button class="ghost" onclick="addToCart('${p.id}')">ใส่ตะกร้า</button>` : ""}</div></article>`).join("")
    : '<p class="empty">ไม่พบสินค้าที่ตรงกัน ลองเปลี่ยนคำค้นหรือล้างตัวกรอง</p>';
}
$("#category").innerHTML = '<option value="">ทุกหมวดหมู่</option>' + CATS.map((c) => `<option>${c}</option>`).join("");
let tm; ["q", "min", "max"].forEach((i) => $("#" + i).addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(loadProducts, 300); }));
["category", "sort"].forEach((i) => $("#" + i).addEventListener("change", loadProducts));
window.sellCta = () => !user ? (authDlg("register"), toast("สมัครสมาชิกก่อน แล้วค่อยสมัครเป็นผู้ขาย")) : user.role === "buyer" ? go("apply") : user.role === "seller" ? go("seller") : toast("บัญชีแอดมินลงขายไม่ได้");
window.showDetail = async (id) => {
  const p = await api("/products/" + id);
  openDlg(`<div class="detail stack">${img(p)}<span class="muted">${esc(p.category)} · โดย ${esc(p.sellerName)} · เหลือ ${p.stock} ชิ้น</span>
    <h2 style="margin:0">${esc(p.name)}</h2><span class="price">${baht(p.price)}</span><p>${esc(p.description) || "ไม่มีรายละเอียดเพิ่มเติม"}</p>
    ${canBuy(p) ? `<button class="btn" onclick="addToCart('${p.id}');closeDlg()">ใส่ตะกร้า</button>` : ""}<button class="ghost" onclick="closeDlg()">ปิด</button></div>`);
};

/* ---------- สมัคร / เข้าสู่ระบบ ---------- */
window.authDlg = (mode) => {
  const L = mode === "login";
  openDlg(`<h2>${L ? "เข้าสู่ระบบ" : "สมัครสมาชิก"}</h2><form class="stack" data-f="${mode}">
    ${L ? "" : '<input name="name" placeholder="ชื่อของคุณ" required>'}
    <input name="email" type="email" placeholder="อีเมล" required><input name="password" type="password" placeholder="รหัสผ่าน (อย่างน้อย 4 ตัว)" required>
    <button class="btn">${L ? "เข้าสู่ระบบ" : "สมัครสมาชิก"}</button></form>
    <p class="muted">${L ? `ยังไม่มีบัญชี? <a href="#" onclick="authDlg('register');return false">สมัครสมาชิก</a>` : `สมัครแล้วเป็นผู้ใช้ทั่วไป หากอยากขายของ สมัครเป็นผู้ขายได้ภายหลัง<br>มีบัญชีแล้ว? <a href="#" onclick="authDlg('login');return false">เข้าสู่ระบบ</a>`}</p>`);
};
window.logout = async () => { try { if (token) await api("/logout", { method: "POST" }); } catch (e) {} token = ""; user = null; store("tk", ""); toast("ออกจากระบบแล้ว"); go("shop"); };

/* ---------- ตะกร้า / สั่งซื้อ ---------- */
window.addToCart = async (id) => {
  const p = await api("/products/" + id), it = cart.find((c) => c.id === id);
  if (!canBuy(p)) return toast("ซื้อสินค้านี้ไม่ได้");
  if ((it?.qty || 0) >= p.stock) return toast("สินค้าชิ้นนี้มีไม่พอในสต็อก");
  it ? it.qty++ : cart.push({ id, qty: 1 }); saveCart(); toast("เพิ่มลงตะกร้าแล้ว");
};
window.changeQty = async (id, d) => {
  const it = cart.find((c) => c.id === id), p = await api("/products/" + id);
  it.qty = Math.min(it.qty + d, p.stock); if (it.qty <= 0) cart = cart.filter((c) => c.id !== id);
  saveCart(); showCart();
};
window.showCart = async () => {
  const rows = [];
  for (const c of cart) { try { rows.push({ ...c, p: await api("/products/" + c.id) }); } catch (e) {} }
  cart = rows.map(({ id, qty }) => ({ id, qty })); saveCart();
  const total = rows.reduce((s, r) => s + r.p.price * r.qty, 0);
  const who = !user ? `<p class="muted">กรุณา <a href="#" onclick="authDlg('login');return false">เข้าสู่ระบบ</a> หรือ <a href="#" onclick="authDlg('register');return false">สมัครสมาชิก</a> ก่อนสั่งซื้อ</p>`
    : `<form class="stack" data-f="checkout"><input name="name" placeholder="ชื่อผู้รับ" value="${esc(user.name)}" required><input name="phone" type="tel" placeholder="เบอร์โทร" required><textarea name="address" rows="3" placeholder="ที่อยู่จัดส่ง" required></textarea><button class="btn">ยืนยันสั่งซื้อ</button></form>`;
  openDlg(`<h2>ตะกร้าสินค้า</h2>` + (rows.length ? rows.map((r) => `<div class="line">${img(r.p)}<div class="grow">${esc(r.p.name)}<br><span class="muted">${esc(r.p.sellerName)} · ${baht(r.p.price)}</span></div>
    <div class="qty"><button onclick="changeQty('${r.id}',-1)" aria-label="ลด">−</button> ${r.qty} <button onclick="changeQty('${r.id}',1)" aria-label="เพิ่ม">+</button></div></div>`).join("") + `<p class="total">รวม ${baht(total)}</p>${who}`
    : '<p class="empty">ตะกร้ายังว่าง เลือกของที่ชอบได้เลย</p>') + `<button class="ghost" onclick="closeDlg()" style="margin-top:.8rem">ปิด</button>`);
};

/* ---------- ประวัติคำสั่งซื้อของตัวเอง ---------- */
const dt = (o) => new Date(o.createdAt).toLocaleString("th-TH");
const orderHtml = (o, mode) => `<div class="order"><div class="meta">${dt(o)}${mode !== "buy" ? ` · ผู้ซื้อ ${esc(o.customer.name)} โทร ${esc(o.customer.phone)}<br>จัดส่ง: ${esc(o.customer.address)}` : ""}</div>
  ${o.items.map((i) => `<div>${esc(i.name)} × ${i.qty} <span class="muted">${mode === "sell" ? "" : "โดย " + esc(i.sellerName) + " · "}${baht(i.price * i.qty)}</span></div>`).join("")}<strong>รวม ${baht(o.total)}</strong></div>`;
async function renderOrders() {
  const os = await api("/orders");
  $("#page").innerHTML = `<div class="bar"><h2>คำสั่งซื้อของฉัน</h2></div>` + (os.length ? os.map((o) => orderHtml(o, "buy")).join("") : '<p class="empty">ยังไม่มีคำสั่งซื้อ ไปเลือกของที่ชอบได้เลย</p>');
}

/* ---------- สมัครเป็นผู้ขาย ---------- */
function renderApply() {
  const a = user.application;
  let body;
  if (user.role === "seller") body = `<div class="notice">คุณเป็นผู้ขายแล้ว (ร้าน ${esc(user.shopName)})<br><button class="btn" style="margin-top:.8rem" onclick="go('seller')">ไปที่ศูนย์ผู้ขาย</button></div>`;
  else if (a?.status === "pending") body = `<div class="notice"><b>ส่งคำขอแล้ว รอแอดมินอนุมัติ</b><br>ชื่อร้าน: ${esc(a.shopName)} · โทร ${esc(a.phone)}<br><span class="muted">${esc(a.about)}</span><br><span class="muted">เมื่ออนุมัติแล้ว เมนู "ศูนย์ผู้ขาย" จะปรากฏขึ้น</span></div>`;
  else body = (a?.status === "rejected" ? '<div class="notice" style="margin-bottom:1rem">คำขอครั้งก่อนไม่ผ่านการอนุมัติ แก้ไขข้อมูลแล้วสมัครใหม่ได้</div>' : "") +
    `<form class="stack" data-f="apply" style="max-width:480px"><input name="shopName" placeholder="ชื่อร้าน" value="${esc(a?.shopName)}" required><input name="phone" type="tel" placeholder="เบอร์โทรติดต่อ" value="${esc(a?.phone)}" required>
    <textarea name="about" rows="4" placeholder="เล่าสั้นๆ ว่าคุณทำสินค้าอะไร">${esc(a?.about)}</textarea><button class="btn">ส่งคำขอเป็นผู้ขาย</button></form>`;
  $("#page").innerHTML = `<div class="bar"><h2>สมัครเป็นผู้ขาย</h2></div>${body}`;
}

/* ================= ส่วนผู้ขาย ================= */
async function renderSeller() {
  const [ps, os] = await Promise.all([api("/products?mine=1"), api("/orders?as=seller")]); mine = ps;
  $("#page").innerHTML = `<div class="bar"><h2>ศูนย์ผู้ขาย · ${esc(user.shopName)}</h2><button class="btn" onclick="prodForm()">ลงขายสินค้าใหม่</button></div>` +
    (ps.length ? ps.map((p) => `<div class="line">${img(p)}<div class="grow">${esc(p.name)}<br><span class="muted">${baht(p.price)} · เหลือ ${p.stock}</span></div>
      <button class="ghost" onclick="prodForm('${p.id}')">แก้ไข</button><button class="ghost danger" onclick="delProd('${p.id}',this)">ลบ</button></div>`).join("")
      : '<p class="empty">ร้านของคุณยังไม่มีสินค้า กด "ลงขายสินค้าใหม่" เพื่อเริ่มต้น</p>') +
    `<h3 class="sec">คำสั่งซื้อที่ได้รับ</h3>` + (os.length ? os.map((o) => orderHtml(o, "sell")).join("") : '<p class="empty">ยังไม่มีคำสั่งซื้อ</p>');
}
window.prodForm = (id) => {
  const p = mine.find((x) => x.id === id) || { name: "", price: "", stock: 1, category: CATS[0], description: "", image: "" };
  openDlg(`<h2>${id ? "แก้ไขสินค้า" : "ลงขายสินค้าใหม่"}</h2><form class="stack" data-f="product"><input type="hidden" name="id" value="${esc(id || "")}"><input type="hidden" name="image" value="${esc(p.image)}">
    <input name="name" placeholder="ชื่อสินค้า" value="${esc(p.name)}" required>
    <div class="two"><input name="price" type="number" min="0" placeholder="ราคา (บาท)" value="${esc(p.price)}" required><input name="stock" type="number" min="0" placeholder="จำนวน" value="${esc(p.stock)}"></div>
    <select name="category">${CATS.map((c) => `<option ${c === p.category ? "selected" : ""}>${c}</option>`).join("")}</select>
    <textarea name="description" rows="3" placeholder="รายละเอียด วัสดุ ขนาด วิธีดูแล">${esc(p.description)}</textarea>
    <label class="muted">รูปสินค้า<input id="file" type="file" accept="image/*"></label><img id="prev" class="prev" src="${esc(p.image) || PH}" alt="ตัวอย่างรูป">
    <div class="two"><button class="btn">${id ? "บันทึกการแก้ไข" : "ลงขาย"}</button><button type="button" class="ghost" onclick="closeDlg()">ยกเลิก</button></div></form>`);
};
window.delProd = async (id, b) => {
  if (b.dataset.arm !== "1") { b.dataset.arm = "1"; b.textContent = "กดอีกครั้งเพื่อลบ"; setTimeout(() => { b.dataset.arm = ""; b.textContent = "ลบ"; }, 3000); return; }
  try { await api("/products/" + id, { method: "DELETE" }); cart = cart.filter((c) => c.id !== id); saveCart(); toast("ลบสินค้าแล้ว"); go(view); } catch (e) { toast(e.message); }
};
const readImg = (f) => new Promise((res) => { const r = new FileReader(); r.onload = () => { const i = new Image(); i.onload = () => {
  const s = Math.min(1, 420 / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = i.width * s; c.height = i.height * s;
  c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", 0.6)); }; i.src = r.result; }; r.readAsDataURL(f); });
D.addEventListener("change", async (e) => {
  if (e.target.id !== "file" || !e.target.files[0]) return;
  const v = await readImg(e.target.files[0]); D.querySelector("[name=image]").value = v; $("#prev").src = v;
});

/* ================= ส่วนแอดมิน ================= */
async function renderAdmin() {
  const o = await api("/admin/overview"), st = o.stats;
  $("#page").innerHTML = `<div class="bar"><h2>ศูนย์แอดมิน</h2></div>
    <div class="stats">${[["ผู้ใช้", st.users], ["ผู้ขาย", st.sellers], ["สินค้า", st.products], ["คำสั่งซื้อ", st.orders], ["ยอดขายรวม", baht(st.revenue)]].map(([l, v]) => `<div class="stat"><b>${v}</b><span class="muted">${l}</span></div>`).join("")}</div>
    <h3 class="sec">คำขอเป็นผู้ขายที่รออนุมัติ (${o.applications.length})</h3>` +
    (o.applications.length ? o.applications.map((u) => `<div class="order"><b>${esc(u.application.shopName)}</b> <span class="muted">โดย ${esc(u.name)} (${esc(u.email)}) · โทร ${esc(u.application.phone)}</span><p style="margin:.3rem 0">${esc(u.application.about)}</p>
      <div class="two"><button class="btn" onclick="decide('${u.id}','approve')">อนุมัติ</button><button class="ghost danger" onclick="decide('${u.id}','reject')">ปฏิเสธ</button></div></div>`).join("") : '<p class="empty">ไม่มีคำขอที่รออนุมัติ</p>') +
    `<h3 class="sec">สินค้าทั้งหมด (${o.products.length})</h3>` + o.products.map((p) => `<div class="line">${img(p)}<div class="grow">${esc(p.name)}<br><span class="muted">${esc(p.sellerName)} · ${baht(p.price)} · เหลือ ${p.stock}</span></div><button class="ghost danger" onclick="delProd('${p.id}',this)">ลบ</button></div>`).join("") +
    `<h3 class="sec">ผู้ใช้ทั้งหมด (${o.users.length})</h3>` + o.users.map((u) => `<div class="line"><div class="grow">${esc(u.name)}${u.shopName ? ` · ร้าน ${esc(u.shopName)}` : ""}<span class="badge">${ROLE_TH[u.role]}</span><br><span class="muted">${esc(u.email)}</span></div></div>`).join("") +
    `<h3 class="sec">คำสั่งซื้อทั้งหมด (${o.orders.length})</h3>` + (o.orders.length ? o.orders.map((x) => orderHtml(x, "all")).join("") : '<p class="empty">ยังไม่มีคำสั่งซื้อ</p>');
}
window.decide = async (uid, act) => { try { await api(`/admin/applications/${uid}/${act}`, { method: "POST" }); toast(act === "approve" ? "อนุมัติแล้ว ผู้ใช้นี้เป็นผู้ขายแล้ว" : "ปฏิเสธคำขอแล้ว"); renderAdmin(); } catch (e) { toast(e.message); } };

/* ---------- ส่งฟอร์มทั้งหมดที่นี่ ---------- */
document.addEventListener("submit", async (e) => {
  const f = e.target, k = f.dataset.f; if (!k) return;
  e.preventDefault();
  const d = Object.fromEntries(new FormData(f));
  try {
    if (k === "login" || k === "register") {
      const r = await api("/" + k, { method: "POST", body: d }); token = r.token; user = r.user; store("tk", token);
      closeDlg(); toast(`ยินดีต้อนรับ ${user.name}`); go(user.role === "admin" ? "admin" : user.role === "seller" ? "seller" : view === "shop" ? "shop" : "shop");
    } else if (k === "apply") {
      user = await api("/seller/apply", { method: "POST", body: d }); nav(); toast("ส่งคำขอเป็นผู้ขายแล้ว รอแอดมินอนุมัติ"); go("apply");
    } else if (k === "product") {
      await api(d.id ? "/products/" + d.id : "/products", { method: d.id ? "PUT" : "POST", body: d });
      closeDlg(); toast(d.id ? "บันทึกการแก้ไขแล้ว" : "ลงขายสินค้าแล้ว"); go("seller");
    } else if (k === "checkout") {
      const o = await api("/orders", { method: "POST", body: { customer: d, items: cart } });
      cart = []; saveCart(); closeDlg(); toast(`สั่งซื้อสำเร็จ ยอดรวม ${baht(o.total)}`); go("orders");
    }
  } catch (err) { toast(err.message); }
});

go("shop");

if (CONFIG.SHOW_TEST_BAR === false) document.querySelector(".dev").style.display = "none";
$("#devExtra").innerHTML = REMOTE ? '<span class="badge">เชื่อม Google Sheet แล้ว</span>' : '<button id="resetDemo">รีเซ็ตข้อมูลทั้งหมด</button> <span class="badge">เก็บในเบราว์เซอร์ (ยังไม่ได้ตั้งค่า Google Sheet)</span>';
if (!REMOTE) $("#resetDemo").onclick = () => { CTX.db = fresh(); ShopCore.seed(CTX); persist(); token = ""; user = null; store("tk", ""); cart = []; store("cart", "[]"); toast("รีเซ็ตข้อมูลตัวอย่างแล้ว"); go("shop"); };
