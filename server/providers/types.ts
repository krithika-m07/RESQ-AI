export type ProviderId = "gemini" | "secondary";

export type ProviderHealth =
  | "ready"
  | "unconfigured"
  | "active"
  | "degraded"
  | "unavailable";

export interface VisionAnalysisInput {
  cleanedBase64: string;
  mimeType: string;
  incidentTitle: string;
  contextNotes: string;
}

export interface NormalizedDetectedObject {
  id: string;
  label: string;
  category:
    | "hazard"
    | "infrastructure"
    | "vehicle"
    | "person"
    | "debris"
    | "utility";
  confidence: number | null;
  box2d: [number, number, number, number] | null;
  source: "ai-vision" | "secondary-vision";
  notes: string;
}

export interface NormalizedAssessmentResult {
  providerId: ProviderId;
  providerLabel: string;
  modelName: string;
  supportsBoundingBoxes: boolean;
  supportsConfidence: boolean;
  durationMs: number;
  vision: {
    sceneSummary: string;
    lightingAndVisibility: string;
    weatherCues: string;
    detectedObjects: NormalizedDetectedObject[];
  };
  damage: {
    summary: string;
    estimatedDamageClassification?: string;
    visibleIndicators: Array<{
      indicator: string;
      severityCue: "Minor" | "Moderate" | "Severe";
      locationInFrame: string;
    }>;
    potentialInfrastructureImpact: Array<{
      assetType: string;
      potentialImpact: string;
      evidenceBasis: string;
    }>;
    accessibilityConcerns?: string[];
    directObservations: string[];
    analyticalAssumptions: string[];
    limitations?: string[];
    structuralSafetyCaveat: string;
  };
  priority: {
    level: "Low" | "Medium" | "High" | "Critical";
    urgencySummary: string;
    reasoningFactors: Array<{
      factor: string;
      weight: "Primary" | "Secondary" | "Contextual";
      evidence: string;
    }>;
    uncertaintyFactors: string[];
    humanVerificationNotice: string;
  };
  resource: {
    deploymentSummary: string;
    recommendedResources: Array<{
      id: string;
      unitType: string;
      role: string;
      suggestedQty: number;
      operatorQty: number;
      approved: boolean;
      priorityWindow: string;
      rationale: string;
    }>;
    safetyPrecautions: string[];
    logisticsConstraints: string[];
  };
  coordinator: {
    executiveBrief: string;
    immediateActions: Array<{
      step: string;
      ownerRole: string;
      verificationRequired: boolean;
    }>;
    interAgencyChecklist: Array<{
      agency: string;
      coordinationNeed: string;
    }>;
    criticalDataGaps: string[];
    commandReadinessNote: string;
  };
}

export interface ProviderConfigStatus {
  id: ProviderId;
  name: string;
  model: string | null;
  configured: boolean;
}

export interface VisionProviderAdapter {
  readonly id: ProviderId;
  getConfigStatus(): ProviderConfigStatus;
  analyze(input: VisionAnalysisInput): Promise<NormalizedAssessmentResult>;
}

export interface SecondaryProviderDiagnostics {
  keyPresent: boolean;
  keyFormatStatus: "ok" | "missing" | "malformed" | "placeholder";
  keyFormatIssue: string | null;
  authHeaderPreview: string;
  baseUrl: string;
  endpointUrl: string | null;
  model: string;
  lastHttpStatus: number | null;
  lastErrorCode: string | null;
  lastErrorType: string | null;
  diagnosisSummary: string | null;
  checkedAt: string | null;
}

export interface ProviderRuntimeState {
  id: ProviderId;
  name: string;
  model: string | null;
  configured: boolean;
  status: ProviderHealth;
  lastError: string | null;
  diagnostics?: SecondaryProviderDiagnostics;
}

export interface AIProviderStatusSnapshot {
  primary: ProviderRuntimeState;
  secondary: ProviderRuntimeState;
  latestProviderUsed: ProviderId | "demo" | "none";
  latestProviderLabel: string;
  latestAnalysisKind: "real-ai" | "simulated-demo" | "none";
  failoverTriggered: boolean;
  lastUpdatedAt: string | null;
}
