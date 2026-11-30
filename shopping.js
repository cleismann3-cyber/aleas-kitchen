
let shoppingItems = JSON.parse(
    localStorage.getItem("aleaShopping") || "[]"
);

const shoppingCategories = [
    "Obst & Gemüse",
    "Kühlregal",
    "Vorratsprodukte",
    "Gewürze",
    "Backwaren",
    "Tiefkühlprodukte",
    "Getränke",
    "Sonstiges"
];

const shoppingStyle = document.createElement("style");

shoppingStyle.textContent = `
.shopping-summary {
    background: #E5EBE1;
    border-radius: 16px;
    padding: 18px;
    margin: 18px 0;
}

.shopping-group {
    background: var(--white);
    border-radius: 18px;
    padding: 18px;
    margin: 14px 0;
}

.shopping-group h3 {
    font-family: Georgia, serif;
    font-weight: normal;
    margin: 0 0 14px;
    font-size: 21px;
}

.shopping-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 0;
    border-bottom: 1px solid var(--sand);
}

.shopping-row:last-child {
    border-bottom: none;
}

.shopping-row input[type="checkbox"] {
    width: 21px;
    height: 21px;
    accent-color: #82977A;
    flex-shrink: 0;
}

.shopping-item-label {
    flex: 1;
    line-height: 1.5;
}

.shopping-row.checked .shopping-item-label {
    text-decoration: line-through;
    opacity: 0.5;
}

.shopping-remove {
    background: transparent;
    border: none;
    color: #75846D;
    font-size: 18px;
    padding: 8px;
}

.shopping-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin: 16px 0;
}

.shopping-progress {
    height: 7px;
    border-radius: 10px;
    background: var(--white);
    overflow: hidden;
    margin-top: 12px;
}

.shopping-progress-fill {
    height: 100%;
    background: #82977A;
    border-radius: 10px;
    transition: width 0.2s;
}

.shopping-day-option {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 0;
    border-bottom: 1px solid var(--sand);
}

.shopping-day-option input[type="checkbox"] {
    width: 20px;
    height: 20px;
    margin: 0;
    accent-color: #82977A;
}

.shopping-form input,
.shopping-form select {
    box-sizing: border-box;
}

.shopping-form button {
    margin-top: 8px;
}
`;

document.head.appendChild(shoppingStyle);

function saveShopping() {
    localStorage.setItem(
        "aleaShopping",
        JSON.stringify(shoppingItems)
    );
}

function shoppingId() {
    return Date.now().toString(36) +
        Math.random().toString(36).slice(2);
}

function normalizeIngredient(name) {
    return String(name)
        .trim()
        .toLocaleLowerCase("de")
        .replace(/\s+/g, " ");
}

function normalizeShoppingUnit(amount, unit) {
    const normalized = String(unit || "")
        .trim()
        .toLowerCase();

    if (normalized === "kg") {
        return {amount: amount * 1000, unit: "g"};
    }

    if (normalized === "l") {
        return {amount: amount * 1000, unit: "ml"};
    }

    if (normalized === "el") {
        return {amount, unit: "EL"};
    }

    if (normalized === "tl") {
        return {amount, unit: "TL"};
    }

    return {
        amount,
        unit: String(unit || "").trim()
    };
}

function addShoppingItem(
    name, amount, unit, category
) {
    const normalized = normalizeShoppingUnit(
        Number(amount), unit
    );

    const existing = shoppingItems.find(item =>
        normalizeIngredient(item.name) ===
            normalizeIngredient(name) &&
        item.unit.toLowerCase() ===
            normalized.unit.toLowerCase()
    );

    if (existing) {
        existing.amount += normalized.amount;
        existing.checked = false;
    } else {
        shoppingItems.push({
            id: shoppingId(),
            name: name.trim(),
            amount: normalized.amount,
            unit: normalized.unit,
            category: category || "Sonstiges",
            checked: false
        });
    }
}

function addRecipeToShopping(recipe, portions) {
    const factor = portions / recipe.portions;

    recipe.ingredients.forEach(ingredient => {
        addShoppingItem(
            ingredient.name,
            ingredient.amount * factor,
            ingredient.unit,
            ingredient.category
        );
    });

    saveShopping();
}

function shoppingAmount(item) {
    if (item.amount >= 1000 && item.unit === "g") {
        return formatAmount(item.amount / 1000) + " kg";
    }

    if (item.amount >= 1000 && item.unit === "ml") {
        return formatAmount(item.amount / 1000) + " l";
    }

    return (
        formatAmount(item.amount) + " " + item.unit
    ).trim();
}

