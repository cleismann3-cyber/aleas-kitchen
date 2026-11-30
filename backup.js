
const backupKeys = [
    "aleaCustomRecipes",
    "aleaRecipeOverrides",
    "aleaHiddenRecipes",
    "aleaFavorites",
    "aleaMealPlan",
    "aleaShopping",
    "aleaPantry"
];

const backupStyle = document.createElement("style");

backupStyle.textContent = `
.backup-panel {
    margin-top: 24px;
}

.backup-panel summary {
    cursor: pointer;
    font-weight: 600;
    color: #354C39;
    padding: 5px 0;
}

.backup-description {
    font-size: 14px;
    line-height: 1.6;
    color: #75846D;
    margin: 14px 0;
}

.backup-actions {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 15px;
}

.backup-button {
    width: 100%;
    padding: 13px;
    border-radius: 12px;
    border: 1px solid #A8B5A2;
    background: #FFFEFA;
    color: #354C39;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
}

.backup-button-primary {
    background: #354C39;
    color: #FFFEFA;
    border-color: #354C39;
}

.backup-status {
    font-size: 13px;
    line-height: 1.6;
    margin-top: 12px;
    color: #75846D;
}

.backup-status.error {
    color: #946B60;
}

.backup-date {
    font-size: 12px;
    color: #75846D;
    margin-top: 12px;
}
`;

document.head.appendChild(backupStyle);

function backupDefault(key) {
    return key === "aleaRecipeOverrides"
        ? {}
        : [];
}

function createBackupData() {
    const data = {};

    backupKeys.forEach(key => {
        const saved = localStorage.getItem(key);

        data[key] = saved === null
            ? backupDefault(key)
            : JSON.parse(saved);
    });

    return {
        app: "AleasKitchen",
        version: 1,
        createdAt: new Date().toISOString(),
        data
    };
}

function backupFilename() {
    const date = new Date();

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `Aleas-Kitchen-Backup-${year}-${month}-${day}.json`;
}

function showBackupStatus(message, error = false) {
    const status = document.getElementById(
        "backup-status"
    );

    if (!status) return;

    status.textContent = message;
    status.classList.toggle("error", error);
}

function updateBackupDate() {
    const element = document.getElementById(
        "backup-date"
    );

    if (!element) return;

    const saved = localStorage.getItem(
        "aleaLastBackup"
    );

    if (!saved) {
        element.textContent =
            "Noch keine Sicherung erstellt.";
        return;
    }

    const date = new Date(saved);

    element.textContent =
        "Letzter Sicherungsexport: " +
        date.toLocaleString("de-DE");
}

function recordBackupExport() {
    try {
        localStorage.setItem(
            "aleaLastBackup",
            new Date().toISOString()
        );

        updateBackupDate();
    } catch (error) {
        // Die Sicherungsdatei wurde trotzdem erstellt.
    }
}

async function downloadBackup() {
    try {
        const backup = createBackupData();

        const content = JSON.stringify(
            backup, null, 2
        );

        const blob = new Blob(
            [content],
            { type: "application/json" }
        );

        const filename = backupFilename();

        const file = new File(
            [blob],
            filename,
            { type: "application/json" }
        );

        // Auf dem iPhone das Teilen-Menü nutzen,
        // sofern das Teilen von Dateien unterstützt wird.

        if (
            navigator.share &&
            navigator.canShare &&
            navigator.canShare({ files: [file] })
        ) {
            try {
                await navigator.share({
                    files: [file],
                    title: "Alea's Kitchen – Backup"
                });

                recordBackupExport();

                showBackupStatus(
                    "Sicherungsdatei wurde übergeben."
                );

                return;
            } catch (error) {
                if (error.name === "AbortError") {
                    return;
                }
            }
        }

        // Alternativ die Datei herunterladen.

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = filename;

        document.body.appendChild(link);

        link.click();
        link.remove();

        setTimeout(() => {
            URL.revokeObjectURL(url);
        }, 60000);

        recordBackupExport();

        showBackupStatus(
            "Download gestartet. Bewahre die " +
            "Sicherungsdatei an einem sicheren Ort auf."
        );

    } catch (error) {
        showBackupStatus(
            "Die Sicherung konnte nicht erstellt werden.",
            true
        );
    }
}

function isBackupObject(value) {
    return value !== null &&
        typeof value === "object" &&
        !Array.isArray(value);
}

function isBackupString(value) {
    return typeof value === "string";
}

function isBackupNumber(value) {
    return typeof value === "number" &&
        Number.isFinite(value);
}

function isBackupStringArray(value) {
    return Array.isArray(value) &&
        value.every(isBackupString);
}

