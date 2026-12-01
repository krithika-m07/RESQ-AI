import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer as createViteServer } from "vite";
import { ProviderRequestError } from "./server/providers/errors";
import { defaultOrchestrator } from "./server/providers/orchestrator";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB

function validateImageBuffer(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12 || buf.length > MAX_IMAGE_BYTES) {
    return false;
  }
  if (mimeType === "image/jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (mimeType === "image/webp") {
    return (
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "14mb" }));

  app.get("/api/health", (_req, res) => {
    const snap = defaultOrchestrator.getStatusSnapshot();
    res.json({
      status: "ok",
      geminiConfigured: snap.primary.configured,
      secondaryConfigured: snap.secondary.configured,
      model: snap.primary.model,
      providers: snap,
    });
  });

  app.get("/api/providers/status", (_req, res) => {
    res.json(defaultOrchestrator.getStatusSnapshot());
  });

  app.post("/api/providers/diagnose-secondary", async (_req, res) => {
    const snapshot = await defaultOrchestrator.diagnoseSecondary();
    res.json(snapshot);
  });

  app.post("/api/providers/demo-active", (req, res) => {
    const label =
      typeof req.body?.label === "string" && req.body.label.trim()
        ? req.body.label.trim().slice(0, 120)
        : "Demonstration Mode (Simulated)";
    defaultOrchestrator.markDemoModeUsed(label);
    res.json(defaultOrchestrator.getStatusSnapshot());
  });

  const isIndiaCoord = (lat: number, lng: number) =>
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= 6.2 &&
    lat <= 37.6 &&
    lng >= 67.5 &&
    lng <= 97.6;

  app.get("/api/geocode/reverse", async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);

    if (!isIndiaCoord(lat, lng)) {
      res.status(400).json({
        error: "Coordinates fall outside India geographic boundaries.",
      });
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lng)}&addressdetails=1&zoom=14`;

      const upstream = await fetch(url, {
        headers: {
          "User-Agent": "RESQ-AI-India-Disaster-Prototype/1.0",
          "Accept-Language": "en",
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!upstream.ok) {
        res.json({
          available: false,
          city: null,
          state: null,
          displayName: null,
        });
        return;
      }

      const data = (await upstream.json()) as {
        display_name?: string;
        address?: {
          country_code?: string;
          city?: string;
          town?: string;
          village?: string;
          suburb?: string;
          county?: string;
          state_district?: string;
          state?: string;
        };
      };

      const addr = data.address ?? {};
      if (addr.country_code && addr.country_code.toLowerCase() !== "in") {
        res.json({
          available: true,
          outsideIndia: true,
          countryCode: addr.country_code,
          city: null,
          state: null,
          displayName: data.display_name ?? null,
        });
        return;
      }

      const city =
        addr.city ||
        addr.town ||
        addr.village ||
        addr.state_district ||
        addr.county ||
        addr.suburb ||
        null;

      res.json({
        available: true,
        outsideIndia: false,
        city,
        state: addr.state ?? null,
        displayName: data.display_name ?? null,
      });
    } catch {
      res.json({
        available: false,
        city: null,
        state: null,
        displayName: null,
      });
    }
  });

  app.get("/api/geocode/search", async (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (q.length < 2) {
      res.status(400).json({
        error: "Enter at least 2 characters to search an Indian location.",
      });
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5500);
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
        q
      )}&countrycodes=in&addressdetails=1&limit=6`;

      const upstream = await fetch(url, {
        headers: {
          "User-Agent": "RESQ-AI-India-Disaster-Prototype/1.0",
          "Accept-Language": "en",
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!upstream.ok) {
        res.json({
          available: false,
          results: [],
          message:
            "India address search is temporarily unavailable. Use the interactive map pin or manual coordinates.",
        });
        return;
      }

      const items = (await upstream.json()) as Array<{
        lat: string;
        lon: string;
        display_name: string;
        address?: {
          city?: string;
          town?: string;
          village?: string;
          state_district?: string;
          county?: string;
          state?: string;
        };
      }>;

      const results = (items ?? [])
        .map((item) => {
          const lat = Number(item.lat);
          const lng = Number(item.lon);
          const addr = item.address ?? {};
          const city =
            addr.city ||
            addr.town ||
            addr.village ||
            addr.state_district ||
            addr.county ||
            null;
          return {
            displayName: item.display_name,
            city,
            state: addr.state ?? null,
            lat: Number(lat.toFixed(5)),
            lng: Number(lng.toFixed(5)),
          };
        })
        .filter((r) => isIndiaCoord(r.lat, r.lng));

      res.json({
        available: true,
        results,
      });
    } catch {
      res.json({
        available: false,
        results: [],
        message:
          "India address search could not connect right now. Use the map pin selector or manual coordinates.",
      });
    }
  });

  app.post("/api/analyze-stream", async (req, res) => {
    const { imageBase64, mimeType, incidentTitle, contextNotes } = req.body ?? {};

    if (typeof mimeType !== "string" || !ALLOWED_MIME_TYPES.has(mimeType)) {
      res.status(400).json({
        error: "Unsupported file format. Upload a valid JPEG, PNG, or WebP image.",
      });
      return;
    }

    if (typeof imageBase64 !== "string" || imageBase64.length < 32) {
      res.status(400).json({
        error: "Missing or invalid image payload.",
      });
      return;
    }

    const cleanedBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "");
    let buffer: Buffer;
    try {
      buffer = Buffer.from(cleanedBase64, "base64");
    } catch {
      res.status(400).json({ error: "Invalid base64 image encoding." });
      return;
    }

    if (!validateImageBuffer(buffer, mimeType)) {
      res.status(400).json({
        error:
          "File failed validation. Ensure the image matches its declared JPEG/PNG/WebP format and is under 8 MB.",
      });
      return;
    }

    const safeTitle =
      typeof incidentTitle === "string" && incidentTitle.trim()
        ? incidentTitle.trim().slice(0, 120)
        : "Uploaded Disaster Scene";
    const safeNotes =
      typeof contextNotes === "string" && contextNotes.trim()
        ? contextNotes.trim().slice(0, 600)
        : "No operator field notes provided.";

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const sendEvent = (event: Record<string, unknown>) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(event)}\n\n`);
      }
    };

    try {
      sendEvent({ type: "agent-status", agent: "vision", status: "running" });
      sendEvent({ type: "agent-status", agent: "damage", status: "running" });
      sendEvent({ type: "agent-status", agent: "priority", status: "running" });
      sendEvent({ type: "agent-status", agent: "resource", status: "running" });
      sendEvent({ type: "agent-status", agent: "coordinator", status: "running" });

      const execution = await defaultOrchestrator.executeWithFailover(
        {
          cleanedBase64,
          mimeType,
          incidentTitle: safeTitle,
          contextNotes: safeNotes,
        },
        (progress) => {
          sendEvent({
            type: "provider-status",
            stage: progress.stage,
            primaryError: progress.primaryError ?? null,
            snapshot: defaultOrchestrator.getStatusSnapshot(),
          });
        }
      );

      const { result, failoverTriggered, primaryError } = execution;
      const perAgentApproxMs = Math.max(100, Math.round(result.durationMs / 5));

      sendEvent({
        type: "provider-meta",
        providerId: result.providerId,
        providerLabel: result.providerLabel,
        modelName: result.modelName,
        supportsBoundingBoxes: result.supportsBoundingBoxes,
        supportsConfidence: result.supportsConfidence,
        failoverTriggered,
        primaryError,
        snapshot: defaultOrchestrator.getStatusSnapshot(),
      });

      sendEvent({
        type: "agent-result",
        agent: "vision",
        status: "complete",
        durationMs: perAgentApproxMs,
        data: result.vision,
      });
      sendEvent({
        type: "agent-result",
        agent: "damage",
        status: "complete",
        durationMs: perAgentApproxMs,
        data: result.damage,
      });
      sendEvent({
        type: "agent-result",
        agent: "priority",
        status: "complete",
        durationMs: perAgentApproxMs,
        data: result.priority,
      });
      sendEvent({
        type: "agent-result",
        agent: "resource",
        status: "complete",
        durationMs: perAgentApproxMs,
        data: result.resource,
      });
      sendEvent({
        type: "agent-result",
        agent: "coordinator",
        status: "complete",
        durationMs: perAgentApproxMs,
        data: result.coordinator,
      });

      sendEvent({ type: "done" });
      res.end();
    } catch (err: unknown) {
      const pErr =
        err instanceof ProviderRequestError
          ? err
          : new ProviderRequestError({
              providerId: "gemini",
              message:
                "Live AI analysis is currently unavailable. Switch to Demo Mode to explore illustrative assessment results.",
              isFailoverEligible: false,
              isTemporaryOverload: true,
            });

      sendEvent({
        type: "provider-status",
        stage: "failed",
        snapshot: defaultOrchestrator.getStatusSnapshot(),
      });
      sendEvent({
        type: "error",
        error: pErr.message,
        isTemporaryOverload: pErr.isTemporaryOverload,
        snapshot: defaultOrchestrator.getStatusSnapshot(),
      });
      res.end();
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("/{*path}", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`RESQ AI server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
