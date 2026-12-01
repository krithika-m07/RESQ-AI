import {
  Activity,
  BrainCircuit,
  FileBarChart2,
  ImagePlus,
  LayoutDashboard,
  MapPin,
  PackageCheck,
  Shield,
  X,
} from 'lucide-react';
import type { AgentId, AgentStatus, AgentStatusMap, PageId } from '../types/resq';

interface SidebarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  agentStatuses: AgentStatusMap;
  isAnalyzing: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: PageId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'image-analysis', label: 'Image Analysis', icon: ImagePlus },
  { id: 'ai-assessment', label: 'AI Assessment', icon: BrainCircuit },
  { id: 'map', label: 'Map', icon: MapPin },
  { id: 'resource-planning', label: 'Resource Planning', icon: PackageCheck },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
];

const AGENT_LABELS: Array<{ id: AgentId; name: string }> = [
  { id: 'vision', name: 'Vision Agent' },
  { id: 'damage', name: 'Damage Assessment' },
  { id: 'priority', name: 'Priority Assessment' },
  { id: 'resource', name: 'Resource Planning' },
  { id: 'coordinator', name: 'Coordinator Agent' },
];

function getStatusLabel(status: AgentStatus): { text: string; className: string } {
  switch (status) {
    case 'running':
      return { text: 'Running', className: 'text-amber-300' };
    case 'complete':
      return { text: 'Ready', className: 'text-emerald-300' };
    case 'error':
      return { text: 'Error', className: 'text-red-300' };
    default:
      return { text: 'Idle', className: 'text-slate-400' };
  }
}

export function Sidebar({
  activePage,
  onSelectPage,
  agentStatuses,
  isAnalyzing,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navContent = (
    <div className="flex flex-col h-full bg-[#091020] border-r border-slate-800/90 text-slate-200 w-64">
      {/* Brand header */}
      <div className="px-5 py-5 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center text-slate-950 shrink-0">
            <Shield className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
          </div>
          <div>
            <div className="font-display font-bold text-base tracking-tight text-white whitespace-nowrap">
              RESQ AI
            </div>
            <div className="text-[11px] text-slate-400 whitespace-nowrap">
              Disaster Intelligence
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav aria-label="Main navigation" className="px-3 py-4 space-y-1 flex-1 overflow-y-auto">
        <div className="px-3 pb-2 text-xs font-medium text-slate-400">
          Workspace
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectPage(item.id);
                onCloseMobile();
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400 ${
                isActive
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border border-transparent'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-400'}`}
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}

        {/* Five Logical AI Agents Status Panel */}
        <div className="pt-6 mt-6 border-t border-slate-800/80">
          <div className="px-3 pb-2.5 flex items-center justify-between text-xs font-medium text-slate-400">
            <span className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              AI Agent Pipeline
            </span>
            {isAnalyzing && (
              <span className="text-[11px] font-mono text-amber-300">Active</span>
            )}
          </div>
          <ul className="space-y-1.5 px-3">
            {AGENT_LABELS.map((agent) => {
              const status = agentStatuses[agent.id];
              const meta = getStatusLabel(status);
              return (
                <li
                  key={agent.id}
                  className="flex items-center justify-between py-1 text-xs"
                >
                  <span className="text-slate-300 truncate pr-2">{agent.name}</span>
                  <span className={`font-mono tabular-nums shrink-0 ${meta.className}`}>
                    {meta.text}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Footer Note */}
      <div className="px-4 py-3.5 border-t border-slate-800/80 text-[11px] text-slate-400 leading-snug">
        Prototype tool · Human verification required for all incident decisions.
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block shrink-0 no-print">{navContent}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{navContent}</div>
        </div>
      )}
    </>
  );
}
