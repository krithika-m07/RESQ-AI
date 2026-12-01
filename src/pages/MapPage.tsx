import { useMemo, useState } from 'react';
import {
  Crosshair,
  Filter,
  Globe,
  Info,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { IncidentMap } from '../components/IncidentMap';
import { LocationPanel } from '../components/LocationPanel';
import { PriorityBadge } from '../components/PriorityBadge';
import {
  INDIA_CENTER,
  hasValidIndiaCoordinates,
  isWithinIndiaBounds,
} from '../data/samples';
import { reverseGeocodeIndia } from '../utils/exifGps';
import { haversineDistanceKm } from '../utils/export';
import {
  getIncidentLocationStatus,
  getLocationMethodLabel,
  type IncidentLocationStatus,
  type IncidentRecord,
  type MapCoordinate,
  type PriorityLevel,
} from '../types/resq';

interface MapPageProps {
  incidents: IncidentRecord[];
  activeIncident: IncidentRecord;
  onSelectIncident: (id: string) => void;
  onUpdateLocation: (loc: MapCoordinate) => void;
  onVerifyLocation: () => void;
}

const PRIORITY_OPTIONS: Array<'All' | PriorityLevel> = [
  'All',
  'Critical',
  'High',
  'Medium',
  'Low',
];

const SOURCE_OPTIONS: Array<{ id: 'all' | 'uploaded' | 'simulated'; label: string }> = [
  { id: 'all', label: 'All Sources' },
  { id: 'uploaded', label: 'Uploaded Incidents' },
  { id: 'simulated', label: 'Simulated Samples' },
];

const LOCATION_STATUS_OPTIONS: Array<'All' | IncidentLocationStatus> = [
  'All',
  'GPS Detected',
  'Manually Selected',
  'Awaiting Location',
  'Human Verified',
];

export function MapPage({
  incidents,
  activeIncident,
  onSelectIncident,
  onUpdateLocation,
  onVerifyLocation,
}: MapPageProps) {
  const [clickToAssign, setClickToAssign] = useState(false);
  const [showHospitals, setShowHospitals] = useState(true);
  const [showShelters, setShowShelters] = useState(true);
  const [showStaging, setShowStaging] = useState(true);
  const [showPerimeter, setShowPerimeter] = useState(true);

  const [sourceFilter, setSourceFilter] = useState<'all' | 'uploaded' | 'simulated'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'All' | PriorityLevel>('All');
  const [locationStatusFilter, setLocationStatusFilter] = useState<
    'All' | IncidentLocationStatus
  >('All');
  const [stateFilter, setStateFilter] = useState<string>('All India');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [mapNotice, setMapNotice] = useState<string | null>(null);
  const [selectedCoords, setSelectedCoords] = useState<{
    lat: number;
    lng: number;
    city?: string;
    state?: string;
    seq: number;
  } | null>(null);
  const [viewCommand, setViewCommand] = useState<{
    mode: 'india' | 'focus';
    seq: number;
  }>({ mode: 'india', seq: 0 });

  // Restrict mapped incidents to India bounds; keep uploaded Awaiting Location records visible in the list
  const scopedIncidents = useMemo(
    () =>
      incidents.filter(
        (inc) =>
          hasValidIndiaCoordinates(inc.location) ||
          inc.incidentType === 'uploaded'
      ),
    [incidents]
  );

  const availableStates = useMemo(() => {
    const set = new Set<string>();
    scopedIncidents.forEach((inc) => {
      if (inc.location.state) set.add(inc.location.state);
    });
    return ['All India', ...Array.from(set).sort()];
  }, [scopedIncidents]);

  const filteredIncidents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedIncidents.filter((inc) => {
      if (sourceFilter !== 'all' && inc.incidentType !== sourceFilter) {
        return false;
      }
      if (priorityFilter !== 'All' && inc.priority.level !== priorityFilter) {
        return false;
      }
      const locStatus = getIncidentLocationStatus(inc.location);
      if (locationStatusFilter !== 'All' && locStatus !== locationStatusFilter) {
        return false;
      }
      if (
        stateFilter !== 'All India' &&
        (inc.location.state ?? 'Unassigned') !== stateFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${inc.title} ${inc.location.city ?? ''} ${inc.location.state ?? ''} ${inc.id} ${locStatus}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    scopedIncidents,
    sourceFilter,
    priorityFilter,
    locationStatusFilter,
    stateFilter,
    searchQuery,
  ]);

  const activeHasCoords = hasValidIndiaCoordinates(activeIncident.location);

  const nearbyFacilities = useMemo(() => {
    if (!activeHasCoords) return [];
    const lat = activeIncident.location.lat as number;
    const lng = activeIncident.location.lng as number;
    return activeIncident.facilities
      .filter((f) => isWithinIndiaBounds(f.lat, f.lng))
      .map((fac) => ({
        fac,
        distKm: haversineDistanceKm(lat, lng, fac.lat, fac.lng),
      }))
      .sort((a, b) => a.distKm - b.distKm)
      .slice(0, 6);
  }, [activeIncident, activeHasCoords]);

  const handleAssignFromMap = async (
    lat: number,
    lng: number,
    method: 'manual-click'
  ) => {
    if (!isWithinIndiaBounds(lat, lng)) {
      setMapNotice(
        'Selected coordinates fall outside India boundaries and were rejected.'
      );
      return;
    }
    setMapNotice(null);
    setClickToAssign(false);

    const immediateLoc: MapCoordinate = {
      lat,
      lng,
      label: `India Pin (${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E)`,
      city: activeIncident.location.city,
      state: activeIncident.location.state,
      isSimulated: false,
      assignmentMethod: method,
      detectionMethod: 'user-provided',
      locationVerified: false,
      gpsSourceNote:
        'User-provided location (selected directly on India Incident Map).',
      outOfBoundsWarning: undefined,
    };
    onUpdateLocation(immediateLoc);

    const geo = await reverseGeocodeIndia(lat, lng);
    if (geo.outsideIndia) {
      setMapNotice(
        'Coordinates resolved outside India and cannot be placed on the India incident map.'
      );
      return;
    }
    if (geo.available) {
      const city = geo.city ?? undefined;
      const state = geo.state ?? undefined;
      const label =
        [city, state].filter(Boolean).join(', ') ||
        geo.displayName ||
        immediateLoc.label;
      onUpdateLocation({
        ...immediateLoc,
        city,
        state,
        label,
      });
    }
  };

  const handleMapClickCoordinates = async (lat: number, lng: number) => {
    setMapNotice(null);
    const nextSeq = (selectedCoords?.seq ?? 0) + 1;
    setSelectedCoords({ lat, lng, seq: nextSeq });

    // If the active uploaded incident is awaiting a location, place it immediately
    if (activeIncident.incidentType === 'uploaded' && !activeHasCoords) {
      await handleAssignFromMap(lat, lng, 'manual-click');
      return;
    }

    const geo = await reverseGeocodeIndia(lat, lng);
    if (geo.outsideIndia) {
      setMapNotice(
        'Clicked point resolved outside India geographic boundaries and was rejected.'
      );
      return;
    }
    if (geo.available) {
      setSelectedCoords({
        lat,
        lng,
        city: geo.city ?? undefined,
        state: geo.state ?? undefined,
        seq: nextSeq + 1,
      });
    }
  };

  const handleResetIndiaView = () => {
    setMapNotice(null);
    setViewCommand((prev) => ({ mode: 'india', seq: prev.seq + 1 }));
  };

  const activePlace =
    [activeIncident.location.city, activeIncident.location.state]
      .filter(Boolean)
      .join(', ') ||
    activeIncident.location.label ||
    'Awaiting Location';

  const activeLocStatus = getIncidentLocationStatus(activeIncident.location);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            India Incident Intelligence Map
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Geospatial scope restricted to India ({INDIA_CENTER.lat.toFixed(4)}° N, {INDIA_CENTER.lng.toFixed(4)}° E). Separates uploaded incidents (EXIF GPS or user-provided) from simulated regional demos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetIndiaView}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-900 border border-slate-700 text-slate-200 hover:border-amber-500/60 hover:text-amber-200 cursor-pointer whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <span>India Overview</span>
          </button>

          <button
            type="button"
            onClick={() => setClickToAssign((v) => !v)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              clickToAssign
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-amber-500/60'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {clickToAssign ? 'Click India Map to Place Pin...' : 'Click Map to Assign Pin'}
            </span>
          </button>

          {activeHasCoords && !activeIncident.location.locationVerified && (
            <button
              type="button"
              onClick={onVerifyLocation}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Verify Location</span>
            </button>
          )}
        </div>
      </div>

      {/* Explicit Status & Safety Notice */}
      <div className="p-3.5 rounded-xl border border-amber-500/35 bg-amber-950/20 flex items-start gap-2.5 text-xs text-amber-100 leading-relaxed">
        <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <strong className="font-semibold text-amber-300">
            Active Incident ({activeIncident.id} ·{' '}
            {activeIncident.incidentType === 'uploaded'
              ? 'Uploaded Incident'
              : 'SIMULATED Demo'}
            ):
          </strong>{' '}
          <span className="font-medium text-white">{activePlace}</span>{' '}
          {activeHasCoords ? (
            <>
              (<span className="font-mono tabular-nums">
                {(activeIncident.location.lat as number).toFixed(5)},{' '}
                {(activeIncident.location.lng as number).toFixed(5)}
              </span>)
            </>
          ) : (
            <span className="text-orange-300">(Awaiting Location Assignment)</span>
          )}{' '}
          · Source: <span className="text-sky-200">{getLocationMethodLabel(activeIncident.location)}</span> · Status:{' '}
          <span className="font-semibold text-white">{activeLocStatus}</span>. Sample incidents and facilities are simulated demonstration data only.
        </div>
      </div>

      {mapNotice && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-red-950/60 border border-red-700/60 text-xs text-red-200"
        >
          {mapNotice}
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <Filter className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>Source:</span>
            </div>
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#091020] border border-slate-800 rounded-lg">
              {SOURCE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSourceFilter(opt.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    sourceFilter === opt.id
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#091020] border border-slate-800 rounded-lg">
              {PRIORITY_OPTIONS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setPriorityFilter(lvl)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    priorityFilter === lvl
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by location verification status"
              value={locationStatusFilter}
              onChange={(e) =>
                setLocationStatusFilter(e.target.value as 'All' | IncidentLocationStatus)
              }
              className="px-3 py-1.5 rounded-lg bg-[#091020] border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
            >
              {LOCATION_STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st === 'All' ? 'All Location Statuses' : st}
                </option>
              ))}
            </select>

            <select
              id="state-filter"
              aria-label="Filter by Indian State"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-[#091020] border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
            >
              {availableStates.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter city, ID, or title..."
                aria-label="Filter incidents by city, state, ID, or title"
                className="pl-8 pr-3 py-1.5 rounded-lg bg-[#091020] border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 w-44 sm:w-52"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Map + Sidebar */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 space-y-3">
          {/* Layer toggles */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setShowPerimeter((v) => !v)}
              className={`px-3 py-1.5 rounded-md border cursor-pointer transition-colors ${
                showPerimeter
                  ? 'bg-amber-500/15 border-amber-500/50 text-amber-200'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              Illustrative Rings (500m / 1.5km)
            </button>
            <button
              type="button"
              onClick={() => setShowHospitals((v) => !v)}
              className={`px-3 py-1.5 rounded-md border cursor-pointer transition-colors ${
                showHospitals
                  ? 'bg-sky-500/15 border-sky-500/50 text-sky-200'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              Hospitals (Illustrative)
            </button>
            <button
              type="button"
              onClick={() => setShowShelters((v) => !v)}
              className={`px-3 py-1.5 rounded-md border cursor-pointer transition-colors ${
                showShelters
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              Shelters (Illustrative)
            </button>
            <button
              type="button"
              onClick={() => setShowStaging((v) => !v)}
              className={`px-3 py-1.5 rounded-md border cursor-pointer transition-colors ${
                showStaging
                  ? 'bg-violet-500/15 border-violet-500/50 text-violet-200'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              Staging Hubs (Illustrative)
            </button>
          </div>

          <IncidentMap
            incidents={filteredIncidents}
            activeIncidentId={activeIncident.id}
            facilities={activeIncident.facilities}
            showHospitals={showHospitals}
            showShelters={showShelters}
            showStaging={showStaging}
            showPerimeter={showPerimeter}
            clickToAssign={clickToAssign}
            selectedPoint={
              selectedCoords
                ? { lat: selectedCoords.lat, lng: selectedCoords.lng }
                : null
            }
            viewCommand={viewCommand}
            onSelectIncident={(id) => {
              onSelectIncident(id);
            }}
            onMapClickCoordinates={(lat, lng) =>
              void handleMapClickCoordinates(lat, lng)
            }
            onAssignLocation={(lat, lng, method) => void handleAssignFromMap(lat, lng, method)}
            onOutOfBoundsAttempt={(msg) => setMapNotice(msg)}
          />

          {/* Selected Map Coordinates Readout Bar */}
          <div className="bg-[#0F172A] border border-slate-800 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="font-semibold text-white">Selected Coordinates:</span>
              {selectedCoords ? (
                <>
                  <span className="font-mono tabular-nums text-sky-300">
                    {selectedCoords.lat.toFixed(5)}° N, {selectedCoords.lng.toFixed(5)}° E
                  </span>
                  {(selectedCoords.city || selectedCoords.state) && (
                    <span className="text-slate-300">
                      ({[selectedCoords.city, selectedCoords.state].filter(Boolean).join(', ')})
                    </span>
                  )}
                </>
              ) : activeHasCoords ? (
                <span className="font-mono tabular-nums text-amber-300">
                  {(activeIncident.location.lat as number).toFixed(5)}° N,{' '}
                  {(activeIncident.location.lng as number).toFixed(5)}° E ({activePlace})
                </span>
              ) : (
                <span className="text-slate-400">
                  Click anywhere on the India OpenStreetMap above to pick latitude &amp; longitude.
                </span>
              )}
            </div>

            {selectedCoords && (
              <button
                type="button"
                onClick={() =>
                  void handleAssignFromMap(
                    selectedCoords.lat,
                    selectedCoords.lng,
                    'manual-click'
                  )
                }
                className="px-3 py-1.5 rounded-md font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Assign Coordinates to {activeIncident.id}
              </button>
            )}
          </div>

          {/* Map Legend */}
          <div
            aria-label="Map Legend"
            className="bg-[#0F172A] border border-slate-800 rounded-xl p-4 space-y-2.5 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <span className="font-semibold text-white">Marker Types:</span>
                <span className="inline-flex items-center gap-2 text-sky-200">
                  <span
                    className="w-3.5 h-3.5 rounded-xs rotate-45 bg-amber-500 border-2 border-white inline-block"
                    aria-hidden="true"
                  />
                  Uploaded Incident (Solid Border / Emerald if Verified)
                </span>
                <span className="inline-flex items-center gap-2 text-slate-300">
                  <span
                    className="w-3.5 h-3.5 rounded-full bg-amber-500/85 border-2 border-dashed border-slate-400 inline-block"
                    aria-hidden="true"
                  />
                  SIMULATED Demo Incident
                </span>
              </div>
              <span className="text-[11px] text-amber-300">
                India-only geographic scope
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 border-t border-slate-800/80">
              <span className="font-semibold text-slate-300">Priority &amp; Facilities:</span>
              <span className="inline-flex items-center gap-1.5 text-slate-200">
                <span className="w-3 h-3 rounded-full bg-red-500 inline-block" aria-hidden="true" />
                Critical (C)
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-200">
                <span className="w-3 h-3 rounded-full bg-orange-500 inline-block" aria-hidden="true" />
                High (H)
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-200">
                <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" aria-hidden="true" />
                Medium (M)
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-200">
                <span className="w-3 h-3 rounded-full bg-sky-400 inline-block" aria-hidden="true" />
                Low (L)
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <span className="w-3 h-3 rounded-xs bg-sky-400 inline-block" aria-hidden="true" />
                H Hospital (Illustrative)
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <span className="w-3 h-3 rounded-xs bg-emerald-400 inline-block" aria-hidden="true" />
                S Shelter (Illustrative)
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <span className="w-3 h-3 rounded-xs bg-violet-400 inline-block" aria-hidden="true" />
                E Staging (Illustrative)
              </span>
            </div>
          </div>

          {/* Location Identification & Verification Panel for Selected Incident */}
          <LocationPanel
            incident={activeIncident}
            allowPinPicker={false}
            externalPickedCoords={selectedCoords}
            onConfirmLocation={(loc) => {
              onUpdateLocation(loc);
              setViewCommand((prev) => ({ mode: 'focus', seq: prev.seq + 1 }));
            }}
            onVerifyLocation={onVerifyLocation}
          />
        </div>

        {/* Right Column: Incident Directory + Nearby Illustrative Facilities */}
        <div className="xl:col-span-4 space-y-5">
          {/* Filtered India Incidents */}
          <div className="bg-[#0F172A] border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  India Incident Records
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Uploaded incidents separated from SIMULATED samples
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-amber-300">
                {filteredIncidents.length} shown
              </span>
            </div>

            {filteredIncidents.length === 0 ? (
              <div className="p-4 text-xs text-slate-400">
                No India incidents match the selected filters.
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80 max-h-[380px] overflow-y-auto">
                {filteredIncidents.map((inc) => {
                  const isSelected = inc.id === activeIncident.id;
                  const validCoords = hasValidIndiaCoordinates(inc.location);
                  const locStatus = getIncidentLocationStatus(inc.location);
                  const cityState =
                    [inc.location.city, inc.location.state]
                      .filter(Boolean)
                      .join(', ') ||
                    (validCoords ? 'India (Assigned)' : 'Awaiting Location');

                  return (
                    <button
                      key={inc.id}
                      type="button"
                      onClick={() => {
                        onSelectIncident(inc.id);
                        if (validCoords) {
                          setViewCommand((prev) => ({
                            mode: 'focus',
                            seq: prev.seq + 1,
                          }));
                        }
                      }}
                      className={`w-full text-left p-3.5 text-xs transition-colors cursor-pointer ${
                        isSelected ? 'bg-amber-500/12' : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div className="min-w-0">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wide mr-1.5 ${
                              inc.incidentType === 'uploaded'
                                ? 'text-sky-300'
                                : 'text-amber-300'
                            }`}
                          >
                            {inc.incidentType === 'uploaded' ? 'Uploaded' : 'SIMULATED'}
                          </span>
                          <span className="font-semibold text-white">{cityState}</span>
                        </div>
                        <PriorityBadge level={inc.priority.level} size="sm" />
                      </div>
                      <div className="text-slate-300 line-clamp-1 mb-1">
                        {inc.title}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono tabular-nums flex items-center justify-between gap-2">
                        <span>
                          {validCoords
                            ? `${(inc.location.lat as number).toFixed(4)}° N, ${(
                                inc.location.lng as number
                              ).toFixed(4)}° E`
                            : 'No coordinates assigned'}
                        </span>
                        <span
                          className={`font-sans shrink-0 ${
                            locStatus === 'Human Verified'
                              ? 'text-emerald-300'
                              : locStatus === 'GPS Detected'
                              ? 'text-sky-300'
                              : locStatus === 'Awaiting Location'
                              ? 'text-orange-300'
                              : 'text-amber-300'
                          }`}
                        >
                          {locStatus}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Nearest Illustrative Facilities */}
          <div className="bg-[#0F172A] border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800">
              <h2 className="text-sm font-semibold text-white">
                Nearest Illustrative Facilities
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {activeHasCoords
                  ? `Straight-line distance from ${activePlace} (illustrative only)`
                  : 'Assign an India location to calculate distances to illustrative facilities'}
              </p>
            </div>
            {!activeHasCoords ? (
              <div className="p-4 text-xs text-slate-400">
                Coordinates are not yet assigned for this uploaded incident. Use the India location fallback panel or click &ldquo;Click Map to Assign Pin&rdquo; to place it on the map.
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {nearbyFacilities.map(({ fac, distKm }) => {
                  const badgeColor =
                    fac.type === 'hospital'
                      ? 'text-sky-300'
                      : fac.type === 'shelter'
                      ? 'text-emerald-300'
                      : 'text-violet-300';
                  return (
                    <div key={fac.id} className="p-3 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-medium text-white">{fac.name}</span>
                        <span className="font-mono tabular-nums text-amber-300 shrink-0">
                          {distKm.toFixed(1)} km
                        </span>
                      </div>
                      <div className="text-slate-400 mt-1 flex items-center gap-2">
                        <span className={`capitalize font-medium ${badgeColor}`}>
                          {fac.type}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">
                          {[fac.city, fac.state].filter(Boolean).join(', ')}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
