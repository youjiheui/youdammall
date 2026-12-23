"use strict";

/* ==========================================================
   1. 데이터 (나중에 데이터베이스로 옮길 부분)
   ========================================================== */

// 상품 분류
const CATEGORIES = ["아우터", "상의", "원피스", "하의"];

// 상품: 나중에 products 표가 됩니다. 한 줄이 상품 한 개예요.
const PRODUCTS = [
  { id: 1, name: "캐멀 울 싱글 코트", category: "아우터", price: 89000, stock: 2, size: "66", condition: "A", measure: "어깨 41cm, 가슴 52cm, 총장 98cm", note: "소매 끝에 옅은 사용감이 있어요. 단추는 모두 그대로입니다.", image: "./img/product-1.jpg" },
  { id: 2, name: "네이비 트위드 재킷", category: "아우터", price: 58000, stock: 3, size: "55", condition: "S", measure: "어깨 38cm, 가슴 47cm, 총장 54cm", note: "두세 번 입고 보관한 옷이에요. 안감까지 깨끗합니다.", image: "./img/product-2.jpg" },
  { id: 3, name: "블루 스트라이프 셔츠", category: "상의", price: 19000, stock: 6, size: "77", condition: "A", measure: "어깨 44cm, 가슴 55cm, 총장 70cm", note: "품이 넉넉해서 청바지 위에 빼 입기 좋아요.", image: "./img/product-3.jpg" },
  { id: 4, name: "청자색 꽈배기 니트", category: "상의", price: 36000, stock: 4, size: "66", condition: "A", measure: "어깨 40cm, 가슴 50cm, 총장 60cm", note: "보풀을 정리했어요. 옆구리에 잔보풀이 조금 남아 있습니다.", image: "./img/product-4.jpg" },
  { id: 5, name: "꽃무늬 랩 원피스", category: "원피스", price: 32000, stock: 3, size: "66", condition: "S", measure: "가슴 48cm, 허리 끈 조절, 총장 105cm", note: "허리를 끈으로 묶는 디자인이라 체형에 맞춰 입을 수 있어요.", image: "./img/product-5.jpg" },
  { id: 6, name: "벨트 셔츠 원피스", category: "원피스", price: 28000, stock: 5, size: "77", condition: "A", measure: "어깨 41cm, 가슴 53cm, 총장 108cm", note: "갈색 벨트가 함께 있어요. 벨트 구멍에 사용한 자국이 있습니다.", image: "./img/product-6.jpg" },
  { id: 7, name: "일자 핏 데님 팬츠", category: "하의", price: 24000, stock: 5, size: "28", condition: "B", measure: "허리 37cm, 엉덩이 49cm, 총장 97cm", note: "무릎과 허벅지에 자연스러운 물 빠짐이 있어요.", image: "./img/product-7.jpg" },
  { id: 8, name: "자두색 주름 롱스커트", category: "하의", price: 22000, stock: 1, size: "66", condition: "A", measure: "허리 34cm(밴딩), 총장 82cm", note: "주름이 또렷하게 살아 있어요. 허리는 밴딩이라 편합니다.", image: "./img/product-8.jpg" }
];

// 회원 등급: 누적 결제액(minPaid)을 채우면 다음 주문부터 적립률(rate, %)이 올라갑니다.
const MEMBER_GRADES = [
  { id: 1, name: "일반", minPaid: 0, rate: 1 },
  { id: 2, name: "실버", minPaid: 100000, rate: 3 },
  { id: 3, name: "골드", minPaid: 300000, rate: 5 },
  { id: 4, name: "VIP", minPaid: 500000, rate: 7 }
];

// 옷 상태 표시
const CONDITIONS = { S: "거의 새 옷", A: "사용감 적음", B: "사용감 있음" };

const SIGNUP_POINT = 3000;      // 가입 축하 포인트
const SLIDE_SECONDS = 6;        // 첫 화면 사진이 바뀌는 간격(초)

/* ==========================================================
   2. 저장소
   지금은 브라우저(localStorage)에 저장합니다.
   데이터베이스를 연결할 때는 load 와 save 를 쓰는 곳을 바꾸면 됩니다.

   users     : { id, email, name, salt, passwordHash, createdAt }
   orders    : { id, userId, createdAt, status, items, itemTotal, usedPoint, paid, gradeName, rate, earnedPoint, receiver, phone, address }
   pointLogs : { id, userId, orderId, amount, reason, createdAt }
   sold      : { 상품id: 팔린 수량 }
   carts     : { 회원id 또는 "guest": [{ productId, qty }] }
   session   : 로그인한 회원 id
   ========================================================== */