function renderShopping() {
    const total = shoppingItems.length;

    const checked = shoppingItems.filter(
        item => item.checked
    ).length;

    const progress = total
        ? checked / total * 100
        : 0;

    const groups = [
        ...new Set([
            ...shoppingCategories,
            ...shoppingItems.map(item => item.category)
        ])
    ];

    document.getElementById("shopping").innerHTML = `
        <h2>Deine Einkaufsliste</h2>

        <p class="recipe-meta">
            Alles, was du für deine Lieblingsgerichte brauchst.
        </p>

        <div class="shopping-summary">
            <strong>
                ${checked} von ${total} Produkten erledigt
            </strong>

            <div class="shopping-progress">
                <div class="shopping-progress-fill"
                    style="width: ${progress}%">
                </div>
            </div>
        </div>

        <button class="primary-button"
            id="add-shopping-item">
            + Produkt hinzufügen
        </button>

        ${total === 0 ? `
            <div class="card">
                <p>Deine Einkaufsliste ist noch leer.</p>

                <p class="recipe-meta">
                    Füge Zutaten aus deinen Rezepten
                    oder deinem Wochenplan hinzu.
                </p>
            </div>
        ` : ""}

        ${groups.map(category => {
            const items = shoppingItems
                .filter(item => item.category === category)
                .sort((a, b) =>
                    Number(a.checked) - Number(b.checked) ||
                    a.name.localeCompare(b.name, "de")
                );

            if (!items.length) return "";

            return `
                <div class="shopping-group">
                    <h3>${escapeHTML(category)}</h3>

                    ${items.map(item => `
                        <div class="shopping-row
                            ${item.checked ? "checked" : ""}">

                            <input type="checkbox"
                                data-shopping-check="${item.id}"
                                aria-label="${escapeHTML(item.name)}"
                                ${item.checked ? "checked" : ""}>

                            <div class="shopping-item-label">
                                <strong>
                                    ${escapeHTML(item.name)}
                                </strong>

                                <div class="recipe-meta">
                                    ${escapeHTML(shoppingAmount(item))}
                                </div>
                            </div>

                            <button class="shopping-remove"
                                data-shopping-remove="${item.id}"
                                aria-label="Produkt entfernen">
                                ✕
                            </button>
                        </div>
                    `).join("")}
                </div>
            `;
        }).join("")}

        ${total ? `
            <div class="shopping-actions">
                <button class="secondary-button"
                    id="clear-checked-shopping">
                    Erledigte entfernen
                </button>

                <button class="secondary-button"
                    id="clear-all-shopping">
                    Liste leeren
                </button>
            </div>
        ` : ""}
    `;
}

function openShoppingPage() {
    showPage("shopping");
    renderShopping();
}

function openManualShoppingDialog() {
    const dialog = document.createElement("dialog");

    dialog.className = "planner-dialog";

    dialog.innerHTML = `
        <h2>Produkt hinzufügen</h2>

        <form class="shopping-form">

            <label for="shopping-name">Produkt</label>

            <input id="shopping-name"
                placeholder="z. B. Äpfel"
                required>

            <label for="shopping-amount">Menge</label>

            <input id="shopping-amount"
                type="number"
                min="0.01"
                step="any"
                value="1"
                required>

            <label for="shopping-unit">Einheit</label>

            <select id="shopping-unit">
                ${[
                    "Stück", "g", "kg", "ml", "l",
                    "EL", "TL", "Packung", "Bund",
                    "Dose", "Flasche", "Becher", "Zehen"
                ].map(unit => `
                    <option>${unit}</option>
                `).join("")}
            </select>

            <label for="shopping-category">
                Einkaufsbereich
            </label>

            <select id="shopping-category">
                ${shoppingCategories.map(category => `
                    <option>
                        ${escapeHTML(category)}
                    </option>
                `).join("")}
            </select>

            <div class="planner-dialog-actions">
                <button class="primary-button"
                    type="submit">
                    Hinzufügen
                </button>

                <button class="secondary-button"
                    type="button"
                    id="cancel-shopping">
                    Abbrechen
                </button>
            </div>
        </form>
    `;

    document.body.appendChild(dialog);

    dialog.querySelector("#cancel-shopping")
        .addEventListener("click", () => dialog.close());

    dialog.querySelector("form")
        .addEventListener("submit", event => {
            event.preventDefault();

            const name = dialog.querySelector(
                "#shopping-name"
            ).value.trim();

            if (!name) return;

            addShoppingItem(
                name,
                Number(dialog.querySelector(
                    "#shopping-amount"
                ).value),
                dialog.querySelector(
                    "#shopping-unit"
                ).value,
                dialog.querySelector(
                    "#shopping-category"
                ).value
            );

            saveShopping();
            renderShopping();
            dialog.close();
        });

    dialog.addEventListener(
        "close", () => dialog.remove()
    );

    dialog.showModal();
}

