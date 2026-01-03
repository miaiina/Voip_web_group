document.addEventListener("DOMContentLoaded", () => {
  if (isAuthenticated()) {
    window.location.href = "chat.html";
    return;
  }

  // Identifier la page actuelle
  const isLoginPage = document.getElementById("login-form") !== null;
  const isRegisterPage = document.getElementById("register-form") !== null;

  if (isLoginPage) {
    setupLoginForm();
  } else if (isRegisterPage) {
    setupRegisterForm();
  }
});

// Configuration du formulaire de connexion
function setupLoginForm() {
  const form = document.getElementById("login-form");
  const errorDiv = document.getElementById("error-message");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const identifier = document.getElementById("identifier").value.trim();
    const password = document.getElementById("password").value;

    if (!identifier || !password) {
      showError("Veuillez remplir tous les champs");
      return;
    }

    // Désactiver le bouton
    const submitBtn = form.querySelector('button[type="submit"]');
    const btnText = submitBtn.querySelector(".btn-text");
    const btnLoader = submitBtn.querySelector(".btn-loader");

    submitBtn.disabled = true;
    btnText.style.display = "none";
    btnLoader.style.display = "inline";

    try {
      await login(identifier, password);
      hideError();

      // Redirection vers le chat
      window.location.href = "chat.html";
    } catch (error) {
      showError(error.message || "Erreur de connexion");
      submitBtn.disabled = false;
      btnText.style.display = "inline";
      btnLoader.style.display = "none";
    }
  });

  function showError(message) {
    errorDiv.textContent = message;
    errorDiv.classList.add("active");
  }

  function hideError() {
    errorDiv.classList.remove("active");
  }
}

// Configuration du formulaire d'inscription
function setupRegisterForm() {
  const form = document.getElementById("register-form");
  const errorDiv = document.getElementById("error-message");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const username = document.getElementById("username").value.trim();
    const email = document.getElementById("email").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const password = document.getElementById("password").value;

    if (!username || !password) {
      showError("Nom d'utilisateur et mot de passe requis");
      return;
    }

    if (!email && !phone) {
      showError("Email ou téléphone requis");
      return;
    }

    if (password.length < 6) {
      showError("Le mot de passe doit contenir au moins 6 caractères");
      return;
    }

    // Désactiver le bouton
    const submitBtn = form.querySelector('button[type="submit"]');
    const btnText = submitBtn.querySelector(".btn-text");
    const btnLoader = submitBtn.querySelector(".btn-loader");

    submitBtn.disabled = true;
    btnText.style.display = "none";
    btnLoader.style.display = "inline";

    try {
      await register(username, email, phone, password);
      hideError();

      // Redirection vers le chat
      window.location.href = "chat.html";
    } catch (error) {
      showError(error.message || "Erreur d'inscription");
      submitBtn.disabled = false;
      btnText.style.display = "inline";
      btnLoader.style.display = "none";
    }
  });

  function showError(message) {
    errorDiv.textContent = message;
    errorDiv.classList.add("active");
  }

  function hideError() {
    errorDiv.classList.remove("active");
  }
}
