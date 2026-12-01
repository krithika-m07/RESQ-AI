import exifr from 'exifr';
import { isWithinIndiaBounds } from '../data/samples';

export interface ExifGpsExtractionResult {
  status: 'gps-detected' | 'outside-india' | 'no-gps' | 'unreadable';
  lat: number | null;
  lng: number | null;
  city?: string;
  state?: string;
  displayName?: string;
  cameraMake?: string;
  cameraModel?: string;
  capturedAt?: string;
  gpsSourceNote: string;
  warning?: string;
}

export interface ReverseGeocodeResult {
  available: boolean;
  outsideIndia?: boolean;
  city: string | null;
  state: string | null;
  displayName: string | null;
}

export async function reverseGeocodeIndia(
  lat: number,
  lng: number
): Promise<ReverseGeocodeResult> {
  if (!isWithinIndiaBounds(lat, lng)) {
    return {
      available: true,
      outsideIndia: true,
      city: null,
      state: null,
      displayName: null,
    };
  }
  try {
    const resp = await fetch(
      `/api/geocode/reverse?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`
    );
    if (!resp.ok) {
      return { available: false, city: null, state: null, displayName: null };
    }
    return (await resp.json()) as ReverseGeocodeResult;
  } catch {
    return { available: false, city: null, state: null, displayName: null };
  }
}

export async function extractImageExifGps(
  file: File
): Promise<ExifGpsExtractionResult> {
  try {
    // Parse EXIF directly from raw File object before any canvas/DataURL transforms
    const parsed = (await exifr.parse(file, {
      gps: true,
      exif: true,
      tiff: true,
    })) as
      | {
          latitude?: number;
          longitude?: number;
          Make?: string;
          Model?: string;
          DateTimeOriginal?: Date | string;
          GPSHPositioningError?: number;
          GPSDOP?: number;
        }
      | undefined;

    const cameraMake =
      typeof parsed?.Make === 'string' ? parsed.Make.trim() : undefined;
    const cameraModel =
      typeof parsed?.Model === 'string' ? parsed.Model.trim() : undefined;
    const capturedAt = parsed?.DateTimeOriginal
      ? String(parsed.DateTimeOriginal)
      : undefined;

    const lat = parsed?.latitude;
    const lng = parsed?.longitude;

    if (
      typeof lat !== 'number' ||
      typeof lng !== 'number' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      (lat === 0 && lng === 0)
    ) {
      return {
        status: 'no-gps',
        lat: null,
        lng: null,
        cameraMake,
        cameraModel,
        capturedAt,
        gpsSourceNote:
          'No EXIF GPS latitude/longitude metadata found in the uploaded file.',
      };
    }

    const roundedLat = Number(lat.toFixed(5));
    const roundedLng = Number(lng.toFixed(5));

    const accuracyTag =
      typeof parsed?.GPSHPositioningError === 'number' &&
      Number.isFinite(parsed.GPSHPositioningError)
        ? `EXIF GPSHPositioningError tag: ~${parsed.GPSHPositioningError.toFixed(1)}m (unverified)`
        : typeof parsed?.GPSDOP === 'number' && Number.isFinite(parsed.GPSDOP)
        ? `EXIF GPSDOP tag: ${parsed.GPSDOP.toFixed(1)} (positional accuracy uncalibrated)`
        : 'EXIF GPS tags present · Positional accuracy not calibrated or verified';

    if (!isWithinIndiaBounds(roundedLat, roundedLng)) {
      return {
        status: 'outside-india',
        lat: null,
        lng: null,
        cameraMake,
        cameraModel,
        capturedAt,
        gpsSourceNote: `Rejected EXIF GPS (${roundedLat}, ${roundedLng}) — outside India bounds.`,
        warning: `EXIF GPS coordinates (${roundedLat.toFixed(4)}, ${roundedLng.toFixed(
          4
        )}) fall outside India's geographic boundaries and cannot be placed on the India incident map. Please assign an Indian location manually below.`,
      };
    }

    const geo = await reverseGeocodeIndia(roundedLat, roundedLng);
    if (geo.outsideIndia) {
      return {
        status: 'outside-india',
        lat: null,
        lng: null,
        cameraMake,
        cameraModel,
        capturedAt,
        gpsSourceNote: `Rejected EXIF GPS (${roundedLat}, ${roundedLng}) — reverse geocoded outside India.`,
        warning: `Extracted EXIF GPS (${roundedLat.toFixed(4)}, ${roundedLng.toFixed(
          4
        )}) resolved outside India. Please select a location within India manually.`,
      };
    }

    return {
      status: 'gps-detected',
      lat: roundedLat,
      lng: roundedLng,
      city: geo.city ?? undefined,
      state: geo.state ?? undefined,
      displayName: geo.displayName ?? undefined,
      cameraMake,
      cameraModel,
      capturedAt,
      gpsSourceNote: `GPS extracted from image EXIF · ${accuracyTag}`,
    };
  } catch {
    return {
      status: 'unreadable',
      lat: null,
      lng: null,
      gpsSourceNote:
        'EXIF metadata could not be read or is absent in this image format.',
    };
  }
}
