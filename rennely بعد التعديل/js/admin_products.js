
/* PRODUCTS DATA */
const PRODUCTS_URL = "data/products.json";
const STORAGE_KEY = "rennly_products";
const CATEGORIES_KEY = "rennly_categories";
// FR-07 STORAGE-------
const ORDER_KEY ="rennly_orders";
// -------------
let products = [];
let categories = [];
let noticeTimer;
/* GET ELEMENTS */
const productsList = document.getElementById("products_list");
const productDialog = document.getElementById("product_dialog");
const productForm = document.getElementById("product_form");
const dialogTitle = document.getElementById("dialog_title");
const productId = document.getElementById("product_id");
const productName = document.getElementById("product_name");
const productImg = document.getElementById("product_img");
const productImgHover = document.getElementById("product_img_hover");
const productPrice = document.getElementById("product_price");
const productOldPrice = document.getElementById("product_old_price");
const productCategory = document.getElementById("product_category");
const productBrand = document.getElementById("product_brand");
const productColor = document.getElementById("product_color");
const productStock = document.getElementById("product_stock");
const productDescription = document.getElementById("product_description");
const formError = document.getElementById("form_error");
const productFilter = document.getElementById("product_filter");
const categoryFilter = document.getElementById("filter_category");
const stockFilter = document.getElementById("filter_stock");
const notice = document.getElementById("notice");
/* LOAD PRODUCTS */
async function loadProducts() {
    try {
        const savedProducts = localStorage.getItem(STORAGE_KEY);
        if (savedProducts !== null) {
            products = JSON.parse(savedProducts);
        } else {
            const response = await fetch(PRODUCTS_URL);
            if (!response.ok) throw new Error("Unable to load products.");
            products = await response.json();
            if (!Array.isArray(products)) products = [];
            if (!saveProducts()) throw new Error("Unable to save products.");
        }
        if (!Array.isArray(products)) products = [];
        loadCategories();
        updateCategoryOptions();
        renderProducts();
    } catch (error) {
        products = [];
        loadCategories();
        updateCategoryOptions();
        renderProducts();
        showNotice("Could not load products. Check the JSON file.", "error");
        console.error(error);
    }
}
/* LOAD CATEGORIES */
function loadCategories() {
    const savedCategories = localStorage.getItem(CATEGORIES_KEY);
    if (savedCategories !== null) {
        try {
            categories = JSON.parse(savedCategories);
        } catch (error) {
            categories = [];
        }
    } else {
        categories = [];
    }
    if (!Array.isArray(categories)) categories = [];
    categories = categories.map((category, index) => {
        if (typeof category === "string") {
            return {
                id: `category-${index + 1}`,
                name: category.trim()
            };
        }
        return {
            id: category.id || `category-${index + 1}`,
            name: String(category.name || "").trim()
        };
    }).filter(category => category.name);
    products.forEach(product => {
        const name = String(product.category || "").trim();
        const exists = categories.some(category =>
            category.name.toLowerCase() === name.toLowerCase()
        );
        if (name && !exists) {
            categories.push({
                id: `category-${Date.now()}-${categories.length}`,
                name
            });
        }
    });
    saveCategories();
}
/* SAVE CATEGORIES */
function saveCategories() {
    try {
        localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
        return true;
    } catch (error) {
        showNotice("Could not save categories in this browser.", "error");
        console.error(error);
        return false;
    }
}
/* SAVE PRODUCTS */
function saveProducts() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
        return true;
    } catch (error) {
        showNotice("Could not save changes in this browser.", "error");
        console.error(error);
        return false;
    }
}
/* ESCAPE HTML */
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}
/* GET CATEGORIES */
function getCategories() {
    return categories
        .map(category => String(category.name || "").trim())
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b));
}
/* UPDATE CATEGORY OPTIONS */
function updateCategoryOptions(selectedCategory = "") {
    const previousFilterCategory = categoryFilter.value;
    const categoryNames = getCategories();
    categoryFilter.innerHTML = '<option value="">All Categories</option>';
    productCategory.innerHTML = '<option value="">Select Category</option>';
    categoryNames.forEach(category => {
        const filterOption = document.createElement("option");
        filterOption.value = category;
        filterOption.textContent = category;
        categoryFilter.appendChild(filterOption);
        const formOption = document.createElement("option");
        formOption.value = category;
        formOption.textContent = category;
        productCategory.appendChild(formOption);
    });
    categoryFilter.value = categoryNames.includes(previousFilterCategory) ? previousFilterCategory : "";
    const matchingCategory = categoryNames.find(category =>
        category.toLowerCase() === String(selectedCategory).trim().toLowerCase()
    );
    if (selectedCategory && !matchingCategory) {
        const option = document.createElement("option");
        option.value = selectedCategory;
        option.textContent = selectedCategory;
        productCategory.appendChild(option);
        productCategory.value = selectedCategory;
    } else {
        productCategory.value = matchingCategory || "";
    }
}
/* RENDER PRODUCTS */
function renderProducts() {
    const searchValue = productFilter.value.trim().toLowerCase();
    const selectedCategory = categoryFilter.value;
    const selectedStock = stockFilter.value;
    const filteredProducts = products.filter(product => {
        const searchableText = `${product.name || ""} ${product.brand || ""} ${product.category || ""}`.toLowerCase();
        const matchesSearch = searchableText.includes(searchValue);
        const matchesCategory = !selectedCategory || String(product.category || "").trim().toLowerCase() === selectedCategory.trim().toLowerCase();
        const matchesStock = !selectedStock || (selectedStock === "available" ? Number(product.stock) > 0 : Number(product.stock) === 0);
        return matchesSearch && matchesCategory && matchesStock;
    });
    productsList.innerHTML = "";
    filteredProducts.forEach(product => {
        const row = document.createElement("tr");
        const image = escapeHTML(product.img || "");
        const name = escapeHTML(product.name || "Unnamed Product");
        const brand = escapeHTML(product.brand || "-");
        const category = escapeHTML(product.category || "-");
        const price = Number(product.price) || 0;
        const oldPrice = Number(product.old_price) || 0;
        const stock = Number(product.stock) || 0;
        const isAvailable = stock > 0;
        row.innerHTML = `
            <td>
                <div class="product-info">
                    <img src="${image}" alt="${name}" onerror="this.style.display='none'">
                    <div>
                        <div class="product-name">${name}</div>
                    </div>
                </div>
            </td>
            <td>${brand}</td>
            <td>${category}</td>
            <td>
                <span class="product-price">${price.toFixed(2)}</span>
                ${oldPrice > 0 ? `<span class="old-price">${oldPrice.toFixed(2)}</span>` : ""}
            </td>
            <td><span class="product-stock">${stock}</span></td>
            <td><span class="status ${isAvailable ? "available" : "out"}">${isAvailable ? "Available" : "Out of Stock"}</span></td>
            <td>
                <div class="action-buttons">
                    <button type="button" class="action-btn edit-btn" data-action="edit" data-id="${escapeHTML(product.id)}" aria-label="Edit ${name}" title="Edit"><i class="fa-solid fa-pen"></i></button>
                    <button type="button" class="action-btn delete-btn" data-action="delete" data-id="${escapeHTML(product.id)}" aria-label="Delete ${name}" title="Delete"><i class="fa-solid fa-trash"></i></button>
                </div>
            </td>
        `;
        productsList.appendChild(row);
    });
    document.getElementById("empty_products").hidden = filteredProducts.length !== 0;
    updateStatistics();
}
/* UPDATE STATISTICS */
function updateStatistics() {
    const total = products.length;
    const available = products.filter(product => Number(product.stock) > 0).length;
    const outOfStock = products.filter(product => Number(product.stock) === 0).length;
    document.getElementById("total_products").textContent = total;
    document.getElementById("available_products").textContent = available;
    document.getElementById("out_of_stock").textContent = outOfStock;
}
/* OPEN ADD DIALOG */
function openAddDialog() {
    productForm.reset();
    productId.value = "";
    dialogTitle.textContent = "Add Product";
    document.getElementById("save_product").textContent = "Save Product";
    formError.textContent = "";
    updateCategoryOptions();
    productDialog.showModal();
}
/* OPEN EDIT DIALOG */
function openEditDialog(id) {
    const product = products.find(item => String(item.id) === String(id));
    if (!product) {
        showNotice("Product not found.", "error");
        return;
    }
    productForm.reset();
    productId.value = product.id;
    productName.value = product.name || "";
    productImg.value = product.img || "";
    productImgHover.value = product.img_hover || "";
    productPrice.value = product.price ?? "";
    productOldPrice.value = product.old_price ?? "";
    updateCategoryOptions(product.category || "");
    productBrand.value = product.brand || "";
    productColor.value = product.color || "";
    productStock.value = product.stock ?? 0;
    productDescription.value = product.description || "";
    dialogTitle.textContent = "Edit Product";
    document.getElementById("save_product").textContent = "Update Product";
    formError.textContent = "";
    productDialog.showModal();
}
/* CLOSE DIALOG */
function closeDialog() {
    productDialog.close();
    productForm.reset();
    formError.textContent = "";
}
/* VALIDATE PRODUCT */
function validateProduct() {
    const name = productName.value.trim();
    const image = productImg.value.trim();
    const hoverImage = productImgHover.value.trim();
    const price = Number(productPrice.value);
    const oldPrice = productOldPrice.value.trim() === "" ? null : Number(productOldPrice.value);
    const category = productCategory.value.trim();
    const brand = productBrand.value.trim();
    const color = productColor.value.trim();
    const stock = Number(productStock.value);
    const description = productDescription.value.trim();
    if (!name || !image || !hoverImage || !category || !brand || !color || !description) {
        return "Please fill in all required fields.";
    }
    if (!Number.isFinite(price) || price <= 0) {
        return "Please enter a valid product price.";
    }
    if (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice < 0)) {
        return "Please enter a valid old price.";
    }
    if (!Number.isInteger(stock) || stock < 0) {
        return "Stock must be a whole number equal to zero or greater.";
    }
    return "";
}
/* GET FORM DATA */
function getFormData() {
    return {
        name: productName.value.trim(),
        img: productImg.value.trim(),
        img_hover: productImgHover.value.trim(),
        price: Number(productPrice.value),
        old_price: productOldPrice.value.trim() === "" ? null : Number(productOldPrice.value),
        category: productCategory.value.trim(),
        brand: productBrand.value.trim(),
        color: productColor.value.trim(),
        stock: Number(productStock.value),
        description: productDescription.value.trim()
    };
}
/* ADD OR UPDATE PRODUCT */
function saveProduct(event) {
    event.preventDefault();
    const error = validateProduct();
    if (error) {
        formError.textContent = error;
        return;
    }
    const formData = getFormData();
    const editingId = productId.value;
    const previousProducts = [...products];
    if (editingId) {
        const index = products.findIndex(product => String(product.id) === String(editingId));
        if (index === -1) {
            formError.textContent = "Product not found.";
            return;
        }
        products[index] = {
            ...products[index],
            ...formData,
            id: products[index].id
        };
    } else {
        const newId = products.length ? Math.max(...products.map(product => Number(product.id) || 0)) + 1 : 1;
        products.push({
            id: newId,
            ...formData
        });
    }
    if (!saveProducts()) {
        products = previousProducts;
        return;
    }
    closeDialog();
    updateCategoryOptions(formData.category);
    renderProducts();
    showNotice(editingId ? "Product updated successfully." : "Product added successfully.");
}
/* DELETE PRODUCT */
// function deleteProduct(id) {
//     const product = products.find(item => String(item.id) === String(id));
//     if (!product) {
//         showNotice("Product not found.", "error");
//         return;
//     }
//     const confirmed = confirm(`Are you sure you want to delete "${product.name}"?`);
//     if (!confirmed) return;
//     const previousProducts = products;
//     products = products.filter(item => String(item.id) !== String(id));
//     if (!saveProducts()) {
//         products = previousProducts;
//         return;
//     }
//     updateCategoryOptions();
//     renderProducts();
//     showNotice("Product deleted successfully.");
// }

