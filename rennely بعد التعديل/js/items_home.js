function displayProducts(products) {
  const sale = products.filter(product => product.old_price > product.price);
  const desktop = products.filter(product => ["Computers", "Audio"].includes(product.category));
  const latest = [...products].reverse();

  document.getElementById("swiper_items_sale").innerHTML = sale.map(productCard).join("");
  const electronics = desktop.length ? desktop : products;
  document.getElementById("other_product_swiper").innerHTML = electronics.map(productCard).join("");
  document.getElementById("other_product_swiper2").innerHTML = latest.map(productCard).join("");

  startProductSliders();
  updateButtons();
}

const oldView = location.hash.slice(1);
if (oldView === "all") location.replace("all_products.html");
if (oldView === "favorites") location.replace("all_products.html?wishlist=1");
if (["Phones", "Audio", "Computers", "Watches"].includes(oldView)) {
  location.replace("all_products.html?category=" + oldView);
}
if (oldView.startsWith("search=")) {
  const term = new URLSearchParams(oldView).get("search");
  location.replace("all_products.html?q=" + encodeURIComponent(term));
}

loadProducts().then(displayProducts);
