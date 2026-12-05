
let recipes = [];
let favorites = JSON.parse(
    localStorage.getItem("aleaFavorites") || "[]"
);

let activeRecipe = null;
let currentPortions = 2;

const categories = [
    "Frühstück", "Mittagessen", "Abendessen",
    "Snacks", "Desserts", "Salate", "Suppen"
];

const tags = [
    "Vegan", "Proteinreich",
    "Meal Prep", "One Pot", "Wenige Zutaten",
    "Airfryer", "Ofengerichte", "Saisonal"
];

function escapeHTML(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function safeURL(value) {
    try {
        const url = new URL(value, document.baseURI);
        return ["https:", "http:"].includes(url.protocol)
            ? url.href : "";
    } catch {
        return "";
    }
}

function money(value) {
    return Number(value).toLocaleString("de-DE", {
        style: "currency",
        currency: "EUR"
    });
}

function formatAmount(value) {
    return Number(value).toLocaleString("de-DE", {
        maximumFractionDigits: 2
    });
}

const style = document.createElement("style");

style.textContent = `
.recipe-search {
    width: 100%;
    padding: 15px;
    border: 1px solid var(--sand);
    border-radius: 14px;
    background: var(--white);
    color: var(--green);
    font: inherit;
    box-sizing: border-box;
}

.filter-panel {
    background: var(--white);
    border-radius: 16px;
    padding: 16px;
    margin: 15px 0;
}

.filter-panel summary {
    cursor: pointer;
    font-weight: 600;
}

.filter-group {
    margin-top: 20px;
}

.filter-group h4 {
    margin: 0 0 10px;
}

.filter-options {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.filter-chip {
    background: var(--cream);
    border: 1px solid var(--sand);
    border-radius: 30px;
    padding: 8px 13px;
    font-size: 13px;
    color: var(--green);
}

.filter-chip.selected {
    background: var(--green);
    border-color: var(--green);
    color: white;
}

.recipe-grid {
    display: grid;
    grid-template-columns: repeat(
        auto-fit, minmax(min(100%, 220px), 1fr)
    );
    gap: 16px;
    margin-top: 20px;
}

.recipe-card {
    position: relative;
    background: var(--white);
    border-radius: 20px;
    overflow: hidden;
    box-shadow: 0 4px 20px #354C3908;
}

.recipe-cover {
    height: 170px;
    background: #E1E7DB;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 45px;
    overflow: hidden;
}

.recipe-cover img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.recipe-content {
    padding: 18px;
}

.recipe-content h3 {
    font-family: Georgia, serif;
    font-weight: normal;
    font-size: 22px;
    margin: 0 0 10px;
}

.recipe-meta {
    font-size: 13px;
    color: #64765D;
    line-height: 1.8;
}

.recipe-description {
    font-size: 14px;
    line-height: 1.6;
}

.recipe-open {
    width: 100%;
    text-align: left;
    background: none;
    border: none;
    color: inherit;
    padding: 0;
}

.favorite-button {
    position: absolute;
    top: 12px;
    right: 12px;
    border: none;
    border-radius: 50%;
    width: 42px;
    height: 42px;
    background: var(--white);
    color: var(--green);
    font-size: 24px;
}

.favorite-button.saved {
    color: #B76E79;
}

.recipe-tag {
    display: inline-block;
    font-size: 11px;
    background: #E5EBE1;
    border-radius: 20px;
    padding: 5px 9px;
    margin: 3px 3px 0 0;
}

.secondary-button {
    background: transparent;
    border: 1px solid var(--sand);
    color: var(--green);
    border-radius: 12px;
    padding: 10px 15px;
}

.portion-control {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: 15px 0;
}

.portion-control button {
    background: #E5EBE1;
    border: none;
    color: var(--green);
    border-radius: 10px;
    width: 40px;
    height: 40px;
    font-size: 22px;
}

.ingredient-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 0;
    border-bottom: 1px solid #EEEAE1;
    line-height: 1.5;
}

.ingredient-row input {
    width: 19px;
    height: 19px;
    accent-color: var(--green);
}

.ingredient-row input:checked + span {
    text-decoration: line-through;
    opacity: .5;
}

.instruction-list {
    padding-left: 24px;
    line-height: 1.8;
}

.instruction-list li {
    padding: 8px 0;
}

.nutrition-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    margin-top: 15px;
}

.nutrition-grid .nutrition-value {
    padding: 10px 4px;
    font-size: 11px;
    text-align: center;
    overflow-wrap: anywhere;
}

.nutrition-value {
    background: var(--cream);
    border-radius: 12px;
    padding: 15px;
}

.nutrition-value strong {
    display: block;
    font-size: 22px;
    margin-top: 5px;
}

.empty-message {
    text-align: center;
    padding: 30px 15px;
    color: #75846D;
}

.result-count {
    color: #75846D;
    font-size: 13px;
    margin: 15px 0;
}

.detail-heading {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
}

.detail-heart {
    background: none;
    border: none;
    color: var(--green);
    font-size: 30px;
}

.recipe-detail .recipe-cover {
    height: 240px;
    border-radius: 20px;
    margin-top: 20px;
}

.recipe-detail a {
    color: var(--green);
}

.detail-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
}

button:disabled {
    opacity: .4;
    cursor: default;
}
`;

document.head.appendChild(style);

let selectedFilters = {
    categories: [],
    tags: [],
    time: [],
    cost: []
};

function filterGroup(title, group, options) {
    return `
        <div class="filter-group">
            <h4>${escapeHTML(title)}</h4>
            <div class="filter-options">
                ${options.map(option => `
                    <button class="filter-chip"
                        data-group="${group}"
                        data-value="${escapeHTML(option)}"
                        aria-pressed="false">
                        ${escapeHTML(option)}
                    </button>
                `).join("")}
            </div>
        </div>
    `;
}

function setupRecipePage() {
    document.getElementById("recipes").innerHTML = `
        <div id="recipe-overview">
            <h2>Deine Rezepte</h2>

            <input id="recipe-search"
                class="recipe-search"
                type="search"
                placeholder="Rezepte oder Zutaten suchen …"
                aria-label="Rezepte oder Zutaten suchen">

            <details class="filter-panel">
                <summary>Filter auswählen</summary>

                ${filterGroup(
                    "Mahlzeit", "categories", categories
                )}

                ${filterGroup(
                    "Zubereitungszeit", "time", [
                        "Bis 15 Minuten",
                        "Bis 30 Minuten",
                        "Bis 60 Minuten",
                        "Über 60 Minuten"
                    ]
                )}

                ${filterGroup(
                    "Preis pro Portion", "cost", [
                        "Bis 2 €",
                        "2–4 €",
                        "Über 4 €"
                    ]
                )}

                ${filterGroup(
                    "Besondere Eigenschaften", "tags", tags
                )}

                <button id="reset-filters"
                    class="secondary-button"
                    style="margin-top:20px">
                    Filter zurücksetzen
                </button>
            </details>

            <div id="result-count"
                class="result-count"></div>

            <div id="recipe-grid"
                class="recipe-grid"></div>
        </div>

        <div id="recipe-detail"
            class="recipe-detail"
            hidden></div>
    `;

    document.getElementById("recipe-search")
        .addEventListener("input", renderRecipes);

    document.querySelectorAll(".filter-chip")
        .forEach(button => {
            button.addEventListener("click", () => {
                const group = button.dataset.group;
                const value = button.dataset.value;
                const list = selectedFilters[group];

                if (list.includes(value)) {
                    selectedFilters[group] =
                        list.filter(item => item !== value);
                } else {
                    list.push(value);
                }

                const selected =
                    selectedFilters[group].includes(value);

                button.classList.toggle(
                    "selected", selected
                );

                button.setAttribute(
                    "aria-pressed", String(selected)
                );

                renderRecipes();
            });
        });

    document.getElementById("reset-filters")
        .addEventListener("click", () => {
            Object.keys(selectedFilters).forEach(key => {
                selectedFilters[key] = [];
            });

            document.querySelectorAll(".filter-chip")
                .forEach(button => {
                    button.classList.remove("selected");
                    button.setAttribute(
                        "aria-pressed", "false"
                    );
                });

            renderRecipes();
        });
}

function recipeCard(recipe) {
    const saved = favorites.includes(recipe.id);
    const image = recipe.image
        ? safeURL(recipe.image) : "";

    return `
        <article class="recipe-card">

            <button class="recipe-open"
                data-recipe="${escapeHTML(recipe.id)}">

                <div class="recipe-cover">
                    ${image
                        ? `<img src="${escapeHTML(image)}"
                            alt="${escapeHTML(recipe.name)}"
                            loading="lazy">`
                        : "🌿"}
                </div>

                <div class="recipe-content">
                    <h3>${escapeHTML(recipe.name)}</h3>

                    <div class="recipe-meta">
                        ◷ ${recipe.time} Min. ·
                        ca. ${money(recipe.cost)} / Portion
                    </div>

                    <p class="recipe-description">
                        ${escapeHTML(recipe.description)}
                    </p>

                    ${(recipe.tags || []).filter(tag => tag !== "Kalorienarm").map(tag => `
                        <span class="recipe-tag">
                            ${escapeHTML(tag)}
                        </span>
                    `).join("")}
                </div>
            </button>

            <button
                class="favorite-button ${saved ? "saved" : ""}"
                data-favorite="${escapeHTML(recipe.id)}"
                aria-label="Favorit ändern"
                aria-pressed="${saved}">
                ${saved ? "♥" : "♡"}
            </button>

        </article>
    `;
}

function matchesTime(recipe, filter) {
    switch (filter) {
        case "Bis 15 Minuten":
            return recipe.time <= 15;
        case "Bis 30 Minuten":
            return recipe.time <= 30;
        case "Bis 60 Minuten":
            return recipe.time <= 60;
        case "Über 60 Minuten":
            return recipe.time > 60;
        default:
            return true;
    }
}

function matchesCost(recipe, filter) {
    switch (filter) {
        case "Bis 2 €":
            return recipe.cost <= 2;
        case "2–4 €":
            return recipe.cost > 2 && recipe.cost <= 4;
        case "Über 4 €":
            return recipe.cost > 4;
        default:
            return true;
    }
}

function renderRecipes() {
    const search = document
        .getElementById("recipe-search")
        .value.toLowerCase().trim();

    const filtered = recipes.filter(recipe => {
        const searchable = [
            recipe.name,
            recipe.description,
            ...recipe.ingredients.map(item => item.name)
        ].join(" ").toLowerCase();

        const matchesSearch =
            searchable.includes(search);

        const matchesCategory =
            !selectedFilters.categories.length ||
            selectedFilters.categories.some(category =>
                recipe.categories.includes(category)
            );

        const matchesTags =
            selectedFilters.tags.every(tag =>
                recipe.tags.includes(tag)
            );

        const timeOK =
            !selectedFilters.time.length ||
            selectedFilters.time.some(filter =>
                matchesTime(recipe, filter)
            );

        const costOK =
            !selectedFilters.cost.length ||
            selectedFilters.cost.some(filter =>
                matchesCost(recipe, filter)
            );

        return matchesSearch &&
            matchesCategory &&
            matchesTags &&
            timeOK &&
            costOK;
    });

    document.getElementById("result-count").textContent =
        filtered.length +
        (filtered.length === 1 ? " Rezept" : " Rezepte");

    document.getElementById("recipe-grid").innerHTML =
        filtered.length
            ? filtered.map(recipeCard).join("")
            : `<div class="empty-message">
                Keine passenden Rezepte gefunden.
               </div>`;
}

function toggleFavorite(id) {
    if (favorites.includes(id)) {
        favorites = favorites.filter(item => item !== id);
    } else {
        favorites.push(id);
    }

    localStorage.setItem(
        "aleaFavorites", JSON.stringify(favorites)
    );

    renderRecipes();
    renderFavorites();
    renderInspiration();

    if (activeRecipe) {
        updateDetailHeart();
    }
}

function renderFavorites() {
    const saved = recipes.filter(recipe =>
        favorites.includes(recipe.id)
    );

    document.getElementById("favorites").innerHTML = `
        <h2>Deine Favoriten</h2>

        ${saved.length
            ? `<div class="recipe-grid">
                ${saved.map(recipeCard).join("")}
               </div>`
            : `<div class="card empty-message">
                <div style="font-size:35px">♡</div>
                <p>Hier ist Platz für deine Lieblingsrezepte.</p>
                <p>Tippe auf das Herz eines Rezepts,
                um es zu speichern.</p>
               </div>`}
    `;
}

function renderInspiration() {
    const card = document.querySelector("#start .card");

    if (!card) return;

    card.innerHTML = `
        <h2>Inspiration für dich</h2>
        <div class="recipe-grid">
            ${recipes.slice(0, 3).map(recipeCard).join("")}
        </div>
    `;
}

function openRecipe(id) {
    activeRecipe = recipes.find(recipe => recipe.id === id);

    if (!activeRecipe) return;

    currentPortions = activeRecipe.portions;

    showPage("recipes");

    document.getElementById("recipe-overview").hidden = true;
    document.getElementById("recipe-detail").hidden = false;

    renderRecipeDetail();
    window.scrollTo(0, 0);
}

function closeRecipe() {
    activeRecipe = null;

    document.getElementById("recipe-overview").hidden = false;
    document.getElementById("recipe-detail").hidden = true;

    window.scrollTo(0, 0);
}

function renderRecipeDetail() {
    const recipe = activeRecipe;
    const nutrition = recipe.nutrition;

    const image = recipe.image
        ? safeURL(recipe.image) : "";

    const source = recipe.source
        ? safeURL(recipe.source) : "";

    document.getElementById("recipe-detail").innerHTML = `
        <button class="secondary-button" id="back-recipes">
            ← Alle Rezepte
        </button>

        <div class="recipe-cover">
            ${image
                ? `<img src="${escapeHTML(image)}"
                    alt="${escapeHTML(recipe.name)}">`
                : "🌿"}
        </div>

        <div class="detail-heading">
            <h2>${escapeHTML(recipe.name)}</h2>
            <button class="detail-heart"
                id="detail-heart"
                aria-label="Favorit ändern"></button>
        </div>

        <div class="recipe-meta">
            ◷ ${recipe.time} Minuten ·
            ca. ${money(recipe.cost)} pro Portion
        </div>

        <p>${escapeHTML(recipe.description)}</p>

        ${recipe.tags.filter(tag => tag !== "Kalorienarm").map(tag => `
            <span class="recipe-tag">
                ${escapeHTML(tag)}
            </span>
        `).join("")}

        <div class="card">
            <div class="portion-control">
                <strong>Zutaten</strong>

                <button id="portion-minus"
                    aria-label="Weniger Portionen">−</button>

                <span id="portion-count"></span>

                <button id="portion-plus"
                    aria-label="Mehr Portionen">+</button>
            </div>

            <div id="ingredient-list"></div>
        </div>

        <div class="card">
            <h2>Zubereitung</h2>
            <ol class="instruction-list">
                ${recipe.instructions.map(step => `
                    <li>${escapeHTML(step)}</li>
                `).join("")}
            </ol>
        </div>

        ${nutrition ? `
            <details class="card">
                <summary style="cursor:pointer">
                    Nährwerte anzeigen
                </summary>

                <p class="recipe-meta">
                    Geschätzte Werte pro Portion
                </p>

                <div class="nutrition-grid">
                    <div class="nutrition-value">
                        Eiweiß
                        <strong>${nutrition.protein} g</strong>
                    </div>
                    <div class="nutrition-value">
                        Kohlenhydrate
                        <strong>${nutrition.carbs} g</strong>
                    </div>
                    <div class="nutrition-value">
                        Fett
                        <strong>${nutrition.fat} g</strong>
                    </div>
                </div>

                <p class="recipe-meta">
                    Die tatsächlichen Werte können
                    je nach Zutaten abweichen.
                </p>
            </details>
        ` : ""}

        ${source ? `
            <div class="card">
                <a href="${escapeHTML(source)}"
                    target="_blank"
                    rel="noopener noreferrer">
                    Zum Originalrezept ↗
                </a>
            </div>
        ` : ""}
    `;

    document.getElementById("back-recipes")
        .addEventListener("click", closeRecipe);

    document.getElementById("detail-heart")
        .addEventListener("click", () =>
            toggleFavorite(recipe.id)
        );

    document.getElementById("portion-minus")
        .addEventListener("click", () => {
            if (currentPortions > 1) {
                currentPortions--;
                renderIngredients();
            }
        });

    document.getElementById("portion-plus")
        .addEventListener("click", () => {
            if (currentPortions < 20) {
                currentPortions++;
                renderIngredients();
            }
        });

    updateDetailHeart();
    renderIngredients();
}

function updateDetailHeart() {
    const button = document.getElementById("detail-heart");

    if (!button || !activeRecipe) return;

    const saved = favorites.includes(activeRecipe.id);

    button.textContent = saved ? "♥" : "♡";
    button.style.color = saved ? "#B76E79" : "#354C39";
    button.setAttribute("aria-pressed", String(saved));
}

function renderIngredients() {
    const factor = currentPortions / activeRecipe.portions;

    document.getElementById("portion-count").textContent =
        currentPortions +
        (currentPortions === 1 ? " Portion" : " Portionen");

    document.getElementById("portion-minus").disabled =
        currentPortions <= 1;

    document.getElementById("portion-plus").disabled =
        currentPortions >= 20;

    const list = document.getElementById("ingredient-list");

    const checked = Array.from(
        list.querySelectorAll("input:checked")
    ).map(input => input.dataset.index);

    list.innerHTML = activeRecipe.ingredients
        .map((ingredient, index) => `
            <label class="ingredient-row">
                <input type="checkbox"
                    data-index="${index}"
                    ${checked.includes(String(index))
                        ? "checked" : ""}>
                <span>
                    ${formatAmount(ingredient.amount * factor)}
                    ${escapeHTML(ingredient.unit)}
                    ${escapeHTML(ingredient.name)}
                </span>
            </label>
        `).join("");
}

document.addEventListener("click", event => {
    const favoriteButton =
        event.target.closest("[data-favorite]");

    if (favoriteButton) {
        toggleFavorite(favoriteButton.dataset.favorite);
        return;
    }

    const recipeButton =
        event.target.closest("[data-recipe]");

    if (recipeButton) {
        openRecipe(recipeButton.dataset.recipe);
        return;
    }

    const navButton =
        event.target.closest("nav button");

    if (navButton) {
        closeRecipe();
    }
});

async function initializeApp() {
    setupRecipePage();

    try {
        const response = await fetch("recipes.json");

        if (!response.ok) {
            throw new Error("Rezeptdatei nicht gefunden");
        }

        recipes = await response.json();

        renderRecipes();
        renderFavorites();
        renderInspiration();

    } catch (error) {
        document.getElementById("recipe-grid").innerHTML = `
            <div class="card">
                Die Rezepte konnten nicht geladen werden.
                Bitte lade die Seite erneut.
            </div>
        `;

        console.error(error);
    }
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded", initializeApp
    );
} else {
    initializeApp();
}
