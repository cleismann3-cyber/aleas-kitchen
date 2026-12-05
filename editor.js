
let customRecipes = JSON.parse(
    localStorage.getItem("aleaCustomRecipes") || "[]"
);

let recipeOverrides = JSON.parse(
    localStorage.getItem("aleaRecipeOverrides") || "{}"
);

let hiddenRecipes = JSON.parse(
    localStorage.getItem("aleaHiddenRecipes") || "[]"
);

let baseRecipes = null;

const editorStyle = document.createElement("style");

editorStyle.textContent = `
.recipe-editor {
    background: #FFFEFA;
    color: #354C39;
    border: none;
    border-radius: 22px;
    padding: 22px;
    width: min(90%, 600px);
    max-height: 85vh;
    overflow-y: auto;
    box-sizing: border-box;
}

.recipe-editor::backdrop {
    background: #24352B80;
}

.editor-section {
    background: #F5F1E7;
    border-radius: 14px;
    padding: 15px;
    margin: 18px 0;
}

.editor-section h3 {
    font-family: Georgia, serif;
    font-weight: normal;
    margin: 0 0 15px;
    font-size: 21px;
}

.recipe-editor label {
    display: block;
    font-size: 14px;
    font-weight: 600;
    margin-top: 12px;
}

.recipe-editor input:not([type="checkbox"]),
.recipe-editor textarea,
.recipe-editor select {
    display: block;
    width: 100%;
    box-sizing: border-box;
    background: #FFFEFA;
    border: 1px solid #DED3C2;
    border-radius: 10px;
    padding: 11px;
    margin: 6px 0 12px;
    font: inherit;
    font-size: 16px;
    color: #354C39;
}

.recipe-editor textarea {
    min-height: 85px;
    resize: vertical;
}

.editor-checkboxes {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.editor-checkboxes label {
    display: flex;
    align-items: center;
    gap: 6px;
    background: #FFFEFA;
    padding: 9px 11px;
    border-radius: 10px;
    font-size: 13px;
    font-weight: normal;
    margin: 0;
}

.editor-checkboxes input {
    accent-color: #82977A;
}

.editor-ingredient,
.editor-step {
    background: #FFFEFA;
    padding: 12px;
    border-radius: 12px;
    margin: 12px 0;
}

.editor-amount-grid,
.editor-number-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
}

.editor-remove {
    background: transparent;
    border: none;
    color: #946B60;
    padding: 8px;
    font-size: 13px;
}

.editor-add-recipe {
    width: 100%;
    margin: 12px 0 18px;
    padding: 14px;
    border: none;
    border-radius: 12px;
    background: #354C39;
    color: #FFFEFA;
    font: inherit;
    font-weight: 600;
}

.editor-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 18px;
}

.editor-image-preview {
    width: 100%;
    max-height: 220px;
    object-fit: cover;
    border-radius: 12px;
    margin-top: 12px;
}

.editor-danger {
    background: transparent;
    color: #946B60;
    border: 1px solid #CDB0A7;
    border-radius: 10px;
    padding: 10px 14px;
}

.editor-note {
    font-size: 13px;
    color: #75846D;
    line-height: 1.6;
}

.editor-status {
    color: #946B60;
    font-size: 14px;
    margin-top: 12px;
}
`;

document.head.appendChild(editorStyle);

function savePersonalRecipes(
    nextCustom,
    nextOverrides,
    nextHidden
) {
    const data = [
        ["aleaCustomRecipes", nextCustom],
        ["aleaRecipeOverrides", nextOverrides],
        ["aleaHiddenRecipes", nextHidden]
    ];

    const previous = data.map(([key]) => [
        key, localStorage.getItem(key)
    ]);

    try {
        data.forEach(([key, value]) => {
            localStorage.setItem(
                key, JSON.stringify(value)
            );
        });
    } catch (error) {
        previous.forEach(([key, value]) => {
            if (value === null) {
                localStorage.removeItem(key);
            } else {
                localStorage.setItem(key, value);
            }
        });

        throw error;
    }

    customRecipes = nextCustom;
    recipeOverrides = nextOverrides;
    hiddenRecipes = nextHidden;
}

function mergePersonalRecipes() {
    if (baseRecipes === null) return;

    recipes = [
        ...baseRecipes
            .filter(recipe =>
                !hiddenRecipes.includes(recipe.id)
            )
            .map(recipe =>
                recipeOverrides[recipe.id] || recipe
            ),

        ...customRecipes
    ];
}

