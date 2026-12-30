import "dotenv/config";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { getConfiguredModel } from "../lib/ai";
import { analyzeRouter } from "./routes/analyze";

export function createApp() {
  const app = express();
  const allowedFrontendOrigins = new Set(
    (process.env.FRONTEND_ORIGIN ||
      "http://localhost:3000,http://localhost:3001")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean)
  );

  app.disable("x-powered-by");

  app.use((_request, response, next) => {
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("X-Frame-Options", "DENY");
    response.setHeader("Referrer-Policy", "no-referrer");
    next();
  });

  app.use(
    cors({
      origin: (origin, callback) => {
        callback(null, !origin || allowedFrontendOrigins.has(origin));
      },
      methods: ["GET", "POST", "OPTIONS"],
      allowedHeaders: ["Content-Type"],
    })
  );

  app.use(express.json({ limit: "16kb" }));

  app.get("/health", (_request, response) => {
    response.json({
      status: "ok",
      service: "briefready-backend",
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: getConfiguredModel(),
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/api/analyze", analyzeRouter);

  app.use((_request, response) => {
    response.status(404).json({ error: "Route not found." });
  });

  app.use(
    (error: unknown, _request: Request, response: Response, _next: NextFunction) => {
      if (
        typeof error === "object" &&
        error !== null &&
        "type" in error &&
        error.type === "entity.too.large"
      ) {
        response.status(413).json({ error: "Request body is too large." });
        return;
      }

      if (error instanceof SyntaxError && "body" in error) {
        response.status(400).json({ error: "Invalid JSON body." });
        return;
      }

      console.error("Request failed:", error);
      response.status(500).json({ error: "Internal server error." });
    }
  );

  return app;
}

const port = Number(process.env.PORT || 5000);

if (require.main === module) {
  const app = createApp();
  app.listen(port, () => {
    console.log(`BriefReady backend listening on http://localhost:${port}`);
    console.log(`Gemini API key configured: ${Boolean(process.env.GEMINI_API_KEY?.trim())}`);
    console.log(`Gemini model: ${getConfiguredModel()}`);
  });
}
