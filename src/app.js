// Nawigacja SZOPERO
const navButtons = document.querySelectorAll(".nav");
const pages = document.querySelectorAll(".page");
const pageTitle = document.getElementById("page-title");

const titles = {
  home: "Strona główna",
  games: "Biblioteka",
  updates: "Aktualizacje",

  about: "O projekcie",
  account: "Konto SZOPERO"
};

navButtons.forEach(button => {
  button.addEventListener("click", () => {
    const page = button.dataset.page;
    const selectedPage = document.getElementById(page);

    if (!selectedPage) return;

    navButtons.forEach(item => item.classList.remove("active"));
    pages.forEach(item => item.classList.remove("active-page"));

    button.classList.add("active");
    selectedPage.classList.add("active-page");

    if (pageTitle) pageTitle.textContent = titles[page] || "";

    const main = document.querySelector(".main");
    if (main) main.scrollTo({ top: 0, behavior: "smooth" });
  });
});
document.addEventListener("click", event => {
  const button = event.target.closest("[data-launch]");
  if (button) window.szopero.openGame(button.dataset.launch);
});

async function loadGames() {
  const container = document.getElementById("games-list");
  if (!container) return;

  try {
    const response = await fetch("games/games.json");
    if (!response.ok) throw new Error("Nie udało się pobrać biblioteki.");

    const games = await response.json();

    function renderGames(search = "", category = "Wszystkie") {
      const filtered = games.filter(game => {
        const matchesSearch =
          game.name.toLowerCase().includes(search.toLowerCase()) ||
          game.description.toLowerCase().includes(search.toLowerCase());

        const matchesCategory =
          category === "Wszystkie" || game.category === category;

        return matchesSearch && matchesCategory;
      });

      container.innerHTML = "";

      const recommendedIds = ["hexgl", "geometry-dash", "clicker", "szopik-breaker"];

      const sortAlphabetically = list =>
        [...list].sort((a, b) => a.name.localeCompare(b.name, "pl"));

      function createHeading(title, className) {
        const heading = document.createElement("h2");
        heading.className = `game-section-title ${className}`;
        heading.style.gridColumn = "1 / -1";
        heading.textContent = title;
        container.append(heading);
      }

      function createCards(list, recommended = false) {
        sortAlphabetically(list).forEach(game => {
          const card = document.createElement("article");
          card.className = "game-card";

          if (recommended) {
            card.classList.add("author-recommends");
          }

          const art = document.createElement("div");
          art.className = `game-art ${game.color || ""}`;

          if (game.image) {
            const cover = document.createElement("img");
            cover.src = game.image;
            cover.alt = game.name;
            cover.className = "game-cover";
            cover.onerror = () => {
              art.textContent = game.icon || "🎮";
            };
            art.appendChild(cover);
          } else {
            art.textContent = game.icon || "🎮";
          }

          const info = document.createElement("div");
          info.className = "game-info";

          const tag = document.createElement("span");
          tag.className = "tag";
          tag.textContent = game.category;

          const name = document.createElement("h3");
          name.textContent = game.name;

          const description = document.createElement("p");
          description.textContent = game.description;

          info.append(tag, name, description);

          if (game.path) {
            const play = document.createElement("button");
            play.className = "small-primary";
            play.textContent = "Uruchom";
            play.dataset.launch = game.id;
            info.append(play);
          } else {
            const soon = document.createElement("span");
            soon.className = "game-soon";
            soon.textContent = "Wkrótce";
            info.append(soon);
          }

          card.append(art, info);
          container.append(card);
        });
      }

      if (!filtered.length) {
        container.innerHTML = '<p class="empty-games">Nie znaleziono gier.</p>';
        return;
      }

      if (category !== "Wszystkie") {
        createCards(filtered);
        return;
      }

      const recommended = filtered.filter(game =>
        recommendedIds.includes(game.id)
      );

      const applications = filtered.filter(game =>
        ["aplikacje", "aplikacja"].includes(game.category.toLowerCase())
      );

      const tools = filtered.filter(game =>
        ["narzędzia", "narzedzia", "narzędzie", "narzedzie"]
          .includes(game.category.toLowerCase())
      );

      const otherGames = filtered.filter(game =>
        !recommendedIds.includes(game.id) &&
        !applications.includes(game) &&
        !tools.includes(game)
      );

      if (recommended.length) {
        createHeading("★ AUTOR APLIKACJI POLECA", "recommended-title");
        createCards(recommended, true);
      }

      if (otherGames.length) {
        createHeading("POZOSTAŁE GRY", "other-title");
        createCards(otherGames);
      }

      if (applications.length) {
        createHeading("APLIKACJE", "applications-title");
        createCards(applications);
      }

      if (tools.length) {
        createHeading("NARZĘDZIA", "tools-title");
        createCards(tools);
      }
    }

    const searchInput = document.getElementById("game-search");
    const categorySelect = document.getElementById("game-category");

    const categories = ["Wszystkie", ...new Set(games.map(game => game.category))];
    categorySelect.innerHTML = "";

    categories.forEach(category => {
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category;
      categorySelect.append(option);
    });

    searchInput.addEventListener("input", () => {
      renderGames(searchInput.value, categorySelect.value);
    });

    categorySelect.addEventListener("change", () => {
      renderGames(searchInput.value, categorySelect.value);
    });

    renderGames();
  } catch (error) {
    container.textContent = "Nie udało się wczytać biblioteki gier: " + error.message;
  }
}