function refreshRecipeViews() {
    mergePersonalRecipes();

    renderRecipes();
    renderFavorites();
    renderInspiration();
    renderPlanner();
    renderShopping();
}

function editorRecipeId() {
    return "personal-" +
        Date.now().toString(36) +
        Math.random().toString(36).slice(2);
}

function editorCheckboxes(
    options, selected, name
) {
    return options.map(option => `
        <label>
            <input type="checkbox"
                name="${name}"
                value="${escapeHTML(option)}"
                ${selected.includes(option)
                    ? "checked" : ""}>

            ${escapeHTML(option)}
        </label>
    `).join("");
}

function editorIngredientRow(ingredient = {}) {
    const row = document.createElement("div");

    row.className = "editor-ingredient";

    const group =
        ingredient.category || "Obst & Gemüse";

    const groups = [
        ...new Set([
            ...shoppingCategories,
            group
        ])
    ];

    row.innerHTML = `
        <label>Zutat</label>

        <input class="editor-ingredient-name"
            placeholder="z. B. Cherrytomaten"
            value="${escapeHTML(
                ingredient.name || ""
            )}"
            required>

        <div class="editor-amount-grid">
            <div>
                <label>Menge</label>

                <input class="editor-ingredient-amount"
                    type="number"
                    min="0.001"
                    step="any"
                    value="${ingredient.amount ?? ""}"
                    required>
            </div>

            <div>
                <label>Einheit</label>

                <input class="editor-ingredient-unit"
                    placeholder="g, ml, EL ..."
                    value="${escapeHTML(
                        ingredient.unit || ""
                    )}">
            </div>
        </div>

        <label>Einkaufsbereich</label>

        <select class="editor-ingredient-category">
            ${groups.map(category => `
                <option
                    value="${escapeHTML(category)}"
                    ${category === group
                        ? "selected" : ""}>
                    ${escapeHTML(category)}
                </option>
            `).join("")}
        </select>

        <button type="button"
            class="editor-remove">
            ✕ Zutat entfernen
        </button>
    `;

    row.querySelector(".editor-remove")
        .addEventListener("click", () => {
            row.remove();
        });

    return row;
}

function editorInstructionRow(instruction = "") {
    const row = document.createElement("div");

    row.className = "editor-step";

    row.innerHTML = `
        <textarea
            class="editor-instruction"
            placeholder="Zubereitungsschritt beschreiben ..."
            required>${escapeHTML(instruction)}</textarea>

        <button type="button"
            class="editor-remove">
            ✕ Schritt entfernen
        </button>
    `;

    row.querySelector(".editor-remove")
        .addEventListener("click", () => {
            row.remove();
        });

    return row;
}

function compressRecipeImage(file) {
    return new Promise((resolve, reject) => {
        if (!file.type.startsWith("image/")) {
            reject(new Error("Keine Bilddatei."));
            return;
        }

        const reader = new FileReader();

        reader.onerror = reject;

        reader.onload = () => {
            const image = new Image();

            image.onerror = reject;

            image.onload = () => {
                const maxSize = 800;

                const factor = Math.min(
                    1,
                    maxSize / Math.max(
                        image.width,
                        image.height
                    )
                );

                const canvas =
                    document.createElement("canvas");

                canvas.width = Math.max(
                    1, Math.round(image.width * factor)
                );

                canvas.height = Math.max(
                    1, Math.round(image.height * factor)
                );

                const context = canvas.getContext("2d");

                context.fillStyle = "#FFFEFA";

                context.fillRect(
                    0, 0,
                    canvas.width, canvas.height
                );

                context.drawImage(
                    image,
                    0, 0,
                    canvas.width, canvas.height
                );

                resolve(
                    canvas.toDataURL("image/jpeg", 0.7)
                );
            };

            image.src = reader.result;
        };

        reader.readAsDataURL(file);
    });
}

const editorOriginalSafeURL = safeURL;

safeURL = function (value) {
    if (
        typeof value === "string" &&
        /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/
            .test(value)
    ) {
        return value;
    }

    return editorOriginalSafeURL(value);
};

