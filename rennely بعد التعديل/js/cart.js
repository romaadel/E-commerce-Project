let product_cart = [];
let favorites = [];
let orders = [];
let cartRevision = 0;
let shoppingKey = "";
let checkoutBusy = false;
function restoreShop() {
  shoppingKey = shopKey();
  try {
    const shop = readShop(shoppingKey);
    product_cart = cartLines(shop, all_products_json);
    favorites = shop.favorites;
    orders = shop.orders;
    cartRevision = shop.revision;
  } catch {
    product_cart = [];
    favorites = [];
    orders = [];
    notify("Cannot read this cart. Allow browser storage and try again.");
  }
  getCartItems();
  document.dispatchEvent(new Event("wishlist-change"));
}
function changeShop(edit, changesCart = true) {
  if (checkoutBusy) return;
  const key = shopKey();
  if (key !== shoppingKey) {
    restoreShop();
    return;
  }
  try {
    const shop = readShop(key);
    const message = edit(shop);
    if (message === false) return;
    if (changesCart) shop.revision++;
    writeShop(key, shop);
    product_cart = cartLines(shop, all_products_json);
    favorites = shop.favorites;
    orders = shop.orders;
    cartRevision = shop.revision;
    if (changesCart) getCartItems();
    else {
      updateButtons();
      document.dispatchEvent(new Event("wishlist-change"));
    }
    if (message) notify(message);
  } catch {
    notify("Could not save this change. Check browser storage and try again.");
    restoreShop();
  }
}
function addToCart(id) {
const product = all_products_json.find(p => p.id === id);
if (!product || product.stock < 1) return notify("Sold Out");
changeShop(shop => {
const line = shop.cart.find(item => item.id === id);
    const quantity = line ? line.quantity + 1 : 1;
    if (!validQuantity(quantity, product.stock)) {
      notify("Only " + product.stock + " units are available.");
      return false;
    }
    if (line) line.quantity = quantity;
    else shop.cart.push({ id, quantity, reviewedPrice: product.price });
    return "Added to cart · " + product.name + " × " + quantity;
});
}
function remove_from_cart(id) {
  changeShop(shop => {
    shop.cart = shop.cart.filter(line => line.id !== id);
  });
}
function setQuantity(id, quantity) {
  const product = all_products_json.find(p => p.id === id);
  if (!product || !validQuantity(quantity, product.stock)) return false;
  changeShop(shop => {
    const line = shop.cart.find(item => item.id === id);
    if (!line || line.quantity === quantity) return false;
    line.quantity = quantity;
  });
  return true;
}
function toggleFavorite(id) {
  changeShop(shop => {
    const saved = shop.favorites.includes(id);
    if (saved) shop.favorites = shop.favorites.filter(value => value !== id);
    else shop.favorites.push(id);
    return saved ? "Removed from wishlist" : "Saved to wishlist";
  }, false);
}
function updateButtons() {
  document.querySelectorAll("[data-cart]").forEach(button => {
    const id = Number(button.dataset.cart);
    const product = all_products_json.find(p => p.id === id);
    const quantity = product_cart.find(p => p.id === id)?.quantity || 0;
    const soldOut = !product || product.stock === 0;
    const full = !soldOut && quantity >= product.stock;
    const label = soldOut ? "Sold Out" : full ? "Stock limit" : "Add to cart";
    button.disabled = soldOut || full;
    button.title = full ? "All available units are in your cart" : label;
    button.setAttribute("aria-label", label);
    button.querySelector("span").textContent = label;
    button.querySelector("i").className = "fa-solid " + (soldOut ? "fa-ban" : full ? "fa-check" : "fa-cart-plus");
  });
  document.querySelectorAll("[data-favorite]").forEach(button => {
    const saved = favorites.includes(Number(button.dataset.favorite));
    button.setAttribute("aria-pressed", saved);
    button.title = saved ? "Remove from wishlist" : "Add to wishlist";
    button.setAttribute("aria-label", button.title);
  });
}
function cartRow(line) {
  const row = document.createElement("div");
  row.className = "item_cart";
  row.dataset.id = line.id;
  const issue = stockIssue(line);
  const title = escapeText(line.name);
  const stock = line.stock;
  const locked = stock === 0;
  const image = line.img ? '<img src="' + escapeText(line.img) + '" alt="">' : '<i class="fa-solid fa-box"></i>';
  row.innerHTML = `
    <div class="line_image">${image}</div>
    <div class="line_details">
      <h3><a href="item.html?id=${Number(line.id)}">${title}</a></h3>
      <p class="unit_price">${line.missing ? "Unavailable" : money(line.price) + " each"} · ${stock} available</p>
      <div class="quantity_control">
        <button type="button" class="decrease" aria-label="Decrease quantity of ${title}">−</button>
        <input type="number" inputmode="numeric" min="1" max="${stock}" step="1" required
               aria-label="Quantity of ${title}" value="${Number(line.quantity)}">
        <button type="button" class="increase" aria-label="Increase quantity of ${title}">+</button>
      </div>
    </div>
    <div class="line_cost">
      <strong class="line_subtotal">${line.missing ? "—" : money(lineTotal(line))}</strong>
      <button type="button" class="remove_line" aria-label="Remove ${title}" title="Remove item">
        <i class="fa-solid fa-trash-can"></i>
      </button>
    </div>
    <p class="line_error" role="alert"></p>`;
  const error = row.querySelector(".line_error");
  error.textContent = issue;
  const input = row.querySelector("input");
  const minus = row.querySelector(".decrease");
  const plus = row.querySelector(".increase");
  minus.disabled = locked || line.quantity <= 1;
  plus.disabled = line.quantity >= stock;
  input.disabled = locked;
  minus.onclick = () => setQuantity(line.id, Math.min(stock, line.quantity - 1));
  plus.onclick = () => setQuantity(line.id, line.quantity + 1);
  row.querySelector(".remove_line").onclick = () => remove_from_cart(line.id);
  input.oninput = function () {
    const valid = validQuantity(input.valueAsNumber, stock);
    input.setAttribute("aria-invalid", !valid);
    error.textContent = valid ? "" : "Enter a whole number from 1 to " + stock + ".";
    updateCheckoutButtons();
  };
  input.onchange = function () {
    if (!setQuantity(line.id, input.valueAsNumber)) {
      input.value = line.quantity;
      input.removeAttribute("aria-invalid");
      updateCheckoutButtons();
    }
  };
  input.onblur = function () {
    if (input.getAttribute("aria-invalid") === "true") {
      input.value = line.quantity;
      input.removeAttribute("aria-invalid");
      updateCheckoutButtons();
    }
  };
  input.onkeydown = event => {
    if (event.key === "Enter") input.blur();
    if (event.key === "Escape") {
      event.preventDefault();
      input.value = line.quantity;
      input.removeAttribute("aria-invalid");
      error.textContent = issue;
      updateCheckoutButtons();
    }
  };
  return row;
}
function updateCheckoutButtons() {
  const invalid = !!document.querySelector('.quantity_control [aria-invalid="true"]');
  const blocked = invalid || checkoutBusy || Boolean(cartIssue(product_cart));
  document.getElementById("checkout").disabled = blocked;
  const place = document.getElementById("place_order");
  if (place) place.disabled = blocked || !document.getElementById("price_notice").hidden;
}
function getCartItems() {
  const count = unitCount(product_cart);
  const total = money(cartTotal(product_cart));
  itemsInCart.replaceChildren(...product_cart.map(cartRow));
  if (!count) itemsInCart.innerHTML = '<p class="empty">Your cart is empty.</p>';
  document.getElementById("count").textContent = count;
  document.getElementById("item_count").textContent = count === 1 ? "(1 item)" : "(" + count + " items)";
  document.getElementById("cart_price").textContent = total;
  document.getElementById("subtotal").textContent = total;
  updateButtons();
  document.dispatchEvent(new Event("cart-change"));
  updateCheckoutButtons();
}
window.addEventListener("pageshow", event => {
  if (event.persisted) restoreShop();
});
window.addEventListener("storage", event => {
  if (event.key === shopKey() || event.key === null) restoreShop();
});