loadGames();

// SZOPERO RANDOM GAME
(async () => {
  const randomButton = document.getElementById("random-game-button");
  const launchButton = document.getElementById("random-game-launch");
  const nameElement = document.getElementById("random-game-name");
  const descriptionElement = document.getElementById("random-game-description");

  if (!randomButton || !launchButton || !nameElement || !descriptionElement) return;

  let availableGames = [];
  let previousGameId = null;

  try {
    const response = await fetch("games/games.json");
    if (!response.ok) throw new Error("Nie udało się pobrać biblioteki.");

    const games = await response.json();
    availableGames = games.filter(game => game.path);

    if (!availableGames.length) throw new Error("Brak dostępnych gier.");

  } catch (error) {
    randomButton.disabled = true;
    descriptionElement.textContent = "Nie udało się wczytać gier.";
    console.error("Losowanie gry:", error);
    return;
  }

  randomButton.addEventListener("click", () => {
    let choices = availableGames.filter(game => game.id !== previousGameId);

    if (!choices.length) choices = availableGames;

    const game = choices[Math.floor(Math.random() * choices.length)];
    previousGameId = game.id;

    nameElement.textContent = game.icon ? `${game.icon} ${game.name}` : game.name;
    descriptionElement.textContent = game.description;
    launchButton.dataset.launch = game.id;
    launchButton.hidden = false;

    randomButton.textContent = "Losuj ponownie";
  });
})();

(async () => {
  try {
    const version = await window.szopero.getVersion();
    document.getElementById("version").textContent = `Wersja ${version}`;
    document.getElementById("updates-version").textContent = version;
  } catch (error) {
    console.error("Nie udało się pobrać wersji:", error);
  }
})();

const updateResult = document.getElementById("update-result");
const checkButton = document.getElementById("check-updates");

function showUpdateStatus(data) {
  if (!data || !data.status) return;

  if (data.status === "checking") {
    updateResult.textContent = "Sprawdzanie aktualizacji...";
  } else if (data.status === "available") {
    updateResult.textContent = `Dostępna wersja ${data.version}. Pobieranie...`;
  } else if (data.status === "downloading") {
    updateResult.textContent = `Pobieranie aktualizacji: ${Math.round(data.percent || 0)}%`;
  } else if (data.status === "downloaded") {
    updateResult.textContent = `Wersja ${data.version} jest gotowa do instalacji.`;
    let installButton = document.getElementById("install-update");
    if (!installButton) {
      installButton = document.createElement("button");
      installButton.id = "install-update";
      installButton.className = "primary";
      installButton.textContent = "Zainstaluj aktualizację";
      checkButton.insertAdjacentElement("afterend", installButton);
    }
    installButton.onclick = () => window.szopero.installUpdate();
  } else if (data.status === "not-available") {
    updateResult.textContent = "Masz najnowszą wersję SZOPERO.";
  } else if (data.status === "error") {
    updateResult.textContent = "Błąd aktualizacji: " + (data.message || "Nieznany błąd");
  }
}

