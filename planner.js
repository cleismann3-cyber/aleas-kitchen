
let weekOffset = 0;
let mealPlan = JSON.parse(
    localStorage.getItem("aleaMealPlan") || "[]"
);

const plannerStyle = document.createElement("style");

plannerStyle.textContent = `
.week-navigation {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin: 20px 0;
}

.week-navigation button {
    background: #E5EBE1;
    color: var(--green);
    border: none;
    border-radius: 12px;
    width: 44px;
    height: 44px;
    font-size: 22px;
}

.week-label {
    text-align: center;
    font-weight: 600;
}

.planner-day {
    background: var(--white);
    border-radius: 18px;
    padding: 18px;
    margin: 12px 0;
}

.planner-day.today {
    border: 2px solid var(--sage);
}

.day-heading {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
}

.day-heading h3 {
    font-family: Georgia, serif;
    font-weight: normal;
    margin: 0;
    font-size: 22px;
}

.day-date {
    font-size: 12px;
    color: #75846D;
    margin-top: 5px;
}

.add-meal {
    background: #E5EBE1;
    color: var(--green);
    border: none;
    border-radius: 12px;
    padding: 10px 14px;
}

.planned-meal {
    background: var(--cream);
    border-radius: 12px;
    padding: 14px;
    margin-top: 12px;
}

.meal-title {
    font-weight: 600;
    line-height: 1.5;
}

.meal-controls {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 12px;
}

.meal-controls button {
    background: var(--white);
    border: 1px solid var(--sand);
    color: var(--green);
    border-radius: 8px;
    padding: 7px 12px;
}

.planner-empty {
    font-size: 13px;
    color: #75846D;
    margin: 14px 0 0;
}

.planner-dialog {
    background: var(--white);
    color: var(--green);
    border: none;
    border-radius: 22px;
    padding: 24px;
    width: min(90%, 450px);
    max-height: 85vh;
    overflow-y: auto;
}

.planner-dialog::backdrop {
    background: #24352B80;
}

.planner-dialog input,
.planner-dialog select {
    display: block;
    width: 100%;
    padding: 12px;
    margin: 8px 0 18px;
    border: 1px solid var(--sand);
    border-radius: 10px;
    background: var(--cream);
    color: var(--green);
    font: inherit;
}

.planner-dialog label {
    font-size: 14px;
    font-weight: 600;
}

.planner-dialog-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
}

.planner-summary {
    background: #E5EBE1;
    border-radius: 16px;
    padding: 18px;
    margin-top: 20px;
}
`;

document.head.appendChild(plannerStyle);

function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1)
        .padStart(2, "0");
    const day = String(date.getDate())
        .padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getWeekDates() {
    const monday = new Date();
    monday.setHours(12, 0, 0, 0);

    const weekday = (monday.getDay() + 6) % 7;

    monday.setDate(
        monday.getDate() - weekday + weekOffset * 7
    );

    return Array.from({length: 7}, (_, index) => {
        const date = new Date(monday);
        date.setDate(monday.getDate() + index);
        return date;
    });
}

function shortDate(date) {
    return date.toLocaleDateString("de-DE", {
        day: "2-digit",
        month: "2-digit"
    });
}

function saveMealPlan() {
    localStorage.setItem(
        "aleaMealPlan",
        JSON.stringify(mealPlan)
    );
}

function changeWeek(direction) {
    weekOffset += direction;
    renderPlanner();
}

