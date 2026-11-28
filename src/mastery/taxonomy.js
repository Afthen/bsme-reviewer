/**
 * src/mastery/taxonomy.js
 * Hierarchical Engineering Mastery Taxonomy, derived from the equations themselves:
 *   Level 1: Governing Principle   (what law the equation expresses)
 *   Level 2: Engineering Application (subject + physical quantity family)
 *   Level 3: Concrete Instance     (the relation / masteryId)
 *
 * Classification is a pure function of an equation's structure and the dimensions of its
 * variables (from the topic's varsDb). It never inspects relation-id substrings and has no
 * default bucket: an equation that matches nothing is "unclassified" (returns null) so it is
 * visible in reports instead of being silently dumped into an unrelated group.
 *
 * Provides bidirectional evidence propagation and prior inheritance so learning
 * transfers across related equations and topics without collapsing distinct
 * physical variables.
 */

import { DIMENSIONS as D } from "../core/dimensions.js";

/* ------------------------------------------------------------------ */
/* Tier 1: principles (stable ids: persisted mastery keys use them)    */
/* ------------------------------------------------------------------ */

export const PRINCIPLES = Object.freeze({
  FORCE_RESISTING_AREA: Object.freeze({
    id: "principle_force_resisting_area",
    name: "Force, Stress & Resisting Area",
    description: "Internal intensity of force distributed across resisting geometry (S = F / A_eff)"
  }),
  CAPACITY_DEMAND_SAFETY: Object.freeze({
    id: "principle_capacity_demand_safety",
    name: "Capacity, Demand & Safety Criteria",
    description: "Design margins, safety factors, and failure criteria (n = Capacity / Demand)"
  }),
  CONSTITUTIVE_ELASTIC: Object.freeze({
    id: "principle_constitutive_elastic",
    name: "Hooke's Law & Elastic Deformation",
    description: "Stress-strain, stiffness, spring rates, and elastic deflections (sigma = E*eps, k = F/delta)"
  }),
  KINEMATIC_POWER: Object.freeze({
    id: "principle_kinematic_power",
    name: "Kinematics & Power Transmission",
    description: "Rotational kinematics, torque-power transmission, and gear velocity (P = T*omega, P = F*v)"
  }),
  FIRST_LAW_THERMO: Object.freeze({
    id: "principle_first_law_thermo",
    name: "Energy Conservation & Heat Balance",
    description: "First law of thermodynamics, heat rates, and cycle work (Q = m*cp*dT, q = m*dh)"
  }),
  FLUID_MASS_CONTINUITY: Object.freeze({
    id: "principle_fluid_mass_continuity",
    name: "Mass Continuity & Flow Rates",
    description: "Conservation of mass, psychrometric mixing, and volumetric flow (sum m_in = sum m_out)"
  }),
  GEOMETRIC_COMPATIBILITY: Object.freeze({
    id: "principle_geometric_compatibility",
    name: "Geometry, Section Properties & Clearance",
    description: "Cross-sectional areas, section moduli, moments of inertia, lengths, and displacement compatibility"
  }),
  EMPIRICAL_CORRELATION: Object.freeze({
    id: "principle_empirical_correlation",
    name: "Empirical & Machine Design Standards",
    description: "Empirical correlations, fatigue Marin factors, and ASME code standards"
  }),
  EQUILIBRIUM_STATICS: Object.freeze({
    id: "principle_equilibrium_statics",
    name: "Equilibrium, Load Transfer & Reactions",
    description: "Force and moment equilibrium, reactions, and loads transmitted through a member (sum F = 0, R = W*b/L)"
  })
});

/* ------------------------------------------------------------------ */
/* Tier 2: application families. A family belongs to exactly one       */
/* principle, so principle and application can never disagree.         */
/* The concrete application is (subject, family).                      */
/* ------------------------------------------------------------------ */

