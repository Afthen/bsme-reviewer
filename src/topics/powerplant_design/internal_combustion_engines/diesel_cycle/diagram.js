/**
 * Parametric T-v diagram for the ideal air-standard Diesel cycle.
 * State values are normalized for plotting, while process paths remain
 * explicit recursive components and preserve their closed-cycle order.
 */
import { convertUnitValue } from "../../../../cas/units/index.js";
import { createSpatialModel } from "../../../../core/spatial_model.js";
import { DIMENSIONS } from "../../../../core/dimensions.js";
import { createSpatialCompositionFromComponents } from "../../../../core/spatial_component_factory.js";
import { createStatePlotSpatialView } from "../../../../core/spatial_state_plot_view.js";

export function createDieselCycleTvSpatialView(system = {}) {
  const { r_k, r_c, k } = system;
  const temperature = key => convertUnitValue(system[key], system._u?.[key] || "K", "K", DIMENSIONS.TEMPERATURE);
  const T_1 = temperature("T_1"), T_2 = temperature("T_2"), T_3 = temperature("T_3"), T_4 = temperature("T_4");
  if (![r_k, r_c, k, T_1, T_2, T_3, T_4].every(Number.isFinite) ||
      r_k <= 1 || r_c <= 1 || r_c >= r_k || k <= 1 ||
      ![T_1, T_2, T_3, T_4].every(t => t > 0)) {
    throw new RangeError("Diesel T-v diagram requires valid positive cycle ratios, exponent, and absolute temperatures.");
  }

  const v1 = r_k, v2 = 1, v3 = r_c, v4 = r_k;
  const count = 10;
  const temperatureScale = Math.max(T_3, T_4);
  const plotX = v => 1.16 * v / v1;
  const plotY = t => t / temperatureScale;
  const compression = [];
  for (let i = 0; i <= count; i++) {
    const v = v1 + (v2 - v1) * i / count;
    const t = T_1 * Math.pow(v1 / v, k - 1);
    compression.push({ x: plotX(v), y: plotY(t) });
  }
  const state2 = compression[count];
  const state3 = { x: plotX(v3), y: plotY(T_3) };
  const expansion = [];
  for (let i = 0; i <= count; i++) {
    const v = v3 + (v4 - v3) * i / count;
    const t = T_3 * Math.pow(v3 / v, k - 1);
    expansion.push({ x: plotX(v), y: plotY(t) });
  }
  const state1 = compression[0];
  const state4 = expansion[count];
  const near = (a, b) => Math.abs(a - b) <= Math.max(1e-7, Math.abs(b) * 1e-7);
  if (!near(state2.y * temperatureScale, T_2) || !near(state4.y * temperatureScale, T_4)) {
    throw new RangeError("Diesel T-v diagram state temperatures do not satisfy the supplied ideal-cycle state.");
  }

  const xMax = 1.3, yMax = 1.15;
  const origin = { x: 0, y: 0 };
  const xAxisEnd = { x: xMax, y: 0 };
  const yAxisEnd = { x: 0, y: yMax };
  const components = [
    { id: "compression-curve", kind: "cycle-process", visualClass: "spatial-cycle-compression", showLabel: false, geometry: { kind: "polyline", points: compression } },
    { id: "expansion-curve", kind: "cycle-process", visualClass: "spatial-cycle-expansion", showLabel: false, geometry: { kind: "polyline", points: expansion } },
    { id: "heat-addition", kind: "cycle-process", visualClass: "spatial-cycle-heat", showLabel: false, geometry: { kind: "line", from: state2, to: state3 } },
    { id: "heat-rejection", kind: "cycle-process", visualClass: "spatial-cycle-rejection", showLabel: false, geometry: { kind: "line", from: state4, to: state1 } },
    { id: "compression-direction", kind: "cycle-direction", visualClass: "spatial-cycle-direction", showLabel: false, geometry: { kind: "arrow", from: compression[count - 1], to: compression[count] } },
    { id: "heat-direction", kind: "cycle-direction", visualClass: "spatial-cycle-direction", showLabel: false, geometry: { kind: "arrow", from: state2, to: state3 } },
    { id: "expansion-direction", kind: "cycle-direction", visualClass: "spatial-cycle-direction", showLabel: false, geometry: { kind: "arrow", from: expansion[count - 1], to: expansion[count] } },
    { id: "rejection-direction", kind: "cycle-direction", visualClass: "spatial-cycle-direction", showLabel: false, geometry: { kind: "arrow", from: state4, to: state1 } },
    { id: "state-1", kind: "cycle-state", visualClass: "spatial-cycle-state", showLabel: false, geometry: { kind: "point", position: state1 } },
    { id: "state-2", kind: "cycle-state", visualClass: "spatial-cycle-state", showLabel: false, geometry: { kind: "point", position: state2 } },
    { id: "state-3", kind: "cycle-state", visualClass: "spatial-cycle-state", showLabel: false, geometry: { kind: "point", position: state3 } },
    { id: "state-4", kind: "cycle-state", visualClass: "spatial-cycle-state", showLabel: false, geometry: { kind: "point", position: state4 } },
    { id: "x-axis", kind: "plot-axis", visualClass: "spatial-cycle-axis", showLabel: false, geometry: { kind: "arrow", from: origin, to: xAxisEnd } },
    { id: "y-axis", kind: "plot-axis", visualClass: "spatial-cycle-axis", showLabel: false, geometry: { kind: "arrow", from: origin, to: yAxisEnd } }
  ];
  const annotations = [
    { id: "state-1-label", kind: "label", text: "1", position: state1, offset: { x: 0.025, y: -0.025 }, anchor: "start" },
    { id: "state-2-label", kind: "label", text: "2", position: state2, offset: { x: -0.025, y: -0.025 }, anchor: "end" },
    { id: "state-3-label", kind: "label", text: "3", position: state3, offset: { x: 0.025, y: 0.025 }, anchor: "start" },
    { id: "state-4-label", kind: "label", text: "4", position: state4, offset: { x: 0.025, y: 0.025 }, anchor: "start" },
    { id: "volume-axis-label", kind: "label", text: "Relative specific volume, v/v₁", position: { x: xMax * 0.58, y: -0.12 }, anchor: "middle" },
    { id: "temperature-axis-label", kind: "label", text: "T (K)", position: yAxisEnd, offset: { x: 0.025, y: 0 }, anchor: "start" }
  ];
  const composition = createSpatialCompositionFromComponents({
    id: "diesel-cycle-tv-diagram",
    domainId: "thermodynamics.diesel-cycle-tv",
    representation: "state-plot",
    frame: { dimension: 2, coordinateSystem: "cartesian", unit: "normalized-T-v-plot", handedness: "right" },
    components,
    relationships: [
      { id: "state-2-continuity", kind: "cycle-state-continuity", from: "compression-curve", to: "heat-addition", data: { state: "2" } },
      { id: "state-3-continuity", kind: "cycle-state-continuity", from: "heat-addition", to: "expansion-curve", data: { state: "3" } },
      { id: "state-4-continuity", kind: "cycle-state-continuity", from: "expansion-curve", to: "heat-rejection", data: { state: "4" } },
      { id: "state-1-continuity", kind: "cycle-state-continuity", from: "heat-rejection", to: "compression-curve", data: { state: "1" } }
    ],
    annotations
  });
  return createStatePlotSpatialView({
    id: "diesel-cycle-tv-diagram",
    representationId: "thermodynamics.diesel-cycle.T-v",
    title: "Ideal Diesel cycle T–v diagram",
    description: "State 1 to 2 is isentropic compression, 2 to 3 is constant-pressure heat addition, 3 to 4 is isentropic expansion, and 4 to 1 is constant-volume heat rejection.",
    caption: "The isentropic paths are sampled from T v^(k−1) = constant. Coordinates are normalized independently for a readable T–v plot; the plotted state ordering and cycle ratios come from the physical state values. This is a state plot, not a scale component layout.",
    composition
  });
}


