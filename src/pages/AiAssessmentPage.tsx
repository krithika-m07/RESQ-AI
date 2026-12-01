import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  HelpCircle,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { DemoAssessmentCard } from '../components/DemoAssessmentCard';
import { PriorityBadge } from '../components/PriorityBadge';
import type {
  AgentId,
  AgentStatusMap,
  AnalysisMode,
  IncidentRecord,
  PriorityLevel,
} from '../types/resq';

interface AiAssessmentPageProps {
  incident: IncidentRecord;
  agentStatuses: AgentStatusMap;
  isAnalyzing: boolean;
  analysisMode: AnalysisMode;
  demoTemplateId: string;
  onChangeAnalysisMode: (mode: AnalysisMode) => void;
  onChangeDemoTemplate: (templateId: string) => void;
  onGenerateDemoAssessment: () => void;
  onRunLiveAnalysis: () => void;
}

const PRIORITY_TIERS: Array<{ level: PriorityLevel; desc: string }> = [
  { level: 'Low', desc: 'Minor localized disruption; routine monitoring.' },
  { level: 'Medium', desc: 'Moderate localized impact; non-urgent response.' },
  { level: 'High', desc: 'Significant access/infrastructure risk; expedited verification.' },
  { level: 'Critical', desc: 'Severe life-safety or structural hazard cues; immediate escalation.' },
];

const AGENT_TABS: Array<{ id: AgentId; title: string }> = [
  { id: 'vision', title: 'Vision Agent' },
  { id: 'damage', title: 'Damage Assessment' },
  { id: 'priority', title: 'Priority Assessment' },
  { id: 'resource', title: 'Resource Planning' },
  { id: 'coordinator', title: 'Coordinator Agent' },
];

