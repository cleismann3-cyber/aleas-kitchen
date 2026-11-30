
let pantryItems = JSON.parse(
    localStorage.getItem("aleaPantry") || "[]"
);

const pantryStyle = document.createElement("style");

pantryStyle.textContent = `
.pantry-panel {
    background: #E5EBE1;
    border-radius: 18px;
    padding: 18px;
    margin: 18px 0;
}

.pantry-panel summary {
    cursor: pointer;
    font-family: Georgia, serif;
    font-size: 21px;
}

.pantry-list {
    background: var(--white);
    border-radius: 12px;
    padding: 8px 14px;
    margin: 15px 0;
}

.pantry-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 0;
    border-bottom: 1px solid var(--sand);
}

.pantry-row:last-child {
    border-bottom: none;
}

.pantry-row button {
    background: transparent;
    border: none;
    color: #75846D;
    padding: 8px;
    font-size: 18px;
}

.pantry-add-form {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 15px;
}

.pantry-add-form input {
    flex: 1;
    min-width: 120px;
    background: var(--white);
    border: 1px solid var(--sand);
    border-radius: 10px;
    padding: 12px;
    font: inherit;
    color: var(--green);
}

.pantry-option {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 0;
    border-bottom: 1px solid var(--sand);
}

.pantry-option input {
    width: 20px !important;
    height: 20px;
    margin: 0 !important;
    accent-color: #82977A;
    flex-shrink: 0;
}

.pantry-hint {
    background: #E5EBE1;
    padding: 14px;
    border-radius: 12px;
    font-size: 13px;
    line-height: 1.6;
    margin: 15px 0;
}
`;

document.head.appendChild(pantryStyle);

function savePantry() {
    localStorage.setItem(
        "aleaPantry",
        JSON.stringify(pantryItems)
    );
}

function isPantryIngredient(name) {
    return pantryItems.some(item =>
        normalizeIngredient(item) ===
        normalizeIngredient(name)
    );
}

let pantryExpanded = false;

function renderPantry() {
    document.getElementById("pantry-panel")?.remove();

    const panel = document.createElement("details");

    panel.id = "pantry-panel";
    panel.className = "pantry-panel";
    panel.open = pantryExpanded;

    const sortedItems = [...pantryItems].sort(
        (a, b) => a.localeCompare(b, "de")
    );

    panel.innerHTML = `
        <summary>
            Mein Vorratsschrank (${pantryItems.length})
        </summary>

        <p class="recipe-meta">
            Diese Zutaten habe ich normalerweise zu Hause.
            Sie werden beim Einkauf automatisch berücksichtigt.
        </p>

        ${sortedItems.length ? `
            <div class="pantry-list">
                ${sortedItems.map(item => `
                    <div class="pantry-row">
                        <span>${escapeHTML(item)}</span>

                        <button
                            data-pantry-remove="${escapeHTML(item)}"
                            aria-label="Vorrat entfernen">
                            ✕
                        </button>
                    </div>
                `).join("")}
            </div>
        ` : `
            <p class="recipe-meta">
                Dein Vorratsschrank ist noch leer.
            </p>
        `}

        <form class="pantry-add-form">
            <input
                id="pantry-name"
                placeholder="z. B. Olivenöl"
                list="pantry-suggestions"
                autocomplete="off"
                required>

            <datalist id="pantry-suggestions">
                ${getPantrySuggestions().map(name => `
                    <option value="${escapeHTML(name)}">
                    </option>
                `).join("")}
            </datalist>

            <button class="primary-button" type="submit">
                + Hinzufügen
            </button>
        </form>

        <div class="pantry-hint">
            Vorräte werden nicht mengenmäßig verwaltet.
            Falls dir etwas ausgeht, kannst du es beim
            nächsten Einkauf trotzdem übernehmen.
        </div>
    `;

    const shoppingPage = document.getElementById("shopping");

    const summary = shoppingPage.querySelector(
        ".shopping-summary"
    );

    if (summary) {
        summary.after(panel);
    } else {
        shoppingPage.appendChild(panel);
    }

    panel.addEventListener("toggle", () => {
        pantryExpanded = panel.open;
    });

    panel.querySelector("form")
        .addEventListener("submit", event => {
            event.preventDefault();

            const name = panel.querySelector(
                "#pantry-name"
            ).value.trim();

            if (!name) return;

            if (isPantryIngredient(name)) {
                alert("Dieser Vorrat ist bereits vorhanden.");
                return;
            }

            pantryItems.push(name);
            pantryExpanded = true;

            savePantry();
            renderPantry();
        });

    panel.querySelectorAll("[data-pantry-remove]")
        .forEach(button => {
            button.addEventListener("click", () => {
                pantryItems = pantryItems.filter(item =>
                    item !== button.dataset.pantryRemove
                );

                pantryExpanded = true;

                savePantry();
                renderPantry();
            });
        });
}

