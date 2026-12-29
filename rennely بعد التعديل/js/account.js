const form = document.getElementById("account_form");
const isSignup = Boolean(document.getElementById("confirm_password"));
const password = document.getElementById("password");
const reveal = document.getElementById("reveal");
const errorBox = document.getElementById("account_error");
const submitButton = document.getElementById("account_submit");
reveal.onclick = function () {
  const show = password.type === "password";
  password.type = show ? "text" : "password";
  reveal.setAttribute("aria-label", show ? "Hide password" : "Show password");
  reveal.firstElementChild.className = show ? "fa-solid fa-eye-slash" : "fa-solid fa-eye";
};
document.querySelectorAll("[data-provider]").forEach(button => {
  button.onclick = function () {
    showInfo(button.dataset.provider + " sign-in", "This is a design preview. Use the email form to try a local demo account.");
  };
});
const forgot = document.getElementById("forgot");
if (forgot) forgot.onclick = function () {
  showInfo("Demo password", "There is no email service in this demo. Try another demo email if you need a new account.");
};
async function makeVerifier(value, salt) {
  const bytes = new TextEncoder().encode(value);
  const key = await crypto.subtle.importKey("raw", bytes, "PBKDF2", false, ["deriveBits"]);
  const options = { name: "PBKDF2", salt: new Uint8Array(salt), iterations: 600000, hash: "SHA-256" };
  const result = await crypto.subtle.deriveBits(options, key, 256);
  return btoa(String.fromCharCode(...new Uint8Array(result)));
}
form.oninput = () => errorBox.textContent = "";
form.onsubmit = async function (event) {
  event.preventDefault();
  if (submitButton.disabled) return;
  const email = document.getElementById("email").value.trim().toLowerCase();
  const value = password.value;
  errorBox.textContent = "";
  submitButton.disabled = true;
  try {
    if (isSignup) {
      const name = document.getElementById("name").value.trim();
      if (name.length < 2) {
        errorBox.textContent = "Enter a name with at least two characters.";
        return;
      }
      if (value !== document.getElementById("confirm_password").value) {
        errorBox.textContent = "The passwords do not match.";
        return;
      }
      if (localStorage.getItem(profileKey(email))) {
        errorBox.textContent = "This email is already registered. Log in or try another sample email.";
        return;
      }
      const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)));
      const verifier = await makeVerifier(value, salt);
      const id = crypto.randomUUID();
      localStorage.setItem(profileKey(email), JSON.stringify({ id, name, email, salt, verifier }));
      sessionStorage.removeItem(loginKey);
      form.reset();
      location.replace("login.html?created=1");
    } else {
      const profile = JSON.parse(localStorage.getItem(profileKey(email)));
      if (!profile) {
        errorBox.textContent = "Create a demo account in this browser first.";
        return;
      }
      const verifier = await makeVerifier(value, profile.salt);
      if (email !== profile.email || verifier !== profile.verifier) {
        errorBox.textContent = "Email or password does not match the demo account.";
        return;
      }
      sessionStorage.setItem(loginKey, email);
      form.reset();
      location.replace("index.html");
    }
  } catch {
    errorBox.textContent = "Demo login needs browser storage and Web Crypto. Try Live Server on localhost.";
  } finally {
    submitButton.disabled = false;
  }
};
if (new URLSearchParams(location.search).get("created") === "1") {
  document.querySelector(".demo_hint").textContent = "Demo account created. Log in with the details you just entered.";
}
loadProducts();