function renderPlanner() {
    const dates = getWeekDates();
    const today = dateKey(new Date());

    const weekMeals = mealPlan.filter(meal =>
        dates.some(date => dateKey(date) === meal.date)
    );

    const weekLabel =
        weekOffset === 0 ? "Diese Woche" :
        weekOffset === 1 ? "Nächste Woche" :
        weekOffset === -1 ? "Letzte Woche" :
        "Wochenübersicht";

    document.getElementById("planner").innerHTML = `
        <h2>Dein Wochenplaner</h2>

        <p class="recipe-meta">
            Plane deine Lieblingsgerichte ganz flexibel.
        </p>

        <div class="week-navigation">
            <button onclick="changeWeek(-1)"
                aria-label="Vorherige Woche">‹</button>

            <div class="week-label">
                ${weekLabel}
                <div class="day-date">
                    ${shortDate(dates[0])} –
                    ${shortDate(dates[6])}
                    ${dates[6].getFullYear()}
                </div>
            </div>

            <button onclick="changeWeek(1)"
                aria-label="Nächste Woche">›</button>
        </div>

        ${weekOffset !== 0 ? `
            <button class="secondary-button"
                onclick="weekOffset=0; renderPlanner()">
                Zur aktuellen Woche
            </button>
        ` : ""}

        ${dates.map(date => {
            const key = dateKey(date);

            const meals = mealPlan.filter(
                meal => meal.date === key
            );

            return `
                <div class="planner-day
                    ${key === today ? "today" : ""}">

                    <div class="day-heading">
                        <div>
                            <h3>
                                ${date.toLocaleDateString(
                                    "de-DE",
                                    {weekday: "long"}
                                )}
                            </h3>

                            <div class="day-date">
                                ${shortDate(date)}
                                ${key === today ? " · Heute" : ""}
                            </div>
                        </div>

                        <button class="add-meal"
                            data-add-date="${key}">
                            + Rezept
                        </button>
                    </div>

                    ${meals.length
                        ? meals.map(plannedMealCard).join("")
                        : `<p class="planner-empty">
                            Noch nichts geplant.
                           </p>`}
                </div>
            `;
        }).join("")}

        <div class="planner-summary">
            <strong>Deine Woche im Überblick</strong>

            <p>
                ${weekMeals.length} geplante Gerichte ·
                ${weekMeals.reduce(
                    (sum, meal) => sum + meal.portions, 0
                )} Portionen
            </p>

            <button class="primary-button"
                id="planner-shopping"
                ${weekMeals.length ? "" : "disabled"}>
                Einkaufsliste erstellen
            </button>

            <p class="recipe-meta">
                Die Einkaufsfunktion wird im nächsten
                Entwicklungsschritt aktiviert.
            </p>
        </div>
    `;

    document.getElementById("planner-shopping")
        .addEventListener("click", () => {
            alert(
                "Die automatische Einkaufsliste " +
                "wird bald ergänzt."
            );
        });
}

function plannedMealCard(meal) {
    const recipe = recipes.find(
        item => item.id === meal.recipeId
    );

    return `
        <div class="planned-meal">
            <div class="meal-title">
                ${escapeHTML(
                    recipe ? recipe.name : "Entferntes Rezept"
                )}
            </div>

            <div class="recipe-meta">
                ${meal.portions}
                ${meal.portions === 1 ? "Portion" : "Portionen"}
                ${recipe ? ` · ${recipe.time} Min.` : ""}
            </div>

            <div class="meal-controls">
                <button data-edit-meal="${escapeHTML(meal.id)}">
                    Bearbeiten
                </button>

                ${recipe ? `
                    <button
                        data-recipe="${escapeHTML(recipe.id)}">
                        Rezept
                    </button>
                ` : ""}

                <button
                    data-remove-meal="${escapeHTML(meal.id)}"
                    aria-label="Gericht entfernen">
                    ✕
                </button>
            </div>
        </div>
    `;
}

function openMealDialog(date, recipeId = "", mealId = "") {
    if (!recipes.length) {
        alert("Es sind noch keine Rezepte verfügbar.");
        return;
    }

    const existing = mealPlan.find(
        meal => meal.id === mealId
    );

    const selectedRecipe =
        existing?.recipeId || recipeId || recipes[0].id;

    const recipe = recipes.find(
        item => item.id === selectedRecipe
    );

    const portions =
        existing?.portions ||
        (recipeId && activeRecipe?.id === recipeId
            ? currentPortions
            : recipe?.portions || 2);

    document.getElementById("meal-dialog")?.remove();

    const dialog = document.createElement("dialog");
    dialog.id = "meal-dialog";
    dialog.className = "planner-dialog";

    dialog.innerHTML = `
        <h2>
            ${existing ? "Gericht bearbeiten" : "Gericht planen"}
        </h2>

        <form id="meal-form">

            <label for="meal-recipe">Rezept</label>

            <select id="meal-recipe" required>
                ${recipes.map(item => `
                    <option
                        value="${escapeHTML(item.id)}"
                        ${item.id === selectedRecipe
                            ? "selected" : ""}>
                        ${escapeHTML(item.name)}
                    </option>
                `).join("")}
            </select>

            <label for="meal-date">Tag</label>

            <input id="meal-date"
                type="date"
                value="${escapeHTML(existing?.date || date)}"
                required>

            <label for="meal-portions">Portionen</label>

            <input id="meal-portions"
                type="number"
                min="1"
                max="20"
                step="1"
                value="${portions}"
                required>

            <div class="planner-dialog-actions">
                <button class="primary-button"
                    type="submit">
                    Speichern
                </button>

                <button class="secondary-button"
                    type="button"
                    id="cancel-meal">
                    Abbrechen
                </button>
            </div>

        </form>
    `;

    document.body.appendChild(dialog);

    dialog.querySelector("#cancel-meal")
        .addEventListener("click", () => dialog.close());

    dialog.querySelector("#meal-recipe")
        .addEventListener("change", event => {
            const chosen = recipes.find(
                item => item.id === event.target.value
            );

            if (chosen) {
                dialog.querySelector("#meal-portions")
                    .value = chosen.portions;
            }
        });

    dialog.querySelector("#meal-form")
        .addEventListener("submit", event => {
            event.preventDefault();

            const meal = {
                id: existing?.id ||
                    Date.now().toString(36) +
                    Math.random().toString(36).slice(2),
                recipeId: dialog.querySelector(
                    "#meal-recipe"
                ).value,
                date: dialog.querySelector(
                    "#meal-date"
                ).value,
                portions: Number(dialog.querySelector(
                    "#meal-portions"
                ).value)
            };

            if (existing) {
                mealPlan = mealPlan.map(item =>
                    item.id === existing.id ? meal : item
                );
            } else {
                mealPlan.push(meal);
            }

            saveMealPlan();
            renderPlanner();
            dialog.close();
        });

    dialog.addEventListener("close", () => dialog.remove());

    dialog.showModal();
}

