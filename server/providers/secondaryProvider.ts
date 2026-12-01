import {
  classifyUpstreamError,
  extractUpstreamErrorDetails,
  ProviderRequestError,
  sanitizeErrorText,
} from "./errors";
import type {
  NormalizedAssessmentResult,
  NormalizedDetectedObject,
  ProviderConfigStatus,
  SecondaryProviderDiagnostics,
  VisionAnalysisInput,
  VisionProviderAdapter,
} from "./types";

const DEFAULT_SECONDARY_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_SECONDARY_MODEL = "gpt-4o-mini";
const DEFAULT_SECONDARY_NAME = "Secondary Vision AI";

const VALID_CATEGORIES = new Set([
  "hazard",
  "infrastructure",
  "vehicle",
  "person",
  "debris",
  "utility",
]);

interface SecondaryEnvSnapshot {
  apiKey: string;
  baseUrl: string;
  model: string;
  name: string;
  keyPresent: boolean;
  keyFormatStatus: "ok" | "missing" | "malformed" | "placeholder";
  keyFormatIssue: string | null;
  authHeaderPreview: string;
  baseUrlIssue: string | null;
}

function stripSurroundingQuotes(value: string): string {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1).trim();
  }
  return value;
}

function getSecondaryEnvConfig(): SecondaryEnvSnapshot {
  const rawKey = process.env.SECONDARY_AI_API_KEY?.trim() ?? "";
  const rawBaseUrl =
    stripSurroundingQuotes(process.env.SECONDARY_AI_BASE_URL?.trim() || "") ||
    DEFAULT_SECONDARY_BASE_URL;
  const model =
    stripSurroundingQuotes(process.env.SECONDARY_AI_MODEL?.trim() || "") ||
    DEFAULT_SECONDARY_MODEL;
  const name =
    stripSurroundingQuotes(
      process.env.SECONDARY_AI_PROVIDER?.trim() ||
        process.env.SECONDARY_AI_PROVIDER_NAME?.trim() ||
        ""
    ) || DEFAULT_SECONDARY_NAME;

  let normalizedKey = rawKey;
  let keyFormatStatus: SecondaryEnvSnapshot["keyFormatStatus"] = "ok";
  let keyFormatIssue: string | null = null;

  if (!rawKey) {
    keyFormatStatus = "missing";
    keyFormatIssue = "SECONDARY_AI_API_KEY is not set in server environment variables.";
  } else {
    const hadQuotes =
      (rawKey.startsWith('"') && rawKey.endsWith('"')) ||
      (rawKey.startsWith("'") && rawKey.endsWith("'"));
    normalizedKey = stripSurroundingQuotes(rawKey);

    const hadBearerPrefix = /^bearer\s+/i.test(normalizedKey);
    if (hadBearerPrefix) {
      normalizedKey = normalizedKey.replace(/^bearer\s+/i, "").trim();
    }

    if (!normalizedKey) {
      keyFormatStatus = "missing";
      keyFormatIssue = "SECONDARY_AI_API_KEY is empty after trimming.";
    } else if (/^(MY_|YOUR_|REPLACE_|changeme|sk-xxx|test[-_]?key)/i.test(normalizedKey)) {
      keyFormatStatus = "placeholder";
      keyFormatIssue =
        "SECONDARY_AI_API_KEY appears to be a placeholder value rather than an active provider key.";
    } else if (/\s/.test(normalizedKey)) {
      keyFormatStatus = "malformed";
      keyFormatIssue =
        "SECONDARY_AI_API_KEY contains internal whitespace or line breaks.";
    } else if (hadQuotes || hadBearerPrefix) {
      keyFormatStatus = "malformed";
      keyFormatIssue = hadBearerPrefix
        ? "SECONDARY_AI_API_KEY included a 'Bearer ' prefix (auto-stripped before sending)."
        : "SECONDARY_AI_API_KEY was wrapped in quotes (auto-stripped before sending).";
    }
  }

  let baseUrlIssue: string | null = null;
  try {
    const parsed = new URL(rawBaseUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      baseUrlIssue = "SECONDARY_AI_BASE_URL must use https:// or http://.";
    } else if (
      parsed.hostname === "api.openai.com" &&
      parsed.pathname.replace(/\/+$/, "") === ""
    ) {
      baseUrlIssue =
        "api.openai.com requires '/v1' in SECONDARY_AI_BASE_URL (e.g., https://api.openai.com/v1).";
    }
  } catch {
    baseUrlIssue = "SECONDARY_AI_BASE_URL is not a valid URL.";
  }

  return {
    apiKey: normalizedKey,
    baseUrl: rawBaseUrl,
    model,
    name,
    keyPresent: Boolean(normalizedKey),
    keyFormatStatus,
    keyFormatIssue,
    authHeaderPreview: normalizedKey
      ? "Authorization: Bearer [REDACTED]"
      : "Missing (Authorization header not set)",
    baseUrlIssue,
  };
}

