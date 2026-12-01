import { useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  INDIA_BOUNDS,
  INDIA_CENTER,
  hasValidIndiaCoordinates,
  isWithinIndiaBounds,
} from '../data/samples';
import {
  getIncidentLocationStatus,
  getLocationMethodLabel,
  type IllustrativeFacility,
  type IncidentRecord,
  type PriorityLevel,
} from '../types/resq';

interface IncidentMapProps {
  incidents: IncidentRecord[];
  activeIncidentId: string;
  facilities: IllustrativeFacility[];
  showHospitals: boolean;
  showShelters: boolean;
  showStaging: boolean;
  showPerimeter: boolean;
  clickToAssign: boolean;
  selectedPoint?: { lat: number; lng: number } | null;
  viewCommand: { mode: 'india' | 'focus'; seq: number };
  onSelectIncident: (id: string) => void;
  onMapClickCoordinates?: (lat: number, lng: number) => void;
  onAssignLocation: (
    lat: number,
    lng: number,
    method: 'manual-click'
  ) => void;
  onOutOfBoundsAttempt: (msg: string) => void;
}

const PRIORITY_MARKER_COLORS: Record<
  PriorityLevel,
  { bg: string; text: string; short: string }
> = {
  Critical: { bg: '#EF4444', text: '#FFFFFF', short: 'C' },
  High: { bg: '#F97316', text: '#070D19', short: 'H' },
  Medium: { bg: '#F59E0B', text: '#070D19', short: 'M' },
  Low: { bg: '#38BDF8', text: '#070D19', short: 'L' },
};

