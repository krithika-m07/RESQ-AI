import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Menu, RotateCw } from 'lucide-react';
import { SafetyBanner } from './components/SafetyBanner';
import { Sidebar } from './components/Sidebar';
import {
  DEFAULT_ILLUSTRATIVE_FACILITIES,
  SAMPLE_SCENARIOS,
  buildDemoModeAssessment,
  hasValidIndiaCoordinates,
} from './data/samples';
import { AiAssessmentPage } from './pages/AiAssessmentPage';
import { ImageAnalysisPage } from './pages/ImageAnalysisPage';
import { MapPage } from './pages/MapPage';
import { OverviewPage } from './pages/OverviewPage';
import { ReportsPage } from './pages/ReportsPage';
import { ResourcePlanningPage } from './pages/ResourcePlanningPage';
import type {
  AIProviderSystemStatus,
  AgentId,
  AgentStatus,
  AgentStatusMap,
  AgentTimings,
  AnalysisErrorState,
  AnalysisMode,
  AnalysisRequestPayload,
  CoordinatorAgentResult,
  DamageAgentResult,
  IncidentRecord,
  MapCoordinate,
  PageId,
  PriorityAgentResult,
  ProviderId,
  ResourceAgentResult,
  ResourceRecommendation,
  VisionAgentResult,
} from './types/resq';

const INITIAL_AGENT_STATUSES: AgentStatusMap = {
  vision: 'complete',
  damage: 'complete',
  priority: 'complete',
  resource: 'complete',
  coordinator: 'complete',
};

const IDLE_AGENT_STATUSES: AgentStatusMap = {
  vision: 'idle',
  damage: 'idle',
  priority: 'idle',
  resource: 'idle',
  coordinator: 'idle',
};

function createPendingAssessmentPlaceholders(imageName: string): Pick<
  IncidentRecord,
  'vision' | 'damage' | 'priority' | 'resource' | 'coordinator' | 'agentTimings'