function getPantrySuggestions() {
    const suggestions = new Map();

    recipes.forEach(recipe => {
        recipe.ingredients.forEach(ingredient => {
            const key = normalizeIngredient(
                ingredient.name
            );

            if (!isPantryIngredient(ingredient.name)) {
                suggestions.set(key, ingredient.name);
            }
        });
    });

    return [...suggestions.values()].sort(
        (a, b) => a.localeCompare(b, "de")
    );
}

const pantryOriginalRenderShopping = renderShopping;

renderShopping = function () {
    pantryOriginalRenderShopping();
    renderPantry();
};

function collectShoppingIngredients(entries) {
    const ingredients = [];

    entries.forEach(entry => {
        const factor =
            entry.portions / entry.recipe.portions;

        entry.recipe.ingredients.forEach(ingredient => {
            const normalized = normalizeShoppingUnit(
                ingredient.amount * factor,
                ingredient.unit
            );

            const existing = ingredients.find(item =>
                normalizeIngredient(item.name) ===
                    normalizeIngredient(ingredient.name) &&
                item.unit.toLowerCase() ===
                    normalized.unit.toLowerCase()
            );

            if (existing) {
                existing.amount += normalized.amount;
            } else {
                ingredients.push({
                    name: ingredient.name,
                    amount: normalized.amount,
                    unit: normalized.unit,
                    category: ingredient.category
                });
            }
        });
    });

    return ingredients;
}

function importSelectedIngredients(
    ingredients, includedPantry
) {
    ingredients.forEach(ingredient => {
        if (
            !isPantryIngredient(ingredient.name) ||
            includedPantry.includes(
                normalizeIngredient(ingredient.name)
            )
        ) {
            addShoppingItem(
                ingredient.name,
                ingredient.amount,
                ingredient.unit,
                ingredient.category
            );
        }
    });

    saveShopping();
    openShoppingPage();
}

function reviewPantryIngredients(entries) {
    const ingredients =
        collectShoppingIngredients(entries);

    const pantryMatches = ingredients.filter(item =>
        isPantryIngredient(item.name)
    );

    if (!pantryMatches.length) {
        importSelectedIngredients(ingredients, []);
        return;
    }

    const uniqueMatches = [
        ...new Map(
            pantryMatches.map(item => [
                normalizeIngredient(item.name),
                item.name
            ])
        ).values()
    ].sort((a, b) => a.localeCompare(b, "de"));

    const dialog = document.createElement("dialog");

    dialog.className = "planner-dialog";

    dialog.innerHTML = `
        <h2>Vorräte überprüfen</h2>

        <p>
            Diese Zutaten hast du normalerweise zu Hause.
        </p>

        <p class="recipe-meta">
            Setze einen Haken bei den Vorräten,
            die du diesmal trotzdem einkaufen möchtest.
        </p>

        <form>
            ${uniqueMatches.map(name => `
                <label class="pantry-option">
                    <input type="checkbox"
                        name="include-pantry"
                        value="${escapeHTML(
                            normalizeIngredient(name)
                        )}">

                    <span>${escapeHTML(name)}</span>
                </label>
            `).join("")}

            <div class="pantry-hint">
                Alle nicht ausgewählten Vorräte werden
                bei dieser Zutatenübernahme weggelassen.
            </div>

            <div class="planner-dialog-actions">
                <button class="primary-button"
                    type="submit">
                    Zur Einkaufsliste
                </button>

                <button class="secondary-button"
                    type="button"
                    id="cancel-pantry-review">
                    Abbrechen
                </button>
            </div>
        </form>
    `;

    document.body.appendChild(dialog);

    dialog.querySelector("#cancel-pantry-review")
        .addEventListener("click", () => dialog.close());

    dialog.querySelector("form")
        .addEventListener("submit", event => {
            event.preventDefault();

            const included = Array.from(
                dialog.querySelectorAll(
                    'input[name="include-pantry"]:checked'
                )
            ).map(input => input.value);

            dialog.close();

            importSelectedIngredients(
                ingredients, included
            );
        });

    dialog.addEventListener(
        "close", () => dialog.remove()
    );

    dialog.showModal();
}

