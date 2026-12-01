import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import type { AIProviderSystemStatus, ProviderHealthStatus } from '../types/resq';

interface ProviderStatusPanelProps {
  status: AIProviderSystemStatus | null;
  compact?: boolean;
}

function getHealthText(health: ProviderHealthStatus): {
  label: string;
  colorClass: string;
} {
  switch (health) {
    case 'active':
      return { label: 'Running', colorClass: 'text-amber-300' };
    case 'ready':
      return { label: 'Configured · Ready', colorClass: 'text-emerald-300' };
    case 'degraded':
      return { label: 'Temporarily Unavailable', colorClass: 'text-amber-300' };
    case 'unavailable':
      return { label: 'Unavailable', colorClass: 'text-red-300' };
    default:
      return { label: 'Not Configured', colorClass: 'text-slate-400' };
  }
}

export function ProviderStatusPanel({
  status,
  compact = false,
}: ProviderStatusPanelProps) {
  const [localStatus, setLocalStatus] = useState<AIProviderSystemStatus | null>(
    status
  );
  const [checkingAuth, setCheckingAuth] = useState(false);

  useEffect(() => {
    setLocalStatus(status);
  }, [status]);

  const effectiveStatus = localStatus ?? status;

  const handleDiagnoseSecondary = async () => {
    if (checkingAuth) return;
    setCheckingAuth(true);
    try {
      const resp = await fetch('/api/providers/diagnose-secondary', {
        method: 'POST',
      });
      if (resp.ok) {
        const updated = (await resp.json()) as AIProviderSystemStatus;
        setLocalStatus(updated);
      }
    } catch {
      // Keep UI safe and functional on network error
    } finally {
      setCheckingAuth(false);
    }
  };

  if (!effectiveStatus) {
    return (
      <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-4 text-xs text-slate-400 flex items-center gap-2">
        <Cpu className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
        <span>Loading AI provider status...</span>
      </div>
    );
  }

  const primaryMeta = getHealthText(effectiveStatus.primary.status);
  const secondaryMeta = getHealthText(effectiveStatus.secondary.status);
  const diag = effectiveStatus.secondary.diagnostics;

  const isSimulatedLatest =
    effectiveStatus.latestAnalysisKind === 'simulated-demo';
  const isRealLatest = effectiveStatus.latestAnalysisKind === 'real-ai';

  return (
    <section
      aria-label="AI Provider Status"
      className="bg-[#0F172A] border border-slate-800 rounded-xl p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            AI Provider Status &amp; Failover
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
          <span
            className={`font-mono text-[11px] ${
              effectiveStatus.secondary.configured
                ? 'text-emerald-300'
                : 'text-slate-400'
            }`}
          >
            Backup AI:{' '}
            {effectiveStatus.secondary.configured ? 'Configured' : 'Not Configured'}
          </span>
          <span className="text-slate-700" aria-hidden="true">·</span>
          {isSimulatedLatest ? (
            <span className="text-amber-300">
              Latest: Simulated Demo Analysis (Not Live AI)
            </span>
          ) : isRealLatest ? (
            <span className="text-sky-300 inline-flex items-center gap-1.5">
              <CheckCircle2
                className="w-3.5 h-3.5 text-emerald-400"
                aria-hidden="true"
              />
              <span>
                Latest: Real AI ({effectiveStatus.latestProviderLabel}
                {effectiveStatus.failoverTriggered ? ' · Failover Active' : ''})
              </span>
            </span>
          ) : (
            <span className="text-slate-400">
              Latest: Preloaded Sample / Standby
            </span>
          )}
        </div>
      </div>

      <div
        className={`grid grid-cols-1 ${
          compact ? 'sm:grid-cols-2' : 'md:grid-cols-2'
        } gap-3 text-xs`}
      >
        {/* Primary Provider */}
        <div className="p-3 rounded-lg bg-[#091020] border border-slate-800 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-white">
              Primary · {effectiveStatus.primary.name}
            </span>
            <span
              className={`font-mono text-[11px] shrink-0 ${primaryMeta.colorClass}`}
            >
              {primaryMeta.label}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 font-mono truncate">
            Model: {effectiveStatus.primary.model ?? 'None'}
          </div>
          {effectiveStatus.primary.lastError && (
            <div className="text-[11px] text-amber-200 flex items-start gap-1.5 pt-1">
              <AlertTriangle
                className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{effectiveStatus.primary.lastError}</span>
            </div>
          )}
        </div>

        {/* Secondary Provider */}
        <div className="p-3 rounded-lg bg-[#091020] border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-white">
              Secondary · {effectiveStatus.secondary.name}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {effectiveStatus.secondary.configured && (
                <button
                  type="button"
                  disabled={checkingAuth}
                  onClick={() => void handleDiagnoseSecondary()}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[11px] text-slate-200 hover:border-amber-500/60 hover:text-amber-200 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${checkingAuth ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{checkingAuth ? 'Checking...' : 'Verify Auth'}</span>
                </button>
              )}
              <span
                className={`font-mono text-[11px] ${secondaryMeta.colorClass}`}
              >
                {secondaryMeta.label}
              </span>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 font-mono truncate">
            {effectiveStatus.secondary.configured
              ? `Model: ${effectiveStatus.secondary.model ?? 'Configured'}`
              : 'Disabled (optional backup not configured — Demo Mode available)'}
          </div>

          {effectiveStatus.secondary.lastError && (
            <div className="text-[11px] text-amber-200 flex items-start gap-1.5 pt-0.5">
              <ShieldAlert
                className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{effectiveStatus.secondary.lastError}</span>
            </div>
          )}

          {diag &&
            (effectiveStatus.secondary.lastError ||
              diag.keyFormatStatus !== 'ok' ||
              diag.checkedAt) && (
              <div className="mt-1.5 pt-1.5 border-t border-slate-800/80 text-[11px] text-slate-300 space-y-0.5 font-mono">
                <div>
                  Key on server:{' '}
                  <span
                    className={
                      diag.keyPresent ? 'text-emerald-300' : 'text-red-300'
                    }
                  >
                    {diag.keyPresent ? 'Loaded' : 'Missing'} ({diag.keyFormatStatus})
                  </span>{' '}
                  · Header: {diag.authHeaderPreview}
                </div>
                <div className="truncate">
                  Endpoint: {diag.endpointUrl ?? diag.baseUrl}
                </div>
                {diag.diagnosisSummary && (
                  <div className="font-sans text-slate-300 pt-0.5 leading-relaxed">
                    {diag.diagnosisSummary}
                  </div>
                )}
              </div>
            )}
        </div>
      </div>
    </section>
  );
}
