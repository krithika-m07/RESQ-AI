import type {
  IllustrativeFacility,
  IncidentRecord,
  MapCoordinate,
} from '../types/resq';

export interface SampleScenario {
  id: string;
  label: string;
  shortDesc: string;
  record: IncidentRecord;
}

export const INDIA_CENTER = {
  lat: 20.5937,
  lng: 78.9629,
  zoom: 5,
} as const;

export const INDIA_BOUNDS = {
  minLat: 6.2,
  maxLat: 37.6,
  minLng: 67.5,
  maxLng: 97.6,
} as const;

export function isWithinIndiaBounds(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= INDIA_BOUNDS.minLat &&
    lat <= INDIA_BOUNDS.maxLat &&
    lng >= INDIA_BOUNDS.minLng &&
    lng <= INDIA_BOUNDS.maxLng
  );
}

export function hasValidIndiaCoordinates(loc: MapCoordinate): boolean {
  return (
    loc.lat !== null &&
    loc.lng !== null &&
    isWithinIndiaBounds(loc.lat, loc.lng)
  );
}

export const DEFAULT_ILLUSTRATIVE_FACILITIES: IllustrativeFacility[] = [
  // Chennai, Tamil Nadu (Illustrative)
  {
    id: 'fac-chn-hosp',
    name: 'Chennai General Trauma Hub (Illustrative)',
    type: 'hospital',
    lat: 13.0815,
    lng: 80.2768,
    city: 'Chennai',
    state: 'Tamil Nadu',
    capacityNote: 'Illustrative Emergency & Trauma Support (Simulated)',
    isIllustrative: true,
  },
  {
    id: 'fac-chn-shel',
    name: 'Adyar Multipurpose Cyclone Shelter (Illustrative)',
    type: 'shelter',
    lat: 13.0068,
    lng: 80.2574,
    city: 'Chennai',
    state: 'Tamil Nadu',
    capacityNote: 'Illustrative Flood Relief Camp ~300 capacity (Simulated)',
    isIllustrative: true,
  },
  {
    id: 'fac-chn-stag',
    name: 'Guindy SDRF Staging Depot (Illustrative)',
    type: 'staging',
    lat: 13.0102,
    lng: 80.2126,
    city: 'Chennai',
    state: 'Tamil Nadu',
    capacityNote: 'Illustrative Pump & Boat Staging Hub (Simulated)',
    isIllustrative: true,
  },

  // Mumbai, Maharashtra (Illustrative)
  {
    id: 'fac-mum-hosp',
    name: 'Parel Civic Medical Centre (Illustrative)',
    type: 'hospital',
    lat: 19.0025,
    lng: 72.8414,
    city: 'Mumbai',
    state: 'Maharashtra',
    capacityNote: 'Illustrative Trauma & Triage Facility (Simulated)',
    isIllustrative: true,
  },
  {
    id: 'fac-mum-shel',
    name: 'Bandra Municipal Relief Hall (Illustrative)',
    type: 'shelter',
    lat: 19.0596,
    lng: 72.8295,
    city: 'Mumbai',
    state: 'Maharashtra',
    capacityNote: 'Illustrative Temporary Shelter ~250 capacity (Simulated)',
    isIllustrative: true,
  },
  {
    id: 'fac-mum-stag',
    name: 'Kurla Heavy Utility Staging Yard (Illustrative)',
    type: 'staging',
    lat: 19.0728,
    lng: 72.8826,
    city: 'Mumbai',
    state: 'Maharashtra',
    capacityNote: 'Illustrative Crane & Utility Isolation Staging (Simulated)',
    isIllustrative: true,
  },

  // Delhi (Illustrative)
  {
    id: 'fac-del-hosp',
    name: 'Central Delhi Emergency Hospital (Illustrative)',
    type: 'hospital',
    lat: 28.6382,
    lng: 77.2249,
    city: 'Delhi',
    state: 'Delhi',
    capacityNote: 'Illustrative Trauma & Critical Care Hub (Simulated)',
    isIllustrative: true,
  },
  {
    id: 'fac-del-shel',
    name: 'Yamuna Floodplain Relief Camp (Illustrative)',
    type: 'shelter',
    lat: 28.6289,
    lng: 77.2485,
    city: 'Delhi',
    state: 'Delhi',
    capacityNote: 'Illustrative Evacuation & Aid Shelter (Simulated)',
    isIllustrative: true,
  },
  {
    id: 'fac-del-stag',
    name: 'ITO Civil Defence Staging Point (Illustrative)',
    type: 'staging',
    lat: 28.6272,
    lng: 77.2412,
    city: 'Delhi',
    state: 'Delhi',
    capacityNote: 'Illustrative Dewatering & Traffic Control Staging (Simulated)',
    isIllustrative: true,
  },

  // Guwahati, Assam (Illustrative)
  {
    id: 'fac-guw-hosp',
    name: 'Kamrup Regional Medical Centre (Illustrative)',
    type: 'hospital',
    lat: 26.1538,
    lng: 91.7712,
    city: 'Guwahati',
    state: 'Assam',
    capacityNote: 'Illustrative Burn & Respiratory Care Unit (Simulated)',
    isIllustrative: true,
  },
  {
    id: 'fac-guw-shel',
    name: 'Dispur Community Relief Shelter (Illustrative)',
    type: 'shelter',
    lat: 26.1404,
    lng: 91.7905,
    city: 'Guwahati',
    state: 'Assam',
    capacityNote: 'Illustrative Displaced Resident Shelter (Simulated)',
    isIllustrative: true,
  },
  {
    id: 'fac-guw-stag',
    name: 'Jalukbari Fire & SDRF Base (Illustrative)',
    type: 'staging',
    lat: 26.1562,
    lng: 91.6629,
    city: 'Guwahati',
    state: 'Assam',
    capacityNote: 'Illustrative Wildland Tender Staging (Simulated)',
    isIllustrative: true,
  },

  // Kochi, Kerala (Illustrative)
  {
    id: 'fac-koc-hosp',
    name: 'Ernakulam General Referral Hospital (Illustrative)',
    type: 'hospital',
    lat: 9.9735,
    lng: 76.2804,
    city: 'Kochi',
    state: 'Kerala',
    capacityNote: 'Illustrative Urgent Care & Triage Bay (Simulated)',
    isIllustrative: true,
  },
  {
    id: 'fac-koc-shel',
    name: 'Fort Kochi Coastal Relief School (Illustrative)',
    type: 'shelter',
    lat: 9.9658,
    lng: 76.2421,
    city: 'Kochi',
    state: 'Kerala',
    capacityNote: 'Illustrative Monsoon Evacuation Shelter (Simulated)',
    isIllustrative: true,
  },
  {
    id: 'fac-koc-stag',
    name: 'Vyttila Mobility & Debris Depot (Illustrative)',
    type: 'staging',
    lat: 9.9679,
    lng: 76.3183,
    city: 'Kochi',
    state: 'Kerala',
    capacityNote: 'Illustrative Public Works Clearance Hub (Simulated)',
    isIllustrative: true,
  },
];

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    id: 'sample-chennai',
    label: 'Chennai, Tamil Nadu — Flash Flooding',
    shortDesc: 'Simulated monsoon street inundation with stalled vehicles and tree debris',
    record: {
      id: 'IND-SIM-01',
      title: 'Chennai Commercial Corridor Flash Flooding (Simulated)',
      createdAt: '2026-11-30T19:40:00Z',
      imageUrl: '/src/assets/images/sample_flood_street_1796098969562.jpg',
      imageName: 'sample_flood_street.jpg',
      isSampleImage: true,
      isSampleAssessment: true,
      assessmentOrigin: 'sample-preload',
      incidentType: 'simulated',
      aiAnalysisCompleted: true,
      contextNotes:
        'Simulated incident in Chennai, Tamil Nadu for India-focused prototype evaluation. Not a real disaster report or verified GPS location.',
      location: {
        lat: 13.0827,
        lng: 80.2707,
        label: 'Chennai, Tamil Nadu (Simulated Incident)',
        city: 'Chennai',
        state: 'Tamil Nadu',
        isSimulated: true,
        assignmentMethod: 'sample',
        detectionMethod: 'simulated-sample',
        locationVerified: false,
        gpsSourceNote: 'SIMULATED demonstration location — not extracted from EXIF GPS.',
      },
      facilities: DEFAULT_ILLUSTRATIVE_FACILITIES,
      vision: {
        sceneSummary:
          'Standing murky floodwater covers the full roadway width along a multi-story commercial block, partially submerging parked vehicles and carrying vegetative debris.',
        lightingAndVisibility: 'Overcast monsoon daylight; clear visibility across mid-ground corridor.',
        weatherCues: 'Wet pavement, overcast cloud deck, standing storm runoff.',
        detectedObjects: [
          {
            id: 'sim-1',
            label: 'Standing Floodwater Channel',
            category: 'hazard',
            confidence: 0.94,
            box2d: [360, 120, 990, 860],
            source: 'simulated-cv',
            notes: 'Covers primary travel lanes and curb aprons.',
          },
          {
            id: 'sim-2',
            label: 'Partially Submerged Sedan',
            category: 'vehicle',
            confidence: 0.91,
            box2d: [625, 310, 778, 405],
            source: 'simulated-cv',
            notes: 'Waterline reaches lower door panels.',
          },
          {
            id: 'sim-3',
            label: 'Downed Tree Branch Debris',
            category: 'debris',
            confidence: 0.87,
            box2d: [530, 290, 610, 485],
            source: 'simulated-cv',
            notes: 'Obstructs mid-block lane passage.',
          },
          {
            id: 'sim-4',
            label: 'Ground-Floor Commercial Storefronts',
            category: 'infrastructure',
            confidence: 0.89,
            box2d: [380, 0, 890, 310],
            source: 'simulated-cv',
            notes: 'Water appears adjacent to storefront thresholds.',
          },
          {
            id: 'sim-5',
            label: 'Pedestrians in Floodwater',
            category: 'person',
            confidence: 0.79,
            box2d: [690, 825, 795, 895],
            source: 'simulated-cv',
            notes: 'Two individuals standing near flooded sidewalk.',
          },
        ],
      },
      damage: {
        summary:
          'Surface flooding has rendered the roadway impassable to standard passenger vehicles and brought murky water up to ground-floor commercial thresholds.',
        visibleIndicators: [
          {
            indicator: 'Roadway inundation across all lanes',
            severityCue: 'Severe',
            locationInFrame: 'Center corridor foreground to background',
          },
          {
            indicator: 'Uprooted tree limbs & street refuse in water',
            severityCue: 'Moderate',
            locationInFrame: 'Left curb and mid-block lane',
          },
          {
            indicator: 'Ground-floor threshold water contact',
            severityCue: 'Moderate',
            locationInFrame: 'Left and right commercial buildings',
          },
        ],
        potentialInfrastructureImpact: [
          {
            assetType: 'Urban Surface Roadway',
            potentialImpact: 'Route blockage for emergency vehicles without high clearance',
            evidenceBasis: 'Visible standing water submerging tires and lower doors',
          },
          {
            assetType: 'Ground-Floor Commercial Utilities',
            potentialImpact: 'Possible electrical distribution board water intrusion',
            evidenceBasis: 'Water reaches storefront curb and entryways',
          },
        ],
        directObservations: [
          'Continuous floodwater spans curb-to-curb along the visible street block.',
          'Multiple parked vehicles have water covering wheel hubs and lower rocker panels.',
          'Fallen green tree limbs and bagged debris rest along both sides of the street.',
          'Two pedestrians are visible near the right-hand storefront sidewalk.',
        ],
        analyticalAssumptions: [
          'Water depth beyond wheel-hub height is inferred and cannot be measured accurately from imagery alone.',
          'Whether stormwater drains are blocked or surcharged is assumed, not directly observable.',
          'Interior basement flooding or energized electrical hazards inside storefronts cannot be confirmed visually.',
        ],
        structuralSafetyCaveat:
          'Visual imagery cannot confirm structural foundation integrity, electrical safety in flooded buildings, or hidden roadway washouts beneath opaque water.',
      },
      priority: {
        level: 'High',
        urgencySummary:
          'Simulated High priority due to active roadway obstruction, stalled vehicles, pedestrians in floodwater, and ground-floor utility exposure.',
        reasoningFactors: [
          {
            factor: 'Impassable emergency access corridor',
            weight: 'Primary',
            evidence: 'Curb-to-curb standing water and downed limbs block standard vehicle transit.',
          },
          {
            factor: 'Civilian exposure in floodwater',
            weight: 'Primary',
            evidence: 'Pedestrians visible wading near submerged sidewalk hazards.',
          },
          {
            factor: 'Ground-level commercial exposure',
            weight: 'Secondary',
            evidence: 'Standing water abuts multiple storefront entries.',
          },
        ],
        uncertaintyFactors: [
          'Water trend (rising vs. receding) cannot be determined from a single frame.',
          'Presence of energized downed conductors or open drain covers beneath murky water is unknown.',
        ],
        humanVerificationNotice:
          'Simulated demonstration incident only (Chennai, Tamil Nadu). Dispatchers must confirm field conditions with local authorities before routing units.',
      },
      resource: {
        deploymentSummary:
          'Illustrative staging prioritizes high-water transit, power isolation checks, and storm-drain clearance.',
        recommendedResources: [
          {
            id: 'res-s-1',
            unitType: 'SDRF High-Water Rescue Team',
            role: 'Perform welfare checks along flooded storefronts and assist stranded pedestrians',
            suggestedQty: 2,
            operatorQty: 2,
            approved: false,
            priorityWindow: '0–30 min (Pending Verification)',
            rationale: 'Standard patrol vehicles cannot safely traverse hub-deep standing water.',
          },
          {
            id: 'res-s-2',
            unitType: 'Municipal Corporation Dewatering & Drain Crew',
            role: 'Clear downed tree limbs and stormwater inlet obstructions',
            suggestedQty: 1,
            operatorQty: 1,
            approved: false,
            priorityWindow: '30–90 min',
            rationale: 'Branches and refuse along curbs may impede storm-drain outflow.',
          },
          {
            id: 'res-s-3',
            unitType: 'TANGEDCO / State Utility Safety Liaison',
            role: 'Inspect flooded feeder pillars and ground-floor meters',
            suggestedQty: 1,
            operatorQty: 1,
            approved: false,
            priorityWindow: '0–45 min',
            rationale: 'Standing water near commercial thresholds creates electrocution risk.',
          },
        ],
        safetyPrecautions: [
          'Do not drive standard apparatus through opaque water of unknown depth.',
          'Assume submerged curb lines may conceal open stormwater inlets or energized cables.',
        ],
        logisticsConstraints: [
          'Primary block is obstructed; stage heavy trucks at nearest dry arterial junction.',
        ],
      },
      coordinator: {
        executiveBrief:
          'Simulated Chennai flood incident indicates High triage priority across a submerged commercial street with pedestrian exposure. Verify feeder-pillar electrical isolation and water depth on site before committing standard ground units.',
        immediateActions: [
          {
            step: 'Verify whether floodwaters are still rising via local municipal ward telemetry.',
            ownerRole: 'Incident Commander',
            verificationRequired: true,
          },
          {
            step: 'Establish dry-perimeter traffic diversion at upstream junctions.',
            ownerRole: 'Traffic Police Lead',
            verificationRequired: true,
          },
          {
            step: 'Coordinate power feeder safety check for flooded commercial stretch.',
            ownerRole: 'Utility Liaison',
            verificationRequired: true,
          },
        ],
        interAgencyChecklist: [
          {
            agency: 'Greater Chennai Corporation Stormwater Division',
            coordinationNeed: 'Deploy dewatering pumps and clear fallen branches.',
          },
          {
            agency: 'Tamil Nadu SDRF / Fire & Rescue',
            coordinationNeed: 'Maintain high-clearance rescue vehicle readiness.',
          },
        ],
        criticalDataGaps: [
          'Live hydrological depth and drainage outfall telemetry',
          'Building occupancy status for upper floors',
        ],
        commandReadinessNote:
          'SIMULATED INDIA DEMO RECORD (Chennai, Tamil Nadu): Not a real disaster report. Upload imagery to run live Gemini assessment.',
      },
      agentTimings: { visionMs: 0, damageMs: 0, priorityMs: 0, resourceMs: 0, coordinatorMs: 0 },
      humanVerified: false,
      operatorNotes: 'Simulated Chennai, Tamil Nadu scenario for demonstration.',
    },
  },
  {
    id: 'sample-mumbai',
    label: 'Mumbai, Maharashtra — Bridge & Utility Failure',
    shortDesc: 'Simulated buckled approach slab, debris cutoff, and leaning power pole',
    record: {
      id: 'IND-SIM-02',
      title: 'Mumbai Bridge Approach Failure & Utility Hazard (Simulated)',
      createdAt: '2026-11-30T19:45:00Z',
      imageUrl: '/src/assets/images/sample_bridge_debris_1796098969192.jpg',
      imageName: 'sample_bridge_debris.jpg',
      isSampleImage: true,
      isSampleAssessment: true,
      assessmentOrigin: 'sample-preload',
      incidentType: 'simulated',
      aiAnalysisCompleted: true,
      contextNotes:
        'Simulated roadway/bridge damage incident in Mumbai, Maharashtra. Coordinates and facilities are illustrative only, not real reports.',
      location: {
        lat: 19.076,
        lng: 72.8777,
        label: 'Mumbai, Maharashtra (Simulated Incident)',
        city: 'Mumbai',
        state: 'Maharashtra',
        isSimulated: true,
        assignmentMethod: 'sample',
        detectionMethod: 'simulated-sample',
        locationVerified: false,
        gpsSourceNote: 'SIMULATED demonstration location — not extracted from EXIF GPS.',
      },
      facilities: DEFAULT_ILLUSTRATIVE_FACILITIES,
      vision: {
        sceneSummary:
          'Severe asphalt cracking and slab displacement at a river bridge approach alongside fallen trees blocking the far roadway and a leaning utility pole with slack lines.',
        lightingAndVisibility: 'Flat overcast monsoon daylight; high surface detail visibility.',
        weatherCues: 'Damp asphalt, post-storm overcast sky.',
        detectedObjects: [
          {
            id: 'sim-b1',
            label: 'Buckled Asphalt & Bridge Slab',
            category: 'infrastructure',
            confidence: 0.96,
            box2d: [365, 340, 680, 810],
            source: 'simulated-cv',
            notes: 'Deep fissures and displaced concrete chunks at bridge joint.',
          },
          {
            id: 'sim-b2',
            label: 'Leaning Utility Pole & Cables',
            category: 'utility',
            confidence: 0.93,
            box2d: [110, 65, 910, 395],
            source: 'simulated-cv',
            notes: 'Pole tilts sharply over roadway with mounted transformer.',
          },
          {
            id: 'sim-b3',
            label: 'Fallen Tree Roadway Obstruction',
            category: 'debris',
            confidence: 0.9,
            box2d: [220, 260, 390, 560],
            source: 'simulated-cv',
            notes: 'Blocks both lanes beyond the bridge approach.',
          },
          {
            id: 'sim-b4',
            label: 'On-Scene Utility Excavator & Crew',
            category: 'vehicle',
            confidence: 0.85,
            box2d: [515, 0, 755, 195],
            source: 'simulated-cv',
            notes: 'Two high-visibility personnel near heavy equipment.',
          },
        ],
      },
      damage: {
        summary:
          'Severe pavement fracture at the bridge abutment combined with a leaning transformer pole and fallen timber renders the crossing unsafe and impassable.',
        visibleIndicators: [
          {
            indicator: 'Deep multi-directional pavement cracking & slab heave',
            severityCue: 'Severe',
            locationInFrame: 'Center bridge approach transition',
          },
          {
            indicator: 'Leaning overhead utility pole with transformer',
            severityCue: 'Severe',
            locationInFrame: 'Left foreground',
          },
          {
            indicator: 'Fallen tree trunks across far lanes',
            severityCue: 'Severe',
            locationInFrame: 'Upper-center roadway',
          },
        ],
        potentialInfrastructureImpact: [
          {
            assetType: 'Urban Nalla / Creek Bridge Crossing',
            potentialImpact: 'Possible abutment undermining; unsafe for heavy vehicle loads',
            evidenceBasis: 'Displaced concrete slabs and buckled approach asphalt',
          },
          {
            assetType: 'Overhead Distribution Power Line',
            potentialImpact: 'Imminent pole collapse or energized conductor hazard',
            evidenceBasis: 'Visible pole tilt and slackened overhead cables',
          },
        ],
        directObservations: [
          'Asphalt approach exhibits wide open fractures and broken concrete fragments.',
          'A wooden/composite utility pole with a mounted transformer leans acutely toward the road.',
          'Multiple fallen tree trunks completely span the roadway beyond the bridge.',
        ],
        analyticalAssumptions: [
          'Subsurface scour under the bridge abutment is suspected but cannot be seen.',
          'Whether the leaning overhead lines are de-energized cannot be verified from this photograph.',
        ],
        structuralSafetyCaveat:
          'Do not permit vehicle or foot traffic on the fractured bridge approach until a qualified structural engineer inspects the abutment and deck.',
      },
      priority: {
        level: 'Critical',
        urgencySummary:
          'Simulated Critical priority due to combined bridge approach failure, leaning transformer pole hazard, and complete severance of a key crossing.',
        reasoningFactors: [
          {
            factor: 'Potential bridge abutment instability',
            weight: 'Primary',
            evidence: 'Displaced deck/approach concrete slabs directly above waterway.',
          },
          {
            factor: 'Energized utility pole instability',
            weight: 'Primary',
            evidence: 'Leaning transformer pole adjacent to personnel and roadway.',
          },
          {
            factor: 'Complete arterial corridor cutoff',
            weight: 'Secondary',
            evidence: 'Fallen timber and debris block all lanes.',
          },
        ],
        uncertaintyFactors: [
          'Electrical line energization status is unknown from visual inspection.',
          'Bridge pier foundation condition underwater is unassessed.',
        ],
        humanVerificationNotice:
          'Simulated demonstration incident only (Mumbai, Maharashtra). Immediate hard road closure and utility de-energization require field confirmation.',
      },
      resource: {
        deploymentSummary:
          'Prioritize hard perimeter closure, utility de-energization, and structural bridge inspection before debris removal.',
        recommendedResources: [
          {
            id: 'res-b-1',
            unitType: 'Power Distribution Isolation Crew',
            role: 'Verify de-energization and stabilize leaning transformer pole',
            suggestedQty: 2,
            operatorQty: 2,
            approved: false,
            priorityWindow: 'Immediate (0–20 min)',
            rationale: 'Leaning pole with cables poses severe electrocution and collapse risk.',
          },
          {
            id: 'res-b-2',
            unitType: 'BMC / PWD Structural Bridge Engineer',
            role: 'Assess abutment stability before heavy equipment crosses',
            suggestedQty: 1,
            operatorQty: 1,
            approved: false,
            priorityWindow: '0–60 min',
            rationale: 'Approach slabs show severe displacement over active channel.',
          },
          {
            id: 'res-b-3',
            unitType: 'Mumbai Traffic Police Barricade Unit',
            role: 'Establish hard barricades on both sides of the crossing',
            suggestedQty: 2,
            operatorQty: 2,
            approved: false,
            priorityWindow: 'Immediate (0–15 min)',
            rationale: 'Prevent motorists and responders from entering unstable span.',
          },
        ],
        safetyPrecautions: [
          'Maintain safe standoff from leaning transformer pole until utility confirms lockout.',
          'Prohibit heavy apparatus from staging on cracked approach pavement.',
        ],
        logisticsConstraints: [
          'Crossing is severed; units on opposite bank must access via alternate arterial route.',
        ],
      },
      coordinator: {
        executiveBrief:
          'Simulated Mumbai bridge assessment flags Critical priority: fractured abutment pavement, fallen timber, and a leaning utility pole sever the crossing. Confirm electrical lockout and enforce hard closure pending structural inspection.',
        immediateActions: [
          {
            step: 'Confirm electric utility lockout/tagout before any tree clearing.',
            ownerRole: 'Safety Officer / Utility Lead',
            verificationRequired: true,
          },
          {
            step: 'Enforce hard vehicle exclusion zone on both bridge approaches.',
            ownerRole: 'Traffic Police / BMC',
            verificationRequired: true,
          },
        ],
        interAgencyChecklist: [
          {
            agency: 'BMC Bridges Department / Maharashtra PWD',
            coordinationNeed: 'Emergency structural inspection of abutment and deck.',
          },
          {
            agency: 'Regional Power Utility (BEST / Adani / MSEDCL)',
            coordinationNeed: 'De-energize and replace damaged pole & transformer.',
          },
        ],
        criticalDataGaps: [
          'Line energization telemetry',
          'Underwater pier scour survey',
        ],
        commandReadinessNote:
          'SIMULATED INDIA DEMO RECORD (Mumbai, Maharashtra): Not a real disaster report.',
      },
      agentTimings: { visionMs: 0, damageMs: 0, priorityMs: 0, resourceMs: 0, coordinatorMs: 0 },
      humanVerified: false,
      operatorNotes: 'Simulated Mumbai, Maharashtra infrastructure failure scenario.',
    },
  },
  {
    id: 'sample-delhi',
    label: 'Delhi — Arterial Corridor Submergence',
    shortDesc: 'Simulated floodplain road waterlogging disrupting transit and storefronts',
    record: {
      id: 'IND-SIM-03',
      title: 'Delhi Yamuna Sector Arterial Waterlogging (Simulated)',
      createdAt: '2026-11-30T19:48:00Z',
      imageUrl: '/src/assets/images/sample_flood_street_1796098969562.jpg',
      imageName: 'sample_flood_street.jpg',
      isSampleImage: true,
      isSampleAssessment: true,
      assessmentOrigin: 'sample-preload',
      incidentType: 'simulated',
      aiAnalysisCompleted: true,
      contextNotes:
        'Simulated arterial flooding scenario in Delhi for regional map demonstration. Not a real incident report.',
      location: {
        lat: 28.6139,
        lng: 77.209,
        label: 'Delhi, NCT (Simulated Incident)',
        city: 'Delhi',
        state: 'Delhi',
        isSimulated: true,
        assignmentMethod: 'sample',
        detectionMethod: 'simulated-sample',
        locationVerified: false,
        gpsSourceNote: 'SIMULATED demonstration location — not extracted from EXIF GPS.',
      },
      facilities: DEFAULT_ILLUSTRATIVE_FACILITIES,
      vision: {
        sceneSummary:
          'Standing floodwater submerges a multi-lane urban street, stranding passenger vehicles and accumulating vegetative debris along commercial frontages.',
        lightingAndVisibility: 'Overcast daylight with clear mid-corridor sightlines.',
        weatherCues: 'Heavy surface runoff and overcast conditions.',
        detectedObjects: [
          {
            id: 'sim-d1',
            label: 'Submerged Arterial Carriageway',
            category: 'hazard',
            confidence: 0.93,
            box2d: [360, 120, 990, 860],
            source: 'simulated-cv',
            notes: 'Water spans full street width.',
          },
          {
            id: 'sim-d2',
            label: 'Stranded Passenger Vehicles',
            category: 'vehicle',
            confidence: 0.9,
            box2d: [625, 310, 778, 405],
            source: 'simulated-cv',
            notes: 'Vehicles immobilized in standing water.',
          },
          {
            id: 'sim-d3',
            label: 'Vegetative Curb Debris',
            category: 'debris',
            confidence: 0.85,
            box2d: [530, 290, 610, 485],
            source: 'simulated-cv',
            notes: 'Blocks roadside drainage flow.',
          },
        ],
      },
      damage: {
        summary:
          'Waterlogging along the visible corridor blocks regular vehicular flow and creates electrical exposure risks near ground-floor commercial units.',
        visibleIndicators: [
          {
            indicator: 'Curb-to-curb carriageway submergence',
            severityCue: 'Severe',
            locationInFrame: 'Primary street axis',
          },
          {
            indicator: 'Accumulated storm debris near drains',
            severityCue: 'Moderate',
            locationInFrame: 'Left and right curb gutters',
          },
        ],
        potentialInfrastructureImpact: [
          {
            assetType: 'Urban Arterial Corridor',
            potentialImpact: 'Severe traffic disruption and ambulance rerouting required',
            evidenceBasis: 'Submerged wheel hubs across visible lanes',
          },
          {
            assetType: 'Ground-Level Distribution Boxes',
            potentialImpact: 'Moisture intrusion risk near commercial entryways',
            evidenceBasis: 'Floodwater contacts building plinths',
          },
        ],
        directObservations: [
          'Standing water covers the roadway surface and curb aprons.',
          'Tree branches and debris obstruct curbside drainage paths.',
        ],
        analyticalAssumptions: [
          'Upstream river/drainage backflow rate cannot be inferred from a still image.',
          'Subsurface electrical cable safety under the pavement is unverified.',
        ],
        structuralSafetyCaveat:
          'Do not treat visual waterlines as confirmed safe passage depths for emergency vehicles.',
      },
      priority: {
        level: 'High',
        urgencySummary:
          'Simulated High priority due to arterial route blockage and civilian presence near submerged electrical frontages.',
        reasoningFactors: [
          {
            factor: 'Emergency transit disruption',
            weight: 'Primary',
            evidence: 'Submerged lanes prevent standard ambulance or fire tender passage.',
          },
          {
            factor: 'Pedestrian exposure',
            weight: 'Secondary',
            evidence: 'Individuals observed near flooded shopfront edges.',
          },
        ],
        uncertaintyFactors: [
          'Duration of upstream drainage surcharge is unknown.',
        ],
        humanVerificationNotice:
          'Simulated demonstration incident only (Delhi). Requires human verification via DDMA / municipal control room.',
      },
      resource: {
        deploymentSummary:
          'Stage mobile dewatering pumps, traffic diversions, and civil defence welfare checks.',
        recommendedResources: [
          {
            id: 'res-d-1',
            unitType: 'MCD / PWD Mobile Dewatering Pump Unit',
            role: 'Clear standing water at low-lying arterial pocket',
            suggestedQty: 2,
            operatorQty: 2,
            approved: false,
            priorityWindow: '0–45 min',
            rationale: 'Accelerate corridor reopening for emergency transit.',
          },
          {
            id: 'res-d-2',
            unitType: 'Delhi Traffic Police Diversion Team',
            role: 'Reroute commuters away from submerged sector',
            suggestedQty: 2,
            operatorQty: 2,
            approved: false,
            priorityWindow: '0–20 min',
            rationale: 'Prevent additional stalled vehicles from blocking rescue access.',
          },
        ],
        safetyPrecautions: [
          'Avoid wading near streetlamp poles and commercial meter boards.',
        ],
        logisticsConstraints: [
          'Approach from elevated ring-road intersections.',
        ],
      },
      coordinator: {
        executiveBrief:
          'Simulated Delhi flood scenario indicates High priority due to arterial blockage and pedestrian exposure. Coordinate traffic diversion and mobile pumping pending field depth verification.',
        immediateActions: [
          {
            step: 'Verify water depth and drain outfall status with municipal field engineers.',
            ownerRole: 'DDMA Sector Officer',
            verificationRequired: true,
          },
        ],
        interAgencyChecklist: [
          {
            agency: 'Delhi Disaster Management Authority (DDMA)',
            coordinationNeed: 'Coordinate ward-level pumping and shelter alerts.',
          },
          {
            agency: 'BSES / Tata Power DDL',
            coordinationNeed: 'Inspect submerged feeder boxes for isolation.',
          },
        ],
        criticalDataGaps: [
          'Real-time Yamuna/drain gauge levels',
        ],
        commandReadinessNote:
          'SIMULATED INDIA DEMO RECORD (Delhi): Not a real disaster report.',
      },
      agentTimings: { visionMs: 0, damageMs: 0, priorityMs: 0, resourceMs: 0, coordinatorMs: 0 },
      humanVerified: false,
      operatorNotes: 'Simulated Delhi arterial waterlogging scenario.',
    },
  },
  {
    id: 'sample-guwahati',
    label: 'Guwahati, Assam — Hillside Burn & Smoke',
    shortDesc: 'Simulated ridge-side wildfire aftermath with damaged outbuildings and smoke haze',
    record: {
      id: 'IND-SIM-04',
      title: 'Guwahati Hillside Structural Burn & Smoke Haze (Simulated)',
      createdAt: '2026-11-30T19:50:00Z',
      imageUrl: '/src/assets/images/sample_wildfire_interface_1796098970156.jpg',
      imageName: 'sample_wildfire_interface.jpg',
      isSampleImage: true,
      isSampleAssessment: true,
      assessmentOrigin: 'sample-preload',
      incidentType: 'simulated',
      aiAnalysisCompleted: true,
      contextNotes:
        'Simulated hillside wildfire-interface scenario in Guwahati, Assam for India map demo. Not a real incident report.',
      location: {
        lat: 26.1445,
        lng: 91.7362,
        label: 'Guwahati, Assam (Simulated Incident)',
        city: 'Guwahati',
        state: 'Assam',
        isSimulated: true,
        assignmentMethod: 'sample',
        detectionMethod: 'simulated-sample',
        locationVerified: false,
        gpsSourceNote: 'SIMULATED demonstration location — not extracted from EXIF GPS.',
      },
      facilities: DEFAULT_ILLUSTRATIVE_FACILITIES,
      vision: {
        sceneSummary:
          'Aerial view of a burned ridge corridor with charred hillside vegetation, damaged rural structures on the right, staged fire tenders on the access road, and smoke haze.',
        lightingAndVisibility: 'Heavy amber-gray smoke obscures distant ridgelines.',
        weatherCues: 'Dense suspended smoke plume; visibility degrades beyond 300m.',
        detectedObjects: [
          {
            id: 'sim-w1',
            label: 'Burned Structural Footprint',
            category: 'infrastructure',
            confidence: 0.95,
            box2d: [365, 650, 620, 965],
            source: 'simulated-cv',
            notes: 'Collapsed roof framing and charred exterior walls.',
          },
          {
            id: 'sim-w2',
            label: 'Staged Fire Tender Convoy',
            category: 'vehicle',
            confidence: 0.92,
            box2d: [345, 505, 485, 565],
            source: 'simulated-cv',
            notes: 'Three fire vehicles positioned along central road.',
          },
          {
            id: 'sim-w3',
            label: 'Charred Slope & Ash Zone',
            category: 'hazard',
            confidence: 0.94,
            box2d: [180, 0, 995, 510],
            source: 'simulated-cv',
            notes: 'Exposed slope prone to spot flareups or falling snags.',
          },
          {
            id: 'sim-w4',
            label: 'Roadside Overhead Power Lines',
            category: 'utility',
            confidence: 0.84,
            box2d: [200, 355, 980, 520],
            source: 'simulated-cv',
            notes: 'Utility corridor runs adjacent to burned slope.',
          },
        ],
      },
      damage: {
        summary:
          'Localized hillside burn has damaged outbuildings on the right flank while fire tenders actively contain hot spots along the ridge road.',
        visibleIndicators: [
          {
            indicator: 'Roof collapse on rural outbuildings',
            severityCue: 'Severe',
            locationInFrame: 'Mid-right structural cluster',
          },
          {
            indicator: 'Persistent smoke plume across ridge',
            severityCue: 'Moderate',
            locationInFrame: 'Upper horizon and left valley',
          },
          {
            indicator: 'Charred hillside bordering overhead power lines',
            severityCue: 'Moderate',
            locationInFrame: 'Left slope',
          },
        ],
        potentialInfrastructureImpact: [
          {
            assetType: 'Hillside Rural Structures',
            potentialImpact: 'Localized structural loss and residual ember pockets',
            evidenceBasis: 'Collapsed roofs and blackened exterior walls',
          },
          {
            assetType: '11 kV Roadside Distribution Line',
            potentialImpact: 'Possible thermal degradation of poles and insulators',
            evidenceBasis: 'Charred scrub directly beneath roadside conductors',
          },
        ],
        directObservations: [
          'At least two structures show collapsed roofing and charred framing.',
          'Fire tenders are actively staged along the paved ridge road.',
          'Smoke haze reduces visibility across the upper valley.',
        ],
        analyticalAssumptions: [
          'Occupant evacuation status cannot be determined from aerial imagery alone.',
          'Wind shift beyond the visible frame is unverified.',
        ],
        structuralSafetyCaveat:
          'Burned ruins may conceal unstable walls, hot ash pits, or LPG cylinders; require thermal check and structural clearance.',
      },
      priority: {
        level: 'Medium',
        urgencySummary:
          'Simulated Medium priority as fire tenders are already staged on-scene and active flame fronts appear suppressed, though smoke and pole inspection remain needed.',
        reasoningFactors: [
          {
            factor: 'On-scene fire apparatus presence',
            weight: 'Primary',
            evidence: 'Multiple fire tenders positioned on central access corridor.',
          },
          {
            factor: 'Exposed roadside utility corridor',
            weight: 'Secondary',
            evidence: 'Charred vegetation borders wooden/concrete poles.',
          },
        ],
        uncertaintyFactors: [
          'Wind speed/direction and uncontained brush beyond camera frame.',
        ],
        humanVerificationNotice:
          'Simulated demonstration incident only (Guwahati, Assam). Coordinate with Assam Fire & Emergency Services and ASDMA.',
      },
      resource: {
        deploymentSummary:
          'Support ongoing mop-up, respiratory protection, utility pole inspection, and shelter standby.',
        recommendedResources: [
          {
            id: 'res-w-1',
            unitType: 'Assam Fire & Emergency Mop-Up Crew',
            role: 'Thermal scan and extinguish residual embers around damaged structures',
            suggestedQty: 2,
            operatorQty: 2,
            approved: false,
            priorityWindow: '0–45 min',
            rationale: 'Prevent re-ignition near adjacent unburned structures.',
          },
          {
            id: 'res-w-2',
            unitType: 'APDCL Utility Line Inspection Team',
            role: 'Inspect charred poles and insulators along ridge road',
            suggestedQty: 1,
            operatorQty: 1,
            approved: false,
            priorityWindow: '0–60 min',
            rationale: 'Ensure hillside distribution line stability.',
          },
        ],
        safetyPrecautions: [
          'Keep uphill egress route unobstructed on the narrow ridge road.',
          'Provide N95/respiratory protection in dense smoke pockets.',
        ],
        logisticsConstraints: [
          'Narrow hill road restricts heavy tanker turnaround.',
        ],
      },
      coordinator: {
        executiveBrief:
          'Simulated Guwahati hillside burn indicates Medium triage priority with fire apparatus already staged on-scene. Maintain egress clearance, inspect charred utility poles, and confirm resident evacuation accounting.',
        immediateActions: [
          {
            step: 'Verify evacuation accounting for all structures along the ridge spur.',
            ownerRole: 'District Search & Relief Group',
            verificationRequired: true,
          },
          {
            step: 'Inspect roadside utility poles for base char.',
            ownerRole: 'APDCL Safety Officer',
            verificationRequired: true,
          },
        ],
        interAgencyChecklist: [
          {
            agency: 'Assam State Disaster Management Authority (ASDMA)',
            coordinationNeed: 'Monitor ridge wind forecast and coordinate shelter standby.',
          },
          {
            agency: 'Indian Red Cross — Assam Branch',
            coordinationNeed: 'Prepare displaced resident intake if needed.',
          },
        ],
        criticalDataGaps: [
          'Live wind-shift forecast and thermal hotspot map',
          'Evacuation headcount verification',
        ],
        commandReadinessNote:
          'SIMULATED INDIA DEMO RECORD (Guwahati, Assam): Not a real disaster report.',
      },
      agentTimings: { visionMs: 0, damageMs: 0, priorityMs: 0, resourceMs: 0, coordinatorMs: 0 },
      humanVerified: false,
      operatorNotes: 'Simulated Guwahati, Assam hillside burn scenario.',
    },
  },
  {
    id: 'sample-kochi',
    label: 'Kochi, Kerala — Backwater Waterlogging',
    shortDesc: 'Simulated low-lying canal street waterlogging with minor vegetative debris',
    record: {
      id: 'IND-SIM-05',
      title: 'Kochi Backwater Corridor Waterlogging (Simulated)',
      createdAt: '2026-11-30T19:55:00Z',
      imageUrl: '/src/assets/images/sample_flood_street_1796098969562.jpg',
      imageName: 'sample_flood_street.jpg',
      isSampleImage: true,
      isSampleAssessment: true,
      assessmentOrigin: 'sample-preload',
      incidentType: 'simulated',
      aiAnalysisCompleted: true,
      contextNotes:
        'Simulated low-severity tidal/monsoon waterlogging scenario in Kochi, Kerala. For demonstration only.',
      location: {
        lat: 9.9312,
        lng: 76.2673,
        label: 'Kochi, Kerala (Simulated Incident)',
        city: 'Kochi',
        state: 'Kerala',
        isSimulated: true,
        assignmentMethod: 'sample',
        detectionMethod: 'simulated-sample',
        locationVerified: false,
        gpsSourceNote: 'SIMULATED demonstration location — not extracted from EXIF GPS.',
      },
      facilities: DEFAULT_ILLUSTRATIVE_FACILITIES,
      vision: {
        sceneSummary:
          'Shallow standing water and scattered tree branches line a commercial street segment during tidal/monsoon surge.',
        lightingAndVisibility: 'Overcast coastal daylight; clear visibility.',
        weatherCues: 'Humid overcast sky and wet roadway surfaces.',
        detectedObjects: [
          {
            id: 'sim-k1',
            label: 'Tidal / Monsoon Water Accumulation',
            category: 'hazard',
            confidence: 0.89,
            box2d: [360, 120, 990, 860],
            source: 'simulated-cv',
            notes: 'Shallow pooling along roadway margins.',
          },
          {
            id: 'sim-k2',
            label: 'Scattered Tree Branch Debris',
            category: 'debris',
            confidence: 0.84,
            box2d: [530, 290, 610, 485],
            source: 'simulated-cv',
            notes: 'Minor curbside obstruction.',
          },
        ],
      },
      damage: {
        summary:
          'Localized monsoon waterlogging and minor branch debris slow traffic flow without visible structural collapse.',
        visibleIndicators: [
          {
            indicator: 'Roadway water pooling along low-lying block',
            severityCue: 'Moderate',
            locationInFrame: 'Center roadway surface',
          },
          {
            indicator: 'Vegetative debris along curb',
            severityCue: 'Minor',
            locationInFrame: 'Left curb margin',
          },
        ],
        potentialInfrastructureImpact: [
          {
            assetType: 'Local Feeder Road & Storm Drains',
            potentialImpact: 'Temporary slow drainage requiring debris clearance',
            evidenceBasis: 'Standing water and leaf/branch accumulation near gutters',
          },
        ],
        directObservations: [
          'Standing water covers the road surface without visible structural wall failure.',
          'Fallen green branches rest near the curb line.',
        ],
        analyticalAssumptions: [
          'High-tide cycle timing affecting backwater drainage cannot be read from the photo.',
        ],
        structuralSafetyCaveat:
          'Routine field check of drain covers and roadside power boxes is advised before reopening full traffic.',
      },
      priority: {
        level: 'Low',
        urgencySummary:
          'Simulated Low priority: localized waterlogging and minor branch debris with no visible structural failure.',
        reasoningFactors: [
          {
            factor: 'No visible structural damage',
            weight: 'Primary',
            evidence: 'Surrounding buildings appear intact above water margin.',
          },
          {
            factor: 'Routine drainage clearance needed',
            weight: 'Contextual',
            evidence: 'Debris near curb gutters can be cleared by municipal crews.',
          },
        ],
        uncertaintyFactors: [
          'Upcoming high-tide peak could raise water levels if drains remain blocked.',
        ],
        humanVerificationNotice:
          'Simulated demonstration incident only (Kochi, Kerala). Verify tide schedule and drain status locally.',
      },
      resource: {
        deploymentSummary:
          'Routine municipal drain clearance and precautionary signage.',
        recommendedResources: [
          {
            id: 'res-k-1',
            unitType: 'Kochi Municipal Sanitation & Drain Crew',
            role: 'Clear fallen branches from storm-drain grates',
            suggestedQty: 1,
            operatorQty: 1,
            approved: false,
            priorityWindow: '1–3 hours',
            rationale: 'Restore gravity outflow before next tidal peak.',
          },
        ],
        safetyPrecautions: [
          'Wear high-visibility rain gear and verify drain grate placement before stepping in pooled water.',
        ],
        logisticsConstraints: [
          'Light utility pickup sufficient for branch removal.',
        ],
      },
      coordinator: {
        executiveBrief:
          'Simulated Kochi waterlogging scenario indicates Low priority for routine municipal drain clearance and tidal monitoring. Verify local tide tables before closing the incident.',
        immediateActions: [
          {
            step: 'Dispatch municipal drain crew to clear curbside branches.',
            ownerRole: 'Kochi Ward Supervisor',
            verificationRequired: true,
          },
        ],
        interAgencyChecklist: [
          {
            agency: 'Kochi Municipal Corporation',
            coordinationNeed: 'Clear storm inlets along backwater feeder.',
          },
          {
            agency: 'Kerala SDMA District Control Room',
            coordinationNeed: 'Monitor coastal tide surge advisory.',
          },
        ],
        criticalDataGaps: [
          'Local tide gauge schedule',
        ],
        commandReadinessNote:
          'SIMULATED INDIA DEMO RECORD (Kochi, Kerala): Not a real disaster report.',
      },
      agentTimings: { visionMs: 0, damageMs: 0, priorityMs: 0, resourceMs: 0, coordinatorMs: 0 },
      humanVerified: false,
      operatorNotes: 'Simulated Kochi, Kerala coastal waterlogging scenario.',
    },
  },
];