const pantryOriginalRenderDetail = renderRecipeDetail;

renderRecipeDetail = function () {
    pantryOriginalRenderDetail();

    const detail = document.getElementById("recipe-detail");

    const buttons = Array.from(
        detail.querySelectorAll("button")
    );

    const oldButton = buttons.find(button =>
        button.textContent.trim() ===
        "+ Zur Einkaufsliste hinzufügen"
    );

    if (!oldButton) return;

    const newButton = oldButton.cloneNode(true);

    oldButton.replaceWith(newButton);

    newButton.addEventListener("click", () => {
        reviewPantryIngredients([{
            recipe: activeRecipe,
            portions: currentPortions
        }]);
    });
};

function openPantryWeekDialog() {
    const dates = getWeekDates();

    const availableDays = dates.filter(date =>
        mealPlan.some(meal =>
            meal.date === dateKey(date)
        )
    );

    if (!availableDays.length) {
        alert("Für diese Woche sind keine Gerichte geplant.");
        return;
    }

    const dialog = document.createElement("dialog");

    dialog.className = "planner-dialog";

    dialog.innerHTML = `
        <h2>Einkauf planen</h2>

        <p class="recipe-meta">
            Für welche Tage möchtest du einkaufen?
        </p>

        <form>
            ${availableDays.map(date => {
                const key = dateKey(date);

                const count = mealPlan.filter(
                    meal => meal.date === key
                ).length;

                return `
                    <label class="pantry-option">
                        <input type="checkbox"
                            name="pantry-shopping-day"
                            value="${key}"
                            checked>

                        <span>
                            ${date.toLocaleDateString(
                                "de-DE",
                                {weekday: "long"}
                            )}
                            · ${shortDate(date)}
                            (${count} Gerichte)
                        </span>
                    </label>
                `;
            }).join("")}

            <div class="pantry-hint">
                Deine Vorräte werden im nächsten
                Schritt berücksichtigt.
                Die benötigten Zutaten werden zu deiner
                bestehenden Einkaufsliste hinzugefügt.
            </div>

            <div class="planner-dialog-actions">
                <button class="primary-button"
                    type="submit">
                    Weiter
                </button>

                <button class="secondary-button"
                    type="button"
                    id="cancel-pantry-week">
                    Abbrechen
                </button>
            </div>
        </form>
    `;

    document.body.appendChild(dialog);

    dialog.querySelector("#cancel-pantry-week")
        .addEventListener("click", () => dialog.close());

    dialog.querySelector("form")
        .addEventListener("submit", event => {
            event.preventDefault();

            const selectedDays = Array.from(
                dialog.querySelectorAll(
                    'input[name="pantry-shopping-day"]:checked'
                )
            ).map(input => input.value);

            if (!selectedDays.length) {
                alert("Bitte wähle mindestens einen Tag aus.");
                return;
            }

            const entries = mealPlan
                .filter(meal =>
                    selectedDays.includes(meal.date)
                )
                .map(meal => ({
                    recipe: recipes.find(recipe =>
                        recipe.id === meal.recipeId
                    ),
                    portions: meal.portions
                }));

            if (entries.some(entry => !entry.recipe)) {
                alert(
                    "Mindestens ein geplantes Rezept " +
                    "ist nicht mehr verfügbar."
                );
                return;
            }

            dialog.close();
            reviewPantryIngredients(entries);
        });

    dialog.addEventListener(
        "close", () => dialog.remove()
    );

    dialog.showModal();
}

const pantryOriginalRenderPlanner = renderPlanner;

renderPlanner = function () {
    pantryOriginalRenderPlanner();

    const oldButton = document.getElementById(
        "planner-shopping"
    );

    if (!oldButton) return;

    const newButton = oldButton.cloneNode(true);

    oldButton.replaceWith(newButton);

    newButton.addEventListener(
        "click", openPantryWeekDialog
    );
};

renderShopping();
renderPlanner();
