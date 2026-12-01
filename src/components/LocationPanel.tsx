import { useEffect, useRef, useState, type FormEvent } from 'react';
import L from 'leaflet';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Loader2,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  INDIA_BOUNDS,
  INDIA_CENTER,
  hasValidIndiaCoordinates,
  isWithinIndiaBounds,
} from '../data/samples';
import {
  getIncidentLocationStatus,
  getLocationMethodLabel,
  type IncidentRecord,
  type MapCoordinate,
} from '../types/resq';
import { reverseGeocodeIndia } from '../utils/exifGps';

interface IndiaSearchResult {
  displayName: string;
  city: string | null;
  state: string | null;
  lat: number;
  lng: number;
}

interface LocationPanelProps {
  incident: IncidentRecord;
  isScanningExif?: boolean;
  allowPinPicker?: boolean;
  externalPickedCoords?: {
    lat: number;
    lng: number;
    city?: string;
    state?: string;
    seq: number;
  } | null;
  onConfirmLocation: (loc: MapCoordinate) => void;
  onVerifyLocation: () => void;
}

export function LocationPanel({
  incident,
  isScanningExif = false,
  allowPinPicker = true,
  externalPickedCoords = null,
  onConfirmLocation,
  onVerifyLocation,
}: LocationPanelProps) {
  const locationStatus = getIncidentLocationStatus(incident.location);
  const methodLabel = getLocationMethodLabel(incident.location);
  const hasCoords = hasValidIndiaCoordinates(incident.location);

  const [showFallback, setShowFallback] = useState<boolean>(
    () => !hasCoords || Boolean(incident.location.outOfBoundsWarning)
  );

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<IndiaSearchResult[]>([]);
  const [searchNotice, setSearchNotice] = useState<string | null>(null);

  // Draft manual selection state
  const [draftLat, setDraftLat] = useState<string>(
    incident.location.lat !== null ? incident.location.lat.toFixed(5) : ''
  );
  const [draftLng, setDraftLng] = useState<string>(
    incident.location.lng !== null ? incident.location.lng.toFixed(5) : ''
  );
  const [draftCity, setDraftCity] = useState<string>(
    incident.location.city ?? ''
  );
  const [draftState, setDraftState] = useState<string>(
    incident.location.state ?? ''
  );
  const [draftLabel, setDraftLabel] = useState<string>(
    incident.location.label ?? ''
  );
  const [draftSourceType, setDraftSourceType] = useState<
    'manual-click' | 'manual-input'
  >('manual-input');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);

  // Sync draft fields when active incident changes
  useEffect(() => {
    const valid = hasValidIndiaCoordinates(incident.location);
    setShowFallback(!valid || Boolean(incident.location.outOfBoundsWarning));
    setDraftLat(
      incident.location.lat !== null ? incident.location.lat.toFixed(5) : ''
    );
    setDraftLng(
      incident.location.lng !== null ? incident.location.lng.toFixed(5) : ''
    );
    setDraftCity(incident.location.city ?? '');
    setDraftState(incident.location.state ?? '');
    setDraftLabel(
      valid ? incident.location.label : ''
    );
    setValidationError(null);
    setSearchResults([]);
    setSearchNotice(null);
  }, [
    incident.id,
    incident.location.lat,
    incident.location.lng,
    incident.location.city,
    incident.location.state,
    incident.location.label,
    incident.location.outOfBoundsWarning,
  ]);

  // Sync draft fields when main map is clicked externally
  useEffect(() => {
    if (!externalPickedCoords || externalPickedCoords.seq === 0) return;
    setShowFallback(true);
    setValidationError(null);
    setDraftLat(externalPickedCoords.lat.toFixed(5));
    setDraftLng(externalPickedCoords.lng.toFixed(5));
    setDraftCity(externalPickedCoords.city ?? '');
    setDraftState(externalPickedCoords.state ?? '');
    const placeLabel =
      [externalPickedCoords.city, externalPickedCoords.state]
        .filter(Boolean)
        .join(', ') ||
      `India (${externalPickedCoords.lat.toFixed(4)}° N, ${externalPickedCoords.lng.toFixed(4)}° E)`;
    setDraftLabel(placeLabel);
    setDraftSourceType('manual-click');
  }, [externalPickedCoords]);

  // Embedded mini Leaflet pin-picker
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const pinMarkerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!allowPinPicker || !showFallback || !container) {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        pinMarkerRef.current = null;
      }
      return;
    }

    if (mapInstanceRef.current) return;

    const indiaBounds = L.latLngBounds(
      [INDIA_BOUNDS.minLat, INDIA_BOUNDS.minLng],
      [INDIA_BOUNDS.maxLat, INDIA_BOUNDS.maxLng]
    );

    const parsedLat = Number(draftLat);
    const parsedLng = Number(draftLng);
    const hasDraft =
      draftLat.trim() !== '' &&
      draftLng.trim() !== '' &&
      isWithinIndiaBounds(parsedLat, parsedLng);

    const map = L.map(container, {
      center: hasDraft
        ? [parsedLat, parsedLng]
        : [INDIA_CENTER.lat, INDIA_CENTER.lng],
      zoom: hasDraft ? 9 : 4,
      minZoom: 4,
      maxZoom: 19,
      maxBounds: indiaBounds,
      maxBoundsViscosity: 1.0,
      zoomControl: true,
    });

    // Official OpenStreetMap tiles (no API key required)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
      bounds: indiaBounds,
    }).addTo(map);

    map.getContainer().style.cursor = 'crosshair';

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 100);

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize();
          })
        : null;
    observer?.observe(container);

    map.on('click', async (e: L.LeafletMouseEvent) => {
      const lat = Number(e.latlng.lat.toFixed(5));
      const lng = Number(e.latlng.lng.toFixed(5));

      if (!isWithinIndiaBounds(lat, lng)) {
        setValidationError(
          `Selected coordinates (${lat.toFixed(4)}, ${lng.toFixed(
            4
          )}) fall outside India's geographic boundaries (${INDIA_BOUNDS.minLat}°–${INDIA_BOUNDS.maxLat}° N, ${INDIA_BOUNDS.minLng}°–${INDIA_BOUNDS.maxLng}° E).`
        );
        return;
      }

      setValidationError(null);
      setDraftLat(lat.toFixed(5));
      setDraftLng(lng.toFixed(5));
      setDraftSourceType('manual-click');

      setIsReverseGeocoding(true);
      const geo = await reverseGeocodeIndia(lat, lng);
      setIsReverseGeocoding(false);

      if (geo.outsideIndia) {
        setValidationError(
          'Selected point resolved outside India. Please select a location inside India.'
        );
        return;
      }

      if (geo.available) {
        const city = geo.city ?? '';
        const state = geo.state ?? '';
        setDraftCity(city);
        setDraftState(state);
        const placeLabel =
          [city, state].filter(Boolean).join(', ') ||
          geo.displayName ||
          `India (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
        setDraftLabel(placeLabel);
      } else {
        setDraftLabel(`India Pin (${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E)`);
      }
    });

    mapInstanceRef.current = map;

    return () => {
      window.clearTimeout(resizeTimer);
      observer?.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      pinMarkerRef.current = null;
    };
  }, [allowPinPicker, showFallback]);

  // Keep draft marker synced on the mini map
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const lat = Number(draftLat);
    const lng = Number(draftLng);
    const valid =
      draftLat.trim() !== '' &&
      draftLng.trim() !== '' &&
      isWithinIndiaBounds(lat, lng);

    if (!valid) {
      if (pinMarkerRef.current) {
        pinMarkerRef.current.remove();
        pinMarkerRef.current = null;
      }
      return;
    }

    const icon = L.divIcon({
      className: 'custom-draft-pin',
      html: `<div style="width:22px;height:22px;border-radius:4px;transform:rotate(45deg);background:#F59E0B;border:2.5px solid #FFFFFF;box-shadow:0 0 0 4px rgba(245,158,11,0.35);"></div>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });

    if (pinMarkerRef.current) {
      pinMarkerRef.current.setLatLng([lat, lng]);
    } else {
      pinMarkerRef.current = L.marker([lat, lng], { icon }).addTo(map);
    }
  }, [draftLat, draftLng, showFallback]);

  const handleIndiaSearch = async (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    setIsSearching(true);
    setSearchNotice(null);
    setValidationError(null);
    try {
      const resp = await fetch(`/api/geocode/search?q=${encodeURIComponent(q)}`);
      if (!resp.ok) {
        setSearchNotice(
          'India location search service is temporarily unavailable. Use the map pin selector or enter latitude/longitude directly.'
        );
        setSearchResults([]);
        return;
      }
      const data = (await resp.json()) as {
        available?: boolean;
        results?: IndiaSearchResult[];
      };
      if (!data.available) {
        setSearchNotice(
          'Geocoding service could not be reached. Please click the India map or enter coordinates directly.'
        );
        setSearchResults([]);
        return;
      }
      const list = data.results ?? [];
      setSearchResults(list);
      if (list.length === 0) {
        setSearchNotice(
          `No matching locations found within India for "${q}". Try a city, district, or state name, or drop a pin on the map.`
        );
      }
    } catch {
      setSearchNotice(
        'Unable to reach location search endpoint. You can select directly on the India map or enter coordinates.'
      );
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectSearchResult = (res: IndiaSearchResult) => {
    if (!isWithinIndiaBounds(res.lat, res.lng)) {
      setValidationError(
        'Selected search result falls outside India geographic boundaries and was rejected.'
      );
      return;
    }
    setValidationError(null);
    setDraftLat(res.lat.toFixed(5));
    setDraftLng(res.lng.toFixed(5));
    setDraftCity(res.city ?? '');
    setDraftState(res.state ?? '');
    setDraftLabel(
      [res.city, res.state].filter(Boolean).join(', ') || res.displayName
    );
    setDraftSourceType('manual-input');
    setSearchResults([]);

    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([res.lat, res.lng], 11, { animate: true });
    }
  };

  const handleConfirmManualLocation = async () => {
    setValidationError(null);

    if (!draftLat.trim() || !draftLng.trim()) {
      setValidationError(
        'Please search for a place in India, click the map pin selector, or enter valid latitude and longitude coordinates.'
      );
      return;
    }

    const lat = Number(draftLat);
    const lng = Number(draftLng);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setValidationError(
        'Invalid coordinate format. Enter numeric decimal degrees (e.g., 13.0827, 80.2707).'
      );
      return;
    }

    if (!isWithinIndiaBounds(lat, lng)) {
      setValidationError(
        `Coordinates (${lat.toFixed(4)}, ${lng.toFixed(
          4
        )}) are outside India (${INDIA_BOUNDS.minLat}°–${INDIA_BOUNDS.maxLat}° N, ${INDIA_BOUNDS.minLng}°–${INDIA_BOUNDS.maxLng}° E) and cannot be added to the India incident map.`
      );
      return;
    }

    const roundedLat = Number(lat.toFixed(5));
    const roundedLng = Number(lng.toFixed(5));
    let resolvedCity = draftCity.trim();
    let resolvedState = draftState.trim();
    let resolvedLabel = draftLabel.trim();

    if (!resolvedCity && !resolvedState) {
      setIsReverseGeocoding(true);
      const geo = await reverseGeocodeIndia(roundedLat, roundedLng);
      setIsReverseGeocoding(false);
      if (geo.outsideIndia) {
        setValidationError(
          'These coordinates resolved outside India and cannot be confirmed for the India incident map.'
        );
        return;
      }
      if (geo.available) {
        resolvedCity = geo.city ?? '';
        resolvedState = geo.state ?? '';
        if (!resolvedLabel) {
          resolvedLabel =
            [resolvedCity, resolvedState].filter(Boolean).join(', ') ||
            geo.displayName ||
            '';
        }
      }
    }

    const finalLabel =
      resolvedLabel ||
      [resolvedCity, resolvedState].filter(Boolean).join(', ') ||
      `India (${roundedLat.toFixed(4)}° N, ${roundedLng.toFixed(4)}° E)`;

    onConfirmLocation({
      lat: roundedLat,
      lng: roundedLng,
      label: finalLabel,
      city: resolvedCity || undefined,
      state: resolvedState || undefined,
      isSimulated: false,
      assignmentMethod: draftSourceType,
      detectionMethod: 'user-provided',
      locationVerified: false,
      gpsSourceNote:
        'User-provided location (manually confirmed within India; positional accuracy depends on operator selection).',
      outOfBoundsWarning: undefined,
    });
    setShowFallback(false);
  };

  const statusTone =
    locationStatus === 'Human Verified'
      ? 'text-emerald-300 border-emerald-500/40 bg-emerald-950/30'
      : locationStatus === 'GPS Detected'
      ? 'text-sky-300 border-sky-500/40 bg-sky-950/30'
      : locationStatus === 'Manually Selected'
      ? 'text-amber-300 border-amber-500/40 bg-amber-950/30'
      : 'text-orange-300 border-orange-500/40 bg-orange-950/30';

  return (
    <section
      aria-label="Incident Location Identification and Verification"
      className="bg-[#0F172A] border border-slate-800 rounded-xl p-5 space-y-4"
    >
      {/* Panel Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-white">
              Incident Location Identification &amp; Verification
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Automatic EXIF GPS inspection with India-restricted manual fallback and independent coordinator verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span
            className={`px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap ${statusTone}`}
          >
            {locationStatus}
          </span>

          {hasCoords && !incident.location.locationVerified && (
            <button
              type="button"
              onClick={onVerifyLocation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Verify Location</span>
            </button>
          )}

          {hasCoords && (
            <button
              type="button"
              onClick={() => setShowFallback((v) => !v)}
              className="px-3 py-1.5 rounded-md text-xs font-medium bg-slate-900 border border-slate-700 text-slate-200 hover:border-amber-500/60 cursor-pointer whitespace-nowrap"
            >
              {showFallback ? 'Hide Location Selector' : 'Change / Override Location'}
            </button>
          )}
        </div>
      </div>

      {/* EXIF scan indicator */}
      {isScanningExif && (
        <div className="p-3 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 flex items-center gap-2">
          <Loader2 className="w-4 h-4 text-amber-400 animate-spin" aria-hidden="true" />
          <span>Inspecting uploaded image EXIF metadata for GPS coordinates...</span>
        </div>
      )}

      {/* Out of bounds / rejected EXIF warning */}
      {incident.location.outOfBoundsWarning && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-red-950/50 border border-red-700/60 text-xs text-red-100 flex items-start gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="leading-relaxed">{incident.location.outOfBoundsWarning}</div>
        </div>
      )}

      {/* Required 7-Field Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-3 rounded-lg bg-[#091020] border border-slate-800 sm:col-span-2">
          <div className="text-slate-400 mb-1">Incident Location</div>
          <div className="font-medium text-white">
            {incident.location.label || 'Awaiting India location assignment'}
          </div>
        </div>

        <div className="p-3 rounded-lg bg-[#091020] border border-slate-800">
          <div className="text-slate-400 mb-1">Location Detection Method</div>
          <div className="font-medium text-amber-300">{methodLabel}</div>
        </div>

        <div className="p-3 rounded-lg bg-[#091020] border border-slate-800">
          <div className="text-slate-400 mb-1">Verification Status</div>
          <div className="font-medium text-white flex items-center gap-1.5">
            {incident.location.locationVerified ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                <span className="text-emerald-300">Human Verified</span>
              </>
            ) : (
              <span>{locationStatus} (Not yet verified)</span>
            )}
          </div>
        </div>

        <div className="p-3 rounded-lg bg-[#091020] border border-slate-800">
          <div className="text-slate-400 mb-1">Latitude</div>
          <div className="font-mono tabular-nums text-white">
            {incident.location.lat !== null
              ? `${incident.location.lat.toFixed(5)}° N`
              : 'Not available'}
          </div>
        </div>

        <div className="p-3 rounded-lg bg-[#091020] border border-slate-800">
          <div className="text-slate-400 mb-1">Longitude</div>
          <div className="font-mono tabular-nums text-white">
            {incident.location.lng !== null
              ? `${incident.location.lng.toFixed(5)}° E`
              : 'Not available'}
          </div>
        </div>

        <div className="p-3 rounded-lg bg-[#091020] border border-slate-800">
          <div className="text-slate-400 mb-1">City</div>
          <div className="font-medium text-slate-200">
            {incident.location.city || 'Unassigned'}
          </div>
        </div>

        <div className="p-3 rounded-lg bg-[#091020] border border-slate-800">
          <div className="text-slate-400 mb-1">State</div>
          <div className="font-medium text-slate-200">
            {incident.location.state || 'Unassigned'}
          </div>
        </div>
      </div>

      {/* GPS Source / Confidence Indicator (never invents positional accuracy) */}
      {incident.location.gpsSourceNote && (
        <div className="text-xs text-slate-400 flex items-start gap-2">
          <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{incident.location.gpsSourceNote}</span>
        </div>
      )}

      {/* Location Fallback System (Search in India + Pin Selector + Lat/Lng + Confirm) */}
      {showFallback && (
        <div className="pt-4 border-t border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white">
                India Location Fallback &amp; Manual Pin Selector
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Search an Indian city, district, state, or landmark, click the India map to place a pin, or enter decimal coordinates.
              </p>
            </div>
            {isReverseGeocoding && (
              <span className="text-xs text-amber-300 inline-flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                Resolving Indian city/state...
              </span>
            )}
          </div>

          {/* India Place Search */}
          <form onSubmit={handleIndiaSearch} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search city, district, state, or landmark in India (e.g., Silchar, Assam)"
                aria-label="Search location in India"
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#091020] border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-100 hover:border-amber-500/60 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {isSearching ? 'Searching India...' : 'Search India'}
            </button>
          </form>

          {searchNotice && (
            <div className="text-xs text-amber-200 bg-amber-950/30 border border-amber-500/30 rounded-lg p-2.5">
              {searchNotice}
            </div>
          )}

          {searchResults.length > 0 && (
            <div className="border border-slate-800 rounded-lg bg-[#091020] divide-y divide-slate-800/80 max-h-44 overflow-y-auto">
              {searchResults.map((res, idx) => (
                <button
                  key={`${res.lat}-${res.lng}-${idx}`}
                  type="button"
                  onClick={() => handleSelectSearchResult(res)}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-slate-800/50 transition-colors cursor-pointer flex items-center justify-between gap-3"
                >
                  <span className="text-slate-200 truncate">{res.displayName}</span>
                  <span className="font-mono tabular-nums text-amber-300 shrink-0">
                    {res.lat.toFixed(4)}, {res.lng.toFixed(4)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Embedded Pin Selector + Coordinate Fields */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {allowPinPicker && (
              <div className="lg:col-span-7 space-y-1.5">
                <div
                  ref={mapContainerRef}
                  aria-label="India OpenStreetMap pin selector"
                  className="resq-osm-dark w-full h-[250px] rounded-lg border border-slate-700 overflow-hidden"
                />
                <div className="text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Click anywhere within India on the map above to drop or move the incident pin.
                  </span>
                  {draftLat.trim() !== '' && draftLng.trim() !== '' && (
                    <span className="font-mono tabular-nums text-amber-300">
                      Selected: {draftLat}° N, {draftLng}° E
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className={`${allowPinPicker ? 'lg:col-span-5' : 'lg:col-span-12'} space-y-3`}>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor={`draft-lat-${incident.id}`} className="block text-[11px] text-slate-400 mb-1">
                    Latitude (° N)
                  </label>
                  <input
                    id={`draft-lat-${incident.id}`}
                    type="text"
                    value={draftLat}
                    onChange={(e) => {
                      setDraftLat(e.target.value);
                      setDraftSourceType('manual-input');
                      setValidationError(null);
                    }}
                    placeholder="6.2 – 37.6"
                    className="w-full px-2.5 py-1.5 rounded-md bg-[#091020] border border-slate-700 text-xs font-mono tabular-nums text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label htmlFor={`draft-lng-${incident.id}`} className="block text-[11px] text-slate-400 mb-1">
                    Longitude (° E)
                  </label>
                  <input
                    id={`draft-lng-${incident.id}`}
                    type="text"
                    value={draftLng}
                    onChange={(e) => {
                      setDraftLng(e.target.value);
                      setDraftSourceType('manual-input');
                      setValidationError(null);
                    }}
                    placeholder="67.5 – 97.6"
                    className="w-full px-2.5 py-1.5 rounded-md bg-[#091020] border border-slate-700 text-xs font-mono tabular-nums text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor={`draft-city-${incident.id}`} className="block text-[11px] text-slate-400 mb-1">
                    City / District
                  </label>
                  <input
                    id={`draft-city-${incident.id}`}
                    type="text"
                    value={draftCity}
                    onChange={(e) => setDraftCity(e.target.value)}
                    placeholder="e.g., Silchar"
                    className="w-full px-2.5 py-1.5 rounded-md bg-[#091020] border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label htmlFor={`draft-state-${incident.id}`} className="block text-[11px] text-slate-400 mb-1">
                    State / UT
                  </label>
                  <input
                    id={`draft-state-${incident.id}`}
                    type="text"
                    value={draftState}
                    onChange={(e) => setDraftState(e.target.value)}
                    placeholder="e.g., Assam"
                    className="w-full px-2.5 py-1.5 rounded-md bg-[#091020] border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {validationError && (
                <div
                  role="alert"
                  className="p-2.5 rounded-md bg-red-950/60 border border-red-700/60 text-xs text-red-200"
                >
                  {validationError}
                </div>
              )}

              <button
                type="button"
                onClick={() => void handleConfirmManualLocation()}
                className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                Confirm Incident Location
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
