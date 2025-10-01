// server.js
import express from "express";
import { createServer as createViteServer } from "vite";
import mime from "mime";
import path from "path";
import { fileURLToPath } from "url";

async function startServer() {
    const app = express();

    // Create Vite server in middleware mode
    const vite = await createViteServer({
        server: { middlewareMode: true }, // don't start Vite's own HTTP server
        appType: "mpa", // important so Vite doesn't assume HTML-only
    });


    // Override MIME type handling
    app.use((req, res, next) => {
        const type = mime.getType(req.path);
        console.log(`Serving ${req.path} with MIME type: ${type}`);

        if (req.path.endsWith(".wasm")) {
            res.setHeader("Content-Type", "application/wasm");
            if (req.path == "/scichart2d.wasm") {
                res.sendFile(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "./node_modules/scichart/_wasm/scichart2d.wasm"));
            }
            return;
        } else if (type) {
            res.setHeader("Content-Type", type);
        }

        next();
    });

    // Attach Vite’s middleware
    app.use(vite.middlewares);

    app.listen(5173, () => {
        console.log("Dev server running at http://localhost:5173");
    });
}

startServer();