const PREFIX = "yudam_";
const memory = {}; // 브라우저가 저장을 막아 두었을 때 대신 쓰는 임시 공간

function load(key, fallback) {
  if (key in memory) return JSON.parse(memory[key]);
  try {
    const text = localStorage.getItem(PREFIX + key);
    return text === null ? fallback : JSON.parse(text);
  } catch (e) {
    return fallback;
  }
}

function save(key, value) {
  const text = JSON.stringify(value);
  try {
    localStorage.setItem(PREFIX + key, text);
    delete memory[key];
  } catch (e) {
    memory[key] = text;
  }
}

function newId(prefix) {
  const time = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 7);
  return (prefix + time + random).toUpperCase();
}

/* ==========================================================
   3. 작은 도구
   ========================================================== */
const $ = (id) => document.getElementById(id);
const comma = (n) => Number(n).toLocaleString("ko-KR");
const won = (n) => comma(n) + "원";
const point = (n) => comma(n) + "P";

// 사용자가 입력한 글자를 화면에 안전하게 보여 줍니다.
function esc(text) {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(text).replace(/[&<>"']/g, (c) => map[c]);
}

function dateText(iso) {
  const d = new Date(iso);
  const two = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}.${two(d.getMonth() + 1)}.${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
}

let toastTimer;
function toast(message, linkHref, linkText) {
  const link = linkHref ? `<a href="${linkHref}">${linkText}</a>` : "";
  $("toast").innerHTML = esc(message) + link;
  $("toast").classList.add("is-open");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("is-open"), 3500);
}

function go(path) {
  if (location.hash === "#" + path) render();
  else location.hash = path;
}

/* ==========================================================
   4. 상품, 회원, 포인트 계산
   ========================================================== */
const findProduct = (id) => PRODUCTS.find((p) => p.id === Number(id));

function stockLeft(product) {
  return Math.max(0, product.stock - (load("sold", {})[product.id] || 0));
}

function currentUser() {
  const id = load("session", null);
  return id ? load("users", []).find((u) => u.id === id) || null : null;
}

const ordersOf = (userId) => load("orders", []).filter((o) => o.userId === userId);
const paidTotalOf = (userId) => ordersOf(userId).reduce((sum, o) => sum + o.paid, 0);
const pointLogsOf = (userId) => load("pointLogs", []).filter((l) => l.userId === userId);
const pointOf = (userId) => pointLogsOf(userId).reduce((sum, l) => sum + l.amount, 0);

function gradeOf(paidTotal) {
  return MEMBER_GRADES.filter((g) => paidTotal >= g.minPaid).pop();
}

// 적립 포인트: 포인트를 뺀 실제 결제 금액 × 적립률, 1P 미만은 버립니다.
const earnPoint = (paid, rate) => Math.floor((paid * rate) / 100);

// 비밀번호는 원래 글자 대신 알아볼 수 없는 값으로 바꿔 저장합니다.
async function hashPassword(password, salt) {
  if (!window.crypto || !crypto.subtle) {
    throw new Error("https 주소에서 열어야 회원 기능을 쓸 수 있어요.");
  }
  const bytes = new TextEncoder().encode(salt + password);
  const result = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(result), (b) => b.toString(16).padStart(2, "0")).join("");
}

/* ==========================================================
   5. 장바구니 계산
   ========================================================== */
const cartKey = () => load("session", null) || "guest";
const getCart = () => load("carts", {})[cartKey()] || [];

function setCart(cart) {
  const carts = load("carts", {});
  carts[cartKey()] = cart;
  save("carts", carts);
  renderHeader();
}

// 재고보다 많이 담긴 상품의 수량을 맞춥니다.
function syncCart() {
  const before = getCart();
  const after = before
    .filter((line) => findProduct(line.productId))
    .map((line) => ({ productId: line.productId, qty: Math.min(line.qty, stockLeft(findProduct(line.productId))) }))
    .filter((line) => line.qty > 0);
  if (JSON.stringify(before) !== JSON.stringify(after)) {
    setCart(after);
    toast("재고가 바뀌어 장바구니 수량을 맞췄어요.");
  }
  return after;
}