function openRecipeEditor(recipe = null) {
    document.getElementById("recipe-editor")?.remove();

    const dialog = document.createElement("dialog");

    dialog.id = "recipe-editor";
    dialog.className = "recipe-editor";

    let imageData = recipe?.image || "";
    let imageLoading = false;

    const nutrition = recipe?.nutrition || {};

    dialog.innerHTML = `
        <h2>
            ${recipe
                ? "Rezept bearbeiten"
                : "Neues Rezept"}
        </h2>

        <p class="editor-note">
            Gestalte dein persönliches Kochbuch.
            Deine Änderungen bleiben auf diesem Gerät.
        </p>

        <form id="recipe-editor-form">

            <div class="editor-section">
                <h3>Grundinformationen</h3>

                <label>Rezeptname</label>

                <input id="editor-name"
                    value="${escapeHTML(
                        recipe?.name || ""
                    )}"
                    required>

                <label>Beschreibung</label>

                <textarea
                    id="editor-description"
                    placeholder="Was macht dieses Rezept besonders?"
                >${escapeHTML(
                    recipe?.description || ""
                )}</textarea>

                <div class="editor-number-grid">
                    <div>
                        <label>Zeit in Minuten</label>

                        <input id="editor-time"
                            type="number"
                            min="1"
                            step="1"
                            value="${recipe?.time || 30}"
                            required>
                    </div>

                    <div>
                        <label>Preis pro Portion (€)</label>

                        <input id="editor-cost"
                            type="number"
                            min="0"
                            step="0.01"
                            value="${recipe?.cost ?? 2}"
                            required>
                    </div>
                </div>

                <label>Grundanzahl Portionen</label>

                <input id="editor-portions"
                    type="number"
                    min="1"
                    max="20"
                    step="1"
                    value="${recipe?.portions || 2}"
                    required>
            </div>

            <div class="editor-section">
                <h3>Rezeptbild</h3>

                <input id="editor-image"
                    type="file"
                    accept="image/*">

                <img id="editor-image-preview"
                    class="editor-image-preview"
                    alt="Rezeptbild"
                    hidden>

                <button type="button"
                    class="editor-remove"
                    id="editor-remove-image">
                    Bild entfernen
                </button>

                <p class="editor-note">
                    Bilder werden automatisch verkleinert,
                    um Speicherplatz zu sparen.
                </p>
            </div>

            <div class="editor-section">
                <h3>Kategorien</h3>

                <div class="editor-checkboxes">
                    ${editorCheckboxes(
                        categories,
                        recipe?.categories || [],
                        "editor-category"
                    )}
                </div>
            </div>
<div class="editor-section">
    <h3>Länderküche</h3>

    <div class="editor-checkboxes">
        ${editorCheckboxes(
            cuisineOptions,
            recipe?.cuisines || [],
            "editor-cuisine"
        )}
    </div>
</div>
            <div class="editor-section">
                <h3>Eigenschaften</h3>

                <div class="editor-checkboxes">
                    ${editorCheckboxes(
                        tags,
                        recipe?.tags || [],
                        "editor-tag"
                    )}
                </div>
            </div>

            <div class="editor-section">
                <h3>Zutaten</h3>

                <p class="editor-note">
                    Mengen für die oben angegebene
                    Grundanzahl an Portionen.
                </p>

                <div id="editor-ingredients"></div>

                <button type="button"
                    class="secondary-button"
                    id="editor-add-ingredient">
                    + Zutat hinzufügen
                </button>
            </div>

            <div class="editor-section">
                <h3>Zubereitung</h3>

                <div id="editor-instructions"></div>

                <button type="button"
                    class="secondary-button"
                    id="editor-add-step">
                    + Schritt hinzufügen
                </button>
            </div>

            <div class="editor-section">
                <h3>Nährwerte (optional)</h3>

                <p class="editor-note">
                    Angaben pro Portion.
                </p>

                <div class="editor-number-grid">
                    <div>
                        <label>Kalorien (kcal)</label>

                        <input id="editor-calories"
                            type="number"
                            min="0"
                            step="any"
                            value="${nutrition.calories ?? ""}">
                    </div>

                    <div>
                        <label>Protein (g)</label>

                        <input id="editor-protein"
                            type="number"
                            min="0"
                            step="any"
                            value="${nutrition.protein ?? ""}">
                    </div>

                    <div>
                        <label>Kohlenhydrate (g)</label>

                        <input id="editor-carbs"
                            type="number"
                            min="0"
                            step="any"
                            value="${nutrition.carbs ?? ""}">
                    </div>

                    <div>
                        <label>Fett (g)</label>

                        <input id="editor-fat"
                            type="number"
                            min="0"
                            step="any"
                            value="${nutrition.fat ?? ""}">
                    </div>
                </div>
            </div>

            <div class="editor-section">
                <h3>Rezeptquelle (optional)</h3>

                <label>Link zum Originalrezept</label>

                <input id="editor-source"
                    type="url"
                    placeholder="https://..."
                    value="${escapeHTML(
                        recipe?.source || ""
                    )}">
            </div>

            <div id="editor-status"
                class="editor-status"
                role="status">
            </div>

            <div class="editor-actions">
                <button type="submit"
                    class="primary-button"
                    id="editor-save">
                    Rezept speichern
                </button>

                <button type="button"
                    class="secondary-button"
                    id="editor-cancel">
                    Abbrechen
                </button>
            </div>
        </form>
    `;

    document.body.appendChild(dialog);

    const get = id =>
        dialog.querySelector("#" + id);

    const ingredientContainer =
        get("editor-ingredients");

    const instructionContainer =
        get("editor-instructions");

    const initialIngredients =
        recipe?.ingredients?.length
            ? recipe.ingredients
            : [{}];

    initialIngredients.forEach(ingredient => {
        ingredientContainer.appendChild(
            editorIngredientRow(ingredient)
        );
    });

    const initialInstructions =
        recipe?.instructions?.length
            ? recipe.instructions
            : [""];

    initialInstructions.forEach(instruction => {
        instructionContainer.appendChild(
            editorInstructionRow(instruction)
        );
    });

    get("editor-add-ingredient")
        .addEventListener("click", () => {
            ingredientContainer.appendChild(
                editorIngredientRow()
            );
        });

    get("editor-add-step")
        .addEventListener("click", () => {
            instructionContainer.appendChild(
                editorInstructionRow()
            );
        });

    function updateImagePreview() {
        const preview = get("editor-image-preview");

        preview.hidden = !imageData;

        if (imageData) {
            preview.src = safeURL(imageData);
        } else {
            preview.removeAttribute("src");
        }
    }

    updateImagePreview();

    get("editor-image")
        .addEventListener("change", async event => {
            const file = event.target.files[0];

            if (!file) return;

            imageLoading = true;

            get("editor-save").disabled = true;
            get("editor-remove-image").disabled = true;
            get("editor-image").disabled = true;

            get("editor-status").textContent =
                "Bild wird verarbeitet ...";

            try {
                imageData =
                    await compressRecipeImage(file);

                updateImagePreview();

                get("editor-status").textContent = "";
            } catch (error) {
                get("editor-status").textContent =
                    "Das Bild konnte nicht geladen werden. " +
                    "Bitte versuche es mit JPG oder PNG.";
            } finally {
                imageLoading = false;

                get("editor-save").disabled = false;
                get("editor-remove-image").disabled = false;
                get("editor-image").disabled = false;
            }
        });

    get("editor-remove-image")
        .addEventListener("click", () => {
            imageData = "";
            get("editor-image").value = "";
            updateImagePreview();
        });

    get("editor-cancel")
        .addEventListener("click", () => {
            dialog.close();
        });

    get("recipe-editor-form")
        .addEventListener("submit", event => {
            event.preventDefault();

            if (imageLoading) return;

            const selectedCategories = Array.from(
                dialog.querySelectorAll(
                    'input[name="editor-category"]:checked'
                )
            ).map(input => input.value);

            const selectedTags = Array.from(
                dialog.querySelectorAll(
                    'input[name="editor-tag"]:checked'
                )
            ).map(input => input.value);

            const ingredients = Array.from(
                dialog.querySelectorAll(
                    ".editor-ingredient"
                )
            ).map(row => ({
                name: row.querySelector(
                    ".editor-ingredient-name"
                ).value.trim(),

                amount: Number(row.querySelector(
                    ".editor-ingredient-amount"
                ).value),

                unit: row.querySelector(
                    ".editor-ingredient-unit"
                ).value.trim(),

                category: row.querySelector(
                    ".editor-ingredient-category"
                ).value
            }));

            const instructions = Array.from(
                dialog.querySelectorAll(
                    ".editor-instruction"
                )
            ).map(input => input.value.trim())
                .filter(Boolean);

            const name =
                get("editor-name").value.trim();

            const status = get("editor-status");

            if (!name) {
                status.textContent =
                    "Bitte gib einen Rezeptnamen ein.";
                return;
            }

            if (!selectedCategories.length) {
                status.textContent =
                    "Bitte wähle mindestens eine Kategorie.";
                return;
            }

            if (
                !ingredients.length ||
                ingredients.some(item => !item.name)
            ) {
                status.textContent =
                    "Bitte gib mindestens eine gültige Zutat ein.";
                return;
            }

            if (!instructions.length) {
                status.textContent =
                    "Bitte gib mindestens einen Zubereitungsschritt ein.";
                return;
            }

            const optionalNumber = id => {
                const value = get(id).value;

                return value === ""
                    ? null
                    : Number(value);
            };

            const newRecipe = {
                id: recipe?.id || editorRecipeId(),

                name,

                description:
                    get("editor-description").value.trim(),

                image: imageData,

                time: Number(
                    get("editor-time").value
                ),

                cost: Number(
                    get("editor-cost").value
                ),

                portions: Number(
                    get("editor-portions").value
                ),

                categories: selectedCategories,
cuisines: Array.from(
    dialog.querySelectorAll(
        'input[name="editor-cuisine"]:checked'
    )
).map(input => input.value),
                tags: selectedTags,

                ingredients,

                instructions,

                nutrition: {
                    calories: optionalNumber(
                        "editor-calories"
                    ),

                    protein: optionalNumber(
                        "editor-protein"
                    ),

                    carbs: optionalNumber(
                        "editor-carbs"
                    ),

                    fat: optionalNumber(
                        "editor-fat"
                    )
                },

                source:
                    get("editor-source").value.trim()
            };

            const nextCustom = [...customRecipes];

            const nextOverrides = {
                ...recipeOverrides
            };

            const isBaseRecipe = baseRecipes.some(
                item => item.id === newRecipe.id
            );

            if (isBaseRecipe) {
                nextOverrides[newRecipe.id] = newRecipe;
            } else {
                const index = nextCustom.findIndex(
                    item => item.id === newRecipe.id
                );

                if (index >= 0) {
                    nextCustom[index] = newRecipe;
                } else {
                    nextCustom.push(newRecipe);
                }
            }

            try {
                savePersonalRecipes(
                    nextCustom,
                    nextOverrides,
                    hiddenRecipes
                );
            } catch (error) {
                status.textContent =
                    "Speichern fehlgeschlagen. " +
                    "Möglicherweise ist der Gerätespeicher voll. " +
                    "Versuche es mit einem kleineren Bild.";

                return;
            }

            dialog.close();

            refreshRecipeViews();

            openRecipe(newRecipe.id);
        });

    dialog.addEventListener(
        "close", () => dialog.remove()
    );

    dialog.showModal();
}

