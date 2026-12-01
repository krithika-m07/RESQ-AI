import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Loader2,
  MapPin,
  RotateCw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { BoundingBoxViewer } from '../components/BoundingBoxViewer';
import { LocationPanel } from '../components/LocationPanel';
import { ProviderStatusPanel } from '../components/ProviderStatusPanel';
import { DEMO_ASSESSMENT_TEMPLATES, SAMPLE_SCENARIOS } from '../data/samples';
import type {
  AIProviderSystemStatus,
  AnalysisErrorState,
  AnalysisMode,
  AnalysisRequestPayload,
  DetectedObject,
  IncidentRecord,
  MapCoordinate,
} from '../types/resq';
import { extractImageExifGps } from '../utils/exifGps';

interface ImageAnalysisPageProps {
  incident: IncidentRecord;
  isAnalyzing: boolean;
  analysisError: AnalysisErrorState | null;
  canRetry: boolean;
  analysisMode: AnalysisMode;
  demoTemplateId: string;
  providerStatus: AIProviderSystemStatus | null;
  onChangeAnalysisMode: (mode: AnalysisMode) => void;
  onChangeDemoTemplate: (templateId: string) => void;
  onSwitchToDemoAndGenerate: (templateId?: string) => void;
  onRetryAnalysis: () => Promise<void>;
  onRegisterUploadedIncident: (params: {
    imageDataUrl: string;
    imageName: string;
    incidentTitle: string;
    contextNotes: string;
    location: MapCoordinate;
  }) => string;
  onUpdateIncidentLocation: (incidentId: string, loc: MapCoordinate) => void;
  onVerifyIncidentLocation: (incidentId: string) => void;
  onAnalyzeImage: (params: AnalysisRequestPayload) => Promise<void>;
  onLoadSample: (sampleId: string) => void;
  onOpenMap: () => void;
}

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 8 * 1024 * 1024;

function buildSimulatedBenchmarkBoxes(): DetectedObject[] {
  return [
    {
      id: 'sim-bench-1',
      label: 'Primary Hazard Region (Simulated)',
      category: 'hazard',
      confidence: 0.88,
      box2d: [340, 140, 820, 680],
      source: 'simulated-cv',
      notes: 'Simulated CV benchmark box for overlay verification.',
    },
    {
      id: 'sim-bench-2',
      label: 'Exposed Structure Zone (Simulated)',
      category: 'infrastructure',
      confidence: 0.82,
      box2d: [220, 620, 740, 940],
      source: 'simulated-cv',
      notes: 'Simulated CV benchmark box — not model-derived.',
    },
  ];
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result.startsWith('data:image/')) {
        reject(new Error('Could not decode image file.'));
        return;
      }
      resolve(result);
    };
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.readAsDataURL(file);
  });
}