const cartTotal = (cart) => cart.reduce((sum, l) => sum + findProduct(l.productId).price * l.qty, 0);

function addToCart(productId, qty) {
  const product = findProduct(productId);
  const cart = getCart();
  const line = cart.find((l) => l.productId === product.id);
  const already = line ? line.qty : 0;
  const left = stockLeft(product);
  if (already + qty > left) {
    toast(already ? `남은 ${left}벌 중 ${already}벌이 이미 담겨 있어요.` : `지금 ${left}벌까지 담을 수 있어요.`, "#/cart", "장바구니 보기");
    return;
  }
  if (line) line.qty += qty;
  else cart.push({ productId: product.id, qty });
  setCart(cart);
  toast("장바구니에 담았어요.", "#/cart", "장바구니 보기");
}

// 로그인 전에 담은 옷을 회원 장바구니로 옮깁니다.
function mergeGuestCart(userId) {
  const carts = load("carts", {});
  const mine = carts[userId] || [];
  (carts.guest || []).forEach((g) => {
    const line = mine.find((l) => l.productId === g.productId);
    if (line) line.qty += g.qty;
    else mine.push(g);
  });
  mine.forEach((l) => {
    const p = findProduct(l.productId);
    if (p) l.qty = Math.min(l.qty, stockLeft(p));
  });
  carts[userId] = mine.filter((l) => l.qty > 0);
  delete carts.guest;
  save("carts", carts);
}

/* ==========================================================
   6. 화면 그리기
   ========================================================== */
function qtyControl(name, id, qty, max) {
  return `<div class="qty" role="group" aria-label="${esc(name)} 수량">
    <button type="button" data-qty="-1" data-id="${id}" aria-label="수량 줄이기" ${qty <= 1 ? "disabled" : ""}>−</button>
    <output>${qty}</output>
    <button type="button" data-qty="1" data-id="${id}" aria-label="수량 늘리기" ${qty >= max ? "disabled" : ""}>+</button>
  </div>`;
}

function productCard(p) {
  const left = stockLeft(p);
  return `<article class="item ${left ? "" : "is-soldout"}">
    <a href="#/product/${p.id}">
      <img src="${p.image}" width="800" height="1000" alt="" loading="lazy">
      <h3 class="item-name">${esc(p.name)}</h3>
      <p class="item-info">${esc(p.size)} 사이즈, ${left ? CONDITIONS[p.condition] : "품절"}</p>
      <p class="item-price">${won(p.price)}</p>
    </a>
  </article>`;
}

function renderHeader() {
  const user = currentUser();
  $("user-links").innerHTML = user
    ? `<a href="#/mypage">마이페이지</a><button class="text-btn" type="button" id="logout">로그아웃</button>`
    : `<a href="#/login">로그인</a><a href="#/signup">회원가입</a>`;
  $("cart-count").textContent = getCart().reduce((sum, l) => sum + l.qty, 0);
}

function renderNav(route) {
  const onList = route.name === "products";
  const active = onList ? route.query.get("cat") || "" : null;
  const link = (cat, label) =>
    `<li><a href="#/products${cat ? "?cat=" + encodeURIComponent(cat) : ""}" ${active === cat ? 'aria-current="page"' : ""}>${label}</a></li>`;
  $("nav-list").innerHTML = link("", "전체") + CATEGORIES.map((c) => link(c, c)).join("");
}

function renderHome() {
  $("home-products").innerHTML = PRODUCTS.map(productCard).join("");
  $("benefit-signup").textContent = point(SIGNUP_POINT);
  $("grade-rows").innerHTML = MEMBER_GRADES.map((g) =>
    `<tr><td>${g.name}</td><td>${g.minPaid ? won(g.minPaid) + " 이상" : "가입하면 바로"}</td><td>${g.rate}%</td></tr>`).join("");
  const user = currentUser();
  $("benefit-link").textContent = user ? "내 포인트 보기" : "회원가입하기";
  $("benefit-link").href = user ? "#/mypage" : "#/signup";
}

