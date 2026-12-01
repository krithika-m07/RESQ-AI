import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { classifyUpstreamError, ProviderRequestError } from "./errors";
import type {
  NormalizedAssessmentResult,
  ProviderConfigStatus,
  VisionAnalysisInput,
  VisionProviderAdapter,
} from "./types";

const GEMINI_FLASH_MODEL = "gemini-4-hydrogen";

function clampBox(box: number[]): [number, number, number, number] {
  const nums = [0, 1, 2, 3].map((i) => {
    const v = Number(box?.[i] ?? 0);
    if (!Number.isFinite(v)) return 0;
    return Math.max(0, Math.min(1000, Math.round(v)));
  });
  const ymin = Math.min(nums[0], nums[2]);
  const ymax = Math.max(nums[0], nums[2]);
  const xmin = Math.min(nums[1], nums[3]);
  const xmax = Math.max(nums[1], nums[3]);
  return [ymin, xmin, Math.max(ymin + 15, ymax), Math.max(xmin + 15, xmax)];
}

function parseJsonSafe<T>(raw: string | undefined, fallbackLabel: string): T {
  if (!raw) {
    throw new Error(`Empty model response for ${fallbackLabel}`);
  }
  return JSON.parse(raw.trim()) as T;
}

export const geminiProvider: VisionProviderAdapter = {
  id: "gemini",

  getConfigStatus(): ProviderConfigStatus {
    const key = process.env.GEMINI_API_KEY?.trim();
    return {
      id: "gemini",
      name: "Gemini (Primary)",
      model: GEMINI_FLASH_MODEL,
      configured: Boolean(key),
    };
  },

  async analyze(input: VisionAnalysisInput): Promise<NormalizedAssessmentResult> {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      throw new ProviderRequestError({
        providerId: "gemini",
        message: "Primary Gemini API key is not configured on the server.",
        isFailoverEligible: true,
        isTemporaryOverload: false,
        statusCode: 503,
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    const imagePart = {
      inlineData: {
        mimeType: input.mimeType,
        data: input.cleanedBase64,
      },
    };

    const requestStart = Date.now();

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_FLASH_MODEL,
        contents: {
          parts: [
            imagePart,
            {
              text: `Analyze this disaster-related scene titled "${input.incidentTitle}". Operator context: "${input.contextNotes}".

Execute all five logical RESQ AI agents in one structured assessment:
1. Vision Agent: Summarize lighting/visibility, weather cues, and detect up to 8 salient disaster-relevant objects with normalized [ymin, xmin, ymax, xmax] bounding boxes (0..1000).
2. Damage Assessment Agent: Identify visible disaster indicators and potential infrastructure impact. Strictly separate directObservations (what is undeniably visible in pixels) from analyticalAssumptions (inferences/unknowns). Include structuralSafetyCaveat.
3. Priority Assessment Agent: Assign Low, Medium, High, or Critical priority with explicit reasoningFactors, uncertaintyFactors, and a mandatory humanVerificationNotice.
4. Resource Planning Agent: Recommend practical preliminary response units (suggestedQty 1-20), safetyPrecautions, and logisticsConstraints.
5. Coordinator Agent: Synthesize all findings into an executiveBrief, immediateActions (with verificationRequired: true), interAgencyChecklist, criticalDataGaps, and commandReadinessNote.`,
            },
          ],
        },
        config: {
          systemInstruction:
            "You are the multi-agent disaster intelligence engine for RESQ AI. Produce structured JSON for Vision, Damage Assessment, Priority Assessment, Resource Planning, and Coordinator agents. Never fabricate objects not visible in the image, never claim confirmed structural integrity or real GPS accuracy, and always emphasize human verification.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              vision: {
                type: Type.OBJECT,
                properties: {
                  sceneSummary: { type: Type.STRING },
                  lightingAndVisibility: { type: Type.STRING },
                  weatherCues: { type: Type.STRING },
                  detectedObjects: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        label: { type: Type.STRING },
                        category: {
                          type: Type.STRING,
                          enum: [
                            "hazard",
                            "infrastructure",
                            "vehicle",
                            "person",
                            "debris",
                            "utility",
                          ],
                        },
                        confidence: { type: Type.NUMBER },
                        box2d: {
                          type: Type.ARRAY,
                          items: { type: Type.INTEGER },
                        },
                        notes: { type: Type.STRING },
                      },
                      required: ["label", "category", "confidence", "box2d", "notes"],
                    },
                  },
                },
                required: [
                  "sceneSummary",
                  "lightingAndVisibility",
                  "weatherCues",
                  "detectedObjects",
                ],
              },
              damage: {
                type: Type.OBJECT,
                properties: {
                  summary: { type: Type.STRING },
                  visibleIndicators: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        indicator: { type: Type.STRING },
                        severityCue: {
                          type: Type.STRING,
                          enum: ["Minor", "Moderate", "Severe"],
                        },
                        locationInFrame: { type: Type.STRING },
                      },
                      required: ["indicator", "severityCue", "locationInFrame"],
                    },
                  },
                  potentialInfrastructureImpact: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        assetType: { type: Type.STRING },
                        potentialImpact: { type: Type.STRING },
                        evidenceBasis: { type: Type.STRING },
                      },
                      required: ["assetType", "potentialImpact", "evidenceBasis"],
                    },
                  },
                  directObservations: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  analyticalAssumptions: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  structuralSafetyCaveat: { type: Type.STRING },
                },
                required: [
                  "summary",
                  "visibleIndicators",
                  "potentialInfrastructureImpact",
                  "directObservations",
                  "analyticalAssumptions",
                  "structuralSafetyCaveat",
                ],
              },
              priority: {
                type: Type.OBJECT,
                properties: {
                  level: {
                    type: Type.STRING,
                    enum: ["Low", "Medium", "High", "Critical"],
                  },
                  urgencySummary: { type: Type.STRING },
                  reasoningFactors: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        factor: { type: Type.STRING },
                        weight: {
                          type: Type.STRING,
                          enum: ["Primary", "Secondary", "Contextual"],
                        },
                        evidence: { type: Type.STRING },
                      },
                      required: ["factor", "weight", "evidence"],
                    },
                  },
                  uncertaintyFactors: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  humanVerificationNotice: { type: Type.STRING },
                },
                required: [
                  "level",
                  "urgencySummary",
                  "reasoningFactors",
                  "uncertaintyFactors",
                  "humanVerificationNotice",
                ],
              },
              resource: {
                type: Type.OBJECT,
                properties: {
                  deploymentSummary: { type: Type.STRING },
                  recommendedResources: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        unitType: { type: Type.STRING },
                        role: { type: Type.STRING },
                        suggestedQty: { type: Type.INTEGER },
                        priorityWindow: { type: Type.STRING },
                        rationale: { type: Type.STRING },
                      },
                      required: [
                        "unitType",
                        "role",
                        "suggestedQty",
                        "priorityWindow",
                        "rationale",
                      ],
                    },
                  },
                  safetyPrecautions: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  logisticsConstraints: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: [
                  "deploymentSummary",
                  "recommendedResources",
                  "safetyPrecautions",
                  "logisticsConstraints",
                ],
              },
              coordinator: {
                type: Type.OBJECT,
                properties: {
                  executiveBrief: { type: Type.STRING },
                  immediateActions: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        step: { type: Type.STRING },
                        ownerRole: { type: Type.STRING },
                        verificationRequired: { type: Type.BOOLEAN },
                      },
                      required: ["step", "ownerRole", "verificationRequired"],
                    },
                  },
                  interAgencyChecklist: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        agency: { type: Type.STRING },
                        coordinationNeed: { type: Type.STRING },
                      },
                      required: ["agency", "coordinationNeed"],
                    },
                  },
                  criticalDataGaps: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  commandReadinessNote: { type: Type.STRING },
                },
                required: [
                  "executiveBrief",
                  "immediateActions",
                  "interAgencyChecklist",
                  "criticalDataGaps",
                  "commandReadinessNote",
                ],
              },
            },
            required: ["vision", "damage", "priority", "resource", "coordinator"],
          },
        },
      });

      const durationMs = Date.now() - requestStart;

      const parsed = parseJsonSafe<{
        vision: {
          sceneSummary: string;
          lightingAndVisibility: string;
          weatherCues: string;
          detectedObjects: Array<{
            label: string;
            category:
              | "hazard"
              | "infrastructure"
              | "vehicle"
              | "person"
              | "debris"
              | "utility";
            confidence: number;
            box2d: number[];
            notes: string;
          }>;
        };
        damage: NormalizedAssessmentResult["damage"];
        priority: NormalizedAssessmentResult["priority"];
        resource: {
          deploymentSummary: string;
          recommendedResources: Array<{
            unitType: string;
            role: string;
            suggestedQty: number;
            priorityWindow: string;
            rationale: string;
          }>;
          safetyPrecautions: string[];
          logisticsConstraints: string[];
        };
        coordinator: NormalizedAssessmentResult["coordinator"];
      }>(response.text, "Gemini Consolidated Assessment");

      return {
        providerId: "gemini",
        providerLabel: "Gemini (Primary)",
        modelName: GEMINI_FLASH_MODEL,
        supportsBoundingBoxes: true,
        supportsConfidence: true,
        durationMs,
        vision: {
          sceneSummary: parsed.vision.sceneSummary,
          lightingAndVisibility: parsed.vision.lightingAndVisibility,
          weatherCues: parsed.vision.weatherCues,
          detectedObjects: (parsed.vision.detectedObjects ?? [])
            .slice(0, 12)
            .map((obj, idx) => ({
              id: `obj-${idx + 1}`,
              label: obj.label,
              category: obj.category,
              confidence: Math.max(
                0.05,
                Math.min(0.99, Number(obj.confidence) || 0.5)
              ),
              box2d: clampBox(obj.box2d),
              source: "ai-vision" as const,
              notes: obj.notes,
            })),
        },
        damage: parsed.damage,
        priority: parsed.priority,
        resource: {
          deploymentSummary: parsed.resource.deploymentSummary,
          recommendedResources: (parsed.resource.recommendedResources ?? []).map(
            (r, i) => {
              const qty = Math.max(
                1,
                Math.min(50, Math.round(Number(r.suggestedQty) || 1))
              );
              return {
                id: `res-${i + 1}`,
                unitType: r.unitType,
                role: r.role,
                suggestedQty: qty,
                operatorQty: qty,
                approved: false,
                priorityWindow: r.priorityWindow,
                rationale: r.rationale,
              };
            }
          ),
          safetyPrecautions: parsed.resource.safetyPrecautions ?? [],
          logisticsConstraints: parsed.resource.logisticsConstraints ?? [],
        },
        coordinator: parsed.coordinator,
      };
    } catch (err) {
      throw classifyUpstreamError("gemini", "Gemini (Primary)", err);
    }
  },
};
