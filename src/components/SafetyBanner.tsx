import { ShieldAlert, CheckCircle2 } from 'lucide-react';
import type { AnalysisMode } from '../types/resq';

interface SafetyBannerProps {
  humanVerified: boolean;
  isSampleAssessment: boolean;
  analysisMode: AnalysisMode;
  onChangeAnalysisMode: (mode: AnalysisMode) => void;
  onToggleVerified: () => void;
}

export function SafetyBanner({
  humanVerified,
  isSampleAssessment,
  analysisMode,
  onChangeAnalysisMode,
  onToggleVerified,
}: SafetyBannerProps) {
  return (
    <div
      role="region"
      aria-label="Prototype Safety Notice"
      className="no-print border-b border-amber-500/25 bg-[#0C1528] px-4 sm:px-6 py-2.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5"
    >
      <div className="flex items-start sm:items-center gap-2.5 text-xs text-slate-300 leading-relaxed">
        <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
        <p>
          <strong className="font-semibold text-amber-300">Prototype Decision-Support System:</strong>{' '}
          AI assessments, bounding boxes, and illustrative map locations are not verified emergency instructions and do not establish structural safety or GPS accuracy.
          {analysisMode === 'demo' ? (
            <span className="text-amber-200 font-semibold">
              {' '}· DEMO MODE ACTIVE (SIMULATED — NOT LIVE AI ANALYSIS).
            </span>
          ) : isSampleAssessment ? (
            <span className="text-amber-200 font-medium">
              {' '}· Viewing Demonstration Data (Pre-Loaded Sample — Not Real AI Analysis).
            </span>
          ) : null}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <div
          role="group"
          aria-label="Assessment Mode"
          className="inline-flex items-center p-0.5 rounded-md bg-slate-900 border border-slate-700"
        >
          <button
            type="button"
            onClick={() => onChangeAnalysisMode('live')}
            className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              analysisMode === 'live'
                ? 'bg-sky-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Live AI
          </button>
          <button
            type="button"
            onClick={() => onChangeAnalysisMode('demo')}
            className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              analysisMode === 'demo'
                ? 'bg-amber-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Demo Mode
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleVerified}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
            humanVerified
              ? 'bg-emerald-950/60 border-emerald-600/60 text-emerald-200 hover:bg-emerald-950/80'
              : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-amber-500/60 hover:text-amber-200'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{humanVerified ? 'Human Review Logged' : 'Mark Human Verified'}</span>
        </button>
      </div>
    </div>
  );
}