export const FAMILIES = Object.freeze({
  // Equilibrium & load transfer
  forces:               { principle: "EQUILIBRIUM_STATICS",    label: "Forces, Reactions & Transmitted Loads" },
  moments:              { principle: "EQUILIBRIUM_STATICS",    label: "Bending Moments & Torques" },
  load_ratio:           { principle: "EQUILIBRIUM_STATICS",    label: "Load Ratios" },
  // Stress = load / resisting area
  direct_stress:        { principle: "FORCE_RESISTING_AREA",   label: "Direct Axial & Shear Stress" },
  moment_stress:        { principle: "FORCE_RESISTING_AREA",   label: "Bending & Torsion Stress" },
  wall_stress:          { principle: "FORCE_RESISTING_AREA",   label: "Pressure Vessel Wall Stress" },
  stress_combination:   { principle: "FORCE_RESISTING_AREA",   label: "Combined & Equivalent Stress" },
  // Capacity / demand
  factor_of_safety:     { principle: "CAPACITY_DEMAND_SAFETY", label: "Factor of Safety" },
  allowable_stress:     { principle: "CAPACITY_DEMAND_SAFETY", label: "Allowable Stress & Design Limits" },
  fatigue_criterion:    { principle: "CAPACITY_DEMAND_SAFETY", label: "Fatigue Criteria" },
  // Constitutive / elastic
  stiffness:            { principle: "CONSTITUTIVE_ELASTIC",   label: "Stiffness & Spring Rate" },
  deformation:          { principle: "CONSTITUTIVE_ELASTIC",   label: "Deflection & Deformation" },
  elastic_force:        { principle: "CONSTITUTIVE_ELASTIC",   label: "Elastic Reactions & Spring Forces" },
  stress_strain:        { principle: "CONSTITUTIVE_ELASTIC",   label: "Stress-Strain Relations" },
  elastic_constants:    { principle: "CONSTITUTIVE_ELASTIC",   label: "Elastic Constants" },
  strain:               { principle: "CONSTITUTIVE_ELASTIC",   label: "Strain & Ductility" },
  thermoelastic:        { principle: "CONSTITUTIVE_ELASTIC",   label: "Thermal Expansion & Restraint" },
  // Kinematics & power
  rotational_power:     { principle: "KINEMATIC_POWER",        label: "Rotational Power & Torque" },
  speed_motion:         { principle: "KINEMATIC_POWER",        label: "Speed & Motion" },
  vibration_period:     { principle: "KINEMATIC_POWER",        label: "Vibration, Period & Frequency" },
  // First law
  heat_rate:            { principle: "FIRST_LAW_THERMO",       label: "Heat Rate & Enthalpy" },
  energy_power_balance: { principle: "FIRST_LAW_THERMO",       label: "Power, Losses & Efficiency" },
  temperature_change:   { principle: "FIRST_LAW_THERMO",       label: "Temperature Change" },
  // Mass continuity
  mass_balance:         { principle: "FLUID_MASS_CONTINUITY",  label: "Mass Balance" },
  volumetric_flow:      { principle: "FLUID_MASS_CONTINUITY",  label: "Volumetric Flow & Density" },
  // Geometry
  lengths:              { principle: "GEOMETRIC_COMPATIBILITY", label: "Lengths & Displacement Compatibility" },
  section_props:        { principle: "GEOMETRIC_COMPATIBILITY", label: "Areas, Inertia & Section Properties" },
  // Empirical
  correlation:          { principle: "EMPIRICAL_CORRELATION",  label: "Empirical Correlations" }
});

/**
 * Live registry of the applications that have actually been derived. Entries are added as
 * relations are classified, so consumers can keep doing
 *   Object.values(APPLICATIONS).find(a => a.id === id)
 * to resolve a name for the sidebar.
 */
export const APPLICATIONS = {};

/**
 * The ONLY manual override surface: base relation id -> family key.
 * Use sparingly; the test suite fails if an override points at an unknown family.
 */
export const TAXONOMY_OVERRIDES = Object.freeze({});

/* ------------------------------------------------------------------ */
/* Structural feature extraction                                       */
/* ------------------------------------------------------------------ */

const DIMLESS = new Set([D.DIMENSIONLESS, D.PERCENTAGE, D.COUNT]);
const MOD_LIKE = [D.MODULUS, D.STIFFNESS, D.TORSIONAL_STIFFNESS, D.THERMAL_EXPANSION];
const SPEED_LIKE = [D.ROT_SPEED, D.VELOCITY, D.ACCELERATION, D.FREQUENCY, D.TIME];
const SECTION_LIKE = [D.AREA, D.SECOND_MOMENT_OF_AREA, D.SECTION_MODULUS];
const STRAIN_SYMBOL = /\\(?:varepsilon|epsilon|gamma)(?![A-Za-z])/;

function matchingClose(s, openIdx) {
  let depth = 0;
  for (let i = openIdx; i < s.length; i++) {
    if (s[i] === "(") depth++;
    else if (s[i] === ")" && --depth === 0) return i;
  }
  return -1;
}

function stripWrap(s) {
  let out = s.trim();
  while (out.startsWith("(") && matchingClose(out, 0) === out.length - 1) out = out.slice(1, -1).trim();
  return out;
}

