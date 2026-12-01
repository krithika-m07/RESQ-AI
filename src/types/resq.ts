export type PriorityLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export type AgentId = 'vision' | 'damage' | 'priority' | 'resource' | 'coordinator';

export type AgentStatus = 'idle' | 'running' | 'complete' | 'error';

export type PageId =
  | 'overview'
  | 'image-analysis'
  | 'ai-assessment'
  | 'map'
  | 'resource-planning'
  | 'reports';

export type ObjectCategory =
  | 'hazard'
  | 'infrastructure'
  | 'vehicle'
  | 'person'
  | 'debris'
  | 'utility';

export interface DetectedObject {
  id: string;
  label: string;
  category: ObjectCategory;
  confidence: number | null;
  /** Normalized [ymin, xmin, ymax, xmax] in 0..1000 space, or null when unsupported/not provided */
  box2d: [number, number, number, number] | null;
  source: 'ai-vision' | 'secondary-vision' | 'simulated-cv';
  notes: string;
}

export interface VisionAgentResult {
  sceneSummary: string;
  lightingAndVisibility: string;
  weatherCues: string;
  detectedObjects: DetectedObject[];
}

export interface VisibleIndicator {
  indicator: string;
  severityCue: 'Minor' | 'Moderate' | 'Severe';
  locationInFrame: string;
}

export interface InfrastructureImpact {
  assetType: string;
  potentialImpact: string;
  evidenceBasis: string;
}

export interface DamageAgentResult {
  summary: string;
  estimatedDamageClassification?: string;
  visibleIndicators: VisibleIndicator[];
  potentialInfrastructureImpact: InfrastructureImpact[];
  accessibilityConcerns?: string[];
  directObservations: string[];
  analyticalAssumptions: string[];
  limitations?: string[];
  structuralSafetyCaveat: string;
}

export interface PriorityFactor {
  factor: string;
  weight: 'Primary' | 'Secondary' | 'Contextual';
  evidence: string;
}

export interface PriorityAgentResult {
  level: PriorityLevel;
  urgencySummary: string;
  reasoningFactors: PriorityFactor[];
  uncertaintyFactors: string[];
  humanVerificationNotice: string;
}

export interface ResourceRecommendation {
  id: string;
  unitType: string;
  role: string;
  suggestedQty: number;
  operatorQty: number;
  approved: boolean;
  priorityWindow: string;
  rationale: string;
}

export interface ResourceAgentResult {
  deploymentSummary: string;
  recommendedResources: ResourceRecommendation[];
  safetyPrecautions: string[];
  logisticsConstraints: string[];
}

export interface ImmediateAction {
  step: string;
  ownerRole: string;
  verificationRequired: boolean;
}

export interface InterAgencyItem {
  agency: string;
  coordinationNeed: string;
}

export interface CoordinatorAgentResult {
  executiveBrief: string;
  immediateActions: ImmediateAction[];
  interAgencyChecklist: InterAgencyItem[];
  criticalDataGaps: string[];
  commandReadinessNote: string;
}

export type LocationDetectionMethod =
  | 'gps-exif'
  | 'user-provided'
  | 'simulated-sample'
  | 'awaiting';

export type IncidentLocationStatus =
  | 'GPS Detected'
  | 'Manually Selected'
  | 'Awaiting Location'
  | 'Human Verified';

export interface MapCoordinate {
  lat: number | null;
  lng: number | null;
  label: string;
  city?: string;
  state?: string;
  isSimulated: boolean;
  assignmentMethod: 'sample' | 'gps-exif' | 'manual-click' | 'manual-input' | 'none';
  detectionMethod: LocationDetectionMethod;
  locationVerified: boolean;
  locationVerifiedAt?: string;
  gpsSourceNote?: string;
  outOfBoundsWarning?: string;
}

export interface IllustrativeFacility {
  id: string;
  name: string;
  type: 'hospital' | 'shelter' | 'staging';
  lat: number;
  lng: number;
  city?: string;
  state?: string;
  capacityNote: string;
  isIllustrative: true;
}

export type AnalysisMode = 'live' | 'demo';

export type ProviderId = 'gemini' | 'secondary';

export type ProviderHealthStatus =
  | 'ready'
  | 'unconfigured'
  | 'active'
  | 'degraded'
  | 'unavailable';

export interface SecondaryProviderDiagnostics {
  keyPresent: boolean;
  keyFormatStatus: 'ok' | 'missing' | 'malformed' | 'placeholder';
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

export interface ProviderDetailStatus {
  id: ProviderId;
  name: string;
  model: string | null;
  configured: boolean;
  status: ProviderHealthStatus;
  lastError: string | null;
  diagnostics?: SecondaryProviderDiagnostics;
}

export interface AIProviderSystemStatus {
  primary: ProviderDetailStatus;
  secondary: ProviderDetailStatus;
  latestProviderUsed: ProviderId | 'demo' | 'none';
  latestProviderLabel: string;
  latestAnalysisKind: 'real-ai' | 'simulated-demo' | 'none';
  failoverTriggered: boolean;
  lastUpdatedAt: string | null;
}

export type AssessmentOrigin =
  | 'sample-preload'
  | 'live-gemini'
  | 'secondary-ai'
  | 'demo-mode'
  | 'pending';

export interface AgentTimings {
  visionMs?: number;
  damageMs?: number;
  priorityMs?: number;
  resourceMs?: number;
  coordinatorMs?: number;
}

export interface IncidentRecord {
  id: string;
  title: string;
  incidentType: 'uploaded' | 'simulated';
  createdAt: string;
  imageUrl: string;
  imageName: string;
  isSampleImage: boolean;
  isSampleAssessment: boolean;
  assessmentOrigin?: AssessmentOrigin;
  demoTemplateLabel?: string;
  providerUsed?: ProviderId | 'demo' | 'sample-preload';
  providerLabel?: string;
  providerModel?: string | null;
  failoverFromGemini?: boolean;
  aiAnalysisCompleted: boolean;
  contextNotes: string;
  location: MapCoordinate;
  facilities: IllustrativeFacility[];
  vision: VisionAgentResult;
  damage: DamageAgentResult;
  priority: PriorityAgentResult;
  resource: ResourceAgentResult;
  coordinator: CoordinatorAgentResult;
  agentTimings: AgentTimings;
  humanVerified: boolean;
  operatorNotes: string;
}

export type AgentStatusMap = Record<AgentId, AgentStatus>;

export interface AnalysisErrorState {
  message: string;
  isTemporaryOverload: boolean;
}

export interface AnalysisRequestPayload {
  targetIncidentId?: string;
  imageDataUrl: string;
  mimeType: string;
  imageName: string;
  isSampleImage: boolean;
  incidentTitle: string;
  contextNotes: string;
  location: MapCoordinate;
}

export function getIncidentLocationStatus(
  loc: MapCoordinate
): IncidentLocationStatus {
  if (loc.locationVerified && loc.lat !== null && loc.lng !== null) {
    return 'Human Verified';
  }
  if (loc.lat === null || loc.lng === null || loc.detectionMethod === 'awaiting') {
    return 'Awaiting Location';
  }
  if (loc.detectionMethod === 'gps-exif') {
    return 'GPS Detected';
  }
  return 'Manually Selected';
}

export function getLocationMethodLabel(loc: MapCoordinate): string {
  switch (loc.detectionMethod) {
    case 'gps-exif':
      return 'GPS extracted from image';
    case 'user-provided':
      return 'User-provided location';
    case 'simulated-sample':
      return 'SIMULATED demo location';
    default:
      return 'Awaiting location input';
  }
}
