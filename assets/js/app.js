/* WallStackCo — Shared UI, Navigation, Cart Drawer & Interactive Helpers */
(() => {
  "use strict";

  const CART_KEY = "wallstackco_cart_v1";
  const inHelpDir = window.location.pathname.replace(/\\/g, "/").includes("/help/");
  const prefix = inHelpDir ? "../" : "";

  const fmtPrice = (amount) => `$${(amount / 10).toFixed(0)}`;

  const getProductPrice = (product, size) => {
    if (product.priceOverride) return product.priceOverride;
    const base = window.WALLSTACK_DATA.sizePricing[size] || window.WALLSTACK_DATA.sizePricing.A4;
    return base;
  };

  // Cart storage helpers
  const loadCart = () => {
    try {
      const parsed = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const saveCart = (items) => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota issues
    }
  };

  // Toast helper
  let toastTimer = null;
  const showToast = (msg) => {
    let toast = document.getElementById("ws-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "ws-toast";
      toast.className = "toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2200);
  };

  // Shared Cart Drawer markup injection
  const ensureDrawer = () => {
    if (document.getElementById("cart-drawer")) return;
    const backdrop = document.createElement("div");
    backdrop.id = "drawer-backdrop";
    backdrop.className = "drawer-backdrop";
    backdrop.addEventListener("click", closeDrawer);

    const drawer = document.createElement("aside");
    drawer.id = "cart-drawer";
    drawer.className = "cart-drawer";
    drawer.setAttribute("role", "dialog");
    drawer.setAttribute("aria-modal", "true");
    drawer.setAttribute("aria-label", "Your order");
    drawer.innerHTML = `
      <div class="drawer-head">
        <h2>Your order</h2>
        <button type="button" class="drawer-close" id="drawer-close" aria-label="Close order drawer">&times;</button>
      </div>
      <div class="drawer-body" id="drawer-body"></div>
      <div class="drawer-foot" id="drawer-foot" hidden>
        <div class="drawer-total-row">
          <span>Demo Subtotal</span>
          <span class="total-amt" id="drawer-subtotal">$0</span>
        </div>
        <p class="drawer-note">Free shipping placeholder · Demo cart stored only in your browser.</p>
        <button type="button" class="btn btn-yellow btn-lg btn-full" id="drawer-checkout">Prepare order summary</button>
        <button type="button" class="btn btn-outline btn-sm btn-full" id="drawer-clear">Clear bag</button>
      </div>
    `;
    document.body.append(backdrop, drawer);

    document.getElementById("drawer-close").addEventListener("click", closeDrawer);
    document.getElementById("drawer-clear").addEventListener("click", () => {
      saveCart([]);
      renderCart();
      showToast("Order bag cleared");
    });
    document.getElementById("drawer-checkout").addEventListener("click", () => {
      const items = loadCart();
      if (!items.length) return;
      const lines = items.map((item) => `• ${item.qty}× ${item.title} (${item.size})`).join(" | ");
      showToast(`Demo summary ready: ${items.length} item(s)`);
      const body = document.getElementById("drawer-body");
      let summary = document.getElementById("demo-summary-box");
      if (!summary) {
        summary = document.createElement("div");
        summary.id = "demo-summary-box";
        summary.className = "form-status";
        body.appendChild(summary);
      }
      summary.textContent = `Placeholder checkout preview — connect to WhatsApp or Stripe when live. Items: ${lines}`;
      body.scrollTop = body.scrollHeight;
    });
  };

  const openDrawer = () => {
    ensureDrawer();
    renderCart();
    document.getElementById("drawer-backdrop").classList.add("is-open");
    document.getElementById("cart-drawer").classList.add("is-open");
    document.body.classList.add("drawer-open");
  };

  const closeDrawer = () => {
    const backdrop = document.getElementById("drawer-backdrop");
    const drawer = document.getElementById("cart-drawer");
    if (backdrop) backdrop.classList.remove("is-open");
    if (drawer) drawer.classList.remove("is-open");
    document.body.classList.remove("drawer-open");
  };

  const updateBadges = () => {
    const items = loadCart();
    const count = items.reduce((sum, i) => sum + (i.qty || 1), 0);
    document.querySelectorAll(".bag-badge").forEach((badge) => {
      badge.textContent = String(count);
      badge.hidden = count === 0;
    });
    const bagBtn = document.getElementById("cart-target");
    if (bagBtn) {
      bagBtn.setAttribute("aria-label", `Open your order, ${count} item${count === 1 ? "" : "s"}`);
    }
  };

  const renderCart = () => {
    updateBadges();
    const body = document.getElementById("drawer-body");
    const foot = document.getElementById("drawer-foot");
    const subtotalEl = document.getElementById("drawer-subtotal");
    if (!body || !foot || !subtotalEl) return;

    const items = loadCart();
    if (!items.length) {
      foot.hidden = true;
      body.innerHTML = `
        <div class="drawer-empty">
          <h3>Your wall is still blank</h3>
          <p>Add a poster, split set, or polaroid stack to start building your order.</p>
          <a class="btn btn-ink" href="${prefix}shop.html">Browse the print wall</a>
        </div>
      `;
      return;
    }

    foot.hidden = false;
    let total = 0;
    body.innerHTML = items
      .map((item, idx) => {
        const lineTotal = item.unitPrice * item.qty;
        total += lineTotal;
        const imgSrc = item.image.startsWith("http") || item.image.startsWith("data:") ? item.image : prefix + item.image;
        return `
          <div class="cart-item">
            <img src="${imgSrc}" alt="${item.title}">
            <div>
              <div class="cart-item-title">${item.title}</div>
              <div class="cart-item-sub">Size: ${item.size}${item.note ? ` · ${item.note}` : ""}</div>
              <div class="cart-item-sub"><strong>${fmtPrice(lineTotal)}</strong> (demo)</div>
              <div class="cart-item-actions">
                <div class="cart-qty">
                  <button type="button" data-action="dec" data-idx="${idx}" aria-label="Decrease quantity">&minus;</button>
                  <span>${item.qty}</span>
                  <button type="button" data-action="inc" data-idx="${idx}" aria-label="Increase quantity">+</button>
                </div>
                <button type="button" class="cart-remove" data-action="rm" data-idx="${idx}">Remove</button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    subtotalEl.textContent = fmtPrice(total);

    body.querySelectorAll("[data-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-idx"));
        const action = btn.getAttribute("data-action");
        const next = loadCart();
        if (!next[idx]) return;
        if (action === "inc") next[idx].qty += 1;
        if (action === "dec") {
          next[idx].qty -= 1;
          if (next[idx].qty <= 0) next.splice(idx, 1);
        }
        if (action === "rm") next.splice(idx, 1);
        saveCart(next);
        renderCart();
      });
    });
  };

  const addToCart = (entry) => {
    const items = loadCart();
    const key = `${entry.slug}__${entry.size}__${entry.note || ""}`;
    const existing = items.find((i) => `${i.slug}__${i.size}__${i.note || ""}` === key);
    if (existing) {
      existing.qty += entry.qty || 1;
    } else {
      items.push({
        slug: entry.slug,
        title: entry.title,
        image: entry.image,
        size: entry.size,
        qty: entry.qty || 1,
        unitPrice: entry.unitPrice,
        note: entry.note || "",
      });
    }
    saveCart(items);
    updateBadges();
    openDrawer();
    showToast(`Added ${entry.title} to your order`);
  };

  // Expose helper API globally
  window.WallStack = {
    fmtPrice,
    getProductPrice,
    addToCart,
    openDrawer,
    closeDrawer,
    showToast,
    prefix,
  };

  // Render reusable product card HTML
  window.renderProductCard = (product, showSizes = true) => {
    const { price, mrp } = getProductPrice(product, product.sizes[0]);
    const href = `${prefix}product.html?slug=${encodeURIComponent(product.slug)}`;
    const sizesHtml = showSizes
      ? `<div class="size-chips">${product.sizes.map((s) => `<span class="size-chip">${s}</span>`).join("")}</div>`
      : "";
    return `
      <article class="product-card">
        <a class="product-card-media" href="${href}" aria-label="View ${product.title}">
          <img src="${prefix + product.image}" alt="${product.title} poster print" loading="lazy" width="600" height="800">
        </a>
        <div class="product-card-info">
          <a class="product-card-title" href="${href}">${product.title}</a>
          ${sizesHtml}
          <div class="product-card-meta">
            <div>
              <span class="product-price">${fmtPrice(price)}</span>
              ${mrp ? `<span class="product-mrp">${fmtPrice(mrp)}</span>` : ""}
            </div>
            <span class="card-cat-pill">${product.category === "bundles" ? "Split" : product.category}</span>
          </div>
        </div>
      </article>
    `;
  };

  // Wire up header, mobile drawer, escape key, before/after slider
  document.addEventListener("DOMContentLoaded", () => {
    ensureDrawer();
    updateBadges();

    const bagBtn = document.getElementById("cart-target");
    if (bagBtn) bagBtn.addEventListener("click", openDrawer);

    const menuBtn = document.getElementById("menu-btn");
    const mobileNav = document.getElementById("mobile-nav");
    if (menuBtn && mobileNav) {
      menuBtn.addEventListener("click", () => {
        const isOpen = mobileNav.classList.toggle("is-open");
        menuBtn.setAttribute("aria-expanded", String(isOpen));
        menuBtn.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
      });
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeDrawer();
        if (mobileNav && mobileNav.classList.contains("is-open")) {
          mobileNav.classList.remove("is-open");
          if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
        }
      }
    });

    // Before / After Wall Comparison Slider
    const compareWrap = document.getElementById("compare-wrap");
    const compareRange = document.getElementById("compare-range");
    if (compareWrap && compareRange) {
      const setPos = (val) => {
        const clamped = Math.max(5, Math.min(95, Number(val)));
        compareWrap.style.setProperty("--pos", `${clamped}%`);
      };
      setPos(compareRange.value);
      compareRange.addEventListener("input", (e) => setPos(e.target.value));
    }
  });
})();
