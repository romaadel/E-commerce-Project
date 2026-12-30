/* STORAGE SETTINGS */
const PRODUCTS_KEY = "rennly_products";
const CATEGORIES_KEY = "rennly_categories";
const PRODUCTS_URL = "data/products.json";
/* DATA */
let products = [];
let categories = [];
let noticeTimer;
/* DOM ELEMENTS */
const totalProducts = document.getElementById("total_products");
const availableProducts = document.getElementById("available_products");
const outOfStock = document.getElementById("out_of_stock");
const totalCategories = document.getElementById("total_categories");
const totalOrders = document.getElementById("total_orders");
const pendingOrders = document.getElementById("pending_orders");
const stockList = document.getElementById("stock_list");
const recentOrders = document.getElementById("recent_orders");
const emptyStock = document.getElementById("empty_stock");
const emptyOrders = document.getElementById("empty_orders");
const notice = document.getElementById("notice");
const adminSearchForm = document.getElementById("admin_search_form");
const adminSearch = document.getElementById("admin_search");
const menuButton = document.getElementById("menu_btn");
const adminMenu = document.getElementById("admin_menu");
const logoutButton = document.getElementById("logout");
/* LOAD DATA */
async function loadData() {
    try {
        const savedProducts = localStorage.getItem(PRODUCTS_KEY);
        if (savedProducts !== null) {
            products = JSON.parse(savedProducts);
        } else {
            const response = await fetch(PRODUCTS_URL);
            if (!response.ok) throw new Error("Products could not be loaded.");
            products = await response.json();
            if (!Array.isArray(products)) products = [];
            saveProducts();
        }
        if (!Array.isArray(products)) products = [];
        loadCategories();
        updateStatistics();
        renderStock();
        renderRecentOrders();
    } catch (error) {
        console.error(error);
        products = [];
        categories = [];
        updateStatistics();
        renderStock();
        renderRecentOrders();
        showNotice("Unable to load dashboard data.", "error");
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
        categories = [...new Set(products.map(product => String(product.category || "").trim()).filter(Boolean))]
            .map((name, index) => ({
                id: `category-${index + 1}`,
                name
            }));
        saveCategories();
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
}
/* SAVE PRODUCTS */
function saveProducts() {
    try {
        localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
        return true;
    } catch (error) {
        console.error(error);
        return false;
    }
}
/* SAVE CATEGORIES */
function saveCategories() {
    try {
        localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
        return true;
    } catch (error) {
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
/* UPDATE STATISTICS */
function updateStatistics() {
    const total = products.length;
    const available = products.filter(product => Number(product.stock) > 0).length;
    const unavailable = products.filter(product => Number(product.stock) === 0).length;
    totalProducts.textContent = total;
    availableProducts.textContent = available;
    outOfStock.textContent = unavailable;
    totalCategories.textContent = categories.length;
    totalOrders.textContent = 0;
    pendingOrders.textContent = 0;
}
/* RENDER STOCK */
function renderStock(searchValue = "") {
    const searchTerm = searchValue.trim().toLowerCase();
    const filteredProducts = products.filter(product => {
        const searchableText = `${product.name || ""} ${product.brand || ""} ${product.category || ""}`.toLowerCase();
        return searchableText.includes(searchTerm);
    });
    stockList.innerHTML = "";
    filteredProducts.forEach(product => {
        const stock = Number(product.stock) || 0;
        const isAvailable = stock > 0;
        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${escapeHTML(product.name || "Unnamed Product")}</td>
            <td>${escapeHTML(product.category || "-")}</td>
            <td>${stock}</td>
            <td>
                <span class="status ${isAvailable ? "available" : "out-of-stock"}">
                    ${isAvailable ? "Available" : "Out of Stock"}
                </span>
            </td>
        `;
        stockList.appendChild(row);
    });
    emptyStock.hidden = filteredProducts.length > 0;
}
/* RENDER RECENT ORDERS */
function renderRecentOrders() {
    recentOrders.innerHTML = "";
    emptyOrders.hidden = false;
}
/* SHOW NOTICE */
function showNotice(message, type = "success") {
    clearTimeout(noticeTimer);
    notice.textContent = message;
    notice.className = `notice show ${type}`;
    noticeTimer = setTimeout(() => {
        notice.className = "notice";
    }, 3000);
}
/* HEADER SEARCH */
if (adminSearchForm && adminSearch) {
    adminSearchForm.addEventListener("submit", event => {
        event.preventDefault();
        renderStock(adminSearch.value);
        document.querySelector(".dashboard-section").scrollIntoView({
            behavior: "smooth"
        });
    });
}
/* MOBILE MENU */
if (menuButton && adminMenu) {
    menuButton.addEventListener("click", () => {
        const isExpanded = menuButton.getAttribute("aria-expanded") === "true";
        menuButton.setAttribute("aria-expanded", String(!isExpanded));
        adminMenu.classList.toggle("show", !isExpanded);
    });
}
/* LOGOUT */
if (logoutButton) {
    logoutButton.addEventListener("click", () => {
        const confirmed = confirm("Are you sure you want to logout?");
        if (!confirmed) return;
        sessionStorage.clear();
        window.location.href = "login.html";
    });
}
/* SYNC DATA BETWEEN TABS */
window.addEventListener("storage", event => {
    if (event.key === PRODUCTS_KEY || event.key === CATEGORIES_KEY) {
        loadData();
    }
});
/* INITIALIZE DASHBOARD */
loadData();