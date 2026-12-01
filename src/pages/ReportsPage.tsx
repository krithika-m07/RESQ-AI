import {
  AlertTriangle,
  Download,
  FileJson,
  FileSpreadsheet,
  Printer,
  Sparkles,
} from 'lucide-react';
import { PriorityBadge } from '../components/PriorityBadge';
import { exportIncidentsToCSV, exportIncidentToGeoJSON } from '../utils/export';
import {
  getIncidentLocationStatus,
  getLocationMethodLabel,
  type AnalysisMode,
  type IncidentRecord,
} from '../types/resq';

interface ReportsPageProps {
  incidents: IncidentRecord[];
  activeIncident: IncidentRecord;
  analysisMode: AnalysisMode;
  onSelectIncident: (id: string) => void;
  onUpdateOperatorNotes: (notes: string) => void;
  onToggleVerified: () => void;
  onGenerateDemoReport: () => void;
}

export function ReportsPage({
  incidents,
  activeIncident,
  analysisMode,
  onSelectIncident,
  onUpdateOperatorNotes,
  onToggleVerified,
  onGenerateDemoReport,
}: ReportsPageProps) {
  const isDemoAssessment =
    activeIncident.assessmentOrigin === 'demo-mode' ||
    activeIncident.isSampleAssessment;

  const coordDisplay =
    activeIncident.location.lat !== null && activeIncident.location.lng !== null
      ? `${activeIncident.location.lat.toFixed(4)}° N, ${activeIncident.location.lng.toFixed(4)}° E`
      : 'Awaiting India location';

  return (
    <div className="space-y-6">
      {/* Header & Export Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Combined Assessment Reports &amp; Exports
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Export structured incident records to CSV, geospatial features to GeoJSON, or print the combined assessment brief.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {analysisMode === 'demo' && (
            <button
              type="button"
              onClick={onGenerateDemoReport}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 border border-amber-400/70 text-amber-200 hover:bg-amber-500/20 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span>Generate Demo Report</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => exportIncidentsToCSV(incidents, isDemoAssessment)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
            <span>
              {isDemoAssessment
                ? `Export Demo CSV (${incidents.length})`
                : `Export CSV (${incidents.length})`}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              exportIncidentToGeoJSON(activeIncident, activeIncident.facilities)
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 border border-slate-700 text-slate-100 hover:border-amber-500/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileJson className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <span>Export GeoJSON</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-900 border border-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Print Brief</span>
          </button>
        </div>
      </div>

      {/* Incident Session Records Table */}
      <div className="bg-[#0F172A] border border-slate-800 rounded-xl overflow-hidden no-print">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">
            Session Incident Records
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {incidents.length} records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#091020] text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-4 font-medium">Incident ID</th>
                <th className="py-2.5 px-4 font-medium">Title</th>
                <th className="py-2.5 px-4 font-medium">Assessment Origin</th>
                <th className="py-2.5 px-4 font-medium">Priority</th>
                <th className="py-2.5 px-4 font-medium">Coordinates</th>
                <th className="py-2.5 px-4 font-medium">Location Status</th>
                <th className="py-2.5 px-4 font-medium">Assessment Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {incidents.map((rec) => {
                const isActive = rec.id === activeIncident.id;
                const locStatus = getIncidentLocationStatus(rec.location);
                return (
                  <tr
                    key={rec.id}
                    onClick={() => onSelectIncident(rec.id)}
                    className={`cursor-pointer transition-colors ${
                      isActive ? 'bg-amber-500/10' : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3 px-4 font-mono tabular-nums text-amber-300 whitespace-nowrap">
                      {rec.id}
                    </td>
                    <td className="py-3 px-4 font-medium text-white">{rec.title}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {rec.assessmentOrigin === 'demo-mode' ? (
                        <span className="text-amber-300 font-medium">
                          SIMULATED (Demo Mode)
                        </span>
                      ) : rec.isSampleAssessment ? (
                        <span className="text-amber-300">SIMULATED Sample</span>
                      ) : rec.assessmentOrigin === 'secondary-ai' ? (
                        <span className="text-emerald-300 font-medium">
                          Uploaded · {rec.providerLabel ?? 'Backup AI'}
                        </span>
                      ) : rec.aiAnalysisCompleted ? (
                        <span className="text-sky-300">Uploaded · Live Gemini</span>
                      ) : (
                        <span className="text-slate-400">Uploaded · Pending AI</span>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <PriorityBadge level={rec.priority.level} size="sm" />
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-400 whitespace-nowrap">
                      {rec.location.lat !== null && rec.location.lng !== null
                        ? `${rec.location.lat.toFixed(4)}, ${rec.location.lng.toFixed(4)}`
                        : 'Awaiting Location'}
                    </td>
                    <td className="py-3 px-4 text-slate-200 whitespace-nowrap">
                      {locStatus}
                    </td>
                    <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                      {rec.humanVerified ? 'Human Verified' : 'Pending Review'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Combined Assessment Printable Brief */}
      <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-6 space-y-6">
        {isDemoAssessment && (
          <div className="p-3.5 rounded-lg bg-amber-950/45 border border-amber-500/50 text-xs text-amber-100 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <div className="font-bold tracking-wide uppercase text-amber-300">
                DEMONSTRATION REPORT · SIMULATED — NOT LIVE AI ANALYSIS
              </div>
              <p className="text-slate-200 leading-relaxed">
                The assessment below uses predefined illustrative sample data
                {activeIncident.demoTemplateLabel
                  ? ` (${activeIncident.demoTemplateLabel})`
                  : ''}
                . Live Gemini AI analysis and object detection were not executed on any uploaded photo for this assessment.
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2 mb-1">
              <span className="font-mono">{activeIncident.id}</span>
              <span aria-hidden="true">·</span>
              <span>{new Date(activeIncident.createdAt).toLocaleString()}</span>
              <span aria-hidden="true">·</span>
              <span>
                {getLocationMethodLabel(activeIncident.location)} (
                {getIncidentLocationStatus(activeIncident.location)})
              </span>
              {activeIncident.providerLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-sky-300">
                    Provider: {activeIncident.providerLabel}
                    {activeIncident.failoverFromGemini ? ' (Auto Failover)' : ''}
                  </span>
                </>
              )}
            </div>
            <h2 className="text-xl font-bold text-white">{activeIncident.title}</h2>
          </div>
          <PriorityBadge level={activeIncident.priority.level} size="md" />
        </div>

        {/* Section A: Actual Incident Image & India Location Metadata (Explicitly Separated) */}
        <div className="p-4 rounded-lg bg-[#091020] border border-slate-800 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-300">
            Incident Media &amp; India Location Record
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <div className="text-slate-400">Image File</div>
              <div className="text-white font-medium truncate">{activeIncident.imageName}</div>
            </div>
            <div>
              <div className="text-slate-400">Media Origin</div>
              <div className="text-white font-medium">
                {activeIncident.incidentType === 'uploaded'
                  ? 'Operator Uploaded Image'
                  : 'Preloaded Sample Image'}
              </div>
            </div>
            <div>
              <div className="text-slate-400">India Coordinates</div>
              <div className="font-mono tabular-nums text-sky-300">{coordDisplay}</div>
            </div>
            <div>
              <div className="text-slate-400">Location Verification</div>
              <div className="text-slate-200">
                {getLocationMethodLabel(activeIncident.location)} ·{' '}
                {getIncidentLocationStatus(activeIncident.location)}
              </div>
            </div>
          </div>
        </div>

        {/* Executive Summary */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-amber-300">
              {isDemoAssessment
                ? 'Demonstration Coordinator Summary (SIMULATED — NOT LIVE AI ANALYSIS)'
                : 'Coordinator Agent Executive Summary'}
            </h3>
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">
            {activeIncident.coordinator.executiveBrief}
          </p>
        </div>

        {/* Two-column Observations vs Assumptions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div>
            <h3 className="text-sm font-semibold text-white mb-2">
              {isDemoAssessment
                ? 'Sample Template Observations (Illustrative)'
                : 'Direct Visual Observations'}
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
              {activeIncident.damage.directObservations.map((obs, i) => (
                <li key={i}>• {obs}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white mb-2">
              Analytical Assumptions &amp; Unknowns
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
              {activeIncident.damage.analyticalAssumptions.map((a, i) => (
                <li key={i}>• {a}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Planned Resources Summary */}
        <div className="pt-4 border-t border-slate-800">
          <h3 className="text-sm font-semibold text-white mb-2.5">
            {isDemoAssessment
              ? 'Illustrative Response Resources (SIMULATED — NOT LIVE AI ANALYSIS)'
              : 'Planned Response Resources'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeIncident.resource.recommendedResources.map((r) => (
              <div
                key={r.id}
                className="p-3 rounded-lg bg-[#091020] border border-slate-800 text-xs"
              >
                <div className="flex items-center justify-between gap-2 font-semibold text-white mb-1">
                  <span>{r.unitType}</span>
                  <span className="font-mono tabular-nums text-amber-300">
                    x{r.operatorQty}
                  </span>
                </div>
                <div className="text-slate-400">{r.role}</div>
                <div className="text-[11px] text-slate-400 mt-1.5">
                  {r.approved ? 'Approved in Operator Plan' : 'Pending Approval'}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Operator Sign-off & Notes */}
        <div className="pt-4 border-t border-slate-800 space-y-3 no-print">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="operator-notes" className="text-sm font-semibold text-white">
              Human Operator Verification Notes
            </label>
            <button
              type="button"
              onClick={onToggleVerified}
              className={`px-3 py-1.5 rounded-md text-xs font-medium border cursor-pointer ${
                activeIncident.humanVerified
                  ? 'bg-emerald-950/60 border-emerald-600/60 text-emerald-200'
                  : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
            >
              {activeIncident.humanVerified ? 'Human Verified' : 'Mark as Human Verified'}
            </button>
          </div>
          <textarea
            id="operator-notes"
            rows={3}
            value={activeIncident.operatorNotes}
            onChange={(e) => onUpdateOperatorNotes(e.target.value)}
            placeholder="Record field verification confirmations, dispatch radio logs, or structural engineer sign-off..."
            className="w-full px-3 py-2 rounded-lg bg-[#091020] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <span>
              Notes and operator-adjusted quantities are automatically included in CSV and GeoJSON exports.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
