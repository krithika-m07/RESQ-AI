import { ProviderRequestError } from "./errors";
import { geminiProvider } from "./geminiProvider";
import {
  getSecondarySafeDiagnostics,
  runSecondarySafeDiagnosticProbe,
  secondaryProvider,
} from "./secondaryProvider";
import type {
  AIProviderStatusSnapshot,
  NormalizedAssessmentResult,
  ProviderRuntimeState,
  VisionAnalysisInput,
  VisionProviderAdapter,
} from "./types";

export interface FailoverExecutionResult {
  result: NormalizedAssessmentResult;
  failoverTriggered: boolean;
  primaryError: string | null;
}

export interface ProviderRegistryOptions {
  primary?: VisionProviderAdapter;
  secondary?: VisionProviderAdapter;
}

export class MultiProviderOrchestrator {
  private primary: VisionProviderAdapter;
  private secondary: VisionProviderAdapter;
  private state: AIProviderStatusSnapshot;

  constructor(options: ProviderRegistryOptions = {}) {
    this.primary = options.primary ?? geminiProvider;
    this.secondary = options.secondary ?? secondaryProvider;
    const pCfg = this.primary.getConfigStatus();
    const sCfg = this.secondary.getConfigStatus();

    this.state = {
      primary: {
        id: "gemini",
        name: pCfg.name,
        model: pCfg.model,
        configured: pCfg.configured,
        status: pCfg.configured ? "ready" : "unconfigured",
        lastError: null,
      },
      secondary: {
        id: "secondary",
        name: sCfg.name,
        model: sCfg.model,
        configured: sCfg.configured,
        status: sCfg.configured ? "ready" : "unconfigured",
        lastError: null,
        diagnostics: getSecondarySafeDiagnostics(),
      },
      latestProviderUsed: "none",
      latestProviderLabel: "None yet",
      latestAnalysisKind: "none",
      failoverTriggered: false,
      lastUpdatedAt: null,
    };
  }

  getStatusSnapshot(): AIProviderStatusSnapshot {
    const pCfg = this.primary.getConfigStatus();
    const sCfg = this.secondary.getConfigStatus();

    const refreshConfigured = (
      prev: ProviderRuntimeState,
      cfg: ReturnType<VisionProviderAdapter["getConfigStatus"]>
    ): ProviderRuntimeState => ({
      ...prev,
      name: cfg.name,
      model: cfg.model,
      configured: cfg.configured,
      status: cfg.configured
        ? prev.status === "unconfigured"
          ? "ready"
          : prev.status
        : "unconfigured",
    });

    const secState = refreshConfigured(this.state.secondary, sCfg);
    secState.diagnostics = getSecondarySafeDiagnostics();

    return {
      ...this.state,
      primary: refreshConfigured(this.state.primary, pCfg),
      secondary: secState,
    };
  }

  async diagnoseSecondary(): Promise<AIProviderStatusSnapshot> {
    const diag = await runSecondarySafeDiagnosticProbe();
    const sCfg = this.secondary.getConfigStatus();

    let nextStatus = this.state.secondary.status;
    let nextError = this.state.secondary.lastError;

    if (!sCfg.configured) {
      nextStatus = "unconfigured";
      nextError = null;
    } else if (diag.lastHttpStatus && diag.lastHttpStatus >= 200 && diag.lastHttpStatus < 300) {
      nextStatus = "ready";
      nextError = null;
    } else if (diag.lastHttpStatus === 401 || diag.lastHttpStatus === 403 || diag.lastErrorCode === "malformed_api_key") {
      nextStatus = "unavailable";
      nextError = diag.diagnosisSummary;
    } else if (diag.lastHttpStatus && diag.lastHttpStatus >= 400) {
      nextStatus = "degraded";
      nextError = diag.diagnosisSummary;
    }

    this.state.secondary = {
      ...this.state.secondary,
      name: sCfg.name,
      model: sCfg.model,
      configured: sCfg.configured,
      status: nextStatus,
      lastError: nextError,
      diagnostics: diag,
    };
    this.state.lastUpdatedAt = new Date().toISOString();
    return this.getStatusSnapshot();
  }

  markDemoModeUsed(label = "Demonstration Mode (Simulated)") {
    const snap = this.getStatusSnapshot();
    this.state = {
      ...snap,
      latestProviderUsed: "demo",
      latestProviderLabel: label,
      latestAnalysisKind: "simulated-demo",
      lastUpdatedAt: new Date().toISOString(),
    };
  }