function isValidBackupRecipe(recipe) {
    if (!isBackupObject(recipe)) return false;

    return (
        isBackupString(recipe.id) &&
        recipe.id.length > 0 &&

        isBackupString(recipe.name) &&
        recipe.name.trim().length > 0 &&

        isBackupString(recipe.description) &&
        isBackupString(recipe.image) &&
        isBackupString(recipe.source) &&

        isBackupNumber(recipe.time) &&
        recipe.time > 0 &&

        isBackupNumber(recipe.cost) &&
        recipe.cost >= 0 &&

        Number.isInteger(recipe.portions) &&
        recipe.portions >= 1 &&
        recipe.portions <= 20 &&

        isBackupStringArray(recipe.categories) &&
        isBackupStringArray(recipe.tags) &&

        Array.isArray(recipe.ingredients) &&
        recipe.ingredients.length > 0 &&

        recipe.ingredients.every(item =>
            isBackupObject(item) &&
            isBackupString(item.name) &&
            isBackupNumber(item.amount) &&
            item.amount > 0 &&
            isBackupString(item.unit) &&
            isBackupString(item.category)
        ) &&

        isBackupStringArray(recipe.instructions) &&
        recipe.instructions.length > 0 &&

        isBackupObject(recipe.nutrition) &&

        ["calories", "protein", "carbs", "fat"]
            .every(key =>
                recipe.nutrition[key] === null ||
                (
                    isBackupNumber(
                        recipe.nutrition[key]
                    ) &&
                    recipe.nutrition[key] >= 0
                )
            )
    );
}

function validateBackup(backup) {
    if (
        !isBackupObject(backup) ||
        backup.app !== "AleasKitchen" ||
        backup.version !== 1 ||
        !isBackupObject(backup.data)
    ) {
        throw new Error(
            "Das ist keine unterstützte " +
            "Alea's Kitchen Sicherungsdatei."
        );
    }

    const data = backup.data;

    backupKeys.forEach(key => {
        if (
            !Object.prototype.hasOwnProperty.call(
                data, key
            )
        ) {
            throw new Error(
                "Die Sicherungsdatei ist unvollständig."
            );
        }
    });

    const validCustom =
        Array.isArray(data.aleaCustomRecipes) &&
        data.aleaCustomRecipes.every(
            isValidBackupRecipe
        );

    const validOverrides =
        isBackupObject(data.aleaRecipeOverrides) &&
        Object.entries(data.aleaRecipeOverrides)
            .every(([id, recipe]) =>
                !["__proto__", "constructor", "prototype"]
                    .includes(id) &&
                isValidBackupRecipe(recipe) &&
                recipe.id === id
            );

    const validPlan =
        Array.isArray(data.aleaMealPlan) &&
        data.aleaMealPlan.every(meal =>
            isBackupObject(meal) &&
            isBackupString(meal.id) &&
            isBackupString(meal.recipeId) &&
            isBackupString(meal.date) &&
            /^\d{4}-\d{2}-\d{2}$/.test(meal.date) &&
            Number.isInteger(meal.portions) &&
            meal.portions > 0 &&
            meal.portions <= 20
        );

    const validShopping =
        Array.isArray(data.aleaShopping) &&
        data.aleaShopping.every(item =>
            isBackupObject(item) &&
            isBackupString(item.id) &&
            isBackupString(item.name) &&
            isBackupNumber(item.amount) &&
            item.amount >= 0 &&
            isBackupString(item.unit) &&
            isBackupString(item.category) &&
            typeof item.checked === "boolean"
        );

    if (
        !validCustom ||
        !validOverrides ||
        !validPlan ||
        !validShopping ||
        !isBackupStringArray(data.aleaFavorites) ||
        !isBackupStringArray(data.aleaPantry) ||
        !isBackupStringArray(data.aleaHiddenRecipes)
    ) {
        throw new Error(
            "Die Sicherungsdatei enthält ungültige Daten."
        );
    }

    const customIds = data.aleaCustomRecipes.map(
        recipe => recipe.id
    );

    if (
        new Set(customIds).size !== customIds.length
    ) {
        throw new Error(
            "Die Sicherung enthält doppelte Rezept-IDs."
        );
    }

    return data;
}