function renderProducts(query) {
  const cat = CATEGORIES.includes(query.get("cat")) ? query.get("cat") : "";
  const word = (query.get("q") || "").trim();
  const squash = (s) => s.toLowerCase().replace(/\s+/g, "");
  const list = PRODUCTS.filter((p) =>
    (!cat || p.category === cat) && (!word || squash(p.name + p.category + p.note).includes(squash(word))));

  $("search-input").value = word;
  $("products-title").textContent = word ? `‘${word}’ 검색 결과` : cat || "전체 옷";
  const url = (c) => {
    const q = new URLSearchParams();
    if (c) q.set("cat", c);
    if (word) q.set("q", word);
    const s = q.toString();
    return "#/products" + (s ? "?" + s : "");
  };
  $("filters").innerHTML = ["", ...CATEGORIES].map((c) =>
    `<a href="${esc(url(c))}" ${c === cat ? 'aria-current="true"' : ""}>${c || "전체"}</a>`).join("");
  $("result-count").textContent = `${list.length}개 상품`;
  $("product-list").innerHTML = list.map(productCard).join("");
  $("product-list").hidden = list.length === 0;
  if (!list.length) $("result-count").textContent = "맞는 옷이 없어요. 다른 낱말로 찾거나 분류를 ‘전체’로 바꿔 보세요.";
}

let detailQty = 1;
function renderProduct(id) {
  const p = findProduct(id);
  if (!p) {
    $("product-detail").innerHTML = `<div class="empty"><h1>찾는 옷이 없어요</h1><p>주소가 바뀌었거나 없는 상품입니다.</p><a class="btn" href="#/products">전체 옷 보기</a></div>`;
    return;
  }
  document.title = `${p.name} | 유담몰`;
  const left = stockLeft(p);
  $("product-detail").innerHTML = `<div class="detail">
    <div class="detail-photo"><img src="${p.image}" width="800" height="1000" alt="${esc(p.name)}"></div>
    <div>
      <a class="detail-category" href="#/products?cat=${encodeURIComponent(p.category)}">${p.category}</a>
      <h1>${esc(p.name)}</h1>
      <p class="detail-price">${won(p.price)}</p>
      <p>${esc(p.note)}</p>
      <table class="spec">
        <tr><th scope="row">상태</th><td>${p.condition}급, ${CONDITIONS[p.condition]}</td></tr>
        <tr><th scope="row">사이즈</th><td>${esc(p.size)}</td></tr>
        <tr><th scope="row">실측</th><td>${esc(p.measure)}</td></tr>
        <tr><th scope="row">남은 수량</th><td>${left ? left + "벌" : "품절"}</td></tr>
      </table>
      ${left
        ? `<div class="buy-row"><div id="detail-qty">${qtyControl(p.name, p.id, detailQty, left)}</div>
           <button class="btn btn-primary" type="button" data-add="${p.id}">장바구니 담기</button></div>`
        : `<button class="btn btn-wide" type="button" disabled>품절</button>`}
    </div>
  </div>`;
}

function renderCart() {
  const cart = syncCart();
  if (!cart.length) {
    $("cart-body").innerHTML = `<div class="empty"><p>아직 담은 옷이 없어요.</p><a class="btn btn-primary" href="#/products">옷 보러 가기</a></div>`;
    return;
  }
  const total = cartTotal(cart);
  const user = currentUser();
  const lines = cart.map((l) => {
    const p = findProduct(l.productId);
    return `<li class="cart-item">
      <a href="#/product/${p.id}" tabindex="-1" aria-hidden="true"><img src="${p.image}" width="800" height="1000" alt=""></a>
      <div>
        <h2><a href="#/product/${p.id}">${esc(p.name)}</a></h2>
        <p class="hint">${won(p.price)}, 남은 수량 ${stockLeft(p)}벌</p>
        <div class="cart-tools">${qtyControl(p.name, p.id, l.qty, stockLeft(p))}
          <button class="text-btn" type="button" data-remove="${p.id}" aria-label="${esc(p.name)} 삭제">삭제</button></div>
      </div>
      <p class="cart-sum">${won(p.price * l.qty)}</p>
    </li>`;
  }).join("");
  $("cart-body").innerHTML = `<div class="two-col">
    <ul>${lines}</ul>
    <div class="summary">
      <h2>합계</h2>
      <dl class="amounts">
        <div><dt>수량</dt><dd>${cart.reduce((s, l) => s + l.qty, 0)}벌</dd></div>
        <div class="total"><dt>상품 합계</dt><dd id="cart-total">${won(total)}</dd></div>
      </dl>
      <a class="btn btn-primary btn-wide" href="#/checkout">${user ? "체험 결제로 가기" : "로그인하고 체험 결제하기"}</a>
    </div>
  </div>`;
}