/* DELETE PRODUCT */
function deleteProduct(id) {
    const product = products.find(item => String(item.id) === String(id));
    if (!product) {
        showNotice("Product not found.", "error");
        return;
    }
    const confirmed = confirm(`Are you sure you want to delete "${product.name}"?`);
    if (!confirmed) return;
    /* CHECK PENDING ORDERS */
    if (isProductInPendingOrder(id)) {
        showNotice("Cannot delete this product because it exists in a pending order.", "error");
        return;
    }
    const previousProducts = products;
    products = products.filter(item => String(item.id) !== String(id));
    if (!saveProducts()) {
        products = previousProducts;
        return;
    }
    /* CHECK PENDING ORDERS */
function isProductInPendingOrder(productId) {
    try {
        const orders = JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];
        return orders.some(order =>
            String(order.status).toLowerCase() === "pending" &&
            order.items?.some(item =>
                String(item.productId) === String(productId)
            )
        );
    } catch (error) {
        console.error("Error checking pending orders:", error);
        showNotice("Could not verify product orders. Deletion cancelled.", "error");
        return true;
    }
    }
    /* REMOVE FROM CARTS AND WISHLISTS */
    // -----------------------------------------------------
    // removeProductFromRelatedRecords(id, CARTS_KEY);
    // removeProductFromRelatedRecords(id, WISHLISTS_KEY);
    // -----------------------------------------------------
    updateCategoryOptions();
    renderProducts();
    showNotice("Product deleted successfully.");
}

