import { createHierarchicalDagStrategy, createPhysicalPreservationStrategy, resolveSpatialLayout, validateSpatialProjection } from "../../src/core/spatial/spatial_layout.js";
import type { SpatialLayoutStrategy, SpatialProjection } from "../../src/core/spatial/spatial_layout.js";
const projection: SpatialProjection = { schemaVersion:1,id:"typed-layout",validation:{status:"valid",validatorId:"domain",version:"1"},representation:{id:"process",semanticClass:"schematic-topology"},frame:{dimension:2,coordinateSystem:"cartesian",unit:"m"},nodes:[{id:"a",size:{width:20,height:10}},{id:"b",size:{width:20,height:10}}],edges:[{id:"ab",from:"a",to:"b",directed:true}] };
const strategy:SpatialLayoutStrategy=createHierarchicalDagStrategy(); const physical=createPhysicalPreservationStrategy(); const valid:true=validateSpatialProjection(projection); const result=resolveSpatialLayout(projection,{strategies:[strategy],requiredFeatures:["routes-every-edge"],configuration:{gapX:80}}); void physical;void valid;void result;
// @ts-expect-error Strategy dimensions must be numeric.
const invalid:SpatialLayoutStrategy={...strategy,capabilities:{...strategy.capabilities,dimensions:["two"]}}; void invalid;
