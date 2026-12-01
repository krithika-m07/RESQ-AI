import { useState } from 'react';
import { Eye, EyeOff, ImageOff } from 'lucide-react';
import type { DetectedObject, ObjectCategory } from '../types/resq';

interface BoundingBoxViewerProps {
  imageUrl: string;
  imageName: string;
  objects: DetectedObject[];
  selectedObjectId: string | null;
  onSelectObject: (id: string | null) => void;
  isSimulatedOverlay: boolean;
  isSampleImage: boolean;
  objectDetectionNotRun?: boolean;
  providerLabel?: string;
}

const CATEGORY_COLORS: Record<ObjectCategory, { stroke: string; fill: string; text: string }> = {
  hazard: { stroke: '#F97316', fill: 'rgba(249, 115, 22, 0.14)', text: '#FDBA74' },
  infrastructure: { stroke: '#FBBF24', fill: 'rgba(251, 191, 36, 0.12)', text: '#FDE68A' },
  utility: { stroke: '#EF4444', fill: 'rgba(239, 68, 68, 0.14)', text: '#FCA5A5' },
  debris: { stroke: '#EAB308', fill: 'rgba(234, 179, 8, 0.12)', text: '#FEF08A' },
  vehicle: { stroke: '#38BDF8', fill: 'rgba(56, 189, 248, 0.12)', text: '#BAE6FD' },
  person: { stroke: '#34D399', fill: 'rgba(52, 211, 153, 0.14)', text: '#A7F3D0' },
};

export function BoundingBoxViewer({
  imageUrl,
  imageName,
  objects,
  selectedObjectId,
  onSelectObject,
  isSimulatedOverlay,
  isSampleImage,
  objectDetectionNotRun = false,
  providerLabel,
}: BoundingBoxViewerProps) {
  const [showBoxes, setShowBoxes] = useState(true);
  const [imgError, setImgError] = useState(false);

  const boxedObjects = objects.filter(
    (o): o is DetectedObject & { box2d: [number, number, number, number] } =>
      Array.isArray(o.box2d) && o.box2d.length === 4
  );

  const hasSecondaryObjectsWithoutBoxes =
    objects.length > 0 &&
    boxedObjects.length === 0 &&
    objects.some((o) => o.source === 'secondary-vision');

  return (
    <div className="bg-[#0F172A] border border-slate-800 rounded-xl overflow-hidden">
      {/* Header strip */}
      <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-white truncate">
            {imageName}
          </div>
          <div className="text-xs text-slate-400 flex flex-wrap items-center gap-1.5">
            <span>{isSampleImage ? 'Sample Disaster Image' : 'Uploaded Incident Image'}</span>
            <span aria-hidden="true">·</span>
            <span className={isSimulatedOverlay || objectDetectionNotRun ? 'text-amber-300' : 'text-sky-300'}>
              {objectDetectionNotRun
                ? 'Object Detection Not Executed (Demo Mode / Pending Live AI)'
                : isSimulatedOverlay
                ? 'Simulated CV Bounding Boxes (Demo Benchmark)'
                : hasSecondaryObjectsWithoutBoxes
                ? `Backup AI Objects Identified (${providerLabel ?? 'Secondary AI'} · Bounding Boxes Not Supported)`
                : providerLabel
                ? `AI Vision Bounding Boxes (${providerLabel})`
                : 'AI Vision Estimated Bounding Boxes (Gemini)'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowBoxes((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-slate-900 border border-slate-700 text-slate-200 hover:border-amber-500/60 hover:text-amber-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {showBoxes ? (
            <>
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Hide Boxes</span>
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Show Boxes ({boxedObjects.length})</span>
            </>
          )}
        </button>
      </div>

      {/* Image + SVG bounding-box stage */}
      <div className="relative bg-[#070D19] flex items-center justify-center min-h-[280px] sm:min-h-[380px]">
        {imgError || !imageUrl ? (
          <div className="flex flex-col items-center justify-center p-8 text-center text-slate-400">
            <ImageOff className="w-8 h-8 mb-2 text-slate-500" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-300">Image preview unavailable</p>
            <p className="text-xs text-slate-400 mt-1">
              Upload a JPEG, PNG, or WebP image or select a sample scenario.
            </p>
          </div>
        ) : (
          <div className="relative inline-block w-full max-w-full">
            <img
              src={imageUrl}
              alt={`Disaster scene preview: ${imageName}`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-auto max-h-[540px] object-contain block mx-auto"
            />
            {showBoxes && boxedObjects.length > 0 && (
              <svg
                viewBox="0 0 1000 1000"
                preserveAspectRatio="none"
                aria-label="Detected object bounding boxes"
                className="absolute inset-0 w-full h-full pointer-events-auto"
              >
                {boxedObjects.map((obj) => {
                  const [ymin, xmin, ymax, xmax] = obj.box2d;
                  const width = Math.max(10, xmax - xmin);
                  const height = Math.max(10, ymax - ymin);
                  const colors = CATEGORY_COLORS[obj.category] ?? CATEGORY_COLORS.hazard;
                  const isSelected = selectedObjectId === obj.id;
                  const confLabel =
                    obj.confidence !== null ? ` (${Math.round(obj.confidence * 100)}%)` : '';
                  const labelText = `${obj.label}${confLabel}`;
                  const labelY = ymin > 42 ? ymin - 30 : Math.min(968, ymin + 4);

                  return (
                    <g
                      key={obj.id}
                      onClick={() => onSelectObject(isSelected ? null : obj.id)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={xmin}
                        y={ymin}
                        width={width}
                        height={height}
                        fill={isSelected ? colors.fill : 'transparent'}
                        stroke={colors.stroke}
                        strokeWidth={isSelected ? 5 : 3}
                        strokeDasharray={obj.source === 'simulated-cv' ? '10 6' : undefined}
                      />
                      <rect
                        x={xmin}
                        y={labelY}
                        width={Math.min(1000 - xmin, Math.max(150, labelText.length * 10.5))}
                        height={26}
                        fill="#091020"
                        fillOpacity={0.92}
                        stroke={colors.stroke}
                        strokeWidth={1.5}
                      />
                      <text
                        x={xmin + 8}
                        y={labelY + 18}
                        fill={colors.text}
                        fontSize="16"
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="600"
                      >
                        {labelText}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