/** True when the expression is, at its top level, a sum or difference of terms. */
function hasTopLevelSum(expr) {
  const s = stripWrap(expr);
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (depth === 0 && (c === "+" || c === "-")) {
      const prev = s.slice(0, i).trimEnd().slice(-1);
      if (prev && /[A-Za-z0-9_)\.]/.test(prev)) return true; // binary operator, not a sign
    }
  }
  return false;
}

function features(baseFormula, varsDb) {
  const eq = String(baseFormula || "");
  const k = eq.indexOf("=");
  if (k < 0) return null;
  const lhs = eq.slice(0, k);
  const rhs = eq.slice(k + 1);

  const known = (t) => Object.prototype.hasOwnProperty.call(varsDb, t);
  const vars = (str) => (str.match(/[A-Za-z_][A-Za-z0-9_]*/g) || []).filter(known);
  const dimOf = (v) => varsDb[v]?.dimension;

  const lhsVars = [...new Set(vars(lhs))];
  const inVars = [...new Set(vars(rhs))];
  if (!lhsVars.length || !inVars.length) return null;

  const lhsDim = dimOf(lhsVars[0]);
  const inDims = new Set(inVars.map(dimOf).filter(Boolean));
  const allDims = new Set([lhsDim, ...inDims].filter(Boolean));
  const fns = new Set((eq.match(/[a-z]+(?=\()/g) || []));
  const ops = new Set();
  if (/\*/.test(rhs)) ops.add("prod");
  if (/\//.test(rhs)) ops.add("quot");
  if (/\^/.test(rhs)) ops.add("pow");
  const topSum = hasTopLevelSum(rhs);
  const resultant = fns.has("sqrt") && /\+/.test(rhs);
  const hasStrainSymbol = [...lhsVars, ...inVars].some(v => {
    const dim = dimOf(v);
    return DIMLESS.has(dim) && STRAIN_SYMBOL.test(String(varsDb[v]?.symbol || ""));
  });

  return { lhsDim, inDims, allDims, fns, ops, topSum, resultant, hasStrainSymbol };
}

const has = (set, ...dims) => dims.some(d => set.has(d));
const onlyFrom = (set, allowed) => [...set].every(d => allowed.includes(d));

/** Family for a quantity of a given dimension (used for balances and geometry). */
function homeByDim(dim) {
  switch (dim) {
    case D.FORCE: return "forces";
    case D.TORQUE: return "moments";
    case D.LENGTH: case D.ANGLE: return "lengths";
    case D.AREA: case D.SECOND_MOMENT_OF_AREA: case D.SECTION_MODULUS: case D.VOLUME: return "section_props";
    case D.STIFFNESS: case D.TORSIONAL_STIFFNESS: case D.MODULUS: return "stiffness";
    case D.STRESS: return "stress_combination";
    case D.POWER: case D.ENERGY: case D.SPECIFIC_ENERGY: return "energy_power_balance";
    case D.TEMPERATURE: return "temperature_change";
    case D.MASS_FLOW: case D.VOLUME_FLOW: case D.MASS: return "mass_balance";
    default: return null;
  }
}

/* ------------------------------------------------------------------ */
/* Ordered structural rules. First match wins; each rule is a          */
/* conjunction of dimension/operator conditions, never a name match.   */
/* ------------------------------------------------------------------ */

const RULES = [
  // 1. Balance of like quantities: sums, differences, resultants (F = F1 + F2, L = a + b, 1/k = 1/k1 + 1/k2)
  (f) => {
    if (!(f.topSum || f.resultant)) return null;
    if (f.inDims.size !== 1 || !f.inDims.has(f.lhsDim)) return null;
    return homeByDim(f.lhsDim);
  },

  // 2. Capacity / demand: ratios of strengths to stresses (n = S_y / sigma, Goodman, allowable stress)
  (f) => {
    if (!f.inDims.has(D.STRESS) || !onlyFrom(f.inDims, [D.STRESS, D.DIMENSIONLESS, D.PERCENTAGE])) return null;
    if (!f.ops.has("quot")) return null;
    if (f.lhsDim === D.DIMENSIONLESS) return f.topSum ? "fatigue_criterion" : "factor_of_safety";
    if (f.lhsDim === D.STRESS) return "allowable_stress";
    return null;
  },

  // 3. Kinematics, power transmission, vibration
  (f) => {
    if (has(f.allDims, ...SPEED_LIKE)) {
      if (f.allDims.has(D.POWER)) return "rotational_power";
      if (has(f.allDims, D.FREQUENCY, D.TIME)) return "vibration_period";
      return "speed_motion";
    }
    if (f.allDims.has(D.POWER) && f.allDims.has(D.TORQUE)) return "rotational_power";
    return null;
  },

  // 4. Stress = load / resisting section
  (f) => {
    if (has(f.allDims, ...MOD_LIKE) || !f.allDims.has(D.STRESS)) return null;
    if (has(f.allDims, D.FORCE, D.TORQUE) && has(f.allDims, ...SECTION_LIKE, D.LENGTH)) {
      return f.allDims.has(D.TORQUE) ? "moment_stress" : "direct_stress";
    }
    // Pressure * length / length (thin/thick wall vessels)
    if (f.lhsDim === D.STRESS && f.inDims.has(D.STRESS) && f.inDims.has(D.LENGTH) &&
        onlyFrom(f.inDims, [D.STRESS, D.LENGTH, D.DIMENSIONLESS])) return "wall_stress";
    return null;
  },

  // 5. Constitutive / elastic response
  (f) => {
    const constitutive = has(f.allDims, ...MOD_LIKE) || f.hasStrainSymbol ||
      (f.lhsDim === D.PERCENTAGE && onlyFrom(f.inDims, [D.LENGTH, D.AREA]));
    if (!constitutive) return null;
    if (f.allDims.has(D.THERMAL_EXPANSION)) return "thermoelastic";
    switch (f.lhsDim) {
      case D.STIFFNESS: case D.TORSIONAL_STIFFNESS: return "stiffness";
      case D.LENGTH: case D.ANGLE: return "deformation";
      case D.FORCE: case D.TORQUE: return "elastic_force";
      case D.STRESS: return "stress_strain";
      case D.MODULUS: return "elastic_constants";
      case D.DIMENSIONLESS: case D.PERCENTAGE: return "strain";
      default: return "stress_strain";
    }
  },

  // 6. Empirical correlations (transcendental functions of temperature)
  (f) => (f.allDims.has(D.TEMPERATURE) && (f.fns.has("exp") || f.fns.has("ln") || f.fns.has("log"))) ? "correlation" : null,

  // 7. First law / heat balance
  (f) => {
    if (!has(f.allDims, D.ENERGY, D.SPECIFIC_ENERGY, D.POWER, D.TEMPERATURE, D.HEAT_TRANSFER_COEFF, D.SPECIFIC_CONSUMPTION)) return null;
    return (f.allDims.has(D.MASS_FLOW) || f.allDims.has(D.SPECIFIC_ENERGY)) ? "heat_rate" : "energy_power_balance";
  },

  // 8. Mass continuity and flow
  (f) => {
    if (!has(f.allDims, D.MASS_FLOW, D.VOLUME_FLOW, D.DENSITY, D.VOLUME, D.MASS)) return null;
    return has(f.allDims, D.VOLUME_FLOW, D.DENSITY) ? "volumetric_flow" : "mass_balance";
  },

  // 9. Statics: loads, reactions, moments, load ratios (no area / modulus / stiffness involved)
  (f) => {
    if (!has(f.allDims, D.FORCE, D.TORQUE)) return null;
    if (!onlyFrom(f.allDims, [D.FORCE, D.TORQUE, D.LENGTH, D.ANGLE, D.DIMENSIONLESS, D.PERCENTAGE, D.COUNT])) return null;
    if (f.lhsDim === D.TORQUE) return "moments";
    if (f.lhsDim === D.FORCE) return "forces";
    return DIMLESS.has(f.lhsDim) ? "load_ratio" : null;
  },

  // 10. Geometry: lengths, areas, section properties, dimensionless length ratios
  (f) => {
    const geomDims = [D.LENGTH, D.ANGLE, D.AREA, D.VOLUME, D.SECOND_MOMENT_OF_AREA, D.SECTION_MODULUS, D.DIMENSIONLESS, D.COUNT, D.PERCENTAGE];
    if (!onlyFrom(f.allDims, geomDims)) return null;
    if (DIMLESS.has(f.lhsDim)) return onlyFrom(f.inDims, [D.LENGTH, D.AREA]) ? "lengths" : null;
    return homeByDim(f.lhsDim);
  }
];

/* ------------------------------------------------------------------ */
/* Classification and the shared index                                 */
/* ------------------------------------------------------------------ */

const baseIdOf = (id) => String(id || "").replace(/__\d+$/, "");
const slug = (s) => String(s || "general").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "general";

function principleKeyOfFamily(family) {
  return FAMILIES[family]?.principle || null;
}

function resolveResult(familyKey, subject) {
  const pKey = principleKeyOfFamily(familyKey);
  if (!pKey) return null;
  const principle = PRINCIPLES[pKey];
  const applicationId = `app_${pKey.toLowerCase()}_${slug(subject)}_${familyKey}`;
  if (!APPLICATIONS[applicationId]) {
    APPLICATIONS[applicationId] = {
      id: applicationId,
      principleId: principle.id,
      name: `${subject || "General"} · ${FAMILIES[familyKey].label}`,
      subject: subject || "General",
      family: familyKey
    };
  }
  return { principleId: principle.id, applicationId };
}

/** Pure structural classification of one relation. Returns a family key or null. */
export function classifyFamily(rel, varsDb) {
  const override = TAXONOMY_OVERRIDES[baseIdOf(rel?.masteryId || rel?.id)];
  if (override) return override;
  const f = features(rel?.baseFormula || rel?.formula, varsDb || {});
  if (!f || !f.lhsDim) return null;
  for (const rule of RULES) {
    const family = rule(f);
    if (family) return family;
  }
  return null;
}

const INDEX = new Map();           // base relation id -> { principleId, applicationId } | null
let REGISTERED = new WeakSet();    // topic objects already indexed

const subjectOf = (topic) => topic?.subject || topic?.category || "General";

/** Index every relation of a topic so id-only callers get the same answer as full callers. */
export function registerTopicTaxonomy(topic) {
  if (!topic || typeof topic !== "object" || REGISTERED.has(topic)) return 0;
  const varsDb = topic.varsDb || {};
  const rels = Array.isArray(topic.relations) ? topic.relations : [];
  let n = 0;
  for (const rel of rels) {
    const key = baseIdOf(rel?.masteryId || rel?.id);
    if (!key || INDEX.has(key)) continue;
    INDEX.set(key, resolveResult(classifyFamily(rel, varsDb), subjectOf(topic)));
    n++;
  }
  REGISTERED.add(topic);
  return n;
}

/** Test/report helper: clears the shared index. */
export function resetTaxonomyIndex() {
  INDEX.clear();
  REGISTERED = new WeakSet();
  for (const k of Object.keys(APPLICATIONS)) delete APPLICATIONS[k];
}

/** Report helper: { buckets: Map<principleId, Map<applicationId, relIds[]>>, unclassified: relIds[] } */
export function buildTaxonomyReport(topics = []) {
  const buckets = new Map();
  const unclassified = [];
  const seen = new Set();
  for (const topic of topics) {
    const varsDb = topic.varsDb || {};
    for (const rel of topic.relations || []) {
      const key = baseIdOf(rel?.masteryId || rel?.id);
      if (seen.has(key)) continue;
      seen.add(key);
      const tax = resolveResult(classifyFamily(rel, varsDb), subjectOf(topic));
      if (!tax) { unclassified.push(key); continue; }
      if (!buckets.has(tax.principleId)) buckets.set(tax.principleId, new Map());
      const apps = buckets.get(tax.principleId);
      if (!apps.has(tax.applicationId)) apps.set(tax.applicationId, []);
      apps.get(tax.applicationId).push(key);
    }
  }
  return { buckets, unclassified };
}

/**
 * Maps a relation to its governing principle and application.
 * Explicit declarations on the relation spec win; otherwise the shared index (filled by
 * registerTopicTaxonomy) is used; otherwise the relation is classified on the spot when the
 * topic's variable schema is available. Returns null when the relation cannot be classified,
 * so evidence is never propagated into an unrelated group.
 */
export function inferRelationTaxonomy(rel = {}, topic = null) {
  if (rel.principle && rel.application) {
    const pId = typeof rel.principle === "object" ? rel.principle.id : rel.principle;
    const aId = typeof rel.application === "object" ? rel.application.id : rel.application;
    return { principleId: pId, applicationId: aId };
  }

  const key = baseIdOf(rel.masteryId || rel.id);
  if (key && INDEX.has(key)) return INDEX.get(key);

  if (topic?.varsDb && (rel.baseFormula || rel.formula)) {
    const tax = resolveResult(classifyFamily(rel, topic.varsDb), subjectOf(topic));
    if (key) INDEX.set(key, tax);
    return tax;
  }
  return null;
}

/**
 * Returns the resolved taxonomy for a relation or step object, or null if unknown.
 */
export function getRelationTaxonomy(rel = {}, topic = null) {
  if (!rel) return null;
  if (topic && topic.varsDb && topic.relations) registerTopicTaxonomy(topic);
  return inferRelationTaxonomy(rel, topic);
}
