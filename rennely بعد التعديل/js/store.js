const loginKey = "rennly.session";
function profileKey(email) {
  return "rennly.profile." + email.toLowerCase();
}
function currentUser() {
  try {
    const email = sessionStorage.getItem(loginKey);
    if (!email) return null;
    return JSON.parse(localStorage.getItem(profileKey(email)));
  } catch {
    return null;
  }
}
function customerId() {
  return currentUser()?.id || "guest";
}
function shopKey() {
  const id = customerId();
  return id === "guest" ? "rennly.shop" : "rennly.shop." + id;
}

function readShop(key = shopKey()) {
  const saved = JSON.parse(localStorage.getItem(key) || "{}");
  const cart = (saved.cart || []).map(item =>
    typeof item === "number" ? { id: item, quantity: 1 } : item
  );
  return {
    cart,
    favorites: [...new Set(saved.favorites || [])],
    orders: saved.orders || [],
    revision: saved.revision || 0
  };
}

function writeShop(key, shop) {
  localStorage.setItem(key, JSON.stringify(shop));
}

function cents(price) {
  return Math.round(Number(price) * 100);
}
function lineTotal(line) {
  return cents(line.price) * line.quantity / 100;
}
function cartTotal(lines) {
  return lines.reduce((sum, line) => sum + cents(line.price) * line.quantity, 0) / 100;
}
function unitCount(lines) {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}
function validQuantity(quantity, stock) {
  return Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= stock;
}
function cartLines(shop, products) {
  return shop.cart.map(({ id, quantity, reviewedPrice }) => {
    const product = products.find(item => item.id === id);
    const fallback = { id, name: "Unavailable product #" + id, price: 0, stock: 0, missing: true };
    return { ...(product || fallback), quantity, reviewedPrice };
  });
}
function stockIssue(line) {
  if (line.missing) return line.name + " is no longer listed. Remove it to continue.";
  if (line.stock === 0) return line.name + " is sold out. Remove it to continue.";
  if (!validQuantity(line.quantity, line.stock)) {
    return line.name + " requires a whole number from 1 to " + line.stock + ".";
  }
  return "";
}
function cartIssue(lines) {
  if (!lines.length) return "Your cart is empty.";
  return lines.map(stockIssue).find(Boolean) || "";
}

async function commitOrder(review, products) {
  function checkAndSave() {
    if (shopKey() !== review.key) return { error: "The active account changed. Review your cart again." };
    const shop = readShop(review.key);
    const lines = cartLines(shop, products);
    if (shop.revision !== review.revision ||
        lines.length !== review.lines.length ||
        lines.some((line, i) => line.id !== review.lines[i].id || line.quantity !== review.lines[i].quantity)) {
      return { error: "Your cart changed. Review the updated items before submitting." };
    }
    const problem = cartIssue(lines);
    const changed = lines.filter((line, i) =>
      !line.missing && cents(line.price) !== cents(review.lines[i].price)
    );
    if (problem || changed.length) return { error: problem, changed };

    const order = {
      id: "RN-" + crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, "0").toUpperCase(),
      customerId: customerId(),
      status: "Pending",
      createdAt: new Date().toISOString(),
      items: lines.map(line => ({
        id: line.id, name: line.name, unitPrice: line.price,
        quantity: line.quantity, subtotal: lineTotal(line)
      })),
      total: cartTotal(lines)
    };
    shop.orders.unshift(order);
    shop.cart = [];
    shop.revision++;
    writeShop(review.key, shop);
    return { order };
  }
  return navigator.locks
    ? navigator.locks.request(review.key, checkAndSave)
    : checkAndSave();
}