/* ---------- 체험 결제 ---------- */
const orderLines = (items) => `<ul class="order-lines">${items.map((i) =>
  `<li><span>${esc(i.name)} ${i.qty}벌</span><span>${won(i.price * i.qty)}</span></li>`).join("")}</ul>`;

const cartItems = (cart) => cart.map((l) => {
  const p = findProduct(l.productId);
  return { productId: p.id, name: p.name, price: p.price, qty: l.qty };
});

// 입력한 포인트를 숫자로 읽고, 쓸 수 있는 최대값을 넘지 않게 합니다.
function readUsePoint(user, total) {
  const typed = Number($("use-point").value.replace(/[^0-9]/g, "")) || 0;
  return Math.min(typed, pointOf(user.id), total);
}

function renderAmounts() {
  const user = currentUser();
  if (!user) return;
  const total = cartTotal(getCart());
  const used = readUsePoint(user, total);
  const grade = gradeOf(paidTotalOf(user.id));
  $("checkout-amounts").innerHTML = `
    <div><dt>상품 합계</dt><dd>${won(total)}</dd></div>
    <div><dt>포인트 사용</dt><dd>${used ? "−" : ""}${point(used)}</dd></div>
    <div class="total"><dt>결제 금액</dt><dd>${won(total - used)}</dd></div>
    <div><dt>적립 예정 (${grade.name} ${grade.rate}%)</dt><dd>${point(earnPoint(total - used, grade.rate))}</dd></div>`;
}

function renderCheckout() {
  const user = currentUser();
  const cart = syncCart();
  if (!cart.length) { location.replace("#/cart"); return; }
  $("checkout-error").textContent = "";
  $("receiver").value = user.name;
  $("phone").value = "";
  $("address").value = "";
  $("use-point").value = "0";
  $("point-have").textContent = `보유 ${point(pointOf(user.id))}`;
  $("checkout-items").innerHTML = orderLines(cartItems(cart));
  renderAmounts();
}

function placeOrder() {
  const user = currentUser();
  if (!user) { go("/login?next=checkout"); return; }

  // 결제 직전에 재고를 한 번 더 확인합니다.
  const before = JSON.stringify(getCart());
  const cart = syncCart();
  if (!cart.length) { go("/cart"); return; }
  if (JSON.stringify(cart) !== before) {
    $("checkout-items").innerHTML = orderLines(cartItems(cart));
    renderAmounts();
    $("checkout-error").textContent = "재고가 바뀌었어요. 주문 내용을 확인하고 다시 눌러 주세요.";
    return;
  }

  const receiver = $("receiver").value.trim();
  const phone = $("phone").value.trim();
  const address = $("address").value.trim();
  const fail = (id, message) => { $("checkout-error").textContent = message; $(id).focus(); };
  if (!receiver) return fail("receiver", "받는 분 이름을 입력해 주세요.");
  if (!/^0\d{8,10}$/.test(phone.replace(/-/g, ""))) return fail("phone", "연락처를 010-0000-0000 형태로 입력해 주세요.");
  if (!address) return fail("address", "주소를 입력해 주세요.");

  const itemTotal = cartTotal(cart);
  const usedPoint = readUsePoint(user, itemTotal);
  const paid = itemTotal - usedPoint;
  const grade = gradeOf(paidTotalOf(user.id));
  const now = new Date().toISOString();
  const order = {
    id: newId("Y"), userId: user.id, createdAt: now, status: "체험 결제 완료",
    items: cartItems(cart), itemTotal, usedPoint, paid,
    gradeName: grade.name, rate: grade.rate, earnedPoint: earnPoint(paid, grade.rate),
    receiver, phone, address
  };

  save("orders", [...load("orders", []), order]);

  const logs = load("pointLogs", []);
  if (order.usedPoint) logs.push({ id: newId("P"), userId: user.id, orderId: order.id, amount: -order.usedPoint, reason: "주문할 때 사용", createdAt: now });
  if (order.earnedPoint) logs.push({ id: newId("P"), userId: user.id, orderId: order.id, amount: order.earnedPoint, reason: `주문 적립 (${grade.name} ${grade.rate}%)`, createdAt: now });
  save("pointLogs", logs);

  const sold = load("sold", {});
  cart.forEach((l) => { sold[l.productId] = (sold[l.productId] || 0) + l.qty; });
  save("sold", sold);

  setCart([]);
  // 뒤로 가기를 눌러도 결제 화면으로 돌아가지 않게 주소를 바꿉니다.
  location.replace(`#/order/${order.id}?done=1`);
}