> {
  return {
    vision: {
      sceneSummary: `Uploaded image (${imageName}) staged. AI vision analysis has not been executed yet; location identification and verification work independently.`,
      lightingAndVisibility: 'Pending Gemini Vision analysis',
      weatherCues: 'Pending Gemini Vision analysis',
      detectedObjects: [],
    },
    damage: {
      summary: 'Damage assessment pending AI image analysis.',
      visibleIndicators: [],
      potentialInfrastructureImpact: [],
      directObservations: [
        'Image uploaded and staged for operator review.',
        'Run Gemini analysis when ready to extract visual damage cues.',
      ],
      analyticalAssumptions: [
        'No automated structural or hazard inference has been generated yet.',
      ],
      structuralSafetyCaveat:
        'Visual imagery alone cannot confirm structural integrity; await field inspection and human verification.',
    },
    priority: {
      level: 'Medium',
      urgencySummary:
        'Preliminary placeholder tier pending AI visual assessment and coordinator review.',
      reasoningFactors: [
        {
          factor: 'Awaiting AI & field triage',
          weight: 'Contextual',
          evidence: 'Image uploaded; AI assessment has not run yet.',
        },
      ],
      uncertaintyFactors: [
        'AI visual analysis has not yet been executed on this uploaded image.',
      ],
      humanVerificationNotice:
        'Prototype system: location verification and dispatch triage always require human coordinator confirmation.',
    },
    resource: {
      deploymentSummary:
        'No AI-suggested units generated yet. Run Gemini analysis or add units manually.',
      recommendedResources: [],
      safetyPrecautions: [
        'Confirm site hazards and location verification with field responders before dispatch.',
      ],
      logisticsConstraints: [
        'Access route constraints pending visual and field assessment.',
      ],
    },
    coordinator: {
      executiveBrief:
        'Uploaded incident registered. Location identification and map verification are active independently; run Gemini AI assessment when ready.',
      immediateActions: [
        {
          step: 'Confirm or verify the incident location in India.',
          ownerRole: 'GIS / Incident Coordinator',
          verificationRequired: true,
        },
      ],
      interAgencyChecklist: [],
      criticalDataGaps: ['AI visual assessment and on-site responder confirmation'],
      commandReadinessNote:
        'Uploaded incident awaiting AI assessment (optional) and human location/triage verification.',
    },
    agentTimings: {},
  };
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [incidents, setIncidents] = useState<IncidentRecord[]>(() =>
    SAMPLE_SCENARIOS.map((s) => s.record)
  );
  const [activeIncidentId, setActiveIncidentId] = useState<string>(
    SAMPLE_SCENARIOS[0].record.id
  );
  const [agentStatuses, setAgentStatuses] = useState<AgentStatusMap>(
    INITIAL_AGENT_STATUSES
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>('live');
  const [demoTemplateId, setDemoTemplateId] = useState<string>(
    SAMPLE_SCENARIOS[0].id
  );
  const [providerStatus, setProviderStatus] =
    useState<AIProviderSystemStatus | null>(null);
  const [failoverBanner, setFailoverBanner] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<AnalysisErrorState | null>(
    null
  );
  const [lastAnalysisRequest, setLastAnalysisRequest] =
    useState<AnalysisRequestPayload | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/providers/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AIProviderSystemStatus | null) => {
        if (!cancelled && data) {
          setProviderStatus(data);
        }
      })
      .catch(() => {
        // Leave null if backend offline; UI remains functional
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeIncident =
    incidents.find((inc) => inc.id === activeIncidentId) ?? incidents[0];

  const updateIncidentById = useCallback(
    (id: string, updater: (prev: IncidentRecord) => IncidentRecord) => {
      setIncidents((prevList) =>
        prevList.map((item) => (item.id === id ? updater(item) : item))
      );
    },
    []
  );

  const updateActiveIncident = useCallback(
    (updater: (prev: IncidentRecord) => IncidentRecord) => {
      updateIncidentById(activeIncident.id, updater);
    },
    [activeIncident.id, updateIncidentById]
  );

  const handleLoadSample = (sampleId: string) => {
    const found = SAMPLE_SCENARIOS.find((s) => s.id === sampleId);
    if (!found) return;
    setIncidents((prev) => {
      const exists = prev.some((r) => r.id === found.record.id);
      return exists ? prev : [found.record, ...prev];
    });
    setActiveIncidentId(found.record.id);
    setAgentStatuses(INITIAL_AGENT_STATUSES);
    setAnalysisError(null);
  };

  const handleRegisterUploadedIncident = (params: {
    imageDataUrl: string;
    imageName: string;
    incidentTitle: string;
    contextNotes: string;
    location: MapCoordinate;
  }): string => {
    const newId = `UPL-${Date.now().toString().slice(-6)}`;
    const placeholders = createPendingAssessmentPlaceholders(params.imageName);
    const newRecord: IncidentRecord = {
      id: newId,
      title: params.incidentTitle,
      incidentType: 'uploaded',
      createdAt: new Date().toISOString(),
      imageUrl: params.imageDataUrl,
      imageName: params.imageName,
      isSampleImage: false,
      isSampleAssessment: false,
      assessmentOrigin: 'pending',
      aiAnalysisCompleted: false,
      contextNotes: params.contextNotes,
      location: params.location,
      facilities: DEFAULT_ILLUSTRATIVE_FACILITIES,
      ...placeholders,
      humanVerified: false,
      operatorNotes: '',
    };

    setIncidents((prev) => [newRecord, ...prev]);
    setActiveIncidentId(newId);
    setAgentStatuses(IDLE_AGENT_STATUSES);
    setAnalysisError(null);
    return newId;
  };

  const handleVerifyIncidentLocation = (incidentId: string) => {
    updateIncidentById(incidentId, (prev) => {
      if (!hasValidIndiaCoordinates(prev.location)) return prev;
      return {
        ...prev,
        location: {
          ...prev.location,
          locationVerified: true,
          locationVerifiedAt: new Date().toISOString(),
        },
      };
    });
  };

  const applyDemoAssessmentToIncident = useCallback(
    (
      targetId: string,
      templateId: string,
      overrideTitle?: string,
      overrideNotes?: string
    ) => {
      const demo = buildDemoModeAssessment(templateId);
      let createdDemoRecordId: string | null = null;

      setIncidents((prevList) => {
        const target = prevList.find((item) => item.id === targetId);
        // Never overwrite real AI analysis results with simulated Demo Mode results
        if (
          target &&
          (target.assessmentOrigin === 'live-gemini' ||
            target.assessmentOrigin === 'secondary-ai')
        ) {
          const demoId = `DEMO-${Date.now().toString().slice(-6)}`;
          createdDemoRecordId = demoId;
          const isUploaded = target.incidentType === 'uploaded';
          const demoClone: IncidentRecord = {
            ...target,
            id: demoId,
            title: `${overrideTitle || target.title} (Demo Simulation)`,
            contextNotes: overrideNotes ?? target.contextNotes,
            isSampleAssessment: true,
            assessmentOrigin: 'demo-mode',
            demoTemplateLabel: demo.templateLabel,
            providerUsed: 'demo',
            providerLabel: 'Demonstration Mode (Simulated)',
            providerModel: null,
            failoverFromGemini: false,
            aiAnalysisCompleted: true,
            humanVerified: false,
            vision: isUploaded
              ? {
                  sceneSummary:
                    'Demonstration Mode active: Live computer-vision object detection was NOT run on this uploaded image. No objects or bounding boxes have been fabricated.',
                  lightingAndVisibility:
                    'Not evaluated by AI (Demonstration Mode uses predefined sample assessment data only).',
                  weatherCues:
                    'Not evaluated by AI (Demonstration Mode uses predefined sample assessment data only).',
                  detectedObjects: [],
                }
              : target.vision,
            damage: demo.damage,
            priority: demo.priority,
            resource: demo.resource,
            coordinator: demo.coordinator,
            agentTimings: {
              visionMs: 0,
              damageMs: 0,
              priorityMs: 0,
              resourceMs: 0,
              coordinatorMs: 0,
            },
          };
          return [demoClone, ...prevList];
        }

        return prevList.map((prev) => {
          if (prev.id !== targetId) return prev;
          const isUploaded = prev.incidentType === 'uploaded';
          return {
            ...prev,
            title: overrideTitle || prev.title,
            contextNotes: overrideNotes ?? prev.contextNotes,
            isSampleAssessment: true,
            assessmentOrigin: 'demo-mode',
            demoTemplateLabel: demo.templateLabel,
            providerUsed: 'demo',
            providerLabel: 'Demonstration Mode (Simulated)',
            providerModel: null,
            failoverFromGemini: false,
            aiAnalysisCompleted: true,
            vision: isUploaded
              ? {
                  sceneSummary:
                    'Demonstration Mode active: Live computer-vision object detection was NOT run on this uploaded image. No objects or bounding boxes have been fabricated.',
                  lightingAndVisibility:
                    'Not evaluated by AI (Demonstration Mode uses predefined sample assessment data only).',
                  weatherCues:
                    'Not evaluated by AI (Demonstration Mode uses predefined sample assessment data only).',
                  detectedObjects: [],
                }
              : prev.vision,
            damage: demo.damage,
            priority: demo.priority,
            resource: demo.resource,
            coordinator: demo.coordinator,
            agentTimings: {
              visionMs: 0,
              damageMs: 0,
              priorityMs: 0,
              resourceMs: 0,
              coordinatorMs: 0,
            },
          };
        });
      });

      if (createdDemoRecordId) {
        setActiveIncidentId(createdDemoRecordId);
      }

      setAgentStatuses(INITIAL_AGENT_STATUSES);
      setAnalysisError(null);
      setFailoverBanner(null);
      setProviderStatus((prev) =>
        prev
          ? {
              ...prev,
              latestProviderUsed: 'demo',
              latestProviderLabel: `Demonstration Mode (${demo.templateLabel})`,
              latestAnalysisKind: 'simulated-demo',
              lastUpdatedAt: new Date().toISOString(),
            }
          : prev
      );
      void fetch('/api/providers/demo-active', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: `Demonstration Mode (${demo.templateLabel})`,
        }),
      }).catch(() => {});
    },
    []
  );

  const handleChangeAnalysisMode = (mode: AnalysisMode) => {
    setAnalysisMode(mode);
    setAnalysisError(null);
    if (
      mode === 'demo' &&
      (activeIncident.assessmentOrigin === 'pending' ||
        !activeIncident.aiAnalysisCompleted)
    ) {
      applyDemoAssessmentToIncident(activeIncident.id, demoTemplateId);
    }
  };

  const handleSwitchToDemoAndGenerate = (templateOverride?: string) => {
    const chosenTpl = templateOverride ?? demoTemplateId;
    setAnalysisMode('demo');
    setDemoTemplateId(chosenTpl);
    const targetId = lastAnalysisRequest?.targetIncidentId ?? activeIncident.id;
    applyDemoAssessmentToIncident(
      targetId,
      chosenTpl,
      lastAnalysisRequest?.incidentTitle,
      lastAnalysisRequest?.contextNotes
    );
  };

  const handleAnalyzeImage = async (params: AnalysisRequestPayload) => {
    if (analysisMode === 'demo') {
      const targetId = params.targetIncidentId ?? activeIncident.id;
      applyDemoAssessmentToIncident(
        targetId,
        demoTemplateId,
        params.incidentTitle,
        params.contextNotes
      );
      return;
    }

    setLastAnalysisRequest(params);
    setIsAnalyzing(true);
    setAnalysisError(null);
    setFailoverBanner(null);
    setAgentStatuses(IDLE_AGENT_STATUSES);

    let visionData: VisionAgentResult | null = null;
    let damageData: DamageAgentResult | null = null;
    let priorityData: PriorityAgentResult | null = null;
    let resourceData: ResourceAgentResult | null = null;
    let coordinatorData: CoordinatorAgentResult | null = null;
    let usedProviderId: ProviderId = 'gemini';
    let usedProviderLabel = 'Gemini (Primary)';
    let usedProviderModel: string | null = null;
    let failoverTriggered = false;
    let primaryErrorText: string | null = null;
    const collectedTimings: AgentTimings = {};

    try {
      const response = await fetch('/api/analyze-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: params.imageDataUrl,
          mimeType: params.mimeType,
          incidentTitle: params.incidentTitle,
          contextNotes: params.contextNotes,
        }),
      });

      if (!response.ok) {
        const errJson = (await response.json().catch(() => ({}))) as {
          error?: string;
          isTemporaryOverload?: boolean;
        };
        const msg =
          errJson.error || `Server returned HTTP ${response.status}.`;
        setAnalysisError({
          message: msg,
          isTemporaryOverload: Boolean(
            errJson.isTemporaryOverload ||
              response.status === 503 ||
              response.status === 429
          ),
        });
        setAgentStatuses(
          activeIncident.aiAnalysisCompleted
            ? INITIAL_AGENT_STATUSES
            : IDLE_AGENT_STATUSES
        );
        return;
      }

      if (!response.body) {
        setAnalysisError({
          message:
            'Unable to read the AI assessment stream. Your incident data and demonstration dashboard remain preserved.',
          isTemporaryOverload: true,
        });
        setAgentStatuses(
          activeIncident.aiAnalysisCompleted
            ? INITIAL_AGENT_STATUSES
            : IDLE_AGENT_STATUSES
        );
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const rawEvent of events) {
          const line = rawEvent
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!line) continue;

          const payload = JSON.parse(line.slice(6)) as {
            type: string;
            agent?: AgentId;
            status?: AgentStatus;
            durationMs?: number;
            data?: unknown;
            error?: string;
            isTemporaryOverload?: boolean;
            snapshot?: AIProviderSystemStatus;
            providerId?: ProviderId;
            providerLabel?: string;
            modelName?: string;
            failoverTriggered?: boolean;
            primaryError?: string | null;
          };

          if (payload.snapshot) {
            setProviderStatus(payload.snapshot);
          }

          if (payload.type === 'provider-meta') {
            usedProviderId = payload.providerId ?? 'gemini';
            usedProviderLabel = payload.providerLabel ?? 'Gemini (Primary)';
            usedProviderModel = payload.modelName ?? null;
            failoverTriggered = Boolean(payload.failoverTriggered);
            primaryErrorText = payload.primaryError ?? null;
          } else if (payload.type === 'agent-status' && payload.agent && payload.status) {
            const agent = payload.agent;
            const status = payload.status;
            setAgentStatuses((prev) => ({ ...prev, [agent]: status }));
          } else if (payload.type === 'agent-result' && payload.agent) {
            const agent = payload.agent;
            const durationMs = payload.durationMs ?? 0;
            setAgentStatuses((prev) => ({ ...prev, [agent]: 'complete' }));

            if (agent === 'vision') {
              visionData = payload.data as VisionAgentResult;
              collectedTimings.visionMs = durationMs;
            } else if (agent === 'damage') {
              damageData = payload.data as DamageAgentResult;
              collectedTimings.damageMs = durationMs;
            } else if (agent === 'priority') {
              priorityData = payload.data as PriorityAgentResult;
              collectedTimings.priorityMs = durationMs;
            } else if (agent === 'resource') {
              resourceData = payload.data as ResourceAgentResult;
              collectedTimings.resourceMs = durationMs;
            } else if (agent === 'coordinator') {
              coordinatorData = payload.data as CoordinatorAgentResult;
              collectedTimings.coordinatorMs = durationMs;
            }
          } else if (payload.type === 'error') {
            setAnalysisError({
              message:
                payload.error ||
                'Live AI analysis is temporarily unavailable. Switch to Demo Mode to explore illustrative assessment results or click Retry Analysis.',
              isTemporaryOverload: payload.isTemporaryOverload ?? true,
            });
            setAgentStatuses(
              activeIncident.aiAnalysisCompleted
                ? INITIAL_AGENT_STATUSES
                : IDLE_AGENT_STATUSES
            );
            return;
          }
        }
      }

      if (
        visionData &&
        damageData &&
        priorityData &&
        resourceData &&
        coordinatorData
      ) {
        const origin =
          usedProviderId === 'secondary' ? 'secondary-ai' : 'live-gemini';

        if (failoverTriggered) {
          setFailoverBanner(
            `Primary Gemini temporarily failed (${
              primaryErrorText ?? 'service unavailable'
            }). Analysis was completed automatically using ${usedProviderLabel}.`
          );
        }

        if (params.targetIncidentId) {
          let updatedExisting = false;
          setIncidents((prev) =>
            prev.map((rec) => {
              if (rec.id !== params.targetIncidentId) return rec;
              updatedExisting = true;
              return {
                ...rec,
                title: params.incidentTitle || rec.title,
                contextNotes: params.contextNotes || rec.contextNotes,
                isSampleAssessment: false,
                assessmentOrigin: origin,
                demoTemplateLabel: undefined,
                providerUsed: usedProviderId,
                providerLabel: usedProviderLabel,
                providerModel: usedProviderModel,
                failoverFromGemini: failoverTriggered,
                aiAnalysisCompleted: true,
                // Preserve whatever EXIF / manual location was already assigned on the record
                location:
                  rec.location.lat !== null && rec.location.lng !== null
                    ? rec.location
                    : params.location,
                vision: visionData as VisionAgentResult,
                damage: damageData as DamageAgentResult,
                priority: priorityData as PriorityAgentResult,
                resource: resourceData as ResourceAgentResult,
                coordinator: coordinatorData as CoordinatorAgentResult,
                agentTimings: collectedTimings,
              };
            })
          );
          if (updatedExisting) {
            setActiveIncidentId(params.targetIncidentId);
            setAgentStatuses(INITIAL_AGENT_STATUSES);
            return;
          }
        }

        const newId = params.isSampleImage
          ? `INC-${Date.now().toString().slice(-6)}`
          : `UPL-${Date.now().toString().slice(-6)}`;
        const completedRecord: IncidentRecord = {
          id: newId,
          title: params.incidentTitle,
          incidentType: params.isSampleImage ? 'simulated' : 'uploaded',
          createdAt: new Date().toISOString(),
          imageUrl: params.imageDataUrl,
          imageName: params.imageName,
          isSampleImage: params.isSampleImage,
          isSampleAssessment: false,
          assessmentOrigin: origin,
          providerUsed: usedProviderId,
          providerLabel: usedProviderLabel,
          providerModel: usedProviderModel,
          failoverFromGemini: failoverTriggered,
          aiAnalysisCompleted: true,
          contextNotes: params.contextNotes,
          location: params.location,
          facilities: DEFAULT_ILLUSTRATIVE_FACILITIES,
          vision: visionData,
          damage: damageData,
          priority: priorityData,
          resource: resourceData,
          coordinator: coordinatorData,
          agentTimings: collectedTimings,
          humanVerified: false,
          operatorNotes: '',
        };

        setIncidents((prev) => [completedRecord, ...prev]);
        setActiveIncidentId(newId);
        setAgentStatuses(INITIAL_AGENT_STATUSES);
      } else {
        setAnalysisError({
          message:
            'The AI assessment ended before completing all outputs. Your incident location and sample dashboard remain preserved—please click Retry Analysis.',
          isTemporaryOverload: true,
        });
        setAgentStatuses(
          activeIncident.aiAnalysisCompleted
            ? INITIAL_AGENT_STATUSES
            : IDLE_AGENT_STATUSES
        );
      }
    } catch {
      setAnalysisError({
        message:
          'Temporary connection or service overload prevented live Gemini analysis. Your incident location and sample dashboard remain intact—click Retry Analysis when ready.',
        isTemporaryOverload: true,
      });
      setAgentStatuses(
        activeIncident.aiAnalysisCompleted
          ? INITIAL_AGENT_STATUSES
          : IDLE_AGENT_STATUSES
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRetryAnalysis = async () => {
    if (!lastAnalysisRequest || isAnalyzing) return;
    await handleAnalyzeImage(lastAnalysisRequest);
  };

  const handleRunLiveOnActive = async () => {
    setAnalysisError(null);
    try {
      const resp = await fetch(activeIncident.imageUrl);
      const blob = await resp.blob();
      const mimeType =
        blob.type === 'image/png' || blob.type === 'image/webp'
          ? blob.type
          : 'image/jpeg';
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        await handleAnalyzeImage({
          targetIncidentId:
            activeIncident.incidentType === 'uploaded'
              ? activeIncident.id
              : undefined,
          imageDataUrl: dataUrl,
          mimeType,
          imageName: activeIncident.imageName,
          isSampleImage: activeIncident.isSampleImage,
          incidentTitle: activeIncident.title.replace(
            ' (Simulated)',
            ' (Live AI Run)'
          ),
          contextNotes: activeIncident.contextNotes,
          location: activeIncident.location,
        });
      };
      reader.readAsDataURL(blob);
    } catch {
      setAnalysisError({
        message: 'Unable to load the active image for live analysis.',
        isTemporaryOverload: false,
      });
    }
  };

  return (
    <div className="min-h-screen flex bg-[#070D19] text-slate-100">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        agentStatuses={agentStatuses}
        isAnalyzing={isAnalyzing}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Mobile Header */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-[#091020] no-print">
          <div className="font-display font-bold text-base text-white">RESQ AI</div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="p-2 rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800"
          >
            <Menu className="w-4 h-4" />
          </button>
        </header>

        <SafetyBanner
          humanVerified={activeIncident.humanVerified}
          isSampleAssessment={activeIncident.isSampleAssessment}
          analysisMode={analysisMode}
          onChangeAnalysisMode={handleChangeAnalysisMode}
          onToggleVerified={() =>
            updateActiveIncident((prev) => ({
              ...prev,
              humanVerified: !prev.humanVerified,
            }))
          }
        />

        {analysisError && (
          <div
            role="alert"
            className={`no-print mx-4 sm:mx-6 lg:mx-8 mt-4 p-3.5 rounded-lg border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              analysisError.isTemporaryOverload
                ? 'bg-amber-950/60 border-amber-600/60 text-amber-100'
                : 'bg-red-950/70 border-red-700/70 text-red-100'
            }`}
          >
            <div className="flex items-start sm:items-center gap-2.5">
              <AlertTriangle
                className={`w-4 h-4 shrink-0 mt-0.5 sm:mt-0 ${
                  analysisError.isTemporaryOverload
                    ? 'text-amber-400'
                    : 'text-red-400'
                }`}
                aria-hidden="true"
              />
              <span className="leading-relaxed">{analysisError.message}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleSwitchToDemoAndGenerate()}
                className="px-3 py-1.5 rounded-md font-semibold bg-slate-900 border border-amber-400/70 text-amber-200 hover:bg-amber-500/20 cursor-pointer whitespace-nowrap"
              >
                Switch to Demo Mode
              </button>
              {lastAnalysisRequest && (
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={handleRetryAnalysis}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isAnalyzing ? 'Retrying...' : 'Retry Analysis'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setAnalysisError(null)}
                className="px-2.5 py-1.5 rounded-md bg-slate-900/80 border border-slate-700 text-slate-200 hover:text-white cursor-pointer whitespace-nowrap"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {failoverBanner && (
          <div
            role="status"
            className="no-print mx-4 sm:mx-6 lg:mx-8 mt-4 p-3 rounded-lg border bg-sky-950/50 border-sky-600/50 text-sky-100 text-xs flex items-center justify-between gap-3"
          >
            <span>{failoverBanner}</span>
            <button
              type="button"
              onClick={() => setFailoverBanner(null)}
              className="px-2.5 py-1 rounded bg-slate-900/80 border border-slate-700 text-slate-200 hover:text-white cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activePage === 'overview' && (
            <OverviewPage
              incident={activeIncident}
              agentStatuses={agentStatuses}
              isAnalyzing={isAnalyzing}
              analysisMode={analysisMode}
              demoTemplateId={demoTemplateId}
              providerStatus={providerStatus}
              onChangeAnalysisMode={handleChangeAnalysisMode}
              onChangeDemoTemplate={(tplId) => {
                setDemoTemplateId(tplId);
                applyDemoAssessmentToIncident(activeIncident.id, tplId);
              }}
              onNavigate={setActivePage}
              onLoadSample={handleLoadSample}
              onRunLiveAnalysisOnCurrent={handleRunLiveOnActive}
              onGenerateDemoOnCurrent={() => handleSwitchToDemoAndGenerate()}
            />
          )}

          {activePage === 'image-analysis' && (
            <ImageAnalysisPage
              incident={activeIncident}
              isAnalyzing={isAnalyzing}
              analysisError={analysisError}
              canRetry={Boolean(lastAnalysisRequest)}
              analysisMode={analysisMode}
              demoTemplateId={demoTemplateId}
              providerStatus={providerStatus}
              onChangeAnalysisMode={handleChangeAnalysisMode}
              onChangeDemoTemplate={setDemoTemplateId}
              onSwitchToDemoAndGenerate={handleSwitchToDemoAndGenerate}
              onRetryAnalysis={handleRetryAnalysis}
              onRegisterUploadedIncident={handleRegisterUploadedIncident}
              onUpdateIncidentLocation={(id, loc) =>
                updateIncidentById(id, (prev) => ({
                  ...prev,
                  location: loc,
                }))
              }
              onVerifyIncidentLocation={handleVerifyIncidentLocation}
              onAnalyzeImage={handleAnalyzeImage}
              onLoadSample={handleLoadSample}
              onOpenMap={() => setActivePage('map')}
            />
          )}

          {activePage === 'ai-assessment' && (
            <AiAssessmentPage
              incident={activeIncident}
              agentStatuses={agentStatuses}
              isAnalyzing={isAnalyzing}
              analysisMode={analysisMode}
              demoTemplateId={demoTemplateId}
              onChangeAnalysisMode={handleChangeAnalysisMode}
              onChangeDemoTemplate={(tplId) => {
                setDemoTemplateId(tplId);
                applyDemoAssessmentToIncident(activeIncident.id, tplId);
              }}
              onGenerateDemoAssessment={() => handleSwitchToDemoAndGenerate()}
              onRunLiveAnalysis={handleRunLiveOnActive}
            />
          )}

          {activePage === 'map' && (
            <MapPage
              incidents={incidents}
              activeIncident={activeIncident}
              onSelectIncident={(id) => {
                setActiveIncidentId(id);
                setAnalysisError(null);
              }}
              onUpdateLocation={(loc: MapCoordinate) =>
                updateActiveIncident((prev) => ({ ...prev, location: loc }))
              }
              onVerifyLocation={() =>
                handleVerifyIncidentLocation(activeIncident.id)
              }
            />
          )}

          {activePage === 'resource-planning' && (
            <ResourcePlanningPage
              incident={activeIncident}
              onUpdateResources={(updated: ResourceRecommendation[]) =>
                updateActiveIncident((prev) => ({
                  ...prev,
                  resource: { ...prev.resource, recommendedResources: updated },
                }))
              }
            />
          )}

          {activePage === 'reports' && (
            <ReportsPage
              incidents={incidents}
              activeIncident={activeIncident}
              analysisMode={analysisMode}
              onSelectIncident={(id) => {
                setActiveIncidentId(id);
                setAnalysisError(null);
              }}
              onUpdateOperatorNotes={(notes) =>
                updateActiveIncident((prev) => ({ ...prev, operatorNotes: notes }))
              }
              onToggleVerified={() =>
                updateActiveIncident((prev) => ({
                  ...prev,
                  humanVerified: !prev.humanVerified,
                }))
              }
              onGenerateDemoReport={() => handleSwitchToDemoAndGenerate()}
            />
          )}
        </main>
      </div>
    </div>
  );
}