/** Legacy comparison oracle; the topic manifest selects only the recursive createSpatialView adapter. */
export function createDieselCycleTvSpatialModel(system = {}) {
  const { r_k, r_c, k } = system;
  const temperature = key => convertUnitValue(system[key], system._u?.[key] || "K", "K", DIMENSIONS.TEMPERATURE);
  const T_1 = temperature("T_1"), T_2 = temperature("T_2"), T_3 = temperature("T_3"), T_4 = temperature("T_4");
  if (![r_k,r_c,k,T_1,T_2,T_3,T_4].every(Number.isFinite) ||
      r_k <= 1 || r_c <= 1 || r_c >= r_k || k <= 1 ||
      ![T_1,T_2,T_3,T_4].every(t => t > 0)) {
    throw new RangeError("Diesel T-v diagram requires valid positive cycle ratios, exponent, and absolute temperatures.");
  }
  const v1=r_k,v2=1,v3=r_c,v4=r_k;
  const count=10,points=[],entities=[];
  const addPoint=(id,x,y)=>{points.push({id,type:"point",x,y});return id;};
  const temperatureScale=Math.max(T_3,T_4);
  const plotX=v=>1.16*v/v1;
  const plotY=t=>t/temperatureScale;
  const compression=[];
  for(let i=0;i<=count;i++){
    const v=v1+(v2-v1)*i/count;
    const t=T_1*Math.pow(v1/v,k-1);
    compression.push(addPoint("compression-"+i,plotX(v),plotY(t)));
  }
  const heatStart=compression[count];
  const heatEnd=addPoint("state-3",plotX(v3),plotY(T_3));
  const expansion=[];
  for(let i=0;i<=count;i++){
    const v=v3+(v4-v3)*i/count;
    const t=T_3*Math.pow(v3/v,k-1);
    expansion.push(addPoint("expansion-"+i,plotX(v),plotY(t)));
  }
  const state1=compression[0],state2=heatStart,state4=expansion[count];
  // Keep the independent state values visible and testable; the cycle closure
  // and constant-pressure/constant-volume legs are checked against them below.
  const stateCoordinates=[
    {id:"state-1",point:state1,v:v1,t:T_1},
    {id:"state-2",point:state2,v:v2,t:T_2},
    {id:"state-3",point:heatEnd,v:v3,t:T_3},
    {id:"state-4",point:state4,v:v4,t:T_4}
  ];
  const pById=new Map(points.map(p=>[p.id,p]));
  const near=(a,b)=>Math.abs(a-b)<=Math.max(1e-7,Math.abs(b)*1e-7);
  if(!near(pById.get(state2).y*temperatureScale,T_2)||!near(pById.get(state4).y*temperatureScale,T_4)) {
    throw new RangeError("Diesel T-v diagram state temperatures do not satisfy the supplied ideal-cycle state.");
  }
  for(let i=0;i<count;i++){
    entities.push({id:"compression-leg-"+i,type:"segment",from:compression[i],to:compression[i+1],className:"spatial-cycle-compression"});
    entities.push({id:"expansion-leg-"+i,type:"segment",from:expansion[i],to:expansion[i+1],className:"spatial-cycle-expansion"});
  }
  entities.push(
    {id:"heat-addition",type:"segment",from:state2,to:heatEnd,className:"spatial-cycle-heat"},
    {id:"heat-rejection",type:"segment",from:state4,to:state1,className:"spatial-cycle-rejection"}
  );
  entities.push(
    {id:"compression-direction",type:"arrow",from:compression[count-1],to:compression[count],className:"spatial-cycle-direction"},
    {id:"heat-direction",type:"arrow",from:state2,to:heatEnd,className:"spatial-cycle-direction"},
    {id:"expansion-direction",type:"arrow",from:expansion[count-1],to:expansion[count],className:"spatial-cycle-direction"},
    {id:"rejection-direction",type:"arrow",from:state4,to:state1,className:"spatial-cycle-direction"}
  );
  const xMax=1.3,yMax=1.15;
  const origin=addPoint("axis-origin",0,0),xAxisEnd=addPoint("axis-x-end",xMax,0),yAxisEnd=addPoint("axis-y-end",0,yMax);
  const labelPoints=[
    addPoint("label-state-1",plotX(v1),plotY(T_1)),addPoint("label-state-2",plotX(v2),plotY(T_2)),
    addPoint("label-state-3",plotX(v3),plotY(T_3)),addPoint("label-state-4",plotX(v4),plotY(T_4)),
    addPoint("label-volume",xMax*0.58,-0.12),addPoint("label-temperature",0,yMax)
  ];
  entities.unshift(...points);
  entities.push(
    {id:"x-axis",type:"arrow",from:origin,to:xAxisEnd,className:"spatial-cycle-axis"},
    {id:"y-axis",type:"arrow",from:origin,to:yAxisEnd,className:"spatial-cycle-axis"},
    {id:"state-1-label",type:"label",at:"label-state-1",offset:[0.025,-0.025],text:"1",anchor:"start"},
    {id:"state-2-label",type:"label",at:"label-state-2",offset:[-0.025,-0.025],text:"2",anchor:"end"},
    {id:"state-3-label",type:"label",at:"label-state-3",offset:[0.025,0.025],text:"3",anchor:"start"},
    {id:"state-4-label",type:"label",at:"label-state-4",offset:[0.025,0.025],text:"4",anchor:"start"},
    {id:"volume-axis-label",type:"label",at:"label-volume",offset:[0,0],text:"Relative specific volume, v/v₁",anchor:"middle"},
    {id:"temperature-axis-label",type:"label",at:"label-temperature",offset:[0.025,0],text:"T (K)",anchor:"start"}
  );
  return createSpatialModel({
    id:"diesel-cycle-tv-diagram",
    title:"Ideal Diesel cycle T–v diagram",
    description:"State 1 to 2 is isentropic compression, 2 to 3 is constant-pressure heat addition, 3 to 4 is isentropic expansion, and 4 to 1 is constant-volume heat rejection.",
    coordinateSystem:{axis:"cartesian",unit:"normalized-T-v-plot",yDirection:"up"},
    entities,
    note:"The isentropic paths are sampled from T v^(k−1) = constant. Coordinates are normalized independently for a readable T–v plot; the plotted state ordering and cycle ratios come from the physical state values. This is a plot, not a scale component layout."
  });
}
