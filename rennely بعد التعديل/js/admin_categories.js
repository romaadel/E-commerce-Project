
 // STORAGE SETTINGS
const CATEGORIES_KEY = "rennly_categories";
const PRODUCTS_KEY = "rennly_products";
const PRODUCTS_URL = "data/products.json";
// DOM ELEMENTS
const categoriesList = document.getElementById("categories_list");
const categoryFilter = document.getElementById("category_filter");
const categoryDialog = document.getElementById("category_dialog");
const categoryForm = document.getElementById("category_form");
const categoryIdInput = document.getElementById("category_id");
const categoryNameInput = document.getElementById("category_name");
const dialogTitle = document.getElementById("dialog_title");
const formError = document.getElementById("form_error");
const totalCategories = document.getElementById("total_categories");
const totalProducts = document.getElementById("total_products");
const emptyCategories = document.getElementById("empty_categories");
const notice = document.getElementById("notice");
const openAddButton = document.getElementById("open_add");
const closeDialogButton = document.getElementById("close_dialog");
const cancelDialogButton = document.getElementById("cancel_dialog");
// DATA
let categories = [];
let products = [];
let noticeTimer;
// LOAD DATA
async function loadData() {
    try {
        const savedProducts = localStorage.getItem(PRODUCTS_KEY);
        if (savedProducts !== null) {
            products = JSON.parse(savedProducts);
        } else {
            const response = await fetch(PRODUCTS_URL);
            if (!response.ok)
                throw new Error("Products could not be loaded.");
            products = await response.json();
            saveProducts();
        }
        if (!Array.isArray(products)) products = [];
        const savedCategories = localStorage.getItem(CATEGORIES_KEY);
        if (savedCategories !== null) {
            categories = JSON.parse(savedCategories);
        } else {
            categories = [...new Set(products.map(product => product.category).filter(Boolean))].map((name, index) =>
                ({
                    id: `category-${index + 1}`,
                    name: String(name).trim()
                })
            );
            saveCategories();
        }
        if (!Array.isArray(categories)) categories = [];
        categories = categories.map((category, index) => {
            if (typeof category === "string") {
                return { id: `category-${index + 1}`, name: category.trim() };
            }
            return {
                id: category.id || `category-${index + 1}`,
                name: String(category.name || "").trim()
            };
        }).filter(category => category.name);
        saveCategories();
        renderCategories();
        updateStatistics();
    } catch (error) {
        console.error(error);
        showNotice("Unable to load categories and products.", "error");
    }
}
// SAVE DATA
function saveCategories() {
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
}
function saveProducts() {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
}
// TEXT SAFETY
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}
// CATEGORY HELPERS
function normalizeName(name) {
    return String(name).trim().toLowerCase();
}
function getProductCount(categoryName) {
    return products.filter(product => normalizeName(product.category || "") === normalizeName(categoryName)).length;
}
// GENERATE UNIQUE CATEGORY ID
function generateCategoryId() {
    let id;
    do {
        id = `category-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    } while (categories.some(category => String(category.id) === id));
    return id;
}
// UPDATE STATISTICS
function updateStatistics() {
    totalCategories.textContent = categories.length;
    totalProducts.textContent = products.length;
}
// RENDER CATEGORIES
function renderCategories() {
    const searchTerm = normalizeName(categoryFilter.value);
    const filteredCategories = categories.filter(category => normalizeName(category.name).includes(searchTerm));
    categoriesList.innerHTML = filteredCategories.map(category => `
        <tr>
            <td><span class="category-name">${escapeHTML(category.name)}</span></td>
            <td><span class="product-count">${getProductCount(category.name)}</span></td>
            <td>
                <div class="action-buttons">
                    <button type="button" class="action-btn edit-btn" data-action="edit" data-id="${escapeHTML(category.id)}" aria-label="Edit category">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button type="button" class="action-btn delete-btn" data-action="delete" data-id="${escapeHTML(category.id)}" aria-label="Delete category">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join("");
    emptyCategories.hidden = filteredCategories.length > 0;
}
// OPEN ADD DIALOG
function openAddDialog() {
    categoryForm.reset();
    categoryIdInput.value = "";
    dialogTitle.textContent = "Add Category";
    document.getElementById("save_category").textContent = "Save Category";
    clearFormError();
    categoryDialog.showModal();
    categoryNameInput.focus();
}
// OPEN EDIT DIALOG
function openEditDialog(id) {
    const category = categories.find(item => String(item.id) === String(id));
    if (!category) return;
    categoryForm.reset();
    categoryIdInput.value = category.id;
    categoryNameInput.value = category.name;
    dialogTitle.textContent = "Edit Category";
    document.getElementById("save_category").textContent = "Save Changes";
    clearFormError();
    categoryDialog.showModal();
    categoryNameInput.focus();
}
// CLOSE DIALOG
function closeDialog() {
    categoryDialog.close();
    categoryForm.reset();
    clearFormError();
}
// FORM ERROR
function clearFormError() {
    formError.textContent = "";
    formError.classList.remove("show");
}
function showFormError(message) {
    formError.textContent = message;
    formError.classList.add("show");
}
// VALIDATE CATEGORY NAME
function validateCategoryName(name) {
    if (!name) {
        return "Please enter a category name.";
    }
    if (name.length < 2) {
        return "Category name must be at least 2 characters.";
    }
    if (name.length > 30) {
        return "Category name cannot exceed 30 characters.";
    }
    return "";
}
// SAVE CATEGORY
function saveCategory(event) {
    event.preventDefault();
    const categoryName = categoryNameInput.value.trim();
    const categoryId = categoryIdInput.value;
    clearFormError();
    // CHECK CATEGORY NAME
    const validationError = validateCategoryName(categoryName);
    if (validationError) {
        showFormError(validationError);
        categoryNameInput.focus();
        return;
    }
    // CHECK DUPLICATE CATEGORY NAME
    const duplicate = categories.some(category =>
        normalizeName(category.name) === normalizeName(categoryName) &&
        String(category.id) !== String(categoryId)
    );
    if (duplicate) {
        showFormError("This category name already exists.");
        categoryNameInput.focus();
        return;
    }
    // EDIT EXISTING CATEGORY
    if (categoryId) {
        const category = categories.find(item => String(item.id) === String(categoryId));
        if (!category) {
            showFormError("Category not found.");
            return;
        }
        // CHECK CATEGORY ID UNIQUENESS
        const duplicateId = categories.filter(item => String(item.id) === String(categoryId)).length > 1;
        if (duplicateId) {
            showFormError("Category ID must be unique.");
            return;
        }
        const oldName = category.name;
        category.name = categoryName;
        // UPDATE RELATED PRODUCTS
        products.forEach(product => {
            if (normalizeName(product.category || "") === normalizeName(oldName)) {
                product.category = categoryName;
            }
        });
        saveProducts();
        saveCategories();
        closeDialog();
        renderCategories();
        updateStatistics();
        showNotice("Category updated successfully.", "success");
        return;
    }
    // ADD NEW CATEGORY
    const newCategory = {
        id: generateCategoryId(),
        name: categoryName
    };
    categories.push(newCategory);
    saveCategories();
    closeDialog();
    renderCategories();
    updateStatistics();
    showNotice("Category added successfully.", "success");
}
// DELETE CATEGORY
function deleteCategory(id) {
    const category = categories.find(item => String(item.id) === String(id));
    if (!category) return;
    const productCount = getProductCount(category.name);
    if (productCount > 0) {
        showNotice(`Cannot delete this category because ${productCount} product(s) use it.`, "error");
        return;
    }
    const confirmed = confirm(`Are you sure you want to delete "${category.name}"?`);
    if (!confirmed) return;
    categories = categories.filter(item => String(item.id) !== String(id));
    saveCategories();
    renderCategories();
    updateStatistics();
    showNotice("Category deleted successfully.", "success");
}
// SHOW NOTICE
function showNotice(message, type = "success") {
    clearTimeout(noticeTimer);
    notice.textContent = message;
    notice.className = `notice show ${type}`;
    noticeTimer = setTimeout(() => {
        notice.className = "notice";
    }, 3000);
}
// CATEGORY TABLE ACTIONS
categoriesList.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const id = button.dataset.id;
    if (button.dataset.action === "edit") {
        openEditDialog(id);
    } else if (button.dataset.action === "delete") {
        deleteCategory(id);
    }
});
// EVENT LISTENERS
openAddButton.addEventListener("click", openAddDialog);
closeDialogButton.addEventListener("click", closeDialog);
cancelDialogButton.addEventListener("click", closeDialog);
categoryForm.addEventListener("submit", saveCategory);
categoryFilter.addEventListener("input", renderCategories);
categoryDialog.addEventListener("click", event => {
    if (event.target === categoryDialog) closeDialog();
});
// INITIALIZE
loadData();
