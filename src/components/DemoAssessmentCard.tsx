import {
  AlertTriangle,
  ClipboardList,
  Compass,
  FileText,
  Layers,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { DEMO_ASSESSMENT_TEMPLATES } from '../data/samples';
import {
  getIncidentLocationStatus,
  getLocationMethodLabel,
  type IncidentRecord,
} from '../types/resq';
import { PriorityBadge } from './PriorityBadge';

interface DemoAssessmentCardProps {
  incident: IncidentRecord;
  demoTemplateId: string;
  onChangeTemplate: (templateId: string) => void;
  onApplyDemoTemplate?: (templateId: string) => void;
  onSwitchToLiveMode?: () => void;
}

export function DemoAssessmentCard({
  incident,
  demoTemplateId,
  onChangeTemplate,
  onApplyDemoTemplate,
  onSwitchToLiveMode,
}: DemoAssessmentCardProps) {
  const locStatus = getIncidentLocationStatus(incident.location);
  const locSource = getLocationMethodLabel(incident.location);
  const coordText =
    incident.location.lat !== null && incident.location.lng !== null
      ? `${incident.location.lat.toFixed(4)}° N, ${incident.location.lng.toFixed(4)}° E`
      : 'Awaiting India location';

  const isUploaded = incident.incidentType === 'uploaded';

  return (
    <section
      aria-label="Demonstration Mode Assessment"
      className="bg-[#0F172A] border border-amber-500/45 rounded-xl overflow-hidden"
    >
      {/* Prominent Demo Banner Header */}
      <div className="px-5 py-4 bg-amber-950/35 border-b border-amber-500/35 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-amber-300">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span>DEMO MODE · SIMULATED — NOT LIVE AI ANALYSIS</span>
          </div>
          <h2 className="text-lg font-bold text-white">
            Structured Demonstration Assessment
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
            Displaying predefined illustrative sample assessment data without making Gemini API calls.
            {isUploaded
              ? ' Your uploaded image and verified/detected India location are kept strictly separate below — no objects or real damage findings were fabricated for your photo.'
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <label htmlFor="demo-template-select" className="sr-only">
            Select Demo Assessment Template
          </label>
          <select
            id="demo-template-select"
            value={demoTemplateId}
            onChange={(e) => {
              const next = e.target.value;
              onChangeTemplate(next);
              if (onApplyDemoTemplate) {
                onApplyDemoTemplate(next);
              }
            }}
            className="px-3 py-2 rounded-lg bg-[#091020] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
          >
            {DEMO_ASSESSMENT_TEMPLATES.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                Template: {tpl.label} ({tpl.priorityLevel})
              </option>
            ))}
          </select>

          {onSwitchToLiveMode && (
            <button
              type="button"
              onClick={onSwitchToLiveMode}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-slate-900 border border-slate-700 text-slate-200 hover:border-amber-400 hover:text-amber-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              Switch to Live AI Mode
            </button>
          )}
        </div>
      </div>

      {/* Explicit Separation: Actual Uploaded Image/Location vs Simulated Sample Assessment */}
      {isUploaded && (
        <div className="px-5 py-3 bg-[#091020] border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs">
          <div className="text-slate-300">
            <strong className="text-white">Actual Uploaded Asset &amp; Location:</strong>{' '}
            <span>{incident.imageName}</span>
            <span className="text-slate-500 mx-1.5">·</span>
            <span>{incident.location.label}</span>
            <span className="text-slate-500 mx-1.5">·</span>
            <span className="font-mono tabular-nums text-sky-300">{coordText}</span>
            <span className="text-slate-500 mx-1.5">·</span>
            <span className="text-slate-300">
              {locSource} ({locStatus})
            </span>
          </div>
          <div className="text-amber-300 font-medium shrink-0">
            Object detection not run in Demo Mode (0 fabricated detections)
          </div>
        </div>
      )}

      {/* 6 Structured Demonstration Sections */}
      <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Incident Overview */}
        <div className="bg-[#091020] border border-slate-800 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Compass className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <h3>1. Incident Overview</h3>
            </div>
            <span className="text-[11px] font-mono text-amber-300">
              SIMULATED — NOT LIVE AI ANALYSIS
            </span>
          </div>
          <div className="text-xs text-slate-300 space-y-1.5 leading-relaxed">
            <div>
              <span className="text-slate-400">Active Record:</span>{' '}
              <span className="text-white font-medium">{incident.title}</span> ({incident.id})
            </div>
            <div>
              <span className="text-slate-400">Location Scope (India):</span>{' '}
              <span>{incident.location.label}</span> ·{' '}
              <span className="font-mono tabular-nums">{coordText}</span> ({locSource})
            </div>
            <div>
              <span className="text-slate-400">Sample Assessment Profile:</span>{' '}
              <span className="text-amber-200">
                {incident.demoTemplateLabel ??
                  DEMO_ASSESSMENT_TEMPLATES.find((t) => t.id === demoTemplateId)?.label ??
                  'Predefined Sample Scenario'}
              </span>
            </div>
          </div>
        </div>

        {/* 2. Illustrative Damage Assessment */}
        <div className="bg-[#091020] border border-slate-800 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Layers className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <h3>2. Illustrative Damage Assessment</h3>
            </div>
            <span className="text-[11px] font-mono text-amber-300">
              SIMULATED — NOT LIVE AI ANALYSIS
            </span>
          </div>
          <p className="text-xs text-slate-200 leading-relaxed">{incident.damage.summary}</p>
          <ul className="space-y-1 text-xs text-slate-400">
            {incident.damage.visibleIndicators.slice(0, 3).map((ind, i) => (
              <li key={i}>
                • <span className="text-slate-200">{ind.indicator}</span> ({ind.severityCue} —{' '}
                {ind.locationInFrame})
              </li>
            ))}
          </ul>
        </div>

        {/* 3. Suggested Priority */}
        <div className="bg-[#091020] border border-slate-800 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <h3>3. Suggested Priority</h3>
            </div>
            <PriorityBadge level={incident.priority.level} size="sm" />
          </div>
          <p className="text-xs text-slate-200 leading-relaxed">
            {incident.priority.urgencySummary}
          </p>
          <p className="text-[11px] text-amber-200 leading-relaxed">
            SIMULATED — NOT LIVE AI ANALYSIS · Human triage verification is always required.
          </p>
        </div>

        {/* 4. Suggested Response Resources */}
        <div className="bg-[#091020] border border-slate-800 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Truck className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <h3>4. Suggested Response Resources</h3>
            </div>
            <span className="text-[11px] font-mono text-amber-300">
              SIMULATED — NOT LIVE AI ANALYSIS
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {incident.resource.deploymentSummary}
          </p>
          <div className="space-y-1.5">
            {incident.resource.recommendedResources.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-2 text-xs text-slate-200 border-t border-slate-800/80 pt-1.5"
              >
                <span>{r.unitType}</span>
                <span className="font-mono tabular-nums text-amber-300 shrink-0">
                  x{r.operatorQty} · {r.priorityWindow}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 5. Recommended Actions */}
        <div className="bg-[#091020] border border-slate-800 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ClipboardList className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <h3>5. Recommended Actions</h3>
            </div>
            <span className="text-[11px] font-mono text-amber-300">
              SIMULATED — NOT LIVE AI ANALYSIS
            </span>
          </div>
          <ul className="space-y-2 text-xs text-slate-200">
            {incident.coordinator.immediateActions.map((act, idx) => (
              <li key={idx} className="leading-relaxed">
                • <span className="font-medium text-white">{act.step}</span>{' '}
                <span className="text-slate-400">({act.ownerRole})</span>
              </li>
            ))}
          </ul>
        </div>

        {/* 6. Coordinator Summary */}
        <div className="bg-[#091020] border border-slate-800 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <FileText className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <h3>6. Coordinator Summary</h3>
            </div>
            <span className="text-[11px] font-mono text-amber-300">
              SIMULATED — NOT LIVE AI ANALYSIS
            </span>
          </div>
          <p className="text-xs text-slate-200 leading-relaxed">
            {incident.coordinator.executiveBrief}
          </p>
          <div className="text-[11px] text-slate-400 pt-1 border-t border-slate-800/80">
            {incident.coordinator.commandReadinessNote}
          </div>
        </div>
      </div>
    </section>
  );
}
