
const CACHE_VERSION = "aleas-kitchen-v2";

const APP_FILES = [
    "./",
    "./index.html",
    "./recipes.json",
    "./app.js",
    "./planner.js",
    "./shopping.js",
    "./pantry.js",
    "./export.js",
    "./editor.js",
    "./backup.js",
    "./cuisine.js",
    "./manifest.json"
];

// App-Dateien beim ersten Start speichern.

self.addEventListener("install", event => {
    event.waitUntil(
        (async () => {
            const cache = await caches.open(
                CACHE_VERSION
            );

            await cache.addAll(APP_FILES);

            await self.skipWaiting();
        })()
    );
});

// Veraltete App-Caches entfernen.

self.addEventListener("activate", event => {
    event.waitUntil(
        (async () => {
            const keys = await caches.keys();

            await Promise.all(
                keys
                    .filter(key =>
                        key.startsWith("aleas-kitchen-") &&
                        key !== CACHE_VERSION
                    )
                    .map(key => caches.delete(key))
            );

            await self.clients.claim();
        })()
    );
});

// Online: aktuelle Inhalte abrufen.
// Offline: gespeicherte Inhalte verwenden.

async function networkFirst(request) {
    const cache = await caches.open(
        CACHE_VERSION
    );

    try {
        const response = await fetch(request, {
            cache: "no-cache"
        });

        if (!response.ok) {
            throw new Error(
                "Netzwerkantwort nicht verfügbar."
            );
        }

        try {
            await cache.put(
                request,
                response.clone()
            );
        } catch (error) {
            // App bleibt auch bei vollem Cache nutzbar.
        }

        return response;

    } catch (error) {
        const cached = await cache.match(request);

        if (cached) {
            return cached;
        }

        if (request.mode === "navigate") {
            const fallback = await cache.match(
                "./index.html"
            );

            if (fallback) {
                return fallback;
            }
        }

        return new Response(
            "Dieser Inhalt ist offline noch nicht verfügbar.",
            {
                status: 503,
                headers: {
                    "Content-Type":
                        "text/plain; charset=utf-8"
                }
            }
        );
    }
}

// Rezeptbilder bevorzugt aus dem Cache laden.

async function imageCacheFirst(request) {
    const cache = await caches.open(
        CACHE_VERSION
    );

    const cached = await cache.match(request);

    if (cached) {
        return cached;
    }

    try {
        const response = await fetch(request);

        if (response.ok) {
            try {
                await cache.put(
                    request,
                    response.clone()
                );
            } catch (error) {
                // Bild trotzdem anzeigen.
            }
        }

        return response;

    } catch (error) {
        const placeholder = `
            <svg xmlns="http://www.w3.org/2000/svg"
                width="800" height="500"
                viewBox="0 0 800 500">

                <rect width="800" height="500"
                    fill="#F5F1E7"/>

                <g transform="translate(400 220)"
                    fill="none"
                    stroke="#82977A"
                    stroke-width="8"
                    stroke-linecap="round">

                    <path d="M0 80 Q-20 0 50 -70"/>
                    <path d="M0 30 Q-100 20 -80 -60
                        Q0 -60 0 30"/>
                    <path d="M20 -20 Q20 -100 100 -100
                        Q100 -20 20 -20"/>
                </g>

                <text x="400" y="370"
                    text-anchor="middle"
                    font-family="Georgia, serif"
                    font-size="26"
                    fill="#354C39">
                    Alea's Kitchen
                </text>

            </svg>
        `;

        return new Response(placeholder, {
            headers: {
                "Content-Type": "image/svg+xml"
            }
        });
    }
}

// Anfragen der App abfangen.

self.addEventListener("fetch", event => {
    const request = event.request;

    if (request.method !== "GET") {
        return;
    }

    const url = new URL(request.url);

    // Externe Websites nicht beeinflussen.

    if (url.origin !== self.location.origin) {
        return;
    }

    const scope = new URL(
        self.registration.scope
    );

    if (!url.pathname.startsWith(scope.pathname)) {
        return;
    }

    // Bilder zwischenspeichern.

    if (
        request.destination === "image" ||
        /\.(png|jpg|jpeg|webp|svg|gif|avif)$/i
            .test(url.pathname)
    ) {
        event.respondWith(
            imageCacheFirst(request)
        );

        return;
    }

    // Alle anderen App-Inhalte online aktualisieren.

    event.respondWith(
        networkFirst(request)
    );
});
