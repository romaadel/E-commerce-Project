let all_products_json = [];

const cart = document.getElementById("cart");
const itemsInCart = document.querySelector(".items_in_cart");
const menu = document.getElementById("menu");
const menuButton = document.getElementById("menu_btn");
const info = document.getElementById("info");
const notice = document.getElementById("notice");
let noticeTimer;

function money(price) {
  return "$" + Number(price).toFixed(2);
}

function notify(message) {
  notice.textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => notice.textContent = "", 2200);
}

function open_cart() {
  close_menu();
  cart.showModal();
}

function close_cart() {
  cart.close();
}

function close_menu() {
  menu.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
}

menuButton.onclick = function () {
  const open = menu.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", open);
};

document.addEventListener("click", event => {
  if (!menuButton.contains(event.target)) close_menu();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") close_menu();
});

function showInfo(title, text) {
  document.getElementById("info_title").textContent = title;
  document.getElementById("message").textContent = text;
  info.showModal();
}

function goToCheckout() {
  if (cartIssue(product_cart) || checkoutBusy) return;
  close_cart();
  if (document.getElementById("checkout_body")) {
    document.getElementById("review_title").focus();
    window.scrollTo(0, 0);
  } else {
    location.href = "checkout.html";
  }
}

function displayAccount() {
  const user = currentUser();
  document.getElementById("login_link").hidden = Boolean(user);
  document.getElementById("signup_link").hidden = Boolean(user);
  document.getElementById("logout").hidden = !user;
  const name = document.getElementById("account_name");
  name.hidden = !user;
  name.textContent = user ? user.name.split(" ")[0] : "";
}

document.getElementById("logout").onclick = function () {
  if (checkoutBusy) return;
  sessionStorage.removeItem(loginKey);
  displayAccount();
  restoreShop();
  notify("Logged out");
};
window.addEventListener("pageshow", displayAccount);
displayAccount();

const subscribe = document.getElementById("subscribe");
if (subscribe) subscribe.onsubmit = function (event) {
  event.preventDefault();
  showInfo("Newsletter preview", "The email format is valid. This demo does not send or store your address.");
  this.reset();
};
