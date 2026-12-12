(() => {
  const $ = id => document.getElementById(id);

  const loggedOut = $("account-logged-out");
  const loggedIn = $("account-logged-in");
  const emailInput = $("account-email");
  const passwordInput = $("account-password");
  const message = $("account-message");
  const userEmail = $("account-user-email");

  const dropdown = $("account-dropdown");
  const dropdownMenu = $("account-dropdown-menu");
  const dropdownTrigger = $("account-dropdown-trigger");

  function showMessage(text, error = false) {
    message.textContent = text;
    message.style.color = error ? "#ff8585" : "";
  }

  function showUser(user) {
    const active = !!user;

    loggedOut.hidden = active;
    loggedIn.hidden = !active;

    $("account-dropdown-label").textContent = active ? "SZOPERO ID" : "Zaloguj się";
    $("account-trigger-subtitle").textContent = active ? "Twoje konto" : "Dołącz do SZOPERO";
    $("account-dropdown-email").textContent = active ? user.email : "Niezalogowano";
    $("dropdown-name").textContent = active ? "Użytkownik SZOPERO" : "Gość";

    $("account-dropdown-logout").hidden = !active;
    $("account-dropdown-login").hidden = active;

    const initial = active ? (user.email || "S").charAt(0).toUpperCase() : "S";
    $("account-avatar").textContent = initial;
    $("dropdown-avatar").textContent = initial;

    if (userEmail) userEmail.textContent = active ? (user.email || "") : "";
    dropdownMenu.hidden = true;
  }

  async function refresh() {
    try {
      const result = await window.szopero.auth.getSession();
      showUser(result.loggedIn ? result.user : null);
    } catch {
      showMessage("Nie udało się sprawdzić sesji.", true);
    }
  }

  dropdownTrigger.addEventListener("click", () => {
    dropdownMenu.hidden = !dropdownMenu.hidden;
  });

  document.addEventListener("click", event => {
    if (!dropdown.contains(event.target)) dropdownMenu.hidden = true;
  });

  function navigate(page) {
    dropdownMenu.hidden = true;
    const button = document.querySelector(`[data-page="${page}"]`);
    if (button) button.click();
  }

  $("account-dropdown-profile").addEventListener("click", () => navigate("account"));
  $("account-dropdown-library").addEventListener("click", () => navigate("games"));
  $("account-dropdown-settings").addEventListener("click", () => navigate("account"));
  $("account-dropdown-login").addEventListener("click", () => navigate("account"));

  async function login() {
    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
      showMessage("Wpisz e-mail i hasło.", true);
      return;
    }

    const button = $("account-login");
    button.disabled = true;
    showMessage("Logowanie...");

    try {
      const result = await window.szopero.auth.login(email, password);

      if (!result.success) {
        showMessage(result.error || "Logowanie nie powiodło się.", true);
        return;
      }

      passwordInput.value = "";
      showUser(result.user);
      showMessage("Zalogowano pomyślnie!");
    } catch (error) {
      showMessage(error.message || "Logowanie nie powiodło się.", true);
    } finally {
      button.disabled = false;
    }
  }

  async function logout() {
    const confirmed = window.confirm(
      "Czy na pewno chcesz się wylogować z SZOPERO?"
    );

    if (!confirmed) return;

    dropdownMenu.hidden = true;
    showMessage("Wylogowywanie...");

    try {
      const result = await window.szopero.auth.logout();

      if (!result.success) {
        showMessage(result.error || "Nie udało się wylogować.", true);
        return;
      }

      showUser(null);
      showMessage("Wylogowano z SZOPERO.");
    } catch (error) {
      showMessage(error.message || "Nie udało się wylogować.", true);
    }
  }

  $("account-login").addEventListener("click", login);
  passwordInput.addEventListener("keydown", event => {
    if (event.key === "Enter") login();
  });

  $("account-dropdown-logout").addEventListener("click", logout);
  $("account-logout").addEventListener("click", logout);

  refresh();
})();
