const params = new URLSearchParams(location.search);
const bigImg = document.getElementById("bigImg");
const gallery = document.querySelector(".sm_imgs");

function ChangeItemImage(button) {
  const img = button.querySelector("img");
  bigImg.src = img.src;
  bigImg.alt = img.alt;
  bigImg.classList.toggle("zoom", img.classList.contains("zoom"));
  gallery.querySelectorAll("button").forEach(thumb => {
    thumb.setAttribute("aria-pressed", thumb === button);
  });
}

function showGallery(product) {
  const images = [product.img, product.img_hover].filter(Boolean);
  for (const closeUp of [false, true]) {
    images.forEach((source, index) => {
      const button = document.createElement("button");
      const photo = document.createElement("img");
      photo.src = source;
      photo.alt = product.name + ", view " + (index + 1) + (closeUp ? ", close-up" : "");
      if (closeUp) photo.classList.add("zoom");
      button.append(photo);
      button.onclick = () => ChangeItemImage(button);
      gallery.append(button);
    });
  }
  ChangeItemImage(gallery.firstElementChild);
}

function showItem(product) {
  document.title = product.name + " | Rennly";
  document.querySelector(".item_detail").hidden = false;
  document.getElementById("product_name").textContent = product.name;
  document.getElementById("crumb").textContent = "/ " + product.name;
  document.getElementById("product_price").innerHTML = priceHTML(product);
  document.getElementById("availability").textContent = product.stock > 0 ? "In stock" : "Sold Out";
  document.getElementById("availability").classList.toggle("sold_out", !product.stock);
  document.getElementById("sku").textContent = "RN-" + String(product.id + 1).padStart(4, "0");
  document.getElementById("description").textContent = product.description;
  document.getElementById("stock").textContent = product.stock + " units in stock";
  document.getElementById("brand_name").textContent = product.brand;
  document.getElementById("color_name").textContent = product.color;
  document.getElementById("category_name").textContent = product.category;
  document.getElementById("similar").href = "all_products.html?category=" + encodeURIComponent(product.category);

  const addButton = document.getElementById("add_product");
  addButton.dataset.cart = product.id;
  addButton.disabled = product.stock <= 0;
  addButton.onclick = () => addToCart(product.id);
  const heart = document.getElementById("save_item");
  heart.dataset.favorite = product.id;
  heart.onclick = () => toggleFavorite(product.id);

  const back = params.get("back") || "";
  if (back.startsWith("?") || back.startsWith("#")) {
    document.getElementById("return_link").href = "all_products.html" + back;
  }
  showGallery(product);
}

async function shareItem() {
  const url = new URL("item.html", location.href);
  url.searchParams.set("id", params.get("id") || "0");
  if (url.protocol === "file:") {
    showInfo("Offline product", "This file is local. Open the store on a web server to share a product link.");
    return;
  }
  try {
    await navigator.clipboard.writeText(url.href);
    notify("Product link copied");
  } catch {
    showInfo("Copy product link", url.href);
  }
}

loadProducts().then(products => {
  const id = params.get("id") ?? "0";
  const product = products.find(item => String(item.id) === id);
  if (product) {
    showItem(product);
  } else {
    document.getElementById("missing_product").hidden = false;
  }
  const sale = products.filter(item => item.old_price > item.price && item !== product);
  document.getElementById("swiper_items_sale").innerHTML = sale.map(productCard).join("");
  startProductSliders();
  updateButtons();
});
