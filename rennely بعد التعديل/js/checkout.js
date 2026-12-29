const checkoutBody = document.getElementById("checkout_body");
const emptyCheckout = document.getElementById("empty_checkout");
const confirmation = document.getElementById("confirmation");
const placeOrder = document.getElementById("place_order");
const errorBox = document.getElementById("order_error");
const priceNotice = document.getElementById("price_notice");
let completedOrder = null;
let activeCustomer = "";
let pricesAwaitingReview = [];
function showOrders() {
  const history = document.getElementById("past_orders");
  history.replaceChildren();
  if (!orders.length) {
    history.innerHTML = '<p class="empty">No orders yet.</p>';
    return;
  }
  for (const order of orders) {
    const detail = document.createElement("details");
    const date = new Date(order.createdAt).toLocaleDateString("en-GB", {
      day: "numeric", month: "short", year: "numeric"
    });
    detail.innerHTML = `
      <summary>
        <span>${escapeText(order.id)} <small>${date}</small></span>
        <span class="pending">${escapeText(order.status)}</span>
        <strong>${money(order.total)}</strong>
        <i class="fa-solid fa-chevron-down"></i>
      </summary>
      ${order.items.map(item => `<p><span>${escapeText(item.name)} · ${Number(item.quantity)} × ${money(item.unitPrice)}</span>
        <strong>${money(item.subtotal)}</strong></p>`).join("")}`;
    history.append(detail);
  }
}

function renderCheckout() {
  if (activeCustomer !== shoppingKey || !product_cart.length) {
    pricesAwaitingReview = [];
    if (activeCustomer !== shoppingKey) completedOrder = null;
    activeCustomer = shoppingKey;
  }
  if (product_cart.length) completedOrder = null;
  checkoutBody.hidden = !product_cart.length;
  emptyCheckout.hidden = product_cart.length > 0 || Boolean(completedOrder);
  confirmation.hidden = !completedOrder;
  document.getElementById("receipt").textContent = completedOrder
    ? completedOrder.id + " · Pending · " + money(completedOrder.total) : "";
  document.getElementById("order_items").replaceChildren(...product_cart.map(cartRow));
  const count = unitCount(product_cart);
  document.getElementById("review_count").textContent = count + (count === 1 ? " item" : " items");
  document.getElementById("summary_items").innerHTML = product_cart.map(line => `
    <div class="summary_line">
      <span>${escapeText(line.name)}<small>${line.quantity} × ${line.missing ? "Unavailable" : money(line.price)}</small></span>
      <strong>${line.missing ? "—" : money(lineTotal(line))}</strong>
    </div>`).join("");
  document.getElementById("order_total").textContent = money(cartTotal(product_cart));
  errorBox.textContent = product_cart.length && cartIssue(product_cart)
    ? "Resolve the highlighted stock issue before placing your order." : "";
  pricesAwaitingReview = pricesAwaitingReview.filter(change => product_cart.some(line => line.id === change.id));
  for (const line of product_cart) {
    if (line.missing || !Number.isFinite(line.reviewedPrice) || cents(line.reviewedPrice) === cents(line.price)) continue;
    if (!pricesAwaitingReview.some(change => change.id === line.id)) {
      pricesAwaitingReview.push({
        id: line.id,
        message: line.name + " went from " + money(line.reviewedPrice) + " to " + money(line.price) + "."
      });
    }
  }
  priceNotice.hidden = !pricesAwaitingReview.length;
  document.getElementById("changes").textContent = priceNotice.hidden ? "" :
    "Prices changed. Check the new total. " + pricesAwaitingReview.map(change => change.message).join(" ");
  showOrders();
}

document.getElementById("accept_prices").onclick = function () {
  if (checkoutBusy) return;
  pricesAwaitingReview = [];
  changeShop(shop => {
    for (const saved of shop.cart) {
      const line = product_cart.find(item => item.id === saved.id);
      if (line && !line.missing) saved.reviewedPrice = line.price;
    }
  });
  if (!placeOrder.disabled) placeOrder.focus();
};

placeOrder.onclick = async function () {
  if (checkoutBusy || placeOrder.disabled || !priceNotice.hidden || cartIssue(product_cart)) return;
  const review = { key: shoppingKey, revision: cartRevision, lines: product_cart };
  checkoutBusy = true;
  placeOrder.textContent = "Checking availability…";
  document.getElementById("order_items").inert = true;
  errorBox.textContent = "";
  updateCheckoutButtons();
  try {
    const products = await readCatalog(true);
    const result = await commitOrder(review, products);
    all_products_json = products;
    if (result.changed?.length) {
      pricesAwaitingReview = result.changed.map(line => {
        const old = review.lines.find(item => item.id === line.id);
        return { id: line.id, message: line.name + " went from " + money(old.price) + " to " + money(line.price) + "." };
      });
    }
    completedOrder = result.order || null;
    restoreShop();
    if (result.error) errorBox.textContent = result.error;
    if (result.order) {
      confirmation.focus();
      window.scrollTo(0, 0);
    } else if (result.changed?.length) {
      document.getElementById("accept_prices").focus();
    }
  } catch {
    errorBox.textContent = "We could not verify or save this order. Your cart is unchanged. Check the catalog and browser storage, then try again.";
  } finally {
    checkoutBusy = false;
    placeOrder.textContent = "Place order";
    document.getElementById("order_items").inert = false;
    updateCheckoutButtons();
  }
};

document.addEventListener("cart-change", renderCheckout);
loadProducts().then(() => {
  if (location.hash === "#order_history") document.getElementById("order_history").scrollIntoView();
});