window.szopero.onUpdateStatus(showUpdateStatus);

checkButton.addEventListener("click", async () => {
  checkButton.disabled = true;
  updateResult.textContent = "Sprawdzanie aktualizacji...";
  try {
    const result = await window.szopero.checkUpdates();
    if (!result.started) {
      updateResult.textContent = result.error || "Nie udało się sprawdzić aktualizacji.";
    }
  } catch (error) {
    updateResult.textContent = "Błąd: " + error.message;
  } finally {
    checkButton.disabled = false;
  }
});





function renderReleaseMarkdown(container, markdown) {
  container.replaceChildren();

  const lines = markdown.replace(/\r/g, "").split("\n");
  let list = null;

  function closeList() {
    list = null;
  }

  function formatInline(text) {
    const fragment = document.createDocumentFragment();
    const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^ )]+\))/g;
    let last = 0;

    for (const match of text.matchAll(pattern)) {
      fragment.append(document.createTextNode(text.slice(last, match.index)));

      const token = match[0];
      let element;

      if (token.startsWith("**")) {
        element = document.createElement("strong");
        element.textContent = token.slice(2, -2);
      } else if (token.startsWith("`")) {
        element = document.createElement("code");
        element.textContent = token.slice(1, -1);
      } else {
        const parts = token.match(/^\[([^\]]+)\]\((https?:\/\/[^ )]+)\)$/);
        element = document.createElement("a");
        element.textContent = parts[1];
        element.href = parts[2];
        element.target = "_blank";
        element.rel = "noopener noreferrer";
      }

      fragment.append(element);
      last = match.index + token.length;
    }

    fragment.append(document.createTextNode(text.slice(last)));
    return fragment;
  }

  let skippedMainHeading = false;
  for (const line of lines) {
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    const bullet = line.match(/^\s*[-*]\s+(.+)$/);
    const numbered = line.match(/^\s*\d+\.\s+(.+)$/);

    if (heading) {
      closeList();
      const element = document.createElement(
        heading[1].length === 1 ? "h2" : "h3"
      );
      element.append(formatInline(heading[2]));
      container.append(element);
    } else if (bullet || numbered) {
      const type = bullet ? "ul" : "ol";

      if (!list || list.tagName.toLowerCase() !== type) {
        closeList();
        list = document.createElement(type);
        container.append(list);
      }

      const item = document.createElement("li");
      item.append(formatInline((bullet || numbered)[1]));
      list.append(item);
    } else if (line.trim()) {
      closeList();
      const paragraph = document.createElement("p");
      paragraph.append(formatInline(line));
      container.append(paragraph);
    } else {
      closeList();
    }
  }
}