  /**
   * Executes primary provider once, then automatically falls back to secondary
   * ONLY on eligible failures (never loops or performs uncontrolled retries).
   */
  async executeWithFailover(
    input: VisionAnalysisInput,
    onProgress?: (event: {
      stage: "trying-primary" | "primary-failed-failover" | "completed";
      primaryError?: string;
    }) => void
  ): Promise<FailoverExecutionResult> {
    const pCfg = this.primary.getConfigStatus();
    const sCfg = this.secondary.getConfigStatus();

    this.state.primary = {
      id: "gemini",
      name: pCfg.name,
      model: pCfg.model,
      configured: pCfg.configured,
      status: pCfg.configured ? "active" : "unconfigured",
      lastError: null,
    };
    this.state.secondary = {
      id: "secondary",
      name: sCfg.name,
      model: sCfg.model,
      configured: sCfg.configured,
      status: sCfg.configured ? "ready" : "unconfigured",
      lastError: null,
    };

    onProgress?.({ stage: "trying-primary" });

    try {
      const primaryResult = await this.primary.analyze(input);
      this.state = {
        ...this.getStatusSnapshot(),
        primary: {
          ...this.state.primary,
          status: "ready",
          lastError: null,
        },
        latestProviderUsed: "gemini",
        latestProviderLabel: primaryResult.providerLabel,
        latestAnalysisKind: "real-ai",
        failoverTriggered: false,
        lastUpdatedAt: new Date().toISOString(),
      };
      onProgress?.({ stage: "completed" });
      return {
        result: primaryResult,
        failoverTriggered: false,
        primaryError: null,
      };
    } catch (primaryErr) {
      const pError =
        primaryErr instanceof ProviderRequestError
          ? primaryErr
          : new ProviderRequestError({
              providerId: "gemini",
              message: "Primary Gemini analysis failed.",
              isFailoverEligible: true,
              isTemporaryOverload: true,
            });

      this.state.primary = {
        ...this.state.primary,
        status: pError.isTemporaryOverload ? "degraded" : "unavailable",
        lastError: pError.message,
      };

      // Do not fail over on non-retryable client/malformed errors
      if (!pError.isFailoverEligible) {
        this.state.lastUpdatedAt = new Date().toISOString();
        throw pError;
      }

      if (!sCfg.configured) {
        this.state.lastUpdatedAt = new Date().toISOString();
        throw new ProviderRequestError({
          providerId: "gemini",
          message: `${pError.message} Secondary backup AI provider is not configured—switch to Demo Mode or retry later.`,
          isFailoverEligible: false,
          isTemporaryOverload: pError.isTemporaryOverload,
          statusCode: pError.statusCode,
        });
      }

      // Single controlled failover attempt to Secondary provider
      this.state.secondary = {
        ...this.state.secondary,
        status: "active",
      };
      onProgress?.({
        stage: "primary-failed-failover",
        primaryError: pError.message,
      });

      try {
        const secondaryResult = await this.secondary.analyze(input);
        this.state = {
          ...this.getStatusSnapshot(),
          primary: this.state.primary,
          secondary: {
            ...this.state.secondary,
            status: "ready",
            lastError: null,
          },
          latestProviderUsed: "secondary",
          latestProviderLabel: secondaryResult.providerLabel,
          latestAnalysisKind: "real-ai",
          failoverTriggered: true,
          lastUpdatedAt: new Date().toISOString(),
        };
        onProgress?.({ stage: "completed" });
        return {
          result: secondaryResult,
          failoverTriggered: true,
          primaryError: pError.message,
        };
      } catch (secondaryErr) {
        const sError =
          secondaryErr instanceof ProviderRequestError
            ? secondaryErr
            : new ProviderRequestError({
                providerId: "secondary",
                message: "Secondary backup AI provider failed.",
                isFailoverEligible: false,
                isTemporaryOverload: true,
              });

        this.state.secondary = {
          ...this.state.secondary,
          status: sError.isTemporaryOverload ? "degraded" : "unavailable",
          lastError: sError.message,
        };
        this.state.lastUpdatedAt = new Date().toISOString();

        throw new ProviderRequestError({
          providerId: "secondary",
          message: `Both AI providers are currently unavailable (${pError.message} Backup: ${sError.message}). Switch to Demo Mode to explore illustrative assessment results, or click Retry Analysis later.`,
          isFailoverEligible: false,
          isTemporaryOverload: true,
          statusCode: 503,
        });
      }
    }
  }
}

export const defaultOrchestrator = new MultiProviderOrchestrator();
