/**
 * Demand hierarchy topology and explicit-stack preorder projection.
 * Stable node IDs and parent-child identity are separate from generated equation keys.
 */

export interface DemandNodeInput {
  readonly id?: string;
  readonly name?: string;
  readonly children?: readonly DemandNodeInput[];
  readonly peakLoad?: number;
}

export interface DemandHierarchyNode {
  readonly index: number;
  readonly id: string;
  readonly name: string;
  readonly source: DemandNodeInput;
  readonly parentIndex: number | null;
  readonly childIndexes: readonly number[];
}

export interface FlattenedDemandHierarchy {
  readonly nodes: readonly DemandHierarchyNode[];
}

interface MutableDemandNode {
  index: number;
  id: string;
  name: string;
  source: DemandNodeInput;
  parentIndex: number | null;
  childIndexes: number[];
}

interface DemandStackFrame {
  node: DemandNodeInput;
  parentIndex: number | null;
  exiting: boolean;
}

export const DEFAULT_DEMAND_HIERARCHY: DemandNodeInput = Object.freeze({
  id: "power_station",
  name: "Central Power Station",
  children: Object.freeze([
    Object.freeze({
      id: "substation_a",
      name: "Substation A",
      children: Object.freeze([
        Object.freeze({ id: "feeder_a1", name: "Feeder A-1" }),
        Object.freeze({ id: "feeder_a2", name: "Feeder A-2" }),
        Object.freeze({ id: "feeder_a3", name: "Feeder A-3" }),
        Object.freeze({ id: "feeder_a4", name: "Feeder A-4" })
      ])
    }),
    Object.freeze({
      id: "substation_b",
      name: "Substation B",
      children: Object.freeze([
        Object.freeze({ id: "feeder_b1", name: "Feeder B-1" }),
        Object.freeze({ id: "feeder_b2", name: "Feeder B-2" }),
        Object.freeze({ id: "feeder_b3", name: "Feeder B-3" }),
        Object.freeze({ id: "feeder_b4", name: "Feeder B-4" }),
        Object.freeze({ id: "feeder_b5", name: "Feeder B-5" }),
        Object.freeze({ id: "feeder_b6", name: "Feeder B-6" })
      ])
    })
  ])
});

export function flattenDemandHierarchy(root: DemandNodeInput): FlattenedDemandHierarchy {
  if (!root || typeof root !== "object" || Array.isArray(root)) {
    throw new TypeError("A demand hierarchy requires an object root node.");
  }

  const nodes: MutableDemandNode[] = [];
  const active = new WeakSet<DemandNodeInput>();
  const visited = new WeakSet<DemandNodeInput>();
  const indexes = new Map<string, number>();
  const stack: DemandStackFrame[] = [{ node: root, parentIndex: null, exiting: false }];

  while (stack.length > 0) {
    const frame = stack.pop();
    if (!frame) break;
    const { node, parentIndex, exiting } = frame;

    if (exiting) {
      active.delete(node);
      continue;
    }
    if (!node || typeof node !== "object" || Array.isArray(node)) {
      throw new TypeError("Every demand hierarchy node must be an object.");
    }
    if (active.has(node)) {
      throw new TypeError("Demand hierarchies cannot contain cycles.");
    }
    if (visited.has(node)) {
      throw new TypeError("A demand node cannot have multiple parents.");
    }
    if (typeof node.id !== "string" || node.id.length === 0) {
      throw new TypeError("Every demand hierarchy node requires a stable non-empty id.");
    }
    if (typeof node.name !== "string" || node.name.length === 0) {
      throw new TypeError("Every demand hierarchy node requires a display name.");
    }
    if (indexes.has(node.id)) {
      throw new TypeError("Duplicate demand hierarchy node id [" + node.id + "].");
    }
    if (node.children !== undefined &&
        (!Array.isArray(node.children) || node.children.length === 0)) {
      throw new TypeError("A non-leaf demand node must have a non-empty children array.");
    }

    active.add(node);
    visited.add(node);
    const index: number = nodes.length;
    indexes.set(node.id, index);
    nodes.push({
      index,
      id: node.id,
      name: node.name,
      source: node,
      parentIndex,
      childIndexes: []
    });
    if (parentIndex !== null) {
      const parent = nodes[parentIndex];
      if (!parent) throw new TypeError("Demand hierarchy parent node is missing.");
      parent.childIndexes.push(index);
    }

    stack.push({ node, parentIndex, exiting: true });
    const children = node.children || [];
    for (let child = children.length - 1; child >= 0; child--) {
      stack.push({
        node: children[child]!,
        parentIndex: index,
        exiting: false
      });
    }
  }

  return Object.freeze({
    nodes: Object.freeze(nodes.map(node => Object.freeze({
      ...node,
      childIndexes: Object.freeze(node.childIndexes)
    })))
  });
}