function createIncidentPinIcon(
  level: PriorityLevel,
  isSelected: boolean,
  isUploaded: boolean,
  isVerified: boolean
): L.DivIcon {
  const palette = PRIORITY_MARKER_COLORS[level] ?? PRIORITY_MARKER_COLORS.Medium;
  const size = isSelected ? 36 : isUploaded ? 32 : 26;

  if (isUploaded) {
    // Distinct diamond-pin marker for actual uploaded incidents
    const borderCol = isVerified ? '#34D399' : '#FFFFFF';
    const ring = isSelected
      ? `box-shadow: 0 0 0 5px rgba(251, 191, 36, 0.45); border: 2.5px solid ${borderCol};`
      : `border: 2.5px solid ${borderCol};`;
    return L.divIcon({
      className: 'custom-resq-uploaded-pin',
      html: `<div style="width:${size}px;height:${size}px;border-radius:6px;transform:rotate(45deg);background:${palette.bg};${ring}display:flex;align-items:center;justify-content:center;"><span style="transform:rotate(-45deg);color:${palette.text};font-family:'JetBrains Mono',monospace;font-weight:800;font-size:${isSelected ? '13px' : '11px'};">${palette.short}</span></div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
      popupAnchor: [0, -size / 2],
    });
  }

  // Simulated sample marker: circular with dashed outer indicator
  const ring = isSelected
    ? 'box-shadow: 0 0 0 5px rgba(251, 191, 36, 0.35); border: 2px dashed #FDE68A;'
    : 'border: 2px dashed #94A3B8;';
  return L.divIcon({
    className: 'custom-resq-sim-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${palette.bg};opacity:0.88;color:${palette.text};font-family:'JetBrains Mono',monospace;font-weight:700;font-size:${isSelected ? '12px' : '10px'};display:flex;align-items:center;justify-content:center;${ring}">${palette.short}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function createFacilityPinIcon(
  color: string,
  shortCode: string
): L.DivIcon {
  const size = 24;
  return L.divIcon({
    className: 'custom-resq-facility',
    html: `<div style="width:${size}px;height:${size}px;border-radius:6px;background:${color};border:1.5px solid #070D19;color:#070D19;font-family:'JetBrains Mono',monospace;font-weight:700;font-size:11px;display:flex;align-items:center;justify-content:center;">${shortCode}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function IncidentMap({
  incidents,
  activeIncidentId,
  facilities,
  showHospitals,
  showShelters,
  showStaging,
  showPerimeter,
  clickToAssign,
  selectedPoint = null,
  viewCommand,
  onSelectIncident,
  onMapClickCoordinates,
  onAssignLocation,
  onOutOfBoundsAttempt,
}: IncidentMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const clickAssignRef = useRef(clickToAssign);
  const onAssignRef = useRef(onAssignLocation);
  const onMapClickRef = useRef(onMapClickCoordinates);
  const onSelectRef = useRef(onSelectIncident);
  const onOutOfBoundsRef = useRef(onOutOfBoundsAttempt);

  clickAssignRef.current = clickToAssign;
  onAssignRef.current = onAssignLocation;
  onMapClickRef.current = onMapClickCoordinates;
  onSelectRef.current = onSelectIncident;
  onOutOfBoundsRef.current = onOutOfBoundsAttempt;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const indiaBounds = L.latLngBounds(
      [INDIA_BOUNDS.minLat, INDIA_BOUNDS.minLng],
      [INDIA_BOUNDS.maxLat, INDIA_BOUNDS.maxLng]
    );

    const map = L.map(container, {
      center: [INDIA_CENTER.lat, INDIA_CENTER.lng],
      zoom: INDIA_CENTER.zoom,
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

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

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

    map.on('click', (e: L.LeafletMouseEvent) => {
      const lat = Number(e.latlng.lat.toFixed(5));
      const lng = Number(e.latlng.lng.toFixed(5));
      if (!isWithinIndiaBounds(lat, lng)) {
        onOutOfBoundsRef.current(
          'Selected coordinates must remain within India geographic boundaries.'
        );
        return;
      }
      onMapClickRef.current?.(lat, lng);
      if (clickAssignRef.current) {
        onAssignRef.current(lat, lng, 'manual-click');
      }
    });

    return () => {
      window.clearTimeout(resizeTimer);
      observer?.disconnect();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getContainer().style.cursor = 'crosshair';
  }, [clickToAssign]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || viewCommand.seq === 0) return;

    if (viewCommand.mode === 'india') {
      map.setView([INDIA_CENTER.lat, INDIA_CENTER.lng], INDIA_CENTER.zoom, {
        animate: true,
      });
    } else {
      const selected = incidents.find((i) => i.id === activeIncidentId);
      if (selected && hasValidIndiaCoordinates(selected.location)) {
        map.setView(
          [selected.location.lat as number, selected.location.lng as number],
          11,
          { animate: true }
        );
      }
    }
  }, [viewCommand, activeIncidentId, incidents]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // Render illustrative facilities within India
    facilities.forEach((fac) => {
      if (!isWithinIndiaBounds(fac.lat, fac.lng)) return;
      if (fac.type === 'hospital' && !showHospitals) return;
      if (fac.type === 'shelter' && !showShelters) return;
      if (fac.type === 'staging' && !showStaging) return;

      const color =
        fac.type === 'hospital'
          ? '#38BDF8'
          : fac.type === 'shelter'
          ? '#34D399'
          : '#A78BFA';
      const code =
        fac.type === 'hospital' ? 'H' : fac.type === 'shelter' ? 'S' : 'E';
      const placeText = [fac.city, fac.state].filter(Boolean).join(', ') || 'India';

      const marker = L.marker([fac.lat, fac.lng], {
        icon: createFacilityPinIcon(color, code),
      });

      marker.bindPopup(
        `<div style="font-size:12px;line-height:1.45;min-width:220px;">
          <div style="font-weight:700;color:#F8FAFC;margin-bottom:2px;">${escapeHtml(fac.name)}</div>
          <div style="color:#94A3B8;margin-bottom:4px;">${escapeHtml(placeText)}</div>
          <div style="color:#CBD5E1;">${escapeHtml(fac.capacityNote)}</div>
          <div style="color:#FBBF24;margin-top:6px;font-size:11px;">Illustrative Facility — Simulated Demo Data</div>
        </div>`
      );
      marker.addTo(group);
    });

    // Render India-only incidents with valid coordinates
    incidents.forEach((inc) => {
      if (!hasValidIndiaCoordinates(inc.location)) return;

      const lat = inc.location.lat as number;
      const lng = inc.location.lng as number;
      const isSelected = inc.id === activeIncidentId;
      const isUploaded = inc.incidentType === 'uploaded';
      const priorityColor =
        PRIORITY_MARKER_COLORS[inc.priority.level]?.bg ?? '#F59E0B';

      if (isSelected && showPerimeter) {
        L.circle([lat, lng], {
          radius: 500,
          color: priorityColor,
          weight: 1.5,
          dashArray: '6 4',
          fillColor: priorityColor,
          fillOpacity: 0.12,
        }).addTo(group);

        L.circle([lat, lng], {
          radius: 1500,
          color: '#EA580C',
          weight: 1,
          dashArray: '4 6',
          fillColor: '#EA580C',
          fillOpacity: 0.04,
        }).addTo(group);
      }

      const marker = L.marker([lat, lng], {
        icon: createIncidentPinIcon(
          inc.priority.level,
          isSelected,
          isUploaded,
          inc.location.locationVerified
        ),
        draggable: isSelected,
        zIndexOffset: isSelected ? 600 : isUploaded ? 300 : 100,
      });

      const cityState =
        [inc.location.city, inc.location.state].filter(Boolean).join(', ') ||
        inc.location.label ||
        'India';
      const locStatus = getIncidentLocationStatus(inc.location);
      const locSource = getLocationMethodLabel(inc.location);
      const incidentTypeLabel = isUploaded
        ? 'Uploaded Incident'
        : 'SIMULATED Demo Incident';
      const summaryText = inc.aiAnalysisCompleted
        ? inc.coordinator.executiveBrief
        : 'Location identified; AI visual assessment pending (Gemini optional).';

      marker.bindPopup(
        `<div style="font-size:12px;line-height:1.45;min-width:255px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
            <span style="font-family:monospace;font-size:11px;color:#94A3B8;">${escapeHtml(inc.id)}</span>
            <span style="font-size:10px;font-weight:700;padding:1px 6px;border-radius:4px;background:${isUploaded ? '#0284C7' : '#78350F'};color:${isUploaded ? '#F0F9FF' : '#FDE68A'};">${escapeHtml(incidentTypeLabel)}</span>
          </div>
          <div style="font-weight:700;color:#FBBF24;margin-bottom:2px;">${escapeHtml(inc.title)}</div>
          <div style="color:#E2E8F0;font-weight:600;margin-bottom:4px;">${escapeHtml(cityState)} · ${inc.aiAnalysisCompleted ? escapeHtml(inc.priority.level) + ' Priority' : 'Triage Pending'}</div>
          <div style="color:#CBD5E1;margin-bottom:6px;">${escapeHtml(summaryText)}</div>
          <div style="color:#94A3B8;font-family:monospace;font-size:11px;">Coords: ${lat.toFixed(5)}, ${lng.toFixed(5)}</div>
          <div style="color:#7DD3FC;margin-top:4px;font-size:11px;">Source: ${escapeHtml(locSource)}</div>
          <div style="color:${inc.location.locationVerified ? '#6EE7B7' : '#FDBA74'};margin-top:2px;font-size:11px;">Status: ${escapeHtml(locStatus)}</div>
        </div>`
      );

      marker.on('click', () => {
        onSelectRef.current(inc.id);
      });

      if (isSelected) {
        marker.on('dragend', () => {
          const pos = marker.getLatLng();
          const newLat = Number(pos.lat.toFixed(5));
          const newLng = Number(pos.lng.toFixed(5));
          if (!isWithinIndiaBounds(newLat, newLng)) {
            marker.setLatLng([lat, lng]);
            onOutOfBoundsRef.current(
              'Incident marker cannot be dragged outside India geographic boundaries.'
            );
            return;
          }
          onAssignRef.current(newLat, newLng, 'manual-click');
        });
      }

      marker.addTo(group);
    });

    if (
      selectedPoint &&
      isWithinIndiaBounds(selectedPoint.lat, selectedPoint.lng)
    ) {
      const crosshairIcon = L.divIcon({
        className: 'custom-resq-picked-point',
        html: `<div style="width:18px;height:18px;border-radius:9999px;background:rgba(56,189,248,0.25);border:2px solid #38BDF8;box-shadow:0 0 0 3px rgba(56,189,248,0.25);display:flex;align-items:center;justify-content:center;"><div style="width:5px;height:5px;border-radius:9999px;background:#FDE68A;"></div></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      L.marker([selectedPoint.lat, selectedPoint.lng], {
        icon: crosshairIcon,
        zIndexOffset: 700,
      })
        .bindPopup(
          `<div style="font-size:12px;line-height:1.45;">
            <div style="font-weight:700;color:#38BDF8;margin-bottom:2px;">Selected Map Point</div>
            <div style="font-family:monospace;color:#E2E8F0;">${selectedPoint.lat.toFixed(5)}° N, ${selectedPoint.lng.toFixed(5)}° E</div>
          </div>`
        )
        .addTo(group);
    }
  }, [
    incidents,
    activeIncidentId,
    facilities,
    showHospitals,
    showShelters,
    showStaging,
    showPerimeter,
    selectedPoint,
  ]);

  return (
    <div
      ref={containerRef}
      aria-label="India-restricted interactive disaster intelligence map"
      className="resq-osm-dark w-full h-[460px] lg:h-[540px] rounded-xl border border-slate-800 overflow-hidden"
    />
  );
}
