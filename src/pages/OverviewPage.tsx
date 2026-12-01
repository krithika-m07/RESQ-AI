import {
  ArrowRight,
  BrainCircuit,
  FileBarChart2,
  ImagePlus,
  MapPin,
  PackageCheck,
  Sparkles,
} from 'lucide-react';
import { DemoAssessmentCard } from '../components/DemoAssessmentCard';
import { PriorityBadge } from '../components/PriorityBadge';
import { ProviderStatusPanel } from '../components/ProviderStatusPanel';
import { SAMPLE_SCENARIOS } from '../data/samples';
import {
  getIncidentLocationStatus,
  type AIProviderSystemStatus,
  type AgentId,
  type AgentStatusMap,
  type AnalysisMode,
  type IncidentRecord,
  type PageId,
} from '../types/resq';

interface OverviewPageProps {
  incident: IncidentRecord;
  agentStatuses: AgentStatusMap;
  isAnalyzing: boolean;
  analysisMode: AnalysisMode;
  demoTemplateId: string;
  providerStatus: AIProviderSystemStatus | null;
  onChangeAnalysisMode: (mode: AnalysisMode) => void;
  onChangeDemoTemplate: (templateId: string) => void;
  onNavigate: (page: PageId) => void;
  onLoadSample: (sampleId: string) => void;
  onRunLiveAnalysisOnCurrent: () => void;
  onGenerateDemoOnCurrent: () => void;
}

const AGENT_DESCRIPTIONS: Array<{
  id: AgentId;
  name: string;
  role: string;
}> = [
  {
    id: 'vision',
    name: 'Vision Agent',
    role: 'Detects visible disaster elements, vehicles, debris, and bounding boxes.',
  },
  {
    id: 'damage',
    name: 'Damage Assessment Agent',
    role: 'Identifies potential infrastructure impact and separates observations from assumptions.',
  },
  {
    id: 'priority',
    name: 'Priority Assessment Agent',
    role: 'Evaluates Low/Medium/High/Critical triage tier with human-verification caveats.',
  },
  {
    id: 'resource',
    name: 'Resource Planning Agent',
    role: 'Proposes illustrative response units, quantities, and safety precautions.',
  },
  {
    id: 'coordinator',
    name: 'Coordinator Agent',
    role: 'Synthesizes all agent findings into an actionable command brief and data-gap list.',
  },
];

