
// Alea's Kitchen – Länderküchen

const cuisineOptions = [
    "Asiatisch",
    "Indisch",
    "Mediterran",
    "Italienisch",
    "Mexikanisch",
    "Orientalisch",
    "Deutsch",
    "International"
];

// Neuen Filterbereich vorbereiten.

selectedFilters.cuisines = [];

// Länderküchen eines Rezepts abrufen.

function getRecipeCuisines(recipe) {
    return Array.isArray(recipe.cuisines)
        ? recipe.cuisines
        : [];
}

// Prüfen, ob ein Rezept zur Auswahl passt.

function matchesCuisine(recipe) {
    const selected = selectedFilters.cuisines;

    if (!selected.length) {
        return true;
    }

    return selected.some(cuisine =>
        getRecipeCuisines(recipe).includes(cuisine)
    );
}

// Filterbereich in die Rezeptübersicht einfügen.

const cuisineOriginalSetup = setupRecipePage;

setupRecipePage = function() {
    cuisineOriginalSetup();

    const panel = document.querySelector(
        "#recipes .filter-panel"
    );

    if (!panel) return;

    const firstGroup = panel.querySelector(
        ".filter-group"
    );

    if (!firstGroup) return;

    firstGroup.insertAdjacentHTML(
        "afterend",
        filterGroup(
            "Länderküche",
            "cuisines",
            cuisineOptions
        )
    );

    panel.querySelectorAll(
        '[data-group="cuisines"]'
    ).forEach(button => {

        button.addEventListener("click", () => {
            const value = button.dataset.value;

            const selected =
                selectedFilters.cuisines;

            if (selected.includes(value)) {
                selectedFilters.cuisines =
                    selected.filter(
                        item => item !== value
                    );
            } else {
                selected.push(value);
            }

            const isSelected =
                selectedFilters.cuisines
                    .includes(value);

            button.classList.toggle(
                "selected",
                isSelected
            );

            button.setAttribute(
                "aria-pressed",
                String(isSelected)
            );

            renderRecipes();
        });
    });
};

// Rezeptübersicht mit allen Filtern aktualisieren.

renderRecipes = function() {
    const searchInput = document.getElementById(
        "recipe-search"
    );

    if (!searchInput) return;

    const search = searchInput.value
        .toLowerCase()
        .trim();

    const filtered = recipes.filter(recipe => {

        const searchable = [
            recipe.name,
            recipe.description,
            ...recipe.ingredients.map(
                item => item.name
            ),
            ...getRecipeCuisines(recipe)
        ].join(" ").toLowerCase();

        const searchOK =
            searchable.includes(search);

        const categoryOK =
            !selectedFilters.categories.length ||
            selectedFilters.categories.some(
                category =>
                    recipe.categories.includes(category)
            );

        const tagsOK =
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

        const cuisineOK =
            matchesCuisine(recipe);

        return searchOK &&
            categoryOK &&
            tagsOK &&
            timeOK &&
            costOK &&
            cuisineOK;
    });

    document.getElementById(
        "result-count"
    ).textContent =
        filtered.length +
        (filtered.length === 1
            ? " Rezept"
            : " Rezepte");

    document.getElementById(
        "recipe-grid"
    ).innerHTML =
        filtered.length
            ? filtered.map(recipeCard).join("")
            : `<div class="empty-message">
                Keine passenden Rezepte gefunden.
               </div>`;
};

// Länderküche optisch hervorheben.

const cuisineStyle =
    document.createElement("style");

cuisineStyle.textContent = `
    .cuisine-tag {
        display: inline-block;
        font-size: 11px;
        background: #DED3C2;
        color: #354C39;
        border-radius: 20px;
        padding: 5px 9px;
        margin: 3px 3px 0 0;
    }

    .cuisine-labels {
        margin-top: 8px;
    }
`;

document.head.appendChild(cuisineStyle);

// Länderküchen auf Rezeptkarten anzeigen.

function cuisineLabels(recipe) {
    const cuisines = getRecipeCuisines(recipe);

    if (!cuisines.length) return "";

    return `
        <div class="cuisine-labels">
            ${cuisines.map(cuisine => `
                <span class="cuisine-tag">
                    ${escapeHTML(cuisine)}
                </span>
            `).join("")}
        </div>
    `;
}

const cuisineOriginalCard = recipeCard;

recipeCard = function(recipe) {
    const html = cuisineOriginalCard(recipe);

    return html.replace(
        /<\/div>\s*<\/button>/,
        cuisineLabels(recipe) +
        "</div></button>"
    );
};

// Länderküchen in der Rezeptdetailansicht anzeigen.

const cuisineOriginalDetail =
    renderRecipeDetail;

renderRecipeDetail = function() {
    cuisineOriginalDetail();

    if (!activeRecipe) return;

    const detail = document.getElementById(
        "recipe-detail"
    );

    const meta = detail.querySelector(
        ".recipe-meta"
    );

    if (meta) {
        meta.insertAdjacentHTML(
            "afterend",
            cuisineLabels(activeRecipe)
        );
    }
};
// Persönliche Rezepte und Rezepteditor integrieren.

const cuisineFilteredRender = renderRecipes;

renderRecipes = function() {
    if (baseRecipes === null) {
        baseRecipes = [...recipes];
        mergePersonalRecipes();
    }

    cuisineFilteredRender();
    renderEditorControls();
};