function renderOrder(id, query) {
  const user = currentUser();
  const order = ordersOf(user.id).find((o) => o.id === id);
  if (!order) {
    $("order-detail").innerHTML = `<div class="empty"><h1>주문을 찾을 수 없어요</h1><p>마이페이지에서 주문 내역을 확인해 주세요.</p><a class="btn" href="#/mypage">마이페이지로 가기</a></div>`;
    return;
  }
  const done = query.get("done");
  $("order-detail").innerHTML = `
    <div class="order-head">
      <h1>${done ? "체험 결제를 마쳤어요" : "주문 내역"}</h1>
      <p>주문번호 ${esc(order.id)}<br>${dateText(order.createdAt)}, ${esc(order.status)}</p>
    </div>
    <div class="summary">
      ${orderLines(order.items)}
      <dl class="amounts">
        <div><dt>상품 합계</dt><dd>${won(order.itemTotal)}</dd></div>
        <div><dt>포인트 사용</dt><dd>${order.usedPoint ? "−" : ""}${point(order.usedPoint)}</dd></div>
        <div class="total"><dt>결제 금액</dt><dd>${won(order.paid)}</dd></div>
        <div><dt>적립 포인트 (${esc(order.gradeName)} ${order.rate}%)</dt><dd>${point(order.earnedPoint)}</dd></div>
      </dl>
    </div>
    <div class="ship"><h2>받는 분</h2><p>${esc(order.receiver)}, ${esc(order.phone)}<br>${esc(order.address)}</p></div>
    <div class="actions"><a class="btn btn-primary" href="#/mypage">마이페이지로 가기</a><a class="btn" href="#/products">옷 더 보기</a></div>`;
}

function renderMypage() {
  const user = currentUser();
  const total = paidTotalOf(user.id);
  const grade = gradeOf(total);
  const next = MEMBER_GRADES.find((g) => g.minPaid > total);
  const percent = next ? Math.floor(((total - grade.minPaid) / (next.minPaid - grade.minPaid)) * 100) : 100;
  const orders = ordersOf(user.id).reverse();
  const logs = pointLogsOf(user.id).reverse();

  const orderList = orders.length
    ? `<ul class="list">${orders.map((o) => `<li><div class="list-row">
        <a href="#/order/${o.id}">${esc(o.items[0].name)}${o.items.length > 1 ? ` 외 ${o.items.length - 1}개` : ""}</a><span>${won(o.paid)}</span></div>
        <p class="hint">${dateText(o.createdAt)}, ${esc(o.status)}</p></li>`).join("")}</ul>`
    : `<div class="empty"><p>아직 주문한 옷이 없어요.</p><a class="btn" href="#/products">옷 보러 가기</a></div>`;

  $("mypage-body").innerHTML = `
    <div class="member">
      <div class="member-top">
        <div><p class="member-name">${esc(user.name)}님은 ${grade.name} 회원이에요</p><p>${esc(user.email)}</p></div>
        <div><p>쓸 수 있는 포인트</p><p class="member-point" id="my-point">${point(pointOf(user.id))}</p></div>
      </div>
      <div class="progress" role="progressbar" aria-label="다음 등급까지" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><div style="width:${percent}%"></div></div>
      <p>누적 결제액 ${won(total)}, 지금 적립률 ${grade.rate}%<br>
      ${next ? `${won(next.minPaid - total)} 더 결제하면 ${next.name} 등급(${next.rate}%)이 돼요.` : "가장 높은 등급이에요."}</p>
    </div>
    <div class="mypage-grid">
      <div><h2>주문 내역</h2>${orderList}</div>
      <div><h2>포인트 내역</h2><ul class="list">${logs.map((l) => `<li><div class="list-row">
        <span>${esc(l.reason)}</span><span>${l.amount > 0 ? "+" : "−"}${point(Math.abs(l.amount))}</span></div>
        <p class="hint">${dateText(l.createdAt)}</p></li>`).join("")}</ul></div>
    </div>`;
}

/* ==========================================================
   7. 화면 이동 (주소의 # 뒤를 보고 알맞은 화면을 보여 줍니다)
   ========================================================== */