function restoreBackupData(data) {
    const previous = {};

    backupKeys.forEach(key => {
        previous[key] = localStorage.getItem(key);
    });

    try {
        // Alte Daten zuerst entfernen,
        // damit kein doppelter Speicher benötigt wird.

        backupKeys.forEach(key => {
            localStorage.removeItem(key);
        });

        backupKeys.forEach(key => {
            localStorage.setItem(
                key,
                JSON.stringify(data[key])
            );
        });

    } catch (error) {
        // Bei einem Fehler alte Daten wiederherstellen.

        try {
            backupKeys.forEach(key => {
                localStorage.removeItem(key);
            });

            backupKeys.forEach(key => {
                if (previous[key] !== null) {
                    localStorage.setItem(
                        key,
                        previous[key]
                    );
                }
            });
        } catch (rollbackError) {
            throw new Error(
                "Die Wiederherstellung ist fehlgeschlagen. " +
                "Auch die bisherigen Daten konnten nicht " +
                "vollständig zurückgespeichert werden. " +
                "Bitte verwende deine vorherige Sicherung."
            );
        }

        throw new Error(
            "Die Sicherung konnte nicht gespeichert werden. " +
            "Möglicherweise ist der Browserspeicher voll. " +
            "Deine bisherigen Daten wurden wiederhergestellt."
        );
    }
}

async function importBackup(file) {
    if (!file) return;

    try {
        const content = await file.text();

        let backup;

        try {
            backup = JSON.parse(content);
        } catch (error) {
            throw new Error(
                "Die ausgewählte Datei ist keine gültige JSON-Datei."
            );
        }

        const data = validateBackup(backup);

        const date = new Date(backup.createdAt);

        const dateText = Number.isNaN(date.getTime())
            ? "Unbekannt"
            : date.toLocaleString("de-DE");

        const message = [
            "Möchtest du diese Sicherung wiederherstellen?",
            "",
            "Erstellt: " + dateText,
            "",
            "Eigene Rezepte: " +
                data.aleaCustomRecipes.length,

            "Bearbeitete Originalrezepte: " +
                Object.keys(
                    data.aleaRecipeOverrides
                ).length,

            "Favoriten: " +
                data.aleaFavorites.length,

            "Geplante Mahlzeiten: " +
                data.aleaMealPlan.length,

            "Einkaufsprodukte: " +
                data.aleaShopping.length,

            "Vorratsprodukte: " +
                data.aleaPantry.length,

            "",
            "ACHTUNG: Deine bisherigen persönlichen " +
                "Daten werden durch die Sicherung ersetzt.",
            "",
            "Erstelle vorher ein aktuelles Backup, " +
                "falls du deine bisherigen Daten behalten möchtest."
        ].join("\n");

        if (!confirm(message)) {
            showBackupStatus(
                "Wiederherstellung abgebrochen."
            );

            return;
        }

        restoreBackupData(data);

        alert(
            "Deine Sicherung wurde erfolgreich " +
            "wiederhergestellt. Die App wird jetzt neu geladen."
        );

        window.location.reload();

    } catch (error) {
        showBackupStatus(
            error.message ||
                "Die Sicherung konnte nicht importiert werden.",
            true
        );
    }
}

function renderBackupPanel() {
    const startPage = document.getElementById("start");

    if (!startPage) return;

    document.getElementById(
        "backup-panel"
    )?.remove();

    const panel = document.createElement("details");

    panel.id = "backup-panel";
    panel.className = "card backup-panel";

    panel.innerHTML = `
        <summary>
            ⚙ Einstellungen & Datensicherung
        </summary>

        <p class="backup-description">
            Dein persönliches Kochbuch ist etwas
            Besonderes. Sichere regelmäßig deine
            eigenen Rezepte, Favoriten, Wochenpläne,
            Einkaufslisten und Vorräte.
        </p>

        <div class="backup-actions">

            <button type="button"
                id="backup-download"
                class="backup-button backup-button-primary">
                ↓ Backup erstellen
            </button>

            <button type="button"
                id="backup-import"
                class="backup-button">
                ↑ Backup wiederherstellen
            </button>

            <input type="file"
                id="backup-file"
                accept=".json,application/json"
                hidden>

        </div>

        <p class="backup-description">
            Bewahre deine Sicherungsdatei beispielsweise
            in iCloud Drive auf. So kannst du dein
            persönliches Kochbuch auch bei einem
            Gerätewechsel wiederherstellen.
        </p>

        <div id="backup-date"
            class="backup-date">
        </div>

        <div id="backup-status"
            class="backup-status"
            role="status">
        </div>
    `;

    startPage.appendChild(panel);

    panel.querySelector("#backup-download")
        .addEventListener(
            "click", downloadBackup
        );

    const fileInput = panel.querySelector(
        "#backup-file"
    );

    panel.querySelector("#backup-import")
        .addEventListener("click", () => {
            fileInput.click();
        });

    fileInput.addEventListener(
        "change", async () => {
            const file = fileInput.files[0];

            await importBackup(file);

            fileInput.value = "";
        }
    );

    updateBackupDate();
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        renderBackupPanel
    );
} else {
    renderBackupPanel();
}