function renderReleaseMarkdown(container, markdown) {
  container.replaceChildren();

  const lines = markdown.replace(/\r/g, "").split("\n");
  let list = null;

  function closeList() {
    list = null;
  }

  function formatInline(text) {
    const fragment = document.createDocumentFragment();
    const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^ )]+\))/g;
    let last = 0;

    for (const match of text.matchAll(pattern)) {
      fragment.append(document.createTextNode(text.slice(last, match.index)));

      const token = match[0];
      let element;

      if (token.startsWith("**")) {
        element = document.createElement("strong");
        element.textContent = token.slice(2, -2);
      } else if (token.startsWith("`")) {
        element = document.createElement("code");
        element.textContent = token.slice(1, -1);
      } else {
        const parts = token.match(/^\[([^\]]+)\]\((https?:\/\/[^ )]+)\)$/);
        element = document.createElement("a");
        element.textContent = parts[1];
        element.href = parts[2];
        element.target = "_blank";
        element.rel = "noopener noreferrer";
      }

      fragment.append(element);
      last = match.index + token.length;
    }

    fragment.append(document.createTextNode(text.slice(last)));
    return fragment;
  }

  let skippedMainHeading = false;
  for (const line of lines) {
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    const bullet = line.match(/^\s*[-*]\s+(.+)$/);
    const numbered = line.match(/^\s*\d+\.\s+(.+)$/);

    if (heading) {
      closeList();
      const element = document.createElement(
        heading[1].length === 1 ? "h2" : "h3"
      );
      element.append(formatInline(heading[2]));
      container.append(element);
    } else if (bullet || numbered) {
      const type = bullet ? "ul" : "ol";

      if (!list || list.tagName.toLowerCase() !== type) {
        closeList();
        list = document.createElement(type);
        container.append(list);
      }

      const item = document.createElement("li");
      item.append(formatInline((bullet || numbered)[1]));
      list.append(item);
    } else if (line.trim()) {
      closeList();
      const paragraph = document.createElement("p");
      paragraph.append(formatInline(line));
      container.append(paragraph);
    } else {
      closeList();
    }
  }
}

async function loadReleaseNotes() {
  const container = document.getElementById("release-notes");
  if (!container) return;

  container.textContent = "Pobieranie informacji z GitHuba...";

  try {
    const release = await window.szopero.getLatestRelease();


    const version = document.createElement("p");
    version.className = "muted";
    version.textContent = `Wersja ${release.version}`;

    const notes = document.createElement("div");
    notes.className = "release-notes-content";
    renderReleaseMarkdown(notes, release.notes || "Brak opisu tego wydania.");

    const link = document.createElement("a");
    link.href = release.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Zobacz wydanie na GitHubie";

    container.replaceChildren(version, notes, link);
  } catch (error) {
    container.textContent = "Nie udało się pobrać informacji z GitHuba: " + error.message;
    console.error("Błąd pobierania informacji o wydaniu:", error);
  }
}

loadReleaseNotes();










// Zakładki Biblioteki
document.querySelectorAll(".library-tab").forEach(button => {
  button.addEventListener("click", () => {
    const tab = button.dataset.libraryTab;

    document.querySelectorAll(".library-tab").forEach(item => {
      item.classList.remove("active");
    });

    document.querySelectorAll(".library-panel").forEach(panel => {
      panel.classList.remove("active");
    });

    button.classList.add("active");

    const selectedPanel = document.querySelector(
      `[data-library-panel="${tab}"]`
    );

    if (selectedPanel) selectedPanel.classList.add("active");
  });
});

// Zakładki Biblioteki
document.querySelectorAll(".library-tab").forEach(button => {
  button.addEventListener("click", () => {
    const tab = button.dataset.libraryTab;

    document.querySelectorAll(".library-tab").forEach(item => {
      item.classList.remove("active");
    });

    document.querySelectorAll(".library-panel").forEach(panel => {
      panel.classList.remove("active");
    });

    button.classList.add("active");

    const selectedPanel = document.querySelector(
      `[data-library-panel="${tab}"]`
    );

    if (selectedPanel) selectedPanel.classList.add("active");
  });
});

// Automatyczna nazwa aplikacji z numerem wersji
(async () => {
  try {
    const version = await window.szopero.getVersion();
    const appName = `SZOPERO-${version}`;

    document.title = appName;

    const sidebarName = document.getElementById("app-name");
    const aboutName = document.getElementById("about-app-name");

    if (sidebarName) sidebarName.textContent = appName;
    if (aboutName) aboutName.textContent = appName;
  } catch (error) {
    console.error("Nie udało się ustawić nazwy aplikacji:", error);
  }
})();


