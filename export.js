
const exportStyle = document.createElement("style");

exportStyle.textContent = `
.shopping-export {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 20px 0;
}

.shopping-export button {
    width: 100%;
    padding: 14px;
    border-radius: 12px;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
}

.export-copy {
    background: #354C39;
    color: #FFFEFA;
    border: none;
}

.export-share {
    background: #A8B5A2;
    color: #354C39;
    border: none;
}

.export-status {
    font-size: 13px;
    text-align: center;
    color: #354C39;
    line-height: 1.5;
}
`;

document.head.appendChild(exportStyle);

function createShoppingExport() {
    const items = shoppingItems.filter(
        item => !item.checked
    );

    if (!items.length) return "";

    const groups = [
        ...new Set([
            ...shoppingCategories,
            ...items.map(item => item.category)
        ])
    ];

    const lines = [
        "🌿 Alea's Kitchen",
        "Meine Einkaufsliste",
        ""
    ];

    groups.forEach(category => {
        const groupItems = items
            .filter(item => item.category === category)
            .sort((a, b) =>
                a.name.localeCompare(b.name, "de")
            );

        if (!groupItems.length) return;

        lines.push(category.toUpperCase());

        groupItems.forEach(item => {
            lines.push(
                "☐ " +
                shoppingAmount(item) +
                " " +
                item.name
            );
        });

        lines.push("");
    });

    return lines.join("\n").trim();
}

function showExportStatus(message) {
    const status = document.getElementById(
        "export-status"
    );

    if (status) {
        status.textContent = message;
    }
}

async function copyShoppingList() {
    const text = createShoppingExport();

    if (!text) {
        showExportStatus(
            "Es sind keine offenen Produkte vorhanden."
        );
        return;
    }

    try {
        await navigator.clipboard.writeText(text);

        showExportStatus(
            "✓ Einkaufsliste kopiert!"
        );
    } catch (error) {
        openExportFallback(text);
    }
}

async function shareShoppingList() {
    const text = createShoppingExport();

    if (!text) {
        showExportStatus(
            "Es sind keine offenen Produkte vorhanden."
        );
        return;
    }

    if (navigator.share) {
        try {
            await navigator.share({
                title: "Alea's Kitchen – Einkaufsliste",
                text: text
            });
        } catch (error) {
            if (error.name !== "AbortError") {
                await copyShoppingList();
            }
        }
    } else {
        await copyShoppingList();
    }
}

function openExportFallback(text) {
    const dialog = document.createElement("dialog");

    dialog.className = "planner-dialog";

    dialog.innerHTML = `
        <h2>Einkaufsliste kopieren</h2>

        <p class="recipe-meta">
            Markiere und kopiere den folgenden Text.
            Anschließend kannst du ihn beispielsweise
            in Apple Notizen einfügen.
        </p>

        <textarea
            id="export-text"
            readonly
            style="
                width:100%;
                box-sizing:border-box;
                min-height:250px;
                padding:12px;
                border:1px solid #DED3C2;
                border-radius:12px;
                background:#F5F1E7;
                color:#354C39;
                font:inherit;
            "
        ></textarea>

        <button
            class="secondary-button"
            id="close-export">
            Schließen
        </button>
    `;

    document.body.appendChild(dialog);

    const textarea = dialog.querySelector(
        "#export-text"
    );

    textarea.value = text;

    dialog.querySelector("#close-export")
        .addEventListener("click", () => {
            dialog.close();
        });

    dialog.addEventListener(
        "close", () => dialog.remove()
    );

    dialog.showModal();

    textarea.focus();
    textarea.select();
}

function renderShoppingExport() {
    document.getElementById(
        "shopping-export"
    )?.remove();

    const openItems = shoppingItems.filter(
        item => !item.checked
    );

    if (!openItems.length) return;

    const panel = document.createElement("div");

    panel.id = "shopping-export";
    panel.className = "shopping-export";

    panel.innerHTML = `
        <button
            class="export-copy"
            id="copy-shopping-list">
            📋 Einkaufsliste kopieren
        </button>

        <button
            class="export-share"
            id="share-shopping-list">
            ↗ Einkaufsliste teilen
        </button>

        <div
            class="export-status"
            id="export-status"
            role="status">
        </div>

        <p class="recipe-meta">
            Nur noch offene Produkte werden exportiert.
            Auf dem iPhone kannst du die Liste
            beispielsweise mit Apple Notizen teilen.
        </p>
    `;

    document.getElementById("shopping")
        .appendChild(panel);

    panel.querySelector("#copy-shopping-list")
        .addEventListener("click", copyShoppingList);

    panel.querySelector("#share-shopping-list")
        .addEventListener("click", shareShoppingList);
}

const exportOriginalRenderShopping = renderShopping;

renderShopping = function () {
    exportOriginalRenderShopping();
    renderShoppingExport();
};

renderShopping();