function isValidHttpEndpoint(baseUrl: string): boolean {
  try {
    const parsed = new URL(baseUrl);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function buildCompletionsEndpoint(baseUrl: string): string {
  const parsed = new URL(baseUrl);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Invalid secondary AI endpoint scheme.");
  }
  let cleanPath = parsed.pathname.replace(/\/+$/, "");
  if (parsed.hostname === "api.openai.com" && cleanPath === "") {
    cleanPath = "/v1";
  }
  if (cleanPath.endsWith("/chat/completions")) {
    return `${parsed.origin}${cleanPath}`;
  }
  return `${parsed.origin}${cleanPath}/chat/completions`;
}

function buildModelsEndpoint(baseUrl: string): string {
  const completionsUrl = buildCompletionsEndpoint(baseUrl);
  return completionsUrl.replace(/\/chat\/completions$/, "/models");
}

let lastDiagnosticState: Pick<
  SecondaryProviderDiagnostics,
  "lastHttpStatus" | "lastErrorCode" | "lastErrorType" | "diagnosisSummary" | "checkedAt"
> = {
  lastHttpStatus: null,
  lastErrorCode: null,
  lastErrorType: null,
  diagnosisSummary: null,
  checkedAt: null,
};

export function getSecondarySafeDiagnostics(): SecondaryProviderDiagnostics {
  const cfg = getSecondaryEnvConfig();
  let endpointUrl: string | null = null;
  try {
    endpointUrl = buildCompletionsEndpoint(cfg.baseUrl);
  } catch {
    endpointUrl = null;
  }

  return {
    keyPresent: cfg.keyPresent,
    keyFormatStatus: cfg.keyFormatStatus,
    keyFormatIssue: cfg.keyFormatIssue ?? cfg.baseUrlIssue,
    authHeaderPreview: cfg.authHeaderPreview,
    baseUrl: cfg.baseUrl,
    endpointUrl,
    model: cfg.model,
    lastHttpStatus: lastDiagnosticState.lastHttpStatus,
    lastErrorCode: lastDiagnosticState.lastErrorCode,
    lastErrorType: lastDiagnosticState.lastErrorType,
    diagnosisSummary:
      lastDiagnosticState.diagnosisSummary ??
      cfg.keyFormatIssue ??
      cfg.baseUrlIssue ??
      (cfg.keyPresent
        ? "Key loaded on server; Authorization Bearer header and endpoint configuration look structurally valid."
        : "Optional backup provider not configured."),
    checkedAt: lastDiagnosticState.checkedAt,
  };
}

export async function runSecondarySafeDiagnosticProbe(): Promise<SecondaryProviderDiagnostics> {
  const cfg = getSecondaryEnvConfig();
  const checkedAt = new Date().toISOString();

  let endpointUrl: string | null = null;
  let modelsUrl: string | null = null;
  try {
    endpointUrl = buildCompletionsEndpoint(cfg.baseUrl);
    modelsUrl = buildModelsEndpoint(cfg.baseUrl);
  } catch {
    lastDiagnosticState = {
      lastHttpStatus: null,
      lastErrorCode: "invalid_base_url",
      lastErrorType: "configuration",
      diagnosisSummary:
        cfg.baseUrlIssue ?? "SECONDARY_AI_BASE_URL is invalid and cannot be parsed.",
      checkedAt,
    };
    return getSecondarySafeDiagnostics();
  }

  if (!cfg.keyPresent) {
    lastDiagnosticState = {
      lastHttpStatus: null,
      lastErrorCode: "missing_api_key",
      lastErrorType: "configuration",
      diagnosisSummary:
        "Server did not find SECONDARY_AI_API_KEY in environment variables or secrets.",
      checkedAt,
    };
    return getSecondarySafeDiagnostics();
  }

  if (cfg.keyFormatStatus === "placeholder" || (cfg.keyFormatStatus === "malformed" && /\s/.test(cfg.apiKey))) {
    lastDiagnosticState = {
      lastHttpStatus: null,
      lastErrorCode: "malformed_api_key",
      lastErrorType: "configuration",
      diagnosisSummary:
        cfg.keyFormatIssue ?? "SECONDARY_AI_API_KEY format is invalid before sending.",
      checkedAt,
    };
    return getSecondarySafeDiagnostics();
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const probe = await fetch(modelsUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (probe.ok) {
      let modelListed: boolean | null = null;
      try {
        const body = (await probe.json()) as { data?: Array<{ id?: string }> };
        if (Array.isArray(body?.data)) {
          modelListed = body.data.some((m) => m?.id === cfg.model);
        }
      } catch {
        modelListed = null;
      }

      lastDiagnosticState = {
        lastHttpStatus: probe.status,
        lastErrorCode: null,
        lastErrorType: null,
        diagnosisSummary:
          modelListed === false
            ? `Authentication succeeded against ${modelsUrl} (HTTP ${probe.status}), but model "${cfg.model}" was not listed for this key/project — verify model access permissions.`
            : `Authentication succeeded against ${modelsUrl} (HTTP ${probe.status}). Server reads SECONDARY_AI_API_KEY, sends Authorization: Bearer [REDACTED], and endpoint ${endpointUrl} with model ${cfg.model} is valid.`,
        checkedAt,
      };
      return getSecondarySafeDiagnostics();
    }

    const rawErr = await probe.text().catch(() => "");
    const classified = classifyUpstreamError(
      "secondary",
      cfg.name,
      new Error(rawErr || `HTTP ${probe.status}`),
      probe.status
    );
    const details = extractUpstreamErrorDetails(rawErr);

    lastDiagnosticState = {
      lastHttpStatus: probe.status,
      lastErrorCode: classified.errorCode ?? details.code,
      lastErrorType: classified.errorType ?? details.type,
      diagnosisSummary: classified.message,
      checkedAt,
    };
    return getSecondarySafeDiagnostics();
  } catch (err) {
    clearTimeout(timer);
    const safeMsg = sanitizeErrorText(
      err instanceof Error ? err.message : "Network error"
    );
    lastDiagnosticState = {
      lastHttpStatus: null,
      lastErrorCode: "network_error",
      lastErrorType: "connection",
      diagnosisSummary: `Could not reach ${modelsUrl}: ${safeMsg}`,
      checkedAt,
    };
    return getSecondarySafeDiagnostics();
  }
}

function normalizeOptionalBox(
  raw: unknown
): [number, number, number, number] | null {
  if (!Array.isArray(raw) || raw.length !== 4) {
    return null;
  }
  const nums = raw.map((v) => Number(v));
  if (nums.some((n) => !Number.isFinite(n))) {
    return null;
  }
  const ymin = Math.max(0, Math.min(1000, Math.round(Math.min(nums[0], nums[2]))));
  const ymax = Math.max(0, Math.min(1000, Math.round(Math.max(nums[0], nums[2]))));
  const xmin = Math.max(0, Math.min(1000, Math.round(Math.min(nums[1], nums[3]))));
  const xmax = Math.max(0, Math.min(1000, Math.round(Math.max(nums[1], nums[3]))));
  if (ymax - ymin < 5 || xmax - xmin < 5) {
    return null;
  }
  return [ymin, xmin, ymax, xmax];
}

function normalizeOptionalConfidence(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") {
    return null;
  }
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0 || num > 1) {
    return null;
  }
  return Number(num.toFixed(2));
}

