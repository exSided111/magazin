/* =========================
   CONFIG + DATA
========================= */

const PRODUCTS = [
  {
    id: "p1",
    title: "Хлопковая футболка",
    size: "Женская XXS-XXL",
    price: 1490,
    image:
      "https://images.unsplash.com/photo-1520975916090-3105956dac38?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "p2",
    title: "Хлопковая футболка",
    size: "Женская XXS-XXL",
    price: 1490,
    image:
      "https://images.unsplash.com/photo-1520975866681-78fd8a2c9f7b?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "p3",
    title: "Хлопковая футболка",
    size: "Женская XXS-XXL",
    price: 1490,
    image:
      "https://images.unsplash.com/photo-1520975708794-3f6cc3c8932b?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "p4",
    title: "Хлопковый свитер",
    size: "Женская XS",
    price: 3090,
    image:
      "https://images.unsplash.com/photo-1520975708794-3f6cc3c8932b?auto=format&fit=crop&w=1200&q=80",
  },
];

const SHIPPING_PRICE = 499;
const CART_KEY = "shop_cart_v2";

/* =========================
   HELPERS
========================= */

function $(sel, root = document) {
  return root.querySelector(sel);
}

function $all(sel, root = document) {
  return Array.from(root.querySelectorAll(sel));
}

function fmtRub(n) {
  return `${Math.round(n)}р`;
}

function safeParseJSON(str, fallback) {
  try {
    const val = JSON.parse(str);
    return val ?? fallback;
  } catch {
    return fallback;
  }
}

/* =========================
   CART STORAGE
========================= */

function getCart() {
  const cart = safeParseJSON(localStorage.getItem(CART_KEY), []);
  // нормализуем на всякий
  if (!Array.isArray(cart)) return [];
  return cart
    .filter((x) => x && typeof x.id === "string" && Number.isFinite(x.qty))
    .map((x) => ({ id: x.id, qty: Math.max(1, Math.floor(x.qty)) }));
}

function setCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}

function cartCount(cart = getCart()) {
  return cart.reduce((sum, x) => sum + x.qty, 0);
}

function cartSubtotal(cart = getCart()) {
  return cart.reduce((sum, item) => {
    const p = PRODUCTS.find((pp) => pp.id === item.id);
    return sum + (p ? p.price * item.qty : 0);
  }, 0);
}

function addToCart(productId, qty = 1) {
  const p = PRODUCTS.find((x) => x.id === productId);
  if (!p) return;

  const cart = getCart();
  const existing = cart.find((x) => x.id === productId);

  if (existing) existing.qty += qty;
  else cart.push({ id: productId, qty: Math.max(1, qty) });

  setCart(cart);
}

function setQty(productId, newQty) {
  const cart = getCart();
  const item = cart.find((x) => x.id === productId);
  if (!item) return;

  const q = Math.floor(newQty);
  if (q <= 0) {
    const idx = cart.findIndex((x) => x.id === productId);
    if (idx >= 0) cart.splice(idx, 1);
  } else {
    item.qty = q;
  }
  setCart(cart);
}

function changeQty(productId, delta) {
  const cart = getCart();
  const item = cart.find((x) => x.id === productId);
  if (!item) return;
  setQty(productId, item.qty + delta);
}

/* =========================
   UI: BADGE
========================= */

function updateCartBadge() {
  const badge = $("[data-cart-badge]");
  if (!badge) return;
  badge.textContent = String(cartCount());
}

/* =========================
   UI: CATALOG
========================= */

function renderCatalog() {
  const grid = $("#catalogGrid");
  if (!grid) return;

  // Можно показать только 3 карточки как в макете
  const items = PRODUCTS.slice(0, 3);

  grid.innerHTML = items
    .map(
      (p) => `
    <article class="card">
      <div class="card__imgWrap">
        <img src="${p.image}" alt="${p.title}">
        <button class="card__plus" type="button" data-add="${p.id}" aria-label="Добавить в корзину">+</button>
      </div>
      <div class="card__body">
        <div class="card__meta">${p.size}</div>
        <h3 class="card__title">${p.title}</h3>
        <div class="card__price">${fmtRub(p.price)}</div>
      </div>
    </article>
  `
    )
    .join("");

  // Делегирование клика — работает даже после перерендера
  grid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-add]");
    if (!btn) return;
    const id = btn.getAttribute("data-add");
    addToCart(id, 1);
  });
}

/* =========================
   UI: CART
========================= */