const TITLES = { products: "상품 목록", product: "상품", cart: "장바구니", checkout: "체험 결제", order: "주문 내역", login: "로그인", signup: "회원가입", mypage: "마이페이지" };
const HOME_TITLE = document.title;

function currentRoute() {
  const [path, search = ""] = location.hash.replace(/^#\/?/, "").split("?");
  const [name, id = ""] = path.split("/");
  return { name: TITLES[name] ? name : "home", id, query: new URLSearchParams(search) };
}

// 로그인한 뒤 돌아갈 수 있는 화면만 허용합니다.
function nextPath(query) {
  const next = query.get("next");
  return ["checkout", "mypage"].includes(next) ? next : "";
}

function render() {
  const route = currentRoute();
  const user = currentUser();

  if (["checkout", "order", "mypage"].includes(route.name) && !user) {
    location.replace("#/login?next=" + (route.name === "checkout" ? "checkout" : "mypage"));
    return;
  }
  if (["login", "signup"].includes(route.name) && user) { location.replace("#/mypage"); return; }

  document.querySelectorAll(".view").forEach((v) => { v.hidden = v.id !== "view-" + route.name; });
  document.title = route.name === "home" ? HOME_TITLE : `${TITLES[route.name]} | 유담몰`;
  if (route.name !== "products") $("search-input").value = "";
  renderHeader();
  renderNav(route);

  if (route.name === "home") renderHome();
  if (route.name === "products") renderProducts(route.query);
  if (route.name === "product") { detailQty = 1; renderProduct(route.id); }
  if (route.name === "cart") renderCart();
  if (route.name === "checkout") renderCheckout();
  if (route.name === "order") renderOrder(route.id, route.query);
  if (route.name === "mypage") renderMypage();
  if (route.name === "login" || route.name === "signup") {
    $(route.name + "-form").reset();
    $(route.name + "-error").textContent = "";
    const next = nextPath(route.query);
    $("to-signup").href = "#/signup" + (next ? "?next=" + next : "");
    $("to-login").href = "#/login" + (next ? "?next=" + next : "");
  }
}

window.addEventListener("hashchange", () => {
  // 이동 링크가 있는 알림은 화면을 옮기면 닫습니다.
  if ($("toast").querySelector("a")) $("toast").classList.remove("is-open");
  render();
  window.scrollTo(0, 0);
  $("main").focus({ preventScroll: true });
});

/* ==========================================================
   8. 누르기, 입력하기에 반응하는 부분
   ========================================================== */
document.addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (!button) return;

  if (button.id === "logout") {
    save("session", null);
    toast("로그아웃했어요.");
    go("/");
  }
  if (button.dataset.add) addToCart(Number(button.dataset.add), detailQty);
  if (button.dataset.remove) {
    setCart(getCart().filter((l) => l.productId !== Number(button.dataset.remove)));
    renderCart();
    $("main").focus({ preventScroll: true });
    toast("장바구니에서 삭제했어요.");
  }
  if (button.dataset.qty) changeQty(Number(button.dataset.id), Number(button.dataset.qty));
});

function changeQty(id, step) {
  const p = findProduct(id);
  const clamp = (n) => Math.max(1, Math.min(n, stockLeft(p)));
  if (currentRoute().name === "product") {
    detailQty = clamp(detailQty + step);
    $("detail-qty").innerHTML = qtyControl(p.name, p.id, detailQty, stockLeft(p));
  } else {
    const cart = getCart();
    const line = cart.find((l) => l.productId === id);
    if (line) line.qty = clamp(line.qty + step);
    setCart(cart);
    renderCart();
  }
  // 다시 그린 뒤에도 키보드 위치가 사라지지 않게 합니다.
  const same = document.querySelector(`.view:not([hidden]) [data-id="${id}"][data-qty="${step}"]`);
  const other = document.querySelector(`.view:not([hidden]) [data-id="${id}"][data-qty="${-step}"]`);
  if (same && !same.disabled) same.focus({ preventScroll: true });
  else if (other) other.focus({ preventScroll: true });
}

$("skip-link").addEventListener("click", (e) => { e.preventDefault(); $("main").focus(); });

$("search-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const word = $("search-input").value.trim();
  go("/products" + (word ? "?" + new URLSearchParams({ q: word }) : ""));
});

