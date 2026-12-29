import { PhysicalDomainError } from "../../src/core/physics/physical_constraints.js";
import type {
  LinearConstraintTerm,
  LinearPhysicalConstraint,
  PhysicalConstraint,
  PhysicalRelation,
  PhysicalState,
  PhysicalTopic,
  PhysicalVariableDatabase,
  PhysicalVariableMetadata,
  PhysicalViolation,
  RelationOperator,
  RelationalPhysicalConstraint,
  VariableDomainConstraint
} from "../../src/core/physics/physical_constraints.js";

const domain = { min: 0, minInclusive: false, max: 10 } as const;
const metadata: PhysicalVariableMetadata = {
  name: "Length",
  unit: "m",
  dimension: "length",
  domain
};
const database: PhysicalVariableDatabase = { length: metadata };
const state: PhysicalState = { length: 2, _u: { length: "cm" } };

const linear: LinearPhysicalConstraint = {
  type: "linear",
  terms: [
    { variable: "length", coefficient: 1 },
    { variable: "otherLength", coefficient: -1 }
  ],
  equals: 0,
  tolerance: 1e-9
};
const variable: VariableDomainConstraint = {
  type: "variable",
  variable: "length",
  domain
};
const relational: RelationalPhysicalConstraint = {
  type: "relational",
  left: "length",
  operator: "<=",
  rightVariable: "otherLength",
  rightFactor: 1
};
const constraints: readonly PhysicalConstraint[] = [linear, variable, relational];
const relation: PhysicalRelation = { id: "typed-relation", constraints };
const topic: PhysicalTopic = {
  id: "typed-topic",
  title: "Typed topic",
  constraints
};
const violation: PhysicalViolation = {
  reason: "unit-conversion-failed",
  value: "invalid",
  activeUnit: "unknown",
  canonicalUnit: "m",
  cause: "unsupported unit"
};
const error = new PhysicalDomainError("Invalid physical state", violation);

type IsAssignable<Source, Target> =
  [Source] extends [Target] ? true : false;
type ExpectFalse<Value extends false> = Value;
type InvalidOperatorIsRejected =
  ExpectFalse<IsAssignable<"~=", RelationOperator>>;
type InvalidRelationalConstraintIsRejected =
  ExpectFalse<IsAssignable<
    { left: string; operator: "~="; right: number },
    RelationalPhysicalConstraint
  >>;
type InvalidLinearTermIsRejected =
  ExpectFalse<IsAssignable<
    { variable: string; coefficient: string },
    LinearConstraintTerm
  >>;

void [
  database,
  state,
  relation,
  topic,
  error,
  constraints
];
