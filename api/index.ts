// Vercel serverless entry. Vercel calls the exported Express app for every /api request.
import { app } from "../server/app.js";
export default app;