export function AiAssessmentPage({
  incident,
  agentStatuses,
  isAnalyzing,
  analysisMode,
  demoTemplateId,
  onChangeAnalysisMode,
  onChangeDemoTemplate,
  onGenerateDemoAssessment,
  onRunLiveAnalysis,
}: AiAssessmentPageProps) {
  const [activeAgent, setActiveAgent] = useState<AgentId>('damage');
  const showDemoCard =
    analysisMode === 'demo' || incident.assessmentOrigin === 'demo-mode';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Multi-Agent AI Disaster Assessment
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Structured outputs across five specialized agents, explicitly separating direct visual observations from analytical assumptions.
          </p>
          {incident.providerLabel && (
            <div className="text-xs mt-1.5 text-sky-300">
              Active Assessment Source: <span className="font-semibold">{incident.providerLabel}</span>
              {incident.failoverFromGemini ? ' (Automatic failover from Gemini)' : ''}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={
              analysisMode === 'demo' ? onGenerateDemoAssessment : onRunLiveAnalysis
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>
              {isAnalyzing
                ? 'Analyzing...'
                : analysisMode === 'demo'
                ? 'Generate Demo Assessment (Simulated)'
                : 'Re-Run 5-Agent Assessment'}
            </span>
          </button>
        </div>
      </div>

      {showDemoCard && (
        <DemoAssessmentCard
          incident={incident}
          demoTemplateId={demoTemplateId}
          onChangeTemplate={onChangeDemoTemplate}
          onSwitchToLiveMode={() => onChangeAnalysisMode('live')}
        />
      )}

      {/* Priority Assessment Section */}
      <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-5 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-400 mb-1">Priority Assessment Agent Output</div>
            <h2 className="text-lg font-semibold text-white">
              Suggested Triage Priority &amp; Verification Basis
            </h2>
          </div>
          <PriorityBadge level={incident.priority.level} size="lg" />
        </div>

        {/* 4-tier visual scale */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PRIORITY_TIERS.map((tier) => {
            const active = incident.priority.level === tier.level;
            return (
              <div
                key={tier.level}
                className={`p-3 rounded-lg border ${
                  active
                    ? 'border-amber-500/70 bg-amber-500/10'
                    : 'border-slate-800 bg-[#091020] opacity-65'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-semibold text-white">{tier.level}</span>
                  {active && (
                    <span className="text-[11px] font-mono text-amber-300">Suggested</span>
                  )}
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{tier.desc}</p>
              </div>
            );
          })}
        </div>

        <p className="text-sm text-slate-200 leading-relaxed">
          {incident.priority.urgencySummary}
        </p>

        {/* Reasoning factors & uncertainties */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2 border-t border-slate-800">
          <div className="lg:col-span-7 space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-300">
              Reasoning Factors Behind Suggested Priority
            </h3>
            <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-lg bg-[#091020]">
              {incident.priority.reasoningFactors.map((rf, idx) => (
                <div key={idx} className="p-3 text-xs">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-semibold text-white">{rf.factor}</span>
                    <span className="font-mono text-amber-300 shrink-0">{rf.weight}</span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">{rf.evidence}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <h3 className="text-xs font-semibold text-slate-300">
              Uncertainties &amp; Human Verification Gate
            </h3>
            <div className="p-3.5 rounded-lg border border-amber-500/35 bg-amber-950/20 text-xs text-amber-100 leading-relaxed flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{incident.priority.humanVerificationNotice}</span>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-300 bg-[#091020] border border-slate-800 rounded-lg p-3.5">
              {incident.priority.uncertaintyFactors.map((u, idx) => (
                <li key={idx} className="leading-relaxed">
                  • {u}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Direct Observations vs Analytical Assumptions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Eye className="w-4 h-4 text-sky-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-white">
              Direct Visual Observations
            </h2>
          </div>
          <p className="text-xs text-slate-400 mb-3">
            Features directly observable in the uploaded image pixels without extrapolation.
          </p>
          <ul className="space-y-2 text-sm text-slate-200">
            {incident.damage.directObservations.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#091020] border border-slate-800/80"
              >
                <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="leading-relaxed">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <HelpCircle className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-white">
              Analytical Assumptions &amp; Unknowns
            </h2>
          </div>
          <p className="text-xs text-slate-400 mb-3">
            Inferences or hidden conditions that cannot be verified from a single image alone.
          </p>
          <ul className="space-y-2 text-sm text-slate-200">
            {incident.damage.analyticalAssumptions.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#091020] border border-slate-800/80"
              >
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="leading-relaxed">{item}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 p-3 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 leading-relaxed">
            <strong className="text-white">Structural Integrity Caveat:</strong>{' '}
            {incident.damage.structuralSafetyCaveat}
          </div>
        </div>
      </div>

      {/* 5-Agent Detailed Inspector Tabs */}
      <div className="bg-[#0F172A] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center gap-1.5 bg-[#091020]">
          {AGENT_TABS.map((tab) => {
            const status = agentStatuses[tab.id];
            const isSelected = activeAgent === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveAgent(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                  isSelected
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span>{tab.title}</span>
                <span
                  className={`font-mono text-[11px] ${
                    isSelected ? 'text-slate-900' : 'text-slate-400'
                  }`}
                >
                  ({status})
                </span>
              </button>
            );
          })}
        </div>

        <div className="p-5">
          {activeAgent === 'vision' && (
            <div className="space-y-4">
              <div className="text-sm text-slate-200 leading-relaxed">
                {incident.vision.sceneSummary}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-lg bg-[#091020] border border-slate-800">
                  <div className="text-slate-400 mb-1">Lighting &amp; Visibility</div>
                  <div className="text-slate-200">{incident.vision.lightingAndVisibility}</div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#091020] border border-slate-800">
                  <div className="text-slate-400 mb-1">Weather / Environmental Cues</div>
                  <div className="text-slate-200">{incident.vision.weatherCues}</div>
                </div>
              </div>
            </div>
          )}

          {activeAgent === 'damage' && (
            <div className="space-y-5">
              <p className="text-sm text-slate-200 leading-relaxed">{incident.damage.summary}</p>
              {incident.damage.estimatedDamageClassification && (
                <div className="p-3.5 rounded-lg bg-[#091020] border border-slate-800 text-xs">
                  <span className="text-slate-400 font-medium">
                    Estimated Damage Classification &amp; Uncertainty:{' '}
                  </span>
                  <span className="text-amber-200 font-medium">
                    {incident.damage.estimatedDamageClassification}
                  </span>
                </div>
              )}
              {(incident.damage.accessibilityConcerns?.length ||
                incident.damage.limitations?.length) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {incident.damage.accessibilityConcerns &&
                    incident.damage.accessibilityConcerns.length > 0 && (
                      <div className="p-3.5 rounded-lg bg-[#091020] border border-slate-800">
                        <div className="font-semibold text-white mb-1.5">
                          Potential Accessibility Concerns
                        </div>
                        <ul className="space-y-1 text-slate-300">
                          {incident.damage.accessibilityConcerns.map((c, idx) => (
                            <li key={idx}>• {c}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  {incident.damage.limitations &&
                    incident.damage.limitations.length > 0 && (
                      <div className="p-3.5 rounded-lg bg-[#091020] border border-slate-800">
                        <div className="font-semibold text-white mb-1.5">
                          Limitations &amp; Verification Scope
                        </div>
                        <ul className="space-y-1 text-slate-300">
                          {incident.damage.limitations.map((l, idx) => (
                            <li key={idx}>• {l}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                </div>
              )}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div>
                  <h3 className="text-xs font-semibold text-slate-300 mb-2">
                    Visible Disaster Indicators
                  </h3>
                  <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg bg-[#091020]">
                    {incident.damage.visibleIndicators.map((ind, i) => (
                      <div key={i} className="p-3 text-xs">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-semibold text-white">{ind.indicator}</span>
                          <span className="font-mono text-amber-300">{ind.severityCue}</span>
                        </div>
                        <div className="text-slate-400">Region: {ind.locationInFrame}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-300 mb-2">
                    Potential Infrastructure Impact
                  </h3>
                  <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg bg-[#091020]">
                    {incident.damage.potentialInfrastructureImpact.map((inf, i) => (
                      <div key={i} className="p-3 text-xs">
                        <div className="font-semibold text-white mb-0.5">{inf.assetType}</div>
                        <div className="text-slate-300 mb-1">{inf.potentialImpact}</div>
                        <div className="text-slate-400">Basis: {inf.evidenceBasis}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeAgent === 'priority' && (
            <div className="space-y-3 text-sm text-slate-200">
              <p>{incident.priority.urgencySummary}</p>
              <p className="text-xs text-amber-200">{incident.priority.humanVerificationNotice}</p>
            </div>
          )}

          {activeAgent === 'resource' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-200">{incident.resource.deploymentSummary}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-lg bg-[#091020] border border-slate-800">
                  <div className="font-semibold text-white mb-2">Safety Precautions</div>
                  <ul className="space-y-1.5 text-slate-300">
                    {incident.resource.safetyPrecautions.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-3.5 rounded-lg bg-[#091020] border border-slate-800">
                  <div className="font-semibold text-white mb-2">Logistics Constraints</div>
                  <ul className="space-y-1.5 text-slate-300">
                    {incident.resource.logisticsConstraints.map((l, i) => (
                      <li key={i}>• {l}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {activeAgent === 'coordinator' && (
            <div className="space-y-5">
              <p className="text-sm text-slate-200 leading-relaxed">
                {incident.coordinator.executiveBrief}
              </p>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div>
                  <h3 className="text-xs font-semibold text-slate-300 mb-2">
                    Immediate Coordinated Actions
                  </h3>
                  <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg bg-[#091020]">
                    {incident.coordinator.immediateActions.map((act, i) => (
                      <div key={i} className="p-3 text-xs">
                        <div className="text-white font-medium mb-1">{act.step}</div>
                        <div className="text-slate-400">
                          Owner: {act.ownerRole} ·{' '}
                          {act.verificationRequired ? 'Verification Required' : 'Advisory'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-300 mb-2">
                      Inter-Agency Coordination Checklist
                    </h3>
                    <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg bg-[#091020]">
                      {incident.coordinator.interAgencyChecklist.map((item, i) => (
                        <div key={i} className="p-3 text-xs">
                          <div className="font-semibold text-white">{item.agency}</div>
                          <div className="text-slate-400 mt-0.5">{item.coordinationNeed}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-slate-300 mb-2">
                      Critical Data Gaps
                    </h3>
                    <ul className="p-3 rounded-lg border border-slate-800 bg-[#091020] space-y-1 text-xs text-slate-300">
                      {incident.coordinator.criticalDataGaps.map((gap, i) => (
                        <li key={i}>• {gap}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300">
                {incident.coordinator.commandReadinessNote}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
