const filters = document.getElementById("filters");
const sort = document.getElementById("sort");
const query = document.getElementById("query");
const grid = document.getElementById("products_dev");
const pagination = document.querySelector(".pagination");
const fields = ["category", "brand", "color"];
const params = new URLSearchParams(location.hash.startsWith("#view=") ? location.hash.slice(1) : location.search);
const wishlist = params.get("wishlist") === "1";
const perPage = 8;
let page = Math.max(1, parseInt(params.get("page"), 10) || 1);
let search = (params.get("q") || "").trim();
query.value = search;

function open_close_filter() {
  const opened = filters.classList.toggle("open");
  document.querySelector(".btn_filter").setAttribute("aria-expanded", opened);
}

function createFilters(products) {
  fields.forEach(field => {
    const options = [...new Set(products.map(item => item[field]))];
    options.sort();
    if (field === "category") options.unshift("All Categories");
    options.forEach(value => {
      const label = document.createElement("label");
      const box = document.createElement("input");
      box.type = field === "category" ? "radio" : "checkbox";
      box.name = field;
      box.value = value === "All Categories" ? "" : value;
      if (field === "category") {
        const category = params.get("category");
        box.checked = box.value === (options.includes(category) ? category : "");
        if (!box.value) box.onclick = clearFilters;
      } else {
        box.checked = params.getAll(field).includes(value);
      }
      if (field === "color") {
        const dot = document.createElement("span");
        dot.className = "swatch";
        dot.style.backgroundColor = value;
        label.append(dot);
      }
      label.append(value, box);
      document.getElementById(field).append(label);
    });
  });
}

function selectedValues(field) {
  return [...filters.querySelectorAll('input[name="' + field + '"]:checked')].map(box => box.value).filter(Boolean);
}

function rememberFilters() {
  const view = new URLSearchParams({ view: "catalog" });
  if (wishlist) view.set("wishlist", "1");
  if (search) view.set("q", search);
  if (sort.value !== "default") view.set("sort", sort.value);
  if (page > 1) view.set("page", page);
  fields.forEach(field => selectedValues(field).forEach(value => view.append(field, value)));
  history.replaceState(null, "", "#" + view);
}

function renderProducts() {
  const selection = {};
  fields.forEach(field => selection[field] = selectedValues(field));

  const matches = all_products_json.filter(product => {
    if (wishlist && !favorites.includes(product.id)) return false;
    const text = [product.name, product.category, product.brand, product.color].join(" ");
    if (!text.toLowerCase().includes(search.toLowerCase())) return false;
    return fields.every(field => !selection[field].length || selection[field].includes(product[field]));
  });
  if (sort.value === "low") matches.sort((a, b) => a.price - b.price);
  if (sort.value === "high") matches.sort((a, b) => b.price - a.price);

  const pages = Math.ceil(matches.length / perPage);
  page = Math.min(page, pages || 1);
  const start = (page - 1) * perPage;
  const shown = matches.slice(start, start + perPage);
  rememberFilters();

  grid.innerHTML = shown.map(productCard).join("");
  document.getElementById("result_count").textContent = matches.length
    ? `Showing ${start + 1}–${start + shown.length} of ${matches.length}`
    : "0 products";
  document.getElementById("page_title").textContent = wishlist ? "My Wishlist" : "All Products";
  document.getElementById("intro").textContent = search ? "Results for “" + search + "”"
    : wishlist ? "Products you saved for later." : "Explore phones, computers, audio and smart watches.";
  document.getElementById("apply_filters").textContent = "Show results (" + matches.length + ")";
  document.getElementById("no_results").hidden = matches.length > 0;
  const emptyList = wishlist && !favorites.length;
  document.getElementById("empty_title").textContent = emptyList ? "Your wishlist is empty" : "No matching products";
  document.getElementById("empty_hint").textContent = emptyList
    ? "Select the heart on a product to save it here." : "Try changing the search or clearing a filter.";
  showPages(pages);
  updateButtons();
}

function showPages(pages) {
  pagination.replaceChildren();
  if (pages < 2) return;
  function addButton(text, target, label) {
    const button = document.createElement("button");
    button.textContent = text;
    button.setAttribute("aria-label", label);
    if (target === page) button.setAttribute("aria-current", "page");
    button.disabled = target < 1 || target > pages;
    button.onclick = function () {
      page = target;
      renderProducts();
      document.querySelector(".toolbar").scrollIntoView();
    };
    pagination.append(button);
  }
  addButton("‹", page - 1, "Previous page");
  for (let i = 1; i <= pages; i++) addButton(i, i, "Page " + i);
  addButton("›", page + 1, "Next page");
}

function restartResults() {
  page = 1;
  renderProducts();
}

filters.onchange = restartResults;
sort.onchange = restartResults;
document.getElementById("reset_filters").onclick = clearFilters;
function clearFilters() {
  filters.querySelectorAll("input").forEach(box => box.checked = false);
  filters.querySelector('input[name="category"][value=""]').checked = true;
  sort.value = "default";
  query.value = "";
  search = "";
  restartResults();
}

loadProducts().then(products => {
  if (wishlist) {
    document.title = "Rennly | My Wishlist";
    document.querySelector("#menu .active").classList.remove("active");
    document.querySelector('#menu a[href*="wishlist"]').classList.add("active");
    document.addEventListener("wishlist-change", renderProducts);
  }
  if (["high", "low"].includes(params.get("sort"))) sort.value = params.get("sort");
  createFilters(products);
  renderProducts();
});

document.querySelector(".back_to_top").onclick = function (event) {
  event.preventDefault();
  window.scrollTo(0, 0);
};
