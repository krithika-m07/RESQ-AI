import { getIncidentLocationStatus, getLocationMethodLabel } from '../types/resq';
import type { IllustrativeFacility, IncidentRecord } from '../types/resq';

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function getAssessmentOriginExportLabel(r: IncidentRecord): string {
  if (r.assessmentOrigin === 'demo-mode') {
    return `SIMULATED — NOT LIVE AI ANALYSIS (Demo Mode${
      r.demoTemplateLabel ? `: ${r.demoTemplateLabel}` : ''
    })`;
  }
  if (r.isSampleAssessment || r.assessmentOrigin === 'sample-preload') {
    return 'SIMULATED — NOT LIVE AI ANALYSIS (Preloaded Sample)';
  }
  if (r.assessmentOrigin === 'secondary-ai') {
    return `Live Backup AI (${r.providerLabel ?? 'Secondary Vision AI'}${
      r.failoverFromGemini ? ' — Failover from Gemini' : ''
    })`;
  }
  if (r.aiAnalysisCompleted || r.assessmentOrigin === 'live-gemini') {
    return `Live Gemini AI Analysis (${r.providerModel ?? 'Primary'})`;
  }
  return 'Pending AI Assessment';
}

export function exportIncidentsToCSV(records: IncidentRecord[], isDemoExport = false): void {
  const headers = [
    'Incident ID',
    'Title',
    'Incident Type',
    'Assessment Origin',
    'City',
    'State',
    'Created At',
    'Priority Level',
    'Location Status',
    'Location Source',
    'Location Verified',
    'Assessment Verified',
    'Image Name',
    'Latitude',
    'Longitude',
    'Detected Objects Count',
    'Direct Observations',
    'Analytical Assumptions',
    'Recommended Resources',
    'Coordinator Executive Brief',
    'Operator Notes',
  ];

  const rows = records.map((r) => [
    r.id,
    r.title,
    r.incidentType === 'simulated' ? 'SIMULATED' : 'Uploaded Incident',
    getAssessmentOriginExportLabel(r),
    r.location.city ?? 'Unassigned',
    r.location.state ?? 'Unassigned',
    r.createdAt,
    r.priority.level,
    getIncidentLocationStatus(r.location),
    getLocationMethodLabel(r.location),
    r.location.locationVerified ? 'Yes' : 'No',
    r.humanVerified ? 'Yes' : 'Pending Verification',
    r.imageName,
    r.location.lat !== null ? r.location.lat.toFixed(5) : 'N/A',
    r.location.lng !== null ? r.location.lng.toFixed(5) : 'N/A',
    r.vision.detectedObjects.length,
    r.damage.directObservations.join(' | '),
    r.damage.analyticalAssumptions.join(' | '),
    r.resource.recommendedResources
      .map((res) => `${res.unitType} x${res.operatorQty}${res.approved ? ' [Approved]' : ''}`)
      .join(' | '),
    r.coordinator.executiveBrief,
    r.operatorNotes,
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const prefix = isDemoExport ? 'resq-ai-demo-report-simulated' : 'resq-ai-india-incidents';
  triggerDownload(blob, `${prefix}-${new Date().toISOString().slice(0, 10)}.csv`);
}

function createCirclePolygon(
  lat: number,
  lng: number,
  radiusMeters: number,
  steps = 36
): number[][][] {
  const coords: number[][] = [];
  const earthRadius = 6378137;
  const latRad = (lat * Math.PI) / 180;
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * 2 * Math.PI;
    const dLat = (radiusMeters * Math.cos(angle)) / earthRadius;
    const dLng =
      (radiusMeters * Math.sin(angle)) / (earthRadius * Math.cos(latRad));
    coords.push([
      Number((lng + (dLng * 180) / Math.PI).toFixed(6)),
      Number((lat + (dLat * 180) / Math.PI).toFixed(6)),
    ]);
  }
  return [coords];
}

export function exportIncidentToGeoJSON(
  record: IncidentRecord,
  facilities: IllustrativeFacility[]
): void {
  const hasCoords = record.location.lat !== null && record.location.lng !== null;

  const features: Array<Record<string, unknown>> = [];

  if (hasCoords) {
    const lat = record.location.lat as number;
    const lng = record.location.lng as number;

    features.push({
      type: 'Feature',
      properties: {
        featureRole: 'incident_marker',
        id: record.id,
        title: record.title,
        incidentType: record.incidentType,
        assessmentOrigin: getAssessmentOriginExportLabel(record),
        isSimulatedAssessment: record.isSampleAssessment,
        demoTemplateLabel: record.demoTemplateLabel ?? null,
        city: record.location.city ?? null,
        state: record.location.state ?? null,
        createdAt: record.createdAt,
        priorityLevel: record.priority.level,
        locationStatus: getIncidentLocationStatus(record.location),
        locationSource: getLocationMethodLabel(record.location),
        locationVerified: record.location.locationVerified,
        humanVerified: record.humanVerified,
        isSimulatedLocation: record.location.isSimulated,
        executiveBrief: record.coordinator.executiveBrief,
        detectedObjectCount: record.vision.detectedObjects.length,
        directObservations: record.damage.directObservations,
        analyticalAssumptions: record.damage.analyticalAssumptions,
      },
      geometry: {
        type: 'Point',
        coordinates: [Number(lng.toFixed(6)), Number(lat.toFixed(6))],
      },
    });

    features.push({
      type: 'Feature',
      properties: {
        featureRole: 'illustrative_assessment_perimeter',
        radiusMeters: 500,
        note: 'Illustrative 500m triage perimeter — not a surveyed hazard boundary',
      },
      geometry: {
        type: 'Polygon',
        coordinates: createCirclePolygon(lat, lng, 500),
      },
    });
  }

  facilities.forEach((fac) => {
    features.push({
      type: 'Feature',
      properties: {
        featureRole: 'illustrative_facility',
        id: fac.id,
        name: fac.name,
        facilityType: fac.type,
        city: fac.city ?? null,
        state: fac.state ?? null,
        capacityNote: fac.capacityNote,
        isIllustrative: true,
        distanceFromIncidentKm: hasCoords
          ? Number(
              haversineDistanceKm(
                record.location.lat as number,
                record.location.lng as number,
                fac.lat,
                fac.lng
              ).toFixed(2)
            )
          : null,
      },
      geometry: {
        type: 'Point',
        coordinates: [Number(fac.lng.toFixed(6)), Number(fac.lat.toFixed(6))],
      },
    });
  });

  const featureCollection = {
    type: 'FeatureCollection',
    metadata: {
      system: 'RESQ AI Prototype (India Scope)',
      disclaimer:
        'Prototype geospatial export. Location sources are explicitly tagged; sample incidents are simulated.',
      exportedAt: new Date().toISOString(),
    },
    features,
  };

  const blob = new Blob([JSON.stringify(featureCollection, null, 2)], {
    type: 'application/geo+json;charset=utf-8;',
  });
  triggerDownload(blob, `resq-ai-${record.id}.geojson`);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