/* ---------- 회원가입, 로그인 ---------- */
function finishLogin(user, message) {
  const next = nextPath(currentRoute().query);
  mergeGuestCart(user.id);
  save("session", user.id);
  toast(message);
  go("/" + next);
}

$("signup-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $("signup-name").value.trim();
  const email = $("signup-email").value.trim().toLowerCase();
  const password = $("signup-password").value;
  const fail = (id, message) => { $("signup-error").textContent = message; $(id).focus(); };

  if (!name) return fail("signup-name", "이름을 입력해 주세요.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("signup-email", "이메일을 name@example.com 형태로 입력해 주세요.");
  if (password.length < 8) return fail("signup-password", "비밀번호를 8자 이상으로 정해 주세요.");
  if (password !== $("signup-password2").value) return fail("signup-password2", "비밀번호 두 개가 서로 달라요. 다시 입력해 주세요.");

  const salt = newId("S");
  let passwordHash;
  try { passwordHash = await hashPassword(password, salt); }
  catch (err) { return fail("signup-email", err.message); }

  // 비밀번호를 바꾸는 동안 같은 이메일이 먼저 저장됐을 수도 있어 여기서 확인합니다.
  const users = load("users", []);
  if (users.some((u) => u.email === email)) return fail("signup-email", "이미 가입한 이메일이에요. 로그인해 주세요.");

  const now = new Date().toISOString();
  const user = { id: newId("U"), email, name, salt, passwordHash, createdAt: now };
  save("users", [...users, user]);
  save("pointLogs", [...load("pointLogs", []), { id: newId("P"), userId: user.id, orderId: null, amount: SIGNUP_POINT, reason: "가입 축하 포인트", createdAt: now }]);
  finishLogin(user, `${name}님, 반가워요. ${point(SIGNUP_POINT)}를 드렸어요.`);
});

$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = $("login-email").value.trim().toLowerCase();
  const password = $("login-password").value;
  const fail = (message) => { $("login-error").textContent = message; $("login-email").focus(); };
  if (!email || !password) return fail("이메일과 비밀번호를 모두 입력해 주세요.");

  const user = load("users", []).find((u) => u.email === email);
  let ok = false;
  try { ok = Boolean(user) && (await hashPassword(password, user.salt)) === user.passwordHash; }
  catch (err) { return fail(err.message); }
  if (!ok) return fail("이메일이나 비밀번호가 맞지 않아요.");
  finishLogin(user, `${user.name}님, 다시 만나 반가워요.`);
});

/* ---------- 결제 화면 ---------- */
$("use-point").addEventListener("input", renderAmounts);
$("use-point").addEventListener("change", () => {
  const user = currentUser();
  if (user) $("use-point").value = readUsePoint(user, cartTotal(getCart()));
});
$("use-all-point").addEventListener("click", () => {
  const user = currentUser();
  if (!user) return;
  $("use-point").value = Math.min(pointOf(user.id), cartTotal(getCart()));
  renderAmounts();
});
$("checkout-form").addEventListener("submit", (e) => { e.preventDefault(); placeOrder(); });

/* ---------- 첫 화면 슬라이드: 6초마다 다음 사진으로 ---------- */
(function startSlider() {
  const slides = Array.from(document.querySelectorAll(".slide"));
  let index = 0;
  let timer = null;

  $("slide-dots").innerHTML = slides.map((_, i) => `<button type="button" data-slide="${i}" aria-label="${i + 1}번째 사진 보기"></button>`).join("");
  const dots = Array.from($("slide-dots").children);

  function show(i) {
    index = i % slides.length;
    slides.forEach((s, n) => {
      s.classList.toggle("is-active", n === index);
      s.setAttribute("aria-hidden", n === index ? "false" : "true");
    });
    dots.forEach((d, n) => d.setAttribute("aria-current", n === index ? "true" : "false"));
  }
  function play() {
    clearInterval(timer);
    timer = setInterval(() => show(index + 1), SLIDE_SECONDS * 1000);
    $("slide-toggle").textContent = "멈춤";
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    $("slide-toggle").textContent = "재생";
  }

  $("slide-toggle").addEventListener("click", () => (timer ? stop() : play()));
  $("slide-dots").addEventListener("click", (e) => {
    const dot = e.target.closest("[data-slide]");
    if (!dot) return;
    show(Number(dot.dataset.slide));
    if (timer) play(); // 직접 고른 사진도 6초 동안 보여 줍니다.
  });
  show(0);
  play();
})();

render();