/* SHOW NOTICE */
function showNotice(message, type = "success") {
    notice.textContent = message;
    notice.classList.add("show");
    notice.style.background = type === "error" ? "#d33b3b" : "#222";
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
        notice.classList.remove("show");
    }, 3000);
}
/* PRODUCT ACTIONS */
productsList.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const id = button.dataset.id;
    if (button.dataset.action === "edit") openEditDialog(id);
    if (button.dataset.action === "delete") deleteProduct(id);
});
/* OPEN ADD BUTTON */
document.getElementById("open_add").addEventListener("click", openAddDialog);
/* CLOSE BUTTONS */
document.getElementById("close_dialog").addEventListener("click", closeDialog);
document.getElementById("cancel_dialog").addEventListener("click", closeDialog);
/* FORM SUBMIT */
productForm.addEventListener("submit", saveProduct);
/* SEARCH AND FILTERS */
productFilter.addEventListener("input", renderProducts);
categoryFilter.addEventListener("change", renderProducts);
stockFilter.addEventListener("change", renderProducts);
/* HEADER SEARCH */
const adminSearchForm = document.getElementById("admin_search_form");
const adminSearch = document.getElementById("admin_search");
if (adminSearchForm && adminSearch) {
    adminSearchForm.addEventListener("submit", event => {
        event.preventDefault();
        productFilter.value = adminSearch.value;
        renderProducts();
    });
}
/* MOBILE MENU */
const menuButton = document.getElementById("menu_btn");
const adminMenu = document.getElementById("admin_menu");
if (menuButton && adminMenu) {
    menuButton.addEventListener("click", () => {
        const isExpanded = menuButton.getAttribute("aria-expanded") === "true";
        menuButton.setAttribute("aria-expanded", String(!isExpanded));
        adminMenu.classList.toggle("show", !isExpanded);
    });
}
/* SYNC CATEGORIES BETWEEN TABS */
window.addEventListener("storage", event => {
    if (event.key === CATEGORIES_KEY) {
        loadCategories();
        updateCategoryOptions();
        renderProducts();
    }
});
/* INITIALIZE PAGE */
loadProducts();