function deletePersonalRecipe(recipe) {
    const isBaseRecipe = baseRecipes.some(
        item => item.id === recipe.id
    );

    const planned = mealPlan.some(
        meal => meal.recipeId === recipe.id
    );

    const message = isBaseRecipe
        ? "Dieses Rezept aus deinem Kochbuch ausblenden?"
        : "Dieses persönliche Rezept endgültig löschen?";

    const warning = planned
        ? "\n\nDas Rezept wird auch aus deinem Wochenplan entfernt."
        : "";

    if (!confirm(message + warning)) return;

    const nextCustom = customRecipes.filter(
        item => item.id !== recipe.id
    );

    const nextOverrides = {
        ...recipeOverrides
    };

    delete nextOverrides[recipe.id];

    const nextHidden = isBaseRecipe
        ? [...new Set([...hiddenRecipes, recipe.id])]
        : [...hiddenRecipes];

    try {
        savePersonalRecipes(
            nextCustom,
            nextOverrides,
            nextHidden
        );
    } catch (error) {
        alert("Die Änderung konnte nicht gespeichert werden.");
        return;
    }

    favorites = favorites.filter(
        id => id !== recipe.id
    );

    localStorage.setItem(
        "aleaFavorites",
        JSON.stringify(favorites)
    );

    mealPlan = mealPlan.filter(
        meal => meal.recipeId !== recipe.id
    );

    saveMealPlan();

    closeRecipe();
    refreshRecipeViews();
}

