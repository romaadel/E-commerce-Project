async function readCatalog(refresh = false) {
  let products;
  if (location.protocol === "file:") {
    if (refresh) {
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "js/offline.js?v=" + Date.now();
        script.onload = () => { script.remove(); resolve(); };
        script.onerror = () => { script.remove(); reject(new Error("Catalog not found")); };
        document.head.append(script);
      });
    }
    products = window.offlineProducts;
  } else {
    const response = await fetch("js/items.json", { cache: "no-store", signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("Catalog not found");
    products = await response.json();
  }
  if (!Array.isArray(products) || !products.every(p =>
      Number.isSafeInteger(p.id) && Number.isSafeInteger(p.stock) && p.stock >= 0 &&
      Number.isFinite(p.price) && p.price >= 0 && typeof p.name === "string")) {
    throw new Error("Invalid product data");
  }
  return products;
}

async function loadProducts() {
  try {
    all_products_json = await readCatalog();
  } catch {
    all_products_json = window.offlineProducts;
    notify("Using the offline catalog. Prices will be checked before checkout.");
  }
  restoreShop();
  return all_products_json;
}

function escapeText(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function priceHTML(product) {
  const old = product.old_price > product.price ? `<del>${money(product.old_price)}</del>` : "";
  return money(product.price) + " " + old;
}

function productCard(product) {
  const available = product.stock > 0;
  const percent = Math.floor((1 - product.price / product.old_price) * 100 + 0.000001);
  const discount = available && product.old_price > product.price
    ? `<span class="sale_percent">−${percent}%</span>` : "";
  let url = "item.html?id=" + product.id;
  if (document.getElementById("products_dev")) {
    url += "&back=" + encodeURIComponent(location.search + location.hash);
  }

  return `
    <article class="product swiper-slide">
      ${discount}
      <button class="save_product" data-favorite="${product.id}" onclick="toggleFavorite(${product.id})">
        <i class="fa-solid fa-heart"></i>
      </button>
      <a class="product_link" href="${escapeText(url)}">
        <div class="img_product">
          <img src="${escapeText(product.img)}" alt="${escapeText(product.name)}">
          <img class="img_hover" src="${escapeText(product.img_hover || product.img)}" alt="">
        </div>
        <div class="card_meta">
          <span>${escapeText(product.category)}</span>
          <span class="availability ${available ? "" : "sold_out"}">${available ? "In stock" : "Sold Out"}</span>
        </div>
        <h3>${escapeText(product.name)}</h3>
        <p class="card_description">${escapeText(product.description)}</p>
      </a>
      <div class="stars" aria-label="5 stars">★★★★★</div>
      <p class="price" aria-label="Unit price ${money(product.price)}">${priceHTML(product)}</p>
      <button class="btn card_add" data-cart="${product.id}" onclick="addToCart(${product.id})" ${available ? "" : "disabled"}>
        <i class="fa-solid fa-cart-plus"></i><span>${available ? "Add to cart" : "Sold Out"}</span>
      </button>
    </article>`;
}