export interface DemoTemplateOption {
  id: string;
  label: string;
  shortDesc: string;
  priorityLevel: IncidentRecord['priority']['level'];
}

export const DEMO_ASSESSMENT_TEMPLATES: DemoTemplateOption[] = SAMPLE_SCENARIOS.map((s) => ({
  id: s.id,
  label: s.label,
  shortDesc: s.shortDesc,
  priorityLevel: s.record.priority.level,
}));

/**
 * Generates an illustrative assessment strictly from predefined sample data for Demo Mode.
 * Never executes Gemini calls and never fabricates bounding boxes/detections for uploaded images.
 */
export function buildDemoModeAssessment(templateId?: string): {
  templateId: string;
  templateLabel: string;
  damage: IncidentRecord['damage'];
  priority: IncidentRecord['priority'];
  resource: IncidentRecord['resource'];
  coordinator: IncidentRecord['coordinator'];
} {
  const chosen =
    SAMPLE_SCENARIOS.find((s) => s.id === templateId) ?? SAMPLE_SCENARIOS[0];
  const src = chosen.record;

  return {
    templateId: chosen.id,
    templateLabel: chosen.label,
    damage: {
      ...src.damage,
      visibleIndicators: src.damage.visibleIndicators.map((v) => ({ ...v })),
      potentialInfrastructureImpact: src.damage.potentialInfrastructureImpact.map((i) => ({
        ...i,
      })),
      directObservations: [...src.damage.directObservations],
      analyticalAssumptions: [
        ...src.damage.analyticalAssumptions,
        `SIMULATED — NOT LIVE AI ANALYSIS: Generated from predefined Demo Mode template (${chosen.label}), not extracted from uploaded image pixels.`,
      ],
      structuralSafetyCaveat: `SIMULATED — NOT LIVE AI ANALYSIS: ${src.damage.structuralSafetyCaveat}`,
    },
    priority: {
      ...src.priority,
      reasoningFactors: src.priority.reasoningFactors.map((rf) => ({ ...rf })),
      uncertaintyFactors: [
        ...src.priority.uncertaintyFactors,
        'Demonstration Mode active: Priority tier comes from a predefined sample profile rather than live AI assessment of the uploaded photo.',
      ],
      humanVerificationNotice: `SIMULATED — NOT LIVE AI ANALYSIS: ${src.priority.humanVerificationNotice}`,
    },
    resource: {
      ...src.resource,
      recommendedResources: src.resource.recommendedResources.map((r) => ({
        ...r,
        id: `demo-${r.id}-${Date.now().toString().slice(-4)}`,
      })),
      safetyPrecautions: [...src.resource.safetyPrecautions],
      logisticsConstraints: [...src.resource.logisticsConstraints],
    },
    coordinator: {
      ...src.coordinator,
      immediateActions: src.coordinator.immediateActions.map((a) => ({ ...a })),
      interAgencyChecklist: src.coordinator.interAgencyChecklist.map((c) => ({ ...c })),
      criticalDataGaps: [
        ...src.coordinator.criticalDataGaps,
        'Live Gemini AI visual inspection of uploaded image (skipped in Demonstration Mode)',
      ],
      commandReadinessNote: `SIMULATED — NOT LIVE AI ANALYSIS (Demo Template: ${chosen.label}). Illustrative workflow assessment only.`,
    },
  };
}