function openWeekShoppingDialog() {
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
                    <label class="shopping-day-option">
                        <input type="checkbox"
                            name="shopping-day"
                            value="${key}"
                            checked>

                        <span>
                            ${date.toLocaleDateString(
                                "de-DE",
                                {weekday: "long"}
                            )}
                            · ${shortDate(date)}

                            <span class="recipe-meta">
                                (${count} Gerichte)
                            </span>
                        </span>
                    </label>
                `;
            }).join("")}

            <p class="recipe-meta">
                Die Zutaten werden zu deiner vorhandenen
                Einkaufsliste hinzugefügt.
            </p>

            <div class="planner-dialog-actions">
                <button class="primary-button"
                    type="submit">
                    Zutaten übernehmen
                </button>

                <button class="secondary-button"
                    type="button"
                    id="cancel-week-shopping">
                    Abbrechen
                </button>
            </div>
        </form>
    `;

    document.body.appendChild(dialog);

    dialog.querySelector("#cancel-week-shopping")
        .addEventListener("click", () => dialog.close());

    dialog.querySelector("form")
        .addEventListener("submit", event => {
            event.preventDefault();

            const selectedDays = Array.from(
                dialog.querySelectorAll(
                    'input[name="shopping-day"]:checked'
                )
            ).map(input => input.value);

            if (!selectedDays.length) {
                alert("Bitte wähle mindestens einen Tag aus.");
                return;
            }

            const selectedMeals = mealPlan.filter(
                meal => selectedDays.includes(meal.date)
            );

            if (selectedMeals.some(meal =>
                !recipes.some(recipe =>
                    recipe.id === meal.recipeId
                )
            )) {
                alert(
                    "Mindestens ein geplantes Rezept " +
                    "ist nicht mehr verfügbar."
                );
                return;
            }

            selectedMeals.forEach(meal => {
                const recipe = recipes.find(
                    item => item.id === meal.recipeId
                );

                addRecipeToShopping(
                    recipe, meal.portions
                );
            });

            dialog.close();
            openShoppingPage();
        });

    dialog.addEventListener(
        "close", () => dialog.remove()
    );

    dialog.showModal();
}

document.addEventListener("change", event => {
    const checkbox = event.target.closest(
        "[data-shopping-check]"
    );

    if (!checkbox) return;

    const item = shoppingItems.find(
        item => item.id === checkbox.dataset.shoppingCheck
    );

    if (item) {
        item.checked = checkbox.checked;
        saveShopping();
        renderShopping();
    }
});

document.addEventListener("click", event => {
    const remove = event.target.closest(
        "[data-shopping-remove]"
    );

    if (remove) {
        shoppingItems = shoppingItems.filter(
            item => item.id !==
                remove.dataset.shoppingRemove
        );

        saveShopping();
        renderShopping();
    }

    if (event.target.closest("#add-shopping-item")) {
        openManualShoppingDialog();
    }

    if (event.target.closest("#clear-checked-shopping")) {
        shoppingItems = shoppingItems.filter(
            item => !item.checked
        );

        saveShopping();
        renderShopping();
    }

    if (event.target.closest("#clear-all-shopping")) {
        if (confirm("Die gesamte Einkaufsliste leeren?")) {
            shoppingItems = [];
            saveShopping();
            renderShopping();
        }
    }

    if (event.target.closest(
        'nav button[data-page="shopping"]'
    )) {
        renderShopping();
    }
});

const shoppingOriginalRenderPlanner = renderPlanner;

renderPlanner = function () {
    shoppingOriginalRenderPlanner();

    const oldButton = document.getElementById(
        "planner-shopping"
    );

    if (!oldButton) return;

    const newButton = oldButton.cloneNode(true);
    oldButton.replaceWith(newButton);

    newButton.addEventListener(
        "click", openWeekShoppingDialog
    );

    const hint = newButton.nextElementSibling;

    if (hint) {
        hint.textContent =
            "Wähle einzelne Tage oder die gesamte Woche.";
    }
};

const shoppingOriginalRenderDetail = renderRecipeDetail;

renderRecipeDetail = function () {
    shoppingOriginalRenderDetail();

    const actions = document.createElement("div");
    actions.className = "card";

    const button = document.createElement("button");

    button.className = "primary-button";
    button.textContent = "+ Zur Einkaufsliste hinzufügen";

    button.addEventListener("click", () => {
        addRecipeToShopping(
            activeRecipe, currentPortions
        );

        button.textContent = "✓ Zutaten hinzugefügt";

        setTimeout(() => {
            button.textContent =
                "+ Zur Einkaufsliste hinzufügen";
        }, 1800);
    });

    actions.appendChild(button);

    document.getElementById("recipe-detail")
        .appendChild(actions);
};

renderShopping();
renderPlanner();