export function OverviewPage({
  incident,
  agentStatuses,
  isAnalyzing,
  analysisMode,
  demoTemplateId,
  providerStatus,
  onChangeAnalysisMode,
  onChangeDemoTemplate,
  onNavigate,
  onLoadSample,
  onRunLiveAnalysisOnCurrent,
  onGenerateDemoOnCurrent,
}: OverviewPageProps) {
  const completedCount = Object.values(agentStatuses).filter(
    (s) => s === 'complete'
  ).length;
  const totalUnits = incident.resource.recommendedResources.reduce(
    (sum, r) => sum + r.operatorQty,
    0
  );
  const locStatus = getIncidentLocationStatus(incident.location);
  const coordDisplay =
    incident.location.lat !== null && incident.location.lng !== null
      ? `${incident.location.lat.toFixed(4)}, ${incident.location.lng.toFixed(4)}`
      : 'Awaiting Location';

  const showDemoCard =
    analysisMode === 'demo' || incident.assessmentOrigin === 'demo-mode';

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2 mb-1.5">
            <span>Incident ID: {incident.id}</span>
            <span aria-hidden="true">·</span>
            <span className={incident.isSampleAssessment ? 'text-amber-300 font-medium' : 'text-sky-300 font-medium'}>
              {incident.assessmentOrigin === 'demo-mode'
                ? 'DEMO MODE: SIMULATED — NOT LIVE AI ANALYSIS'
                : incident.assessmentOrigin === 'secondary-ai'
                ? `Backup AI (${incident.providerLabel ?? 'Secondary'} · Automatic Failover)`
                : incident.isSampleAssessment
                ? 'SIMULATED Demo Data (Not Real AI Analysis)'
                : incident.aiAnalysisCompleted
                ? `Live AI (${incident.providerLabel ?? 'Gemini Flash'})`
                : 'Uploaded Incident (Pending AI Run)'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{coordDisplay}</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-300">Location: {locStatus}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
            {incident.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <PriorityBadge level={incident.priority.level} size="lg" />
          <button
            type="button"
            onClick={() => onNavigate('image-analysis')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ImagePlus className="w-4 h-4" aria-hidden="true" />
            <span>Upload &amp; Analyze Image</span>
          </button>
        </div>
      </div>

      {/* Compact AI Provider Status & Failover Panel */}
      <ProviderStatusPanel status={providerStatus} compact />

      {/* Structured 6-section Demo Mode Card when Demo Mode is active */}
      {showDemoCard && (
        <DemoAssessmentCard
          incident={incident}
          demoTemplateId={demoTemplateId}
          onChangeTemplate={onChangeDemoTemplate}
          onSwitchToLiveMode={() => onChangeAnalysisMode('live')}
        />
      )}

      {/* 4-column KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400 mb-1.5">Suggested Triage Priority</div>
          <div className="text-xl font-bold text-white">{incident.priority.level}</div>
          <div className="text-xs text-slate-400 mt-1">
            {incident.humanVerified ? 'Human review logged' : 'Requires human verification'}
          </div>
        </div>

        <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400 mb-1.5">Detected Scene Elements</div>
          <div className="text-xl font-bold text-white font-mono tabular-nums">
            {incident.vision.detectedObjects.length}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            {incident.assessmentOrigin === 'demo-mode' && incident.incidentType === 'uploaded'
              ? 'Not run in Demo Mode (0 fabricated)'
              : incident.isSampleAssessment
              ? 'Simulated CV benchmark'
              : 'AI Vision bounding estimates'}
          </div>
        </div>

        <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400 mb-1.5">AI Agents Complete</div>
          <div className="text-xl font-bold text-white font-mono tabular-nums">
            {completedCount} / 5
          </div>
          <div className="text-xs text-slate-400 mt-1">
            {isAnalyzing
              ? 'Multi-agent pipeline running'
              : showDemoCard
              ? 'Simulated Demo Template active'
              : 'Vision through Coordinator'}
          </div>
        </div>

        <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400 mb-1.5">Planned Response Units</div>
          <div className="text-xl font-bold text-white font-mono tabular-nums">
            {totalUnits}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Across {incident.resource.recommendedResources.length} specialized roles
          </div>
        </div>
      </div>

      {/* Main 2-column split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Scene Preview + Coordinator Brief */}
        <div className="lg:col-span-7 bg-[#0F172A] border border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-white">
              Active Scene &amp; Coordinator Brief
            </h2>
            <button
              type="button"
              onClick={
                analysisMode === 'demo'
                  ? onGenerateDemoOnCurrent
                  : onRunLiveAnalysisOnCurrent
              }
              disabled={isAnalyzing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-slate-900 border border-amber-500/40 text-amber-300 hover:bg-amber-500/10 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isAnalyzing
                  ? 'Running Agents...'
                  : analysisMode === 'demo'
                  ? 'Refresh Demo Assessment'
                  : 'Re-Run Live Gemini Agents'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 flex-1">
            <div className="md:col-span-5 bg-[#070D19] relative min-h-[220px]">
              <img
                src={incident.imageUrl}
                alt={`Preview of ${incident.title}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="md:col-span-7 p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div>
                  <div className="text-xs font-medium text-amber-300 mb-1">
                    Coordinator Agent Synthesis
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {incident.coordinator.executiveBrief}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800">
                  <div className="text-xs font-medium text-slate-400 mb-1.5">
                    Key Direct Observations ({incident.damage.directObservations.length})
                  </div>
                  <ul className="space-y-1 text-xs text-slate-300">
                    {incident.damage.directObservations.slice(0, 3).map((obs, i) => (
                      <li key={i} className="leading-relaxed">
                        • {obs}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('ai-assessment')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
                >
                  <span>Inspect Full AI Assessment</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate('map')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
                >
                  <span>Open Map View</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Five Logical AI Agents */}
        <div className="lg:col-span-5 bg-[#0F172A] border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white">
                Five-Agent Assessment Architecture
              </h2>
              <BrainCircuit className="w-4 h-4 text-amber-400" aria-hidden="true" />
            </div>

            <div className="divide-y divide-slate-800/80">
              {AGENT_DESCRIPTIONS.map((agent) => {
                const status = agentStatuses[agent.id];
                const timing =
                  incident.agentTimings[`${agent.id}Ms` as keyof typeof incident.agentTimings];
                return (
                  <div key={agent.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-sm font-medium text-slate-100">
                        {agent.name}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-slate-400">
                        {status === 'running'
                          ? 'Running...'
                          : status === 'error'
                          ? 'Error'
                          : timing && timing > 0
                          ? `${(timing / 1000).toFixed(1)}s`
                          : status === 'complete'
                          ? 'Ready'
                          : 'Idle'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{agent.role}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-slate-800 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('resource-planning')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-slate-900 border border-slate-700 text-slate-200 hover:border-amber-500/60 cursor-pointer"
            >
              <PackageCheck className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>Resource Plan</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-slate-900 border border-slate-700 text-slate-200 hover:border-amber-500/60 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>Incident Map</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-slate-900 border border-slate-700 text-slate-200 hover:border-amber-500/60 cursor-pointer"
            >
              <FileBarChart2 className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>Export Reports</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sample Scenarios Strip */}
      <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Simulated India Disaster Scenarios (Illustrative Demo Data)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Pre-loaded simulated scenarios across India (not real disaster reports), or upload your own image in Image Analysis.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {SAMPLE_SCENARIOS.map((sample) => {
            const isSelected = incident.id === sample.record.id;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => onLoadSample(sample.id)}
                className={`text-left rounded-lg border overflow-hidden transition-colors cursor-pointer flex flex-col ${
                  isSelected
                    ? 'border-amber-500/70 bg-amber-500/10'
                    : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                }`}
              >
                <div className="h-32 w-full bg-[#070D19] overflow-hidden">
                  <img
                    src={sample.record.imageUrl}
                    alt={sample.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3.5">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-semibold text-white truncate">
                      {sample.label}
                    </span>
                    <span className="text-[11px] font-mono text-amber-300 shrink-0">
                      Sample
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                    {sample.shortDesc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
