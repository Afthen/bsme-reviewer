/**
 * Demand hierarchy topology and explicit-stack preorder projection.
 * Stable node IDs and parent-child identity are separate from generated equation keys.
 */

export const DEFAULT_DEMAND_HIERARCHY = Object.freeze({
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

export const BOARD_DEMAND_HIERARCHY = Object.freeze({
  id: "power_station",
  name: "Central Power Station",
  peakLoad: 12000,
  children: Object.freeze([
    Object.freeze({
      id: "substation_a",
      name: "Substation A",
      peakLoad: 6000,
      children: Object.freeze([
        Object.freeze({ id: "feeder_a1", name: "Feeder A-1", peakLoad: 1700 }),
        Object.freeze({ id: "feeder_a2", name: "Feeder A-2", peakLoad: 1800 }),
        Object.freeze({ id: "feeder_a3", name: "Feeder A-3", peakLoad: 2800 }),
        Object.freeze({ id: "feeder_a4", name: "Feeder A-4", peakLoad: 600 })
      ])
    }),
    Object.freeze({
      id: "substation_b",
      name: "Substation B",
      peakLoad: 9000,
      children: Object.freeze([
        Object.freeze({ id: "feeder_b1", name: "Feeder B-1", peakLoad: 620 }),
        Object.freeze({ id: "feeder_b2", name: "Feeder B-2", peakLoad: 1500 }),
        Object.freeze({ id: "feeder_b3", name: "Feeder B-3", peakLoad: 1000 }),
        Object.freeze({ id: "feeder_b4", name: "Feeder B-4", peakLoad: 2900 }),
        Object.freeze({ id: "feeder_b5", name: "Feeder B-5", peakLoad: 2200 }),
        Object.freeze({ id: "feeder_b6", name: "Feeder B-6", peakLoad: 3000 })
      ])
    })
  ])
});

export function flattenDemandHierarchy(root) {
  if (!root || typeof root !== "object" || Array.isArray(root)) {
    throw new TypeError("A demand hierarchy requires an object root node.");
  }

  const nodes = [];
  const active = new WeakSet();
  const visited = new WeakSet();
  const indexes = new Map();
  const stack = [{ node: root, parentIndex: null, exiting: false }];

  while (stack.length > 0) {
    const frame = stack.pop();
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
    const index = nodes.length;
    indexes.set(node.id, index);
    nodes.push({
      index,
      id: node.id,
      name: node.name,
      source: node,
      parentIndex,
      childIndexes: []
    });
    if (parentIndex !== null) nodes[parentIndex].childIndexes.push(index);

    stack.push({ node, parentIndex, exiting: true });
    const children = node.children || [];
    for (let child = children.length - 1; child >= 0; child--) {
      stack.push({
        node: children[child],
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
