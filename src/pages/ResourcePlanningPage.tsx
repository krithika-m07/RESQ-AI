import { useState, type FormEvent } from 'react';
import { Check, Minus, Plus, ShieldAlert, Truck } from 'lucide-react';
import { PriorityBadge } from '../components/PriorityBadge';
import type { IncidentRecord, ResourceRecommendation } from '../types/resq';

interface ResourcePlanningPageProps {
  incident: IncidentRecord;
  onUpdateResources: (updated: ResourceRecommendation[]) => void;
}

export function ResourcePlanningPage({
  incident,
  onUpdateResources,
}: ResourcePlanningPageProps) {
  const [unitName, setUnitName] = useState('');
  const [unitRole, setUnitRole] = useState('');
  const [unitQty, setUnitQty] = useState(1);

  const resources = incident.resource.recommendedResources;
  const totalRequested = resources.reduce((sum, r) => sum + r.operatorQty, 0);
  const approvedCount = resources.filter((r) => r.approved).length;

  const adjustQty = (id: string, delta: number) => {
    onUpdateResources(
      resources.map((r) =>
        r.id === id
          ? { ...r, operatorQty: Math.max(0, Math.min(50, r.operatorQty + delta)) }
          : r
      )
    );
  };

  const toggleApproved = (id: string) => {
    onUpdateResources(
      resources.map((r) => (r.id === id ? { ...r, approved: !r.approved } : r))
    );
  };

  const handleAddCustom = (e: FormEvent) => {
    e.preventDefault();
    if (!unitName.trim()) return;
    const newItem: ResourceRecommendation = {
      id: `custom-${Date.now()}`,
      unitType: unitName.trim(),
      role: unitRole.trim() || 'Operator-added tactical support unit',
      suggestedQty: 0,
      operatorQty: Math.max(1, unitQty),
      approved: true,
      priorityWindow: 'Operator Assigned',
      rationale: 'Added manually by human incident planner.',
    };
    onUpdateResources([...resources, newItem]);
    setUnitName('');
    setUnitRole('');
    setUnitQty(1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Response Resource Planning
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Review, adjust, and approve illustrative unit staging suggested by the Resource Planning &amp; Coordinator Agents.
          </p>
        </div>
        <PriorityBadge level={incident.priority.level} size="lg" />
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400 mb-1">Total Staged Units</div>
          <div className="text-xl font-bold text-white font-mono tabular-nums">
            {totalRequested}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Operator-adjusted quantities
          </div>
        </div>
        <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400 mb-1">Operator-Approved Roles</div>
          <div className="text-xl font-bold text-white font-mono tabular-nums">
            {approvedCount} / {resources.length}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Pending Incident Commander dispatch
          </div>
        </div>
        <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400 mb-1">Deployment Summary</div>
          <div className="text-xs text-slate-200 leading-relaxed line-clamp-3">
            {incident.resource.deploymentSummary}
          </div>
        </div>
      </div>

      {/* Interactive Resource Allocation Table */}
      <div className="bg-[#0F172A] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-white">
              Suggested Response Units &amp; Operator Allocation
            </h2>
          </div>
          <span className="text-xs text-amber-200">
            Preliminary AI Suggestions — Adjust &amp; verify before dispatch
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#091020] text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-4 font-medium">Unit Type</th>
                <th className="py-2.5 px-4 font-medium">Operational Role &amp; Rationale</th>
                <th className="py-2.5 px-4 font-medium">Window</th>
                <th className="py-2.5 px-4 font-medium text-right">AI Suggested</th>
                <th className="py-2.5 px-4 font-medium text-center">Operator Qty</th>
                <th className="py-2.5 px-4 font-medium text-right">Plan Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {resources.map((res) => (
                <tr key={res.id} className="hover:bg-slate-800/35">
                  <td className="py-3.5 px-4 font-semibold text-white align-top">
                    {res.unitType}
                  </td>
                  <td className="py-3.5 px-4 text-slate-300 max-w-sm align-top">
                    <div className="text-slate-100 mb-1">{res.role}</div>
                    <div className="text-slate-400">{res.rationale}</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap align-top">
                    {res.priorityWindow}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-400 align-top">
                    {res.suggestedQty}
                  </td>
                  <td className="py-3.5 px-4 align-top">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        aria-label={`Decrease quantity for ${res.unitType}`}
                        onClick={() => adjustQty(res.id, -1)}
                        className="w-7 h-7 rounded bg-slate-900 border border-slate-700 flex items-center justify-center text-slate-200 hover:border-amber-500/60 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center font-mono tabular-nums text-sm font-semibold text-white">
                        {res.operatorQty}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity for ${res.unitType}`}
                        onClick={() => adjustQty(res.id, 1)}
                        className="w-7 h-7 rounded bg-slate-900 border border-slate-700 flex items-center justify-center text-slate-200 hover:border-amber-500/60 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right align-top">
                    <button
                      type="button"
                      onClick={() => toggleApproved(res.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        res.approved
                          ? 'bg-emerald-950/60 border-emerald-600/60 text-emerald-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-amber-500/60'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{res.approved ? 'Approved in Plan' : 'Approve Unit'}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Custom Resource + Safety & Constraints */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleAddCustom}
          className="lg:col-span-5 bg-[#0F172A] border border-slate-800 rounded-xl p-5 space-y-3"
        >
          <h2 className="text-base font-semibold text-white">Add Custom Response Unit</h2>
          <div>
            <label htmlFor="custom-unit" className="block text-xs text-slate-400 mb-1">
              Unit Type
            </label>
            <input
              id="custom-unit"
              type="text"
              value={unitName}
              onChange={(e) => setUnitName(e.target.value)}
              placeholder="e.g., Mobile Command & Comms Van"
              className="w-full px-3 py-2 rounded-lg bg-[#091020] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label htmlFor="custom-role" className="block text-xs text-slate-400 mb-1">
                Task / Role
              </label>
              <input
                id="custom-role"
                type="text"
                value={unitRole}
                onChange={(e) => setUnitRole(e.target.value)}
                placeholder="Relay field telemetry"
                className="w-full px-3 py-2 rounded-lg bg-[#091020] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
            <div>
              <label htmlFor="custom-qty" className="block text-xs text-slate-400 mb-1">
                Quantity
              </label>
              <input
                id="custom-qty"
                type="number"
                min={1}
                max={50}
                value={unitQty}
                onChange={(e) => setUnitQty(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-3 py-2 rounded-lg bg-[#091020] border border-slate-700 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-2 px-4 rounded-lg text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
          >
            Add Unit to Response Plan
          </button>
        </form>

        <div className="lg:col-span-7 bg-[#0F172A] border border-slate-800 rounded-xl p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <div className="flex items-center gap-2 mb-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-white">
                Responder Safety Precautions
              </h2>
            </div>
            <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
              {incident.resource.safetyPrecautions.map((item, idx) => (
                <li key={idx} className="p-2.5 rounded-lg bg-[#091020] border border-slate-800">
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white mb-2.5">
              Access &amp; Logistics Constraints
            </h2>
            <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
              {incident.resource.logisticsConstraints.map((item, idx) => (
                <li key={idx} className="p-2.5 rounded-lg bg-[#091020] border border-slate-800">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