// ---------------------------------------------------------------------------------------------------------

/* FR-07: RELATED RECORDS STORAGE */
const ORDERS_KEY = "rennly_orders";
const CARTS_KEY = "rennly_carts";
const WISHLISTS_KEY = "rennly_wishlists";

/* CHECK PENDING ORDERS */
function isProductInPendingOrder(productId) {
    const orders = JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];
    return orders.some(order => {
        return String(order.status).toLowerCase() === "pending" &&
            order.items?.some(item => String(item.productId) === String(productId));
    });
}

/* REMOVE PRODUCT FROM CARTS AND WISHLISTS */
function removeProductFromRelatedRecords(productId, storageKey) {
    const savedData = localStorage.getItem(storageKey);
    if (!savedData) return;
    try {
        const data = JSON.parse(savedData);
        function removeProduct(value) {
            if (Array.isArray(value)) {
                return value.filter(item => {
                    if (item && typeof item === "object") {
                        return String(item.productId ?? item.id) !== String(productId);
                    }
                    return String(item) !== String(productId);
                }).map(item => {
                    if (item && typeof item === "object") {
                        Object.keys(item).forEach(key => {
                            if (Array.isArray(item[key]) || (item[key] && typeof item[key] === "object")) {
                                item[key] = removeProduct(item[key]);
                            }
                        });
                    }
                    return item;
                });
            }
            if (value && typeof value === "object") {
                Object.keys(value).forEach(key => {
                    if (Array.isArray(value[key]) || (value[key] && typeof value[key] === "object")) {
                        value[key] = removeProduct(value[key]);
                    }
                });
            }
            return value;
        }
        localStorage.setItem(storageKey, JSON.stringify(removeProduct(data)));
    } catch (error) {
        console.error("Could not update related records:", error);
    }
}
/* PROTECT PRODUCT DELETION */
function protectProductDeletion(productId) {
    if (isProductInPendingOrder(productId)) {
        showNotice("Cannot delete this product because it exists in a pending order.", "error");
        return false;
    }
    removeProductFromRelatedRecords(productId, CARTS_KEY);
    removeProductFromRelatedRecords(productId, WISHLISTS_KEY);
    return true;
}