document.addEventListener("click", event => {
    const add = event.target.closest("[data-add-date]");
    const edit = event.target.closest("[data-edit-meal]");
    const remove = event.target.closest("[data-remove-meal]");

    if (add) {
        openMealDialog(add.dataset.addDate);
    }

    if (edit) {
        const meal = mealPlan.find(
            item => item.id === edit.dataset.editMeal
        );

        if (meal) {
            openMealDialog(
                meal.date, meal.recipeId, meal.id
            );
        }
    }

    if (remove) {
        if (confirm("Dieses Gericht aus dem Plan entfernen?")) {
            mealPlan = mealPlan.filter(
                item => item.id !== remove.dataset.removeMeal
            );

            saveMealPlan();
            renderPlanner();
        }
    }

    if (event.target.closest('nav button[data-page="planner"]')) {
        renderPlanner();
    }
});

const originalRenderRecipeDetail = renderRecipeDetail;

renderRecipeDetail = function () {
    originalRenderRecipeDetail();

    const actions = document.createElement("div");
    actions.className = "card";

    const button = document.createElement("button");
    button.className = "primary-button";
    button.textContent = "+ Zum Wochenplan hinzufügen";

    button.addEventListener("click", () => {
        openMealDialog(
            dateKey(new Date()),
            activeRecipe.id
        );
    });

    actions.appendChild(button);

    document.getElementById("recipe-detail")
        .appendChild(actions);
};

renderPlanner();

const originalOpenMealDialog = openMealDialog;

openMealDialog = function (...args) {
    originalOpenMealDialog(...args);

    const dialog = document.getElementById("meal-dialog");

    if (!dialog) return;

    const select = dialog.querySelector("#meal-recipe");
    const selectedValue = select.value;

    const sortedOptions = Array.from(select.options)
        .sort((a, b) =>
            a.text.localeCompare(b.text, "de")
        );

    select.replaceChildren(...sortedOptions);
    select.value = selectedValue;

    const searchLabel = document.createElement("label");
    searchLabel.htmlFor = "meal-search";
    searchLabel.textContent = "Rezept suchen";

    const searchInput = document.createElement("input");
    searchInput.id = "meal-search";
    searchInput.type = "search";
    searchInput.placeholder = "Rezeptname eingeben ...";
    searchInput.autocomplete = "off";

    const recipeLabel = dialog.querySelector(
        'label[for="meal-recipe"]'
    );

    recipeLabel.before(searchLabel, searchInput);

    select.size = Math.min(5, sortedOptions.length);
    select.style.height = "auto";

    searchInput.addEventListener("input", () => {
        const query = searchInput.value
            .trim()
            .toLocaleLowerCase("de");

        const previousValue = select.value;

        const matches = sortedOptions.filter(option =>
            option.text.toLocaleLowerCase("de")
                .includes(query)
        );

        select.replaceChildren(...matches);

        if (matches.length === 0) {
            const empty = new Option(
                "Keine passenden Rezepte", ""
            );

            empty.disabled = true;
            empty.selected = true;
            select.appendChild(empty);
        } else {
            select.value = matches.some(
                option => option.value === previousValue
            ) ? previousValue : matches[0].value;
        }

        select.size = Math.max(
            2, Math.min(5, matches.length)
        );

        dialog.querySelector(
            'button[type="submit"]'
        ).disabled = matches.length === 0;

        if (select.value !== previousValue) {
            select.dispatchEvent(new Event("change"));
        }
    });
};

