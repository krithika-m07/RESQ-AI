import type { ProviderId } from "./types";

export class ProviderRequestError extends Error {
  readonly providerId: ProviderId;
  readonly isFailoverEligible: boolean;
  readonly isTemporaryOverload: boolean;
  readonly statusCode: number;
  readonly errorCode: string | null;
  readonly errorType: string | null;

  constructor(params: {
    providerId: ProviderId;
    message: string;
    isFailoverEligible: boolean;
    isTemporaryOverload: boolean;
    statusCode?: number;
    errorCode?: string | null;
    errorType?: string | null;
  }) {
    super(params.message);
    this.name = "ProviderRequestError";
    this.providerId = params.providerId;
    this.isFailoverEligible = params.isFailoverEligible;
    this.isTemporaryOverload = params.isTemporaryOverload;
    this.statusCode = params.statusCode ?? 503;
    this.errorCode = params.errorCode ?? null;
    this.errorType = params.errorType ?? null;
  }
}

/**
 * Strips any API keys, masked key fragments, bearer tokens, or query secrets
 * from upstream error strings before exposing user-friendly status text or logs.
 */
export function sanitizeErrorText(raw: string): string {
  return raw
    .replace(/Bearer\s+[A-Za-z0-9._\-+/*=]+/gi, "Bearer [REDACTED]")
    .replace(/\b(sk-[A-Za-z0-9_.*\-]{6,})/g, "[REDACTED_KEY]")
    .replace(/\b(AIza[A-Za-z0-9_.*\-]{6,})/g, "[REDACTED_KEY]")
    .replace(/\b(gsk_[A-Za-z0-9_.*\-]{6,})/g, "[REDACTED_KEY]")
    .replace(/\b(xai-[A-Za-z0-9_.*\-]{6,})/g, "[REDACTED_KEY]")
    .replace(/\b(hf_[A-Za-z0-9_.*\-]{6,})/g, "[REDACTED_KEY]")
    .replace(/([?&](?:key|api_key|token|secret)=)[^&\s]+/gi, "$1[REDACTED]");
}

export interface UpstreamErrorDetails {
  code: string | null;
  type: string | null;
  sanitizedMessage: string | null;
}

export function extractUpstreamErrorDetails(rawBody: string): UpstreamErrorDetails {
  const trimmed = rawBody.trim();
  if (!trimmed) {
    return { code: null, type: null, sanitizedMessage: null };
  }

  try {
    const parsed = JSON.parse(trimmed) as {
      error?: { message?: unknown; code?: unknown; type?: unknown };
      message?: unknown;
      detail?: unknown;
      code?: unknown;
      type?: unknown;
    };
    const errObj = parsed?.error ?? parsed;
    const rawMessage =
      typeof errObj?.message === "string"
        ? errObj.message
        : typeof parsed?.detail === "string"
        ? parsed.detail
        : trimmed;
    const code =
      typeof errObj?.code === "string" && errObj.code.trim()
        ? sanitizeErrorText(errObj.code.trim())
        : null;
    const type =
      typeof errObj?.type === "string" && errObj.type.trim()
        ? sanitizeErrorText(errObj.type.trim())
        : null;

    return {
      code,
      type,
      sanitizedMessage: sanitizeErrorText(rawMessage).slice(0, 260),
    };
  } catch {
    return {
      code: null,
      type: null,
      sanitizedMessage: sanitizeErrorText(trimmed).slice(0, 260),
    };
  }
}

function buildAuthDiagnosticMessage(
  providerLabel: string,
  status: number,
  details: UpstreamErrorDetails
): string {
  const lower = `${details.code ?? ""} ${details.type ?? ""} ${details.sanitizedMessage ?? ""}`.toLowerCase();
  const codeSuffix = details.code ? ` [${details.code}]` : "";

  if (
    lower.includes("incorrect api key") ||
    lower.includes("invalid_api_key") ||
    lower.includes("invalid api key") ||
    lower.includes("api_key_invalid")
  ) {
    return `${providerLabel} authentication failed (HTTP ${status}${codeSuffix}): Provider rejected the API key as invalid or revoked. Verify SECONDARY_AI_API_KEY in server secrets.`;
  }

  if (
    lower.includes("missing") ||
    lower.includes("didn't provide an api key") ||
    lower.includes("did not provide") ||
    lower.includes("bearer")
  ) {
    return `${providerLabel} authentication failed (HTTP ${status}${codeSuffix}): Provider reported a missing or malformed Authorization Bearer header.`;
  }

  if (
    lower.includes("organization") ||
    lower.includes("project") ||
    lower.includes("scope") ||
    lower.includes("permission") ||
    lower.includes("restricted") ||
    lower.includes("country") ||
    lower.includes("region")
  ) {
    return `${providerLabel} access restricted (HTTP ${status}${codeSuffix}): ${details.sanitizedMessage ?? "Account, project, model, or region permissions blocked this request."}`;
  }

  if (details.sanitizedMessage) {
    return `${providerLabel} rejected credentials or access (HTTP ${status}${codeSuffix}): ${details.sanitizedMessage}`;
  }

  return `${providerLabel} rejected credentials or access permissions (HTTP ${status}).`;
}

export function classifyUpstreamError(
  providerId: ProviderId,
  providerLabel: string,
  err: unknown,
  explicitStatus?: number
): ProviderRequestError {
  if (err instanceof ProviderRequestError) {
    return err;
  }

  const rawOriginal = err instanceof Error ? err.message : String(err);
  const details = extractUpstreamErrorDetails(rawOriginal);
  const rawMsg = sanitizeErrorText(rawOriginal);
  const lower = rawMsg.toLowerCase();
  const status = explicitStatus ?? extractHttpStatus(lower);

  if (status === 401 || status === 403) {
    return new ProviderRequestError({
      providerId,
      message: buildAuthDiagnosticMessage(providerLabel, status, details),
      isFailoverEligible: true,
      isTemporaryOverload: false,
      statusCode: status,
      errorCode: details.code,
      errorType: details.type,
    });
  }

  if (status === 400) {
    return new ProviderRequestError({
      providerId,
      message: `${providerLabel} rejected the analysis request (400).`,
      isFailoverEligible: false,
      isTemporaryOverload: false,
      statusCode: 400,
      errorCode: details.code,
      errorType: details.type,
    });
  }

  if (status === 404) {
    return new ProviderRequestError({
      providerId,
      message: `${providerLabel} reported the configured endpoint or model was not found (404).`,
      isFailoverEligible: true,
      isTemporaryOverload: true,
      statusCode: 404,
      errorCode: details.code,
      errorType: details.type,
    });
  }

  if (
    status === 503 ||
    (!status &&
      (lower.includes("503") ||
        lower.includes("unavailable") ||
        lower.includes("high demand") ||
        lower.includes("overloaded") ||
        lower.includes("temporarily unavailable")))
  ) {
    return new ProviderRequestError({
      providerId,
      message: `${providerLabel} is temporarily overloaded or unavailable (503).`,
      isFailoverEligible: true,
      isTemporaryOverload: true,
      statusCode: 503,
      errorCode: details.code,
      errorType: details.type,
    });
  }

  if (
    status === 429 ||
    (!status &&
      (lower.includes("429") ||
        lower.includes("resource_exhausted") ||
        lower.includes("quota") ||
        lower.includes("rate") ||
        lower.includes("too many requests")))
  ) {
    return new ProviderRequestError({
      providerId,
      message: `${providerLabel} reached a temporary rate or quota limit (429).`,
      isFailoverEligible: true,
      isTemporaryOverload: true,
      statusCode: 429,
      errorCode: details.code,
      errorType: details.type,
    });
  }

  if (status === 500 || status === 502 || status === 504) {
    return new ProviderRequestError({
      providerId,
      message: `${providerLabel} returned a temporary server error (${status}).`,
      isFailoverEligible: true,
      isTemporaryOverload: true,
      statusCode: status,
      errorCode: details.code,
      errorType: details.type,
    });
  }

  if (
    lower.includes("etimedout") ||
    lower.includes("econnreset") ||
    lower.includes("econnrefused") ||
    lower.includes("abort") ||
    lower.includes("timed out") ||
    lower.includes("fetch failed") ||
    lower.includes("network")
  ) {
    return new ProviderRequestError({
      providerId,
      message: `${providerLabel} could not be reached due to a network or timeout error.`,
      isFailoverEligible: true,
      isTemporaryOverload: true,
      statusCode: 503,
      errorCode: details.code,
      errorType: details.type,
    });
  }

  if (lower.includes("not_found")) {
    return new ProviderRequestError({
      providerId,
      message: `${providerLabel} reported the configured endpoint or model was not found (404).`,
      isFailoverEligible: true,
      isTemporaryOverload: true,
      statusCode: 404,
      errorCode: details.code,
      errorType: details.type,
    });
  }

  if (
    lower.includes("permission_denied") ||
    lower.includes("api_key_invalid") ||
    lower.includes("invalid_api_key") ||
    lower.includes("unauthorized") ||
    lower.includes("invalid api key")
  ) {
    return new ProviderRequestError({
      providerId,
      message: buildAuthDiagnosticMessage(providerLabel, 401, details),
      isFailoverEligible: true,
      isTemporaryOverload: false,
      statusCode: 401,
      errorCode: details.code,
      errorType: details.type,
    });
  }

  if (lower.includes("400")) {
    return new ProviderRequestError({
      providerId,
      message: `${providerLabel} rejected the analysis request (400).`,
      isFailoverEligible: false,
      isTemporaryOverload: false,
      statusCode: 400,
      errorCode: details.code,
      errorType: details.type,
    });
  }

  return new ProviderRequestError({
    providerId,
    message: `${providerLabel} failed to complete live analysis.`,
    isFailoverEligible: true,
    isTemporaryOverload: true,
    statusCode: 503,
    errorCode: details.code,
    errorType: details.type,
  });
}

function extractHttpStatus(lower: string): number | undefined {
  const match = lower.match(/\b(400|401|403|404|429|500|502|503|504)\b/);
  return match ? Number(match[1]) : undefined;
}