function normalizeSeverity(
  val: unknown
): "Minor" | "Moderate" | "Severe" {
  if (val === "Severe" || val === "Moderate" || val === "Minor") {
    return val;
  }
  return "Moderate";
}

function normalizePriorityLevel(
  val: unknown
): "Low" | "Medium" | "High" | "Critical" {
  if (
    val === "Low" ||
    val === "Medium" ||
    val === "High" ||
    val === "Critical"
  ) {
    return val;
  }
  return "Medium";
}

function normalizeWeight(
  val: unknown
): "Primary" | "Secondary" | "Contextual" {
  if (val === "Primary" || val === "Secondary" || val === "Contextual") {
    return val;
  }
  return "Secondary";
}

function stripJsonCodeFence(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/```$/i, "")
      .trim();
  }
  return trimmed;
}

export const secondaryProvider: VisionProviderAdapter = {
  id: "secondary",

  getConfigStatus(): ProviderConfigStatus {
    const cfg = getSecondaryEnvConfig();
    const usable = Boolean(
      cfg.apiKey && cfg.model && isValidHttpEndpoint(cfg.baseUrl)
    );
    return {
      id: "secondary",
      name: cfg.name,
      model: usable ? cfg.model : null,
      configured: usable,
    };
  },

  async analyze(input: VisionAnalysisInput): Promise<NormalizedAssessmentResult> {
    const cfg = getSecondaryEnvConfig();
    if (!cfg.apiKey) {
      throw new ProviderRequestError({
        providerId: "secondary",
        message: "Secondary AI provider is not configured on the server.",
        isFailoverEligible: false,
        isTemporaryOverload: false,
        statusCode: 503,
      });
    }

    if (cfg.keyFormatStatus === "placeholder" || (cfg.keyFormatStatus === "malformed" && /\s/.test(cfg.apiKey))) {
      lastDiagnosticState = {
        lastHttpStatus: null,
        lastErrorCode: "malformed_api_key",
        lastErrorType: "configuration",
        diagnosisSummary: cfg.keyFormatIssue,
        checkedAt: new Date().toISOString(),
      };
      throw new ProviderRequestError({
        providerId: "secondary",
        message: cfg.keyFormatIssue ?? "Secondary AI API key is malformed.",
        isFailoverEligible: false,
        isTemporaryOverload: false,
        statusCode: 401,
        errorCode: "malformed_api_key",
      });
    }

    let endpointUrl: string;
    try {
      endpointUrl = buildCompletionsEndpoint(cfg.baseUrl);
    } catch {
      throw new ProviderRequestError({
        providerId: "secondary",
        message: `${cfg.name} endpoint configuration is invalid.`,
        isFailoverEligible: false,
        isTemporaryOverload: false,
        statusCode: 500,
      });
    }

    const requestStart = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 35000);

    const promptText = `Analyze this disaster-related scene titled "${input.incidentTitle}". Operator context: "${input.contextNotes}".

Return ONLY valid JSON matching this exact structure (do NOT fabricate bounding box coordinates, confidence values, exact measurements, or GPS data; set box2d and confidence to null unless genuinely supported and directly observed):
{
  "vision": {
    "sceneSummary": "string",
    "lightingAndVisibility": "string",
    "weatherCues": "string",
    "detectedObjects": [
      {
        "label": "string",
        "category": "hazard | infrastructure | vehicle | person | debris | utility",
        "confidence": null,
        "box2d": null,
        "notes": "string"
      }
    ]
  },
  "damage": {
    "summary": "string",
    "estimatedDamageClassification": "string (include explicit uncertainty)",
    "visibleIndicators": [
      { "indicator": "string", "severityCue": "Minor | Moderate | Severe", "locationInFrame": "string" }
    ],
    "potentialInfrastructureImpact": [
      { "assetType": "string", "potentialImpact": "string", "evidenceBasis": "string" }
    ],
    "accessibilityConcerns": ["string"],
    "directObservations": ["string"],
    "analyticalAssumptions": ["string"],
    "limitations": ["string"],
    "structuralSafetyCaveat": "string"
  },
  "priority": {
    "level": "Low | Medium | High | Critical",
    "urgencySummary": "string",
    "reasoningFactors": [
      { "factor": "string", "weight": "Primary | Secondary | Contextual", "evidence": "string" }
    ],
    "uncertaintyFactors": ["string"],
    "humanVerificationNotice": "string"
  },
  "resource": {
    "deploymentSummary": "string",
    "recommendedResources": [
      { "unitType": "string", "role": "string", "suggestedQty": 1, "priorityWindow": "string", "rationale": "string" }
    ],
    "safetyPrecautions": ["string"],
    "logisticsConstraints": ["string"]
  },
  "coordinator": {
    "executiveBrief": "string",
    "immediateActions": [
      { "step": "string", "ownerRole": "string", "verificationRequired": true }
    ],
    "interAgencyChecklist": [
      { "agency": "string", "coordinationNeed": "string" }
    ],
    "criticalDataGaps": ["string"],
    "commandReadinessNote": "string"
  }
}`;

    try {
      const upstream = await fetch(endpointUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${cfg.apiKey}`,
        },
        body: JSON.stringify({
          model: cfg.model,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "You are the backup multimodal disaster intelligence provider for RESQ AI. Output strictly valid JSON. Report only directly observable visual cues, clearly state uncertainty, accessibility concerns, affected infrastructure, evidence basis, and limitations requiring human verification. NEVER fabricate bounding box coordinates, confidence scores, measurements, or geospatial data—use null for box2d and confidence if unsupported.",
            },
            {
              role: "user",
              content: [
                { type: "text", text: promptText },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:${input.mimeType};base64,${input.cleanedBase64}`,
                  },
                },
              ],
            },
          ],
        }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!upstream.ok) {
        const errBody = await upstream.text().catch(() => "");
        const classified = classifyUpstreamError(
          "secondary",
          cfg.name,
          new Error(errBody || `HTTP ${upstream.status}`),
          upstream.status
        );
        const details = extractUpstreamErrorDetails(errBody);
        lastDiagnosticState = {
          lastHttpStatus: upstream.status,
          lastErrorCode: classified.errorCode ?? details.code,
          lastErrorType: classified.errorType ?? details.type,
          diagnosisSummary: classified.message,
          checkedAt: new Date().toISOString(),
        };
        throw classified;
      }

      const payload = (await upstream.json()) as {
        choices?: Array<{
          message?: { content?: string | null };
        }>;
      };

      const rawContent = payload.choices?.[0]?.message?.content;
      if (!rawContent) {
        throw new Error("Secondary provider returned an empty completion.");
      }

      const parsed = JSON.parse(stripJsonCodeFence(rawContent)) as Record<
        string,
        any
      >;
      const durationMs = Date.now() - requestStart;
      lastDiagnosticState = {
        lastHttpStatus: upstream.status,
        lastErrorCode: null,
        lastErrorType: null,
        diagnosisSummary: `Request succeeded (HTTP ${upstream.status}) via ${endpointUrl} using model ${cfg.model}.`,
        checkedAt: new Date().toISOString(),
      };

      const rawObjects: any[] = Array.isArray(parsed?.vision?.detectedObjects)
        ? parsed.vision.detectedObjects
        : [];

      const normalizedObjects: NormalizedDetectedObject[] = rawObjects
        .slice(0, 12)
        .filter((obj) => obj && typeof obj.label === "string" && obj.label.trim())
        .map((obj, idx) => {
          const cat = VALID_CATEGORIES.has(obj.category)
            ? (obj.category as NormalizedDetectedObject["category"])
            : "infrastructure";
          return {
            id: `sec-obj-${idx + 1}`,
            label: String(obj.label).trim(),
            category: cat,
            confidence: normalizeOptionalConfidence(obj.confidence),
            box2d: normalizeOptionalBox(obj.box2d),
            source: "secondary-vision" as const,
            notes:
              typeof obj.notes === "string" && obj.notes.trim()
                ? obj.notes.trim()
                : "Identified by secondary backup vision provider.",
          };
        });

      const supportsBoundingBoxes = normalizedObjects.some(
        (o) => o.box2d !== null
      );
      const supportsConfidence = normalizedObjects.some(
        (o) => o.confidence !== null
      );

      const rawDamage = parsed?.damage ?? {};
      const rawPriority = parsed?.priority ?? {};
      const rawResource = parsed?.resource ?? {};
      const rawCoordinator = parsed?.coordinator ?? {};

      return {
        providerId: "secondary",
        providerLabel: cfg.name,
        modelName: cfg.model,
        supportsBoundingBoxes,
        supportsConfidence,
        durationMs,
        vision: {
          sceneSummary:
            String(parsed?.vision?.sceneSummary || "").trim() ||
            "Backup vision assessment completed.",
          lightingAndVisibility:
            String(parsed?.vision?.lightingAndVisibility || "").trim() ||
            "Evaluated from uploaded imagery (backup provider).",
          weatherCues:
            String(parsed?.vision?.weatherCues || "").trim() ||
            "Not definitively determinable from static frame.",
          detectedObjects: normalizedObjects,
        },
        damage: {
          summary:
            String(rawDamage.summary || "").trim() ||
            "Backup damage assessment generated from visual cues; field verification required.",
          estimatedDamageClassification:
            typeof rawDamage.estimatedDamageClassification === "string"
              ? rawDamage.estimatedDamageClassification.trim()
              : "Uncertain — preliminary visual triage only",
          visibleIndicators: Array.isArray(rawDamage.visibleIndicators)
            ? rawDamage.visibleIndicators.map((ind: any) => ({
                indicator: String(ind?.indicator || "Visual anomaly"),
                severityCue: normalizeSeverity(ind?.severityCue),
                locationInFrame: String(
                  ind?.locationInFrame || "Unspecified frame region"
                ),
              }))
            : [],
          potentialInfrastructureImpact: Array.isArray(
            rawDamage.potentialInfrastructureImpact
          )
            ? rawDamage.potentialInfrastructureImpact.map((inf: any) => ({
                assetType: String(inf?.assetType || "Local Infrastructure"),
                potentialImpact: String(
                  inf?.potentialImpact || "Requires on-site assessment"
                ),
                evidenceBasis: String(
                  inf?.evidenceBasis || "Preliminary visual cue"
                ),
              }))
            : [],
          accessibilityConcerns: Array.isArray(rawDamage.accessibilityConcerns)
            ? rawDamage.accessibilityConcerns.map((c: unknown) => String(c))
            : [],
          directObservations: Array.isArray(rawDamage.directObservations)
            ? rawDamage.directObservations.map((d: unknown) => String(d))
            : ["Visual features inspected via backup AI provider."],
          analyticalAssumptions: Array.isArray(rawDamage.analyticalAssumptions)
            ? rawDamage.analyticalAssumptions.map((a: unknown) => String(a))
            : [
                "Sub-surface, structural load, and utility energization status cannot be verified from a single image.",
              ],
          limitations: Array.isArray(rawDamage.limitations)
            ? rawDamage.limitations.map((l: unknown) => String(l))
            : [
                "Backup provider output requires human verification; no unverified measurements or bounding boxes were fabricated.",
              ],
          structuralSafetyCaveat:
            String(rawDamage.structuralSafetyCaveat || "").trim() ||
            "Structural integrity cannot be established from visual imagery alone; human engineering inspection is required.",
        },
        priority: {
          level: normalizePriorityLevel(rawPriority.level),
          urgencySummary:
            String(rawPriority.urgencySummary || "").trim() ||
            "Preliminary triage suggestion generated by backup AI provider; requires human review.",
          reasoningFactors: Array.isArray(rawPriority.reasoningFactors)
            ? rawPriority.reasoningFactors.map((rf: any) => ({
                factor: String(rf?.factor || "Visual triage cue"),
                weight: normalizeWeight(rf?.weight),
                evidence: String(rf?.evidence || "Observed in image"),
              }))
            : [],
          uncertaintyFactors: Array.isArray(rawPriority.uncertaintyFactors)
            ? rawPriority.uncertaintyFactors.map((u: unknown) => String(u))
            : ["Single-angle image visibility limits full hazard assessment."],
          humanVerificationNotice:
            String(rawPriority.humanVerificationNotice || "").trim() ||
            "Backup AI assessment only — human coordinator verification is mandatory before dispatch.",
        },
        resource: {
          deploymentSummary:
            String(rawResource.deploymentSummary || "").trim() ||
            "Preliminary resource suggestions from backup AI provider.",
          recommendedResources: Array.isArray(rawResource.recommendedResources)
            ? rawResource.recommendedResources.map((r: any, idx: number) => {
                const qty = Math.max(
                  1,
                  Math.min(50, Math.round(Number(r?.suggestedQty) || 1))
                );
                return {
                  id: `sec-res-${idx + 1}`,
                  unitType: String(r?.unitType || "Field Assessment Team"),
                  role: String(r?.role || "On-site hazard verification"),
                  suggestedQty: qty,
                  operatorQty: qty,
                  approved: false,
                  priorityWindow: String(r?.priorityWindow || "Verify first"),
                  rationale: String(
                    r?.rationale || "Preliminary backup AI suggestion"
                  ),
                };
              })
            : [],
          safetyPrecautions: Array.isArray(rawResource.safetyPrecautions)
            ? rawResource.safetyPrecautions.map((s: unknown) => String(s))
            : ["Confirm site hazards and electrical isolation before entry."],
          logisticsConstraints: Array.isArray(rawResource.logisticsConstraints)
            ? rawResource.logisticsConstraints.map((l: unknown) => String(l))
            : ["Road access and approach stability require local confirmation."],
        },
        coordinator: {
          executiveBrief:
            String(rawCoordinator.executiveBrief || "").trim() ||
            "Backup vision assessment completed automatically after primary provider unavailability. Review observations, limitations, and verify locally.",
          immediateActions: Array.isArray(rawCoordinator.immediateActions)
            ? rawCoordinator.immediateActions.map((act: any) => ({
                step: String(act?.step || "Conduct ground verification"),
                ownerRole: String(act?.ownerRole || "Incident Coordinator"),
                verificationRequired: act?.verificationRequired !== false,
              }))
            : [
                {
                  step: "Verify scene conditions and location with field responders.",
                  ownerRole: "Incident Coordinator",
                  verificationRequired: true,
                },
              ],
          interAgencyChecklist: Array.isArray(
            rawCoordinator.interAgencyChecklist
          )
            ? rawCoordinator.interAgencyChecklist.map((item: any) => ({
                agency: String(item?.agency || "District Emergency Operations"),
                coordinationNeed: String(
                  item?.coordinationNeed || "Confirm local situation report"
                ),
              }))
            : [],
          criticalDataGaps: Array.isArray(rawCoordinator.criticalDataGaps)
            ? rawCoordinator.criticalDataGaps.map((g: unknown) => String(g))
            : ["On-site structural and accessibility confirmation"],
          commandReadinessNote:
            String(rawCoordinator.commandReadinessNote || "").trim() ||
            `Generated by ${cfg.name} (${cfg.model}) via automatic failover — human verification required.`,
        },
      };
    } catch (err) {
      clearTimeout(timeout);
      throw classifyUpstreamError("secondary", cfg.name, err);
    }
  },
};
