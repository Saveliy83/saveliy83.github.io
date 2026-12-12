self.addEventListener("install", event => {
    event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", event => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", event => {
    const request = event.request;
    const url = new URL(request.url);
    const buildPath = new URL("Build/", self.registration.scope).pathname;

    if (request.method !== "GET" ||
        url.origin !== self.location.origin ||
        !url.pathname.startsWith(buildPath) ||
        !url.pathname.endsWith(".gz")) {
        return;
    }

    event.respondWith((async () => {
        const response = await fetch(request);
        const contentEncoding = response.headers.get("Content-Encoding");

        if (!response.ok || (contentEncoding && contentEncoding.toLowerCase() !== "identity"))
            return response;

        const headers = new Headers(response.headers);
        headers.delete("Content-Encoding");
        headers.delete("Content-Length");

        if (url.pathname.endsWith(".framework.js.gz"))
            headers.set("Content-Type", "application/javascript");
        else if (url.pathname.endsWith(".wasm.gz"))
            headers.set("Content-Type", "application/wasm");
        else if (url.pathname.endsWith(".data.gz"))
            headers.set("Content-Type", "application/octet-stream");

        const decompressedBody = response.body.pipeThrough(new DecompressionStream("gzip"));
        return new Response(decompressedBody, {
            status: response.status,
            statusText: response.statusText,
            headers
        });
    })());
});