function renderCart() {
  const list = $("#cartList");
  if (!list) return; // не на странице корзины

  const empty = $("#cartEmpty");

  const countEl = $("[data-summary-count]");
  const subEl = $("[data-summary-subtotal]");
  const shipEl = $("[data-summary-shipping]");
  const totalEl = $("[data-summary-total]");

  const cart = getCart();

  if (cart.length === 0) {
    list.innerHTML = "";
    if (empty) empty.style.display = "block";
  } else {
    if (empty) empty.style.display = "none";

    list.innerHTML = cart
      .map((ci) => {
        const p = PRODUCTS.find((pp) => pp.id === ci.id);
        if (!p) return "";

        return `
          <div class="cartItem" data-ci="${ci.id}">
            <div class="cartItem__img">
              <img src="${p.image}" alt="${p.title}">
            </div>
            <div class="cartItem__info">
              <div class="cartItem__size">${p.size}</div>
              <h3 class="cartItem__name">${p.title}</h3>
              <div class="cartItem__price">${fmtRub(p.price)}</div>

              <div class="qty" aria-label="Количество товара">
                <button type="button" data-dec aria-label="Уменьшить">−</button>
                <span data-qty>${ci.qty}</span>
                <button type="button" data-inc aria-label="Увеличить">+</button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  // summary
  const itemsCount = cartCount(cart);
  const subtotal = cartSubtotal(cart);
  const shipping = itemsCount > 0 ? SHIPPING_PRICE : 0;
  const total = subtotal + shipping;

  if (countEl) countEl.textContent = `${itemsCount} товар(а)`;
  if (subEl) subEl.textContent = fmtRub(subtotal);
  if (shipEl) shipEl.textContent = fmtRub(shipping);
  if (totalEl) totalEl.textContent = fmtRub(total);

  // ВАЖНО: обработчик клика вешаем один раз
  // Чтобы не дублировался после renderCart()
  if (!list.dataset.bound) {
    list.dataset.bound = "1";

    list.addEventListener("click", (e) => {
      const row = e.target.closest("[data-ci]");
      if (!row) return;
      const id = row.getAttribute("data-ci");

      if (e.target.closest("[data-inc]")) {
        changeQty(id, +1);
        renderCart();
      }
      if (e.target.closest("[data-dec]")) {
        changeQty(id, -1);
        renderCart();
      }
    });
  }
}

/* =========================
   UI: HERO (optional)
========================= */

function initHero() {
  const slides = $all(".hero__slide");
  const dotsWrap = $(".hero__dots");
  if (!slides.length || !dotsWrap) return;

  let idx = 0;

  function setActive(i) {
    idx = (i + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle("is-active", k === idx));
    $all(".dot", dotsWrap).forEach((d, k) =>
      d.classList.toggle("is-active", k === idx)
    );
  }

  // dots
  dotsWrap.innerHTML = slides
    .map(
      (_, i) =>
        `<button class="dot ${i === 0 ? "is-active" : ""}" data-dot="${i}" aria-label="Слайд ${
          i + 1
        }"></button>`
    )
    .join("");

  dotsWrap.addEventListener("click", (e) => {
    const b = e.target.closest("[data-dot]");
    if (!b) return;
    setActive(Number(b.getAttribute("data-dot")));
  });

  const left = $("[data-hero-left]");
  const right = $("[data-hero-right]");
  if (left) left.addEventListener("click", () => setActive(idx - 1));
  if (right) right.addEventListener("click", () => setActive(idx + 1));

  // auto rotate
  setInterval(() => setActive(idx + 1), 6500);
}

/* =========================
   UI: MEGA MENU (optional)
========================= */

function initMegaMenu() {
  const trigger = $("[data-mega-trigger]");
  const mega = $("#megaMenu");
  if (!trigger || !mega) return;

  let t = null;

  const open = () => mega.classList.add("is-open");
  const close = () => mega.classList.remove("is-open");

  trigger.addEventListener("mouseenter", () => {
    clearTimeout(t);
    open();
  });
  trigger.addEventListener("mouseleave", () => {
    t = setTimeout(close, 160);
  });

  mega.addEventListener("mouseenter", () => {
    clearTimeout(t);
    open();
  });
  mega.addEventListener("mouseleave", () => {
    t = setTimeout(close, 160);
  });

  mega.addEventListener("click", (e) => {
    const item = e.target.closest(".mega__item");
    if (!item) return;
    window.location.href = "catalog.html";
  });
}

/* =========================
   PAGE WIRING
========================= */

function initActiveNav() {
  const page = document.body.getAttribute("data-page");
  if (!page) return;

  $all(".nav a").forEach((a) => {
    a.classList.toggle("is-active", a.getAttribute("data-nav") === page);
  });
}

function initLogin() {
  const form = $("#loginForm");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    alert("Демо-вход без сервера. Считай, что вошли 🙂");
    window.location.href = "index.html";
  });
}

function initCheckout() {
  const btn = document.querySelector("#checkoutBtn");
  if (!btn) return;

  btn.addEventListener("click", () => {
    const cart = getCart();
    if (!cart.length) return alert("Корзина пустая.");
    window.location.href = "checkout.html";
  });
}


/* =========================
   BOOT (single entry)
========================= */

function initCheckoutForm() {
  const form = document.querySelector("#checkoutForm");
  if (!form) return;

  const msg = document.querySelector("#checkoutMsg");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const cart = getCart();
    if (!cart.length) {
      alert("Корзина пустая.");
      window.location.href = "catalog.html";
      return;
    }

    const payload = {
      customer: {
        email: form.email.value.trim(),
        phone: form.phone.value.trim(),
        name: form.name.value.trim(),
        address: form.address.value.trim(),
        comment: form.comment.value.trim(),
      },
      cart,
    };

    try {
      // Важно: это будет работать только если сайт открыт через сервер (MAMP/Apache),
      // а не file://
      const res = await fetch("/api/place_order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Ошибка сервера");

      // очищаем корзину
      setCart([]);

      // уведомление на странице + всплывающее
      if (msg) {
        msg.innerHTML = `<div style="padding:12px 14px;border-radius:12px;background:#e9ffe9;border:1px solid #b7f2b7">
          <b>Готово!</b> Заказ №${data.order_id} оформлен и сохранён в базе ✅
        </div>`;
      }
      alert(`Заказ №${data.order_id} оформлен!`);

      // небольшая пауза, чтобы человек увидел уведомление
      setTimeout(() => {
        window.location.href = "index.html";
      }, 1200);

    } catch (err) {
      if (msg) msg.textContent = `Ошибка: ${err.message}`;
      alert(`Ошибка: ${err.message}`);
    }
  });
}


// если DOM уже готов — запускаем сразу

function boot() {
  updateCartBadge();
  initActiveNav();

  // рендер страниц
  renderCatalog();
  renderCart();

  // необязательные блоки
  initHero();
  initMegaMenu();

  // формы и кнопки
  initLogin();
  initCheckout();  initCheckoutForm();
}


// запуск после загрузки DOM
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}

