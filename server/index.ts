// Local dev and plain Node hosting (npm start). Vercel does not use this file; it uses api/index.ts.
import express from "express";
import path from "node:path";
import { app } from "./app.js";

const PORT = Number(process.env.PORT) || 3001;

// Serve the built client from the same server when dist/ exists.
const dist = path.resolve("dist");
app.use(express.static(dist));
app.get("/{*splat}", (_q, r) => { r.sendFile(path.join(dist, "index.html")); });

app.listen(PORT, () => console.log(`ASCII Forge API on http://localhost:${PORT}`));