function resetRecipeOverride(recipeId) {
    if (!confirm(
        "Deine Änderungen verwerfen und das Originalrezept wiederherstellen?"
    )) return;

    const nextOverrides = {
        ...recipeOverrides
    };

    delete nextOverrides[recipeId];

    try {
        savePersonalRecipes(
            customRecipes,
            nextOverrides,
            hiddenRecipes
        );
    } catch (error) {
        alert("Das Rezept konnte nicht wiederhergestellt werden.");
        return;
    }

    refreshRecipeViews();
    openRecipe(recipeId);
}

function restoreHiddenRecipes() {
    if (!confirm(
        "Alle ausgeblendeten Originalrezepte wieder anzeigen?"
    )) return;

    try {
        savePersonalRecipes(
            customRecipes,
            recipeOverrides,
            []
        );
    } catch (error) {
        alert("Die Rezepte konnten nicht wiederhergestellt werden.");
        return;
    }

    refreshRecipeViews();
}

function renderEditorControls() {
    const overview =
        document.getElementById("recipe-overview");

    if (!overview) return;

    document.getElementById(
        "editor-overview-controls"
    )?.remove();

    const panel = document.createElement("div");

    panel.id = "editor-overview-controls";

    panel.innerHTML = `
        <button class="editor-add-recipe"
            id="editor-new-recipe">
            + Eigenes Rezept hinzufügen
        </button>

        ${hiddenRecipes.length ? `
            <button class="secondary-button"
                id="editor-restore-hidden">
                Ausgeblendete Rezepte wiederherstellen
                (${hiddenRecipes.length})
            </button>
        ` : ""}
    `;

    const heading = overview.querySelector("h2");

    if (heading) {
        heading.after(panel);
    } else {
        overview.prepend(panel);
    }

    panel.querySelector("#editor-new-recipe")
        .addEventListener("click", () => {
            if (baseRecipes === null) {
                alert("Die Rezepte werden noch geladen.");
                return;
            }

            openRecipeEditor();
        });

    panel.querySelector("#editor-restore-hidden")
        ?.addEventListener(
            "click", restoreHiddenRecipes
        );
}