export function ImageAnalysisPage({
  incident,
  isAnalyzing,
  analysisError,
  canRetry,
  analysisMode,
  demoTemplateId,
  providerStatus,
  onChangeAnalysisMode,
  onChangeDemoTemplate,
  onSwitchToDemoAndGenerate,
  onRetryAnalysis,
  onRegisterUploadedIncident,
  onUpdateIncidentLocation,
  onVerifyIncidentLocation,
  onAnalyzeImage,
  onLoadSample,
  onOpenMap,
}: ImageAnalysisPageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [titleInput, setTitleInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [fileError, setFileError] = useState<string | null>(null);
  const [isScanningExif, setIsScanningExif] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [overlayMode, setOverlayMode] = useState<'active' | 'simulated-benchmark'>('active');

  const handleFile = async (file: File | undefined) => {
    setFileError(null);
    if (!file) return;

    if (!ACCEPTED_TYPES.has(file.type)) {
      setFileError(
        `Unsupported file type "${file.type || 'unknown'}". Please upload a JPEG, PNG, or WebP image.`
      );
      return;
    }

    if (file.size > MAX_BYTES) {
      setFileError(
        `File exceeds the 8 MB safety limit (${(file.size / (1024 * 1024)).toFixed(1)} MB).`
      );
      return;
    }

    setIsScanningExif(true);
    try {
      // Inspect raw File EXIF GPS metadata before any DataURL/image manipulation
      const [dataUrl, exif] = await Promise.all([
        readFileAsDataUrl(file),
        extractImageExifGps(file),
      ]);

      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      const defaultTitle = `Uploaded Incident — ${cleanName}`;
      const chosenTitle = titleInput.trim() || defaultTitle;
      setTitleInput(chosenTitle);

      const extractedLocation: MapCoordinate =
        exif.status === 'gps-detected' && exif.lat !== null && exif.lng !== null
          ? {
              lat: exif.lat,
              lng: exif.lng,
              label:
                [exif.city, exif.state].filter(Boolean).join(', ') ||
                exif.displayName ||
                `India (${exif.lat.toFixed(4)}° N, ${exif.lng.toFixed(4)}° E)`,
              city: exif.city,
              state: exif.state,
              isSimulated: false,
              assignmentMethod: 'gps-exif',
              detectionMethod: 'gps-exif',
              locationVerified: false,
              gpsSourceNote: exif.gpsSourceNote,
            }
          : {
              lat: null,
              lng: null,
              label: 'Awaiting India location assignment',
              isSimulated: false,
              assignmentMethod: 'none',
              detectionMethod: 'awaiting',
              locationVerified: false,
              gpsSourceNote: exif.gpsSourceNote,
              outOfBoundsWarning: exif.warning,
            };

      onRegisterUploadedIncident({
        imageDataUrl: dataUrl,
        imageName: file.name,
        incidentTitle: chosenTitle,
        contextNotes: notesInput.trim(),
        location: extractedLocation,
      });
    } catch (err) {
      setFileError(
        err instanceof Error ? err.message : 'Failed to inspect uploaded image file.'
      );
    } finally {
      setIsScanningExif(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    void handleFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    void handleFile(e.dataTransfer.files?.[0]);
  };

  const handleRunAnalysis = async () => {
    setFileError(null);
    const effectiveTitle =
      titleInput.trim() ||
      incident.title.replace(' (Simulated)', ' (Live AI Run)');
    const effectiveNotes = notesInput.trim() || incident.contextNotes;

    if (incident.imageUrl.startsWith('data:image/')) {
      const mimeMatch = incident.imageUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);/);
      const mimeType =
        mimeMatch && ACCEPTED_TYPES.has(mimeMatch[1])
          ? mimeMatch[1]
          : 'image/jpeg';
      await onAnalyzeImage({
        targetIncidentId:
          incident.incidentType === 'uploaded' ? incident.id : undefined,
        imageDataUrl: incident.imageUrl,
        mimeType,
        imageName: incident.imageName,
        isSampleImage: incident.isSampleImage,
        incidentTitle: effectiveTitle,
        contextNotes: effectiveNotes,
        location: incident.location,
      });
      return;
    }

    // Fetch bundled sample image as base64
    try {
      const resp = await fetch(incident.imageUrl);
      const blob = await resp.blob();
      const mimeType = ACCEPTED_TYPES.has(blob.type) ? blob.type : 'image/jpeg';
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        await onAnalyzeImage({
          targetIncidentId:
            incident.incidentType === 'uploaded' ? incident.id : undefined,
          imageDataUrl: dataUrl,
          mimeType,
          imageName: incident.imageName,
          isSampleImage: incident.isSampleImage,
          incidentTitle: effectiveTitle,
          contextNotes: effectiveNotes,
          location: incident.location,
        });
      };
      reader.readAsDataURL(blob);
    } catch {
      setFileError(
        'Unable to load the current image for analysis. Please upload a file directly.'
      );
    }
  };

  const isUploadedPendingAi =
    incident.incidentType === 'uploaded' && !incident.aiAnalysisCompleted;

  const isUploadedDemoMode =
    incident.incidentType === 'uploaded' &&
    (analysisMode === 'demo' || incident.assessmentOrigin === 'demo-mode');

  const activeObjects =
    overlayMode === 'simulated-benchmark'
      ? buildSimulatedBenchmarkBoxes()
      : incident.vision.detectedObjects;

  const isSimulatedOverlay =
    overlayMode === 'simulated-benchmark' || incident.isSampleAssessment;

  const objectDetectionNotRun =
    overlayMode === 'active' &&
    (isUploadedPendingAi ||
      (isUploadedDemoMode && activeObjects.length === 0));

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Image Analysis &amp; Location Identification
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Upload disaster imagery for automatic EXIF GPS extraction, India-restricted location verification, and Gemini multimodal hazard assessment.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenMap}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 border border-slate-700 text-slate-200 hover:border-amber-500/60 hover:text-amber-200 cursor-pointer whitespace-nowrap"
          >
            <MapPin className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <span>View on India Map</span>
          </button>

          <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setOverlayMode('active')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                overlayMode === 'active'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Incident Detections
            </button>
            <button
              type="button"
              onClick={() => setOverlayMode('simulated-benchmark')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                overlayMode === 'simulated-benchmark'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Simulated CV Overlay
            </button>
          </div>
        </div>
      </div>

      <ProviderStatusPanel status={providerStatus} compact />

      {/* Upload & Viewer Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-[#0F172A] border border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-white">1. Upload Disaster Image</h2>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${
              dragActive
                ? 'border-amber-400 bg-amber-500/10'
                : 'border-slate-700 bg-[#091020] hover:border-amber-500/50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <Upload className="w-7 h-7 text-amber-400 mx-auto mb-2.5" aria-hidden="true" />
            <div className="text-sm font-medium text-white">
              {incident.incidentType === 'uploaded'
                ? `Active Upload: ${incident.imageName}`
                : 'Drop disaster image here or browse'}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              JPEG, PNG, or WebP · Max 8 MB · Automatic EXIF GPS scan
            </p>
          </div>

          {fileError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-950/60 border border-red-700/60 text-xs text-red-200 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{fileError}</span>
            </div>
          )}

          {analysisError && (
            <div
              role="alert"
              className={`p-3.5 rounded-lg border text-xs space-y-2.5 ${
                analysisError.isTemporaryOverload
                  ? 'bg-amber-950/50 border-amber-600/60 text-amber-100'
                  : 'bg-red-950/60 border-red-700/60 text-red-200'
              }`}
            >
              <div className="flex items-start gap-2">
                {analysisError.isTemporaryOverload ? (
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span className="leading-relaxed">{analysisError.message}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSwitchToDemoAndGenerate()}
                  className="px-3 py-1.5 rounded-md font-semibold bg-slate-900 border border-amber-400/70 text-amber-200 hover:bg-amber-500/20 transition-colors cursor-pointer"
                >
                  Switch to Demo Mode
                </button>
                {canRetry && (
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => void onRetryAnalysis()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isAnalyzing ? 'Retrying...' : 'Retry Analysis'}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label htmlFor="incident-title" className="block text-xs font-medium text-slate-300 mb-1">
                Incident Label
              </label>
              <input
                id="incident-title"
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder={incident.title}
                className="w-full px-3 py-2 rounded-lg bg-[#091020] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label htmlFor="context-notes" className="block text-xs font-medium text-slate-300 mb-1">
                Operator Context Notes (Optional)
              </label>
              <textarea
                id="context-notes"
                rows={3}
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="e.g., Post-storm drone capture near east canal bridge; unknown occupancy..."
                className="w-full px-3 py-2 rounded-lg bg-[#091020] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            {/* Assessment Execution Mode */}
            <div className="p-3 rounded-lg bg-[#091020] border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-300">Assessment Mode</span>
                <div className="inline-flex items-center p-0.5 rounded-md bg-slate-900 border border-slate-700">
                  <button
                    type="button"
                    onClick={() => onChangeAnalysisMode('live')}
                    className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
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
                    className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                      analysisMode === 'demo'
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Demo Mode
                  </button>
                </div>
              </div>

              {analysisMode === 'demo' && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="upload-demo-template"
                    className="block text-[11px] text-amber-300 font-medium"
                  >
                    DEMO MODE (SIMULATED — NOT LIVE AI ANALYSIS) · Sample Assessment Template
                  </label>
                  <select
                    id="upload-demo-template"
                    value={demoTemplateId}
                    onChange={(e) => onChangeDemoTemplate(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-md bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                  >
                    {DEMO_ASSESSMENT_TEMPLATES.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.label} ({tpl.priorityLevel})
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Zero Gemini API requests. Uploaded image and India coordinates stay separate; no objects or fake damage findings are invented for your photo.
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={isAnalyzing || isScanningExif}
              onClick={() =>
                analysisMode === 'demo'
                  ? onSwitchToDemoAndGenerate(demoTemplateId)
                  : void handleRunAnalysis()
              }
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Running 5-Agent Gemini Pipeline...</span>
                </>
              ) : analysisMode === 'demo' ? (
                <>
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Generate Demo Assessment (Simulated)</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {isUploadedPendingAi
                      ? 'Analyze Uploaded Image with Gemini'
                      : 'Run Live Gemini Analysis on Active Image'}
                  </span>
                </>
              )}
            </button>
          </div>

          <div className="pt-3 border-t border-slate-800">
            <div className="text-xs font-medium text-slate-400 mb-2">
              Or switch to a simulated India demo image:
            </div>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_SCENARIOS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setTitleInput('');
                    setNotesInput('');
                    onLoadSample(s.id);
                  }}
                  className="px-2.5 py-1.5 rounded-md text-xs bg-slate-900 border border-slate-700 text-slate-300 hover:border-amber-500/60 hover:text-amber-200 cursor-pointer"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bounding Box Viewer */}
        <div className="lg:col-span-7 space-y-4">
          <BoundingBoxViewer
            imageUrl={incident.imageUrl}
            imageName={incident.imageName}
            objects={activeObjects}
            selectedObjectId={selectedObjectId}
            onSelectObject={setSelectedObjectId}
            isSimulatedOverlay={isSimulatedOverlay}
            isSampleImage={incident.isSampleImage}
            objectDetectionNotRun={objectDetectionNotRun}
            providerLabel={incident.providerLabel}
          />

          <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <div className="text-slate-400 mb-1">Scene Visibility &amp; Lighting</div>
              <div className="text-slate-200 leading-relaxed">
                {incident.vision.lightingAndVisibility}
              </div>
            </div>
            <div>
              <div className="text-slate-400 mb-1">Environmental / Weather Cues</div>
              <div className="text-slate-200 leading-relaxed">
                {incident.vision.weatherCues}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Incident Location Identification & Verification Panel (Works independently of Gemini) */}
      <LocationPanel
        incident={incident}
        isScanningExif={isScanningExif}
        allowPinPicker={true}
        onConfirmLocation={(loc) => onUpdateIncidentLocation(incident.id, loc)}
        onVerifyLocation={() => onVerifyIncidentLocation(incident.id)}
      />

      {/* Detected Object Inventory Table */}
      <div className="bg-[#0F172A] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-white">
              Detected Objects &amp; Hazard Bounding Boxes
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {objectDetectionNotRun
                ? 'Object detection was not run (Demonstration Mode or pending live AI analysis). No detections are fabricated for uploaded images.'
                : isSimulatedOverlay
                ? 'Displaying clearly labeled simulated CV bounding boxes for demonstration.'
                : incident.assessmentOrigin === 'secondary-ai'
                ? activeObjects.some((o) => Array.isArray(o.box2d) && o.box2d.length === 4)
                  ? `Model-estimated detections from ${incident.providerLabel ?? 'Backup AI'} — approximate visual localization only.`
                  : `Visible objects identified by ${incident.providerLabel ?? 'Backup AI'} — bounding boxes were omitted where unsupported.`
                : 'Model-estimated bounding boxes from Gemini Vision Agent — approximate visual localization only.'}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-300">
            {activeObjects.length} objects
          </span>
        </div>

        {activeObjects.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            {isUploadedDemoMode
              ? 'Demo Mode active: Live object detection was NOT executed on this uploaded image, so 0 objects are listed (no fake bounding boxes are generated).'
              : isUploadedPendingAi
              ? 'Uploaded image staged and location inspection active. Click "Analyze Uploaded Image with Gemini" or switch to Demo Mode above.'
              : 'No objects detected in this frame.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#091020] text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Object / Feature</th>
                  <th className="py-2.5 px-4 font-medium">Category</th>
                  <th className="py-2.5 px-4 font-medium text-right">Confidence</th>
                  <th className="py-2.5 px-4 font-medium">Box [ymin, xmin, ymax, xmax]</th>
                  <th className="py-2.5 px-4 font-medium">Source</th>
                  <th className="py-2.5 px-4 font-medium">Visual Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {activeObjects.map((obj) => {
                  const isSelected = selectedObjectId === obj.id;
                  return (
                    <tr
                      key={obj.id}
                      onClick={() => setSelectedObjectId(isSelected ? null : obj.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-amber-500/10' : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-3 px-4 font-medium text-white">{obj.label}</td>
                      <td className="py-3 px-4 capitalize text-slate-300">{obj.category}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-amber-300">
                        {obj.confidence !== null
                          ? `${(obj.confidence * 100).toFixed(0)}%`
                          : 'Not provided'}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-400">
                        {obj.box2d ? `[${obj.box2d.join(', ')}]` : 'Not supported / omitted'}
                      </td>
                      <td className="py-3 px-4 text-slate-300">
                        {obj.source === 'simulated-cv'
                          ? 'Simulated CV'
                          : obj.source === 'secondary-vision'
                          ? incident.providerLabel ?? 'Secondary AI'
                          : 'Gemini Vision'}
                      </td>
                      <td className="py-3 px-4 text-slate-300 max-w-xs">{obj.notes}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