const editorOriginalRenderRecipes = renderRecipes;

renderRecipes = function () {
    if (baseRecipes === null) {
        baseRecipes = [...recipes];

        mergePersonalRecipes();
    }

    editorOriginalRenderRecipes();
    renderEditorControls();
};

const editorOriginalRenderDetail = renderRecipeDetail;

renderRecipeDetail = function () {
    editorOriginalRenderDetail();

    if (!activeRecipe) return;

    const recipe = activeRecipe;

    const isBaseRecipe = baseRecipes?.some(
        item => item.id === recipe.id
    );

    const isModified = Boolean(
        recipeOverrides[recipe.id]
    );

    const panel = document.createElement("div");

    panel.className = "card";

    panel.innerHTML = `
        <h3>Rezept verwalten</h3>

        <p class="editor-note">
            ${isBaseRecipe
                ? isModified
                    ? "Persönlich angepasstes Originalrezept"
                    : "Rezept aus Alea's Kitchen"
                : "Dein eigenes Rezept"}
        </p>

        <div class="editor-actions">
            <button class="secondary-button"
                id="editor-edit-recipe">
                ✎ Rezept bearbeiten
            </button>

            ${isModified ? `
                <button class="secondary-button"
                    id="editor-reset-recipe">
                    Original wiederherstellen
                </button>
            ` : ""}

            <button class="editor-danger"
                id="editor-delete-recipe">
                ${isBaseRecipe
                    ? "Rezept ausblenden"
                    : "Rezept löschen"}
            </button>
        </div>
    `;

    document.getElementById("recipe-detail")
        .appendChild(panel);

    panel.querySelector("#editor-edit-recipe")
        .addEventListener("click", () => {
            openRecipeEditor(recipe);
        });

    panel.querySelector("#editor-delete-recipe")
        .addEventListener("click", () => {
            deletePersonalRecipe(recipe);
        });

    panel.querySelector("#editor-reset-recipe")
        ?.addEventListener("click", () => {
            resetRecipeOverride(recipe.id);
        });

    const nutritionValues = [
        ["Kalorien", recipe.nutrition?.calories],
        ["Protein", recipe.nutrition?.protein],
        ["Kohlenhydrate", recipe.nutrition?.carbs],
        ["Fett", recipe.nutrition?.fat]
    ];

    const hasMissingNutrition =
        nutritionValues.some(([, value]) =>
            value === null || value === undefined
        );

    if (hasMissingNutrition) {
        const grid = document.querySelector(
            "#recipe-detail .nutrition-grid"
        );

        if (grid) {
            grid.innerHTML = nutritionValues.map(
                ([label, value], index) => `
                    <div class="nutrition-value">
                        <strong>
                            ${value == null
                                ? "–"
                                : formatAmount(value) +
                                    (index === 0
                                        ? " kcal" : " g")}
                        </strong>
                        <div>${label}</div>
                    </div>
                `
            ).join("");
        }
    }
};

if (recipes.length) {
    baseRecipes = [...recipes];
    refreshRecipeViews();
}
