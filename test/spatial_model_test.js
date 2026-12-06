import test from "node:test";
import assert from "node:assert/strict";
import { withSeededRandom } from "./matrix_helpers.js";
import { createSpatialModel, validateSpatialModel, getSpatialBounds, projectSpatialModel, solveSpatialModel } from "../src/core/spatial_model.js";
import { generateProblem } from "../src/core/problem_gen.js";
import { createShaftBearingSpanSpatialView } from "../src/topics/machine_design/shafting/rigidity_deflection/diagram.js";
import { createShaftRigidityDeflectionSystem } from "../src/topics/machine_design/shafting/rigidity_deflection/system.js";
import { convertUnitValue } from "../src/cas/units/index.js";
import { DIMENSIONS } from "../src/core/dimensions.js";
import { createBevelGearSpatialView } from "../src/topics/machine_design/bevel_gears/diagram.js";
import { createBevelGearSystem } from "../src/topics/machine_design/bevel_gears/system.js";
import { createBoilerProcessSpatialModel } from "../src/topics/powerplant_design/steam_power_plants/boiler/diagram.js";
import { createBoilerSystem } from "../src/topics/powerplant_design/steam_power_plants/boiler/system.js";
import { createBraytonPlantSpatialModel } from "../src/topics/powerplant_design/gas_turbine_power_plants/brayton_ideal/diagram.js";
import { createIdealBraytonSystem } from "../src/topics/powerplant_design/gas_turbine_power_plants/brayton_ideal/system.js";
import { createDieselCycleTvSpatialView } from "../src/topics/powerplant_design/internal_combustion_engines/diesel_cycle/diagram.js";
import { createDieselCycleSystem } from "../src/topics/powerplant_design/internal_combustion_engines/diesel_cycle/system.js";
import { createOpenFeedwaterSpatialModel } from "../src/topics/powerplant_design/steam_power_plants/feedwater_heaters/open_feedwater_heater/diagram.js";
import { createOpenFeedwaterSystem } from "../src/topics/powerplant_design/steam_power_plants/feedwater_heaters/open_feedwater_heater/system.js";
import { createClosedFeedwaterSpatialModel } from "../src/topics/powerplant_design/steam_power_plants/feedwater_heaters/closed_feedwater_heater/diagram.js";
import { createClosedFeedwaterSystem } from "../src/topics/powerplant_design/steam_power_plants/feedwater_heaters/closed_feedwater_heater/system.js";
import { createPowerplantEnergyBalanceSpatialModel } from "../src/topics/powerplant_design/plant_operation/energy_balance/diagram.js";
import { createPowerplantEnergyBalanceSystem } from "../src/topics/powerplant_design/plant_operation/energy_balance/system.js";
import { createCombustionSpatialModel } from "../src/topics/powerplant_design/fuel_and_combustion/combustion/diagram.js";
import { createCombustionRecursiveSpatialView } from "../src/topics/powerplant_design/fuel_and_combustion/combustion/spatial_composition.js";
import { createCombustionSystem } from "../src/topics/powerplant_design/fuel_and_combustion/combustion/system.js";
import { createWindPowerSpatialModel } from "../src/topics/powerplant_design/renewable_power_plants/wind_powerplant/diagram.js";
import { createWindPowerSystem } from "../src/topics/powerplant_design/renewable_power_plants/wind_powerplant/system.js";
import { createChimneySpatialModel } from "../src/topics/powerplant_design/steam_power_plants/chimney/diagram.js";
import { createChimneySystem } from "../src/topics/powerplant_design/steam_power_plants/chimney/system.js";
import { createChimneyRecursiveSpatialView, deriveChimneyDraftOracle } from "../src/topics/powerplant_design/steam_power_plants/chimney/spatial_composition.js";
import { createActualBraytonSystem } from "../src/topics/powerplant_design/gas_turbine_power_plants/actual_brayton/system.js";
import { actualBraytonTopic } from "../src/topics/powerplant_design/gas_turbine_power_plants/actual_brayton/index.js";
import { idealBraytonTopic } from "../src/topics/powerplant_design/gas_turbine_power_plants/brayton_ideal/index.js";
import { createBraytonRecursiveSpatialView } from "../src/topics/powerplant_design/gas_turbine_power_plants/brayton_ideal/spatial_composition.js";
import { createWindPowerRecursiveSpatialView } from "../src/topics/powerplant_design/renewable_power_plants/wind_powerplant/spatial_composition.js";

test("spatial model validates referenced geometry and immutable source data",()=>{
  const input={id:"line",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},entities:[
    {id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:100,y:0},{id:"ab",type:"segment",from:"a",to:"b"}
  ],constraints:[{type:"horizontal",a:"a",b:"b"},{type:"distance",a:"a",b:"b",value:100}]};
  const model=createSpatialModel(input);
  assert.equal(validateSpatialModel(model),true);
  assert.ok(Object.isFrozen(model));
  assert.equal(input.entities[0].x,0);
});
test("spatial constraints reject false alignment, distance, and point references",()=>{
  const base={id:"bad",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},entities:[
    {id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:10,y:1}
  ]};
  assert.throws(()=>createSpatialModel({...base,constraints:[{type:"horizontal",a:"a",b:"b"}]}),/constraint \[horizontal\] failed/);
  assert.throws(()=>createSpatialModel({...base,constraints:[{type:"distance",a:"a",b:"b",value:10}]}),/constraint \[distance\] failed/);
  assert.throws(()=>createSpatialModel({...base,constraints:[{type:"vertical",a:"missing",b:"b"}]}),/must resolve to a point/);
});
test("world-to-screen projection preserves the same scale on both planar axes",()=>{
  const model=createSpatialModel({id:"rectangle",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},entities:[
    {id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:100,y:0},{id:"c",type:"point",x:100,y:50},{id:"d",type:"point",x:0,y:50},
    {id:"outline",type:"polygon",points:["a","b","c","d"]}
  ]});
  const projection=projectSpatialModel(model,{width:800,height:400,padding:20});
  const a=projection.toScreen(0,0),b=projection.toScreen(100,0),c=projection.toScreen(100,50);
  const sx=Math.abs(b.x-a.x)/100,sy=Math.abs(c.y-b.y)/50;
  assert.ok(Math.abs(sx-sy)<1e-12, "projection must not distort physical aspect ratio");
  assert.deepEqual(getSpatialBounds(model),{minX:0,minY:0,maxX:100,maxY:50,width:100,height:50});
});
test("shaft-span recursive physical view preserves L=a+b in SI and US display systems",()=>{
  for(const mode of ["SI","US"]){
    const system=createShaftRigidityDeflectionSystem({sys:mode});
    const view=createShaftBearingSpanSpatialView(system);
    const nodes=new Map(view.projection.nodes.map(node=>[node.id,node]));
    const toMm=(key)=>convertUnitValue(system[key],system._u[key],"mm",DIMENSIONS.LENGTH);
    assert.ok(Math.abs(nodes.get("shaft").geometry.to.x-toMm("L"))<1e-7);
    assert.ok(Math.abs(nodes.get("load").geometry.from.x-toMm("a"))<1e-7);
    assert.ok(Math.abs(toMm("a")+toMm("b")-toMm("L"))<1e-7);
    assert.equal(view.layout.strategy.id,"spatial.physical.preserve-geometry");
    assert.deepEqual(view.projection.annotations.filter(item=>item.kind==="dimension").map(item=>item.label).sort(),["L","a","b"]);
    assert.ok(view.composition.definitions.some(definition=>definition.id==="definition-support-a"));
    assert.equal(nodes.get("shaft").visualClass,"spatial-beam");
    assert.equal(nodes.get("support-a").visualClass,"spatial-support");
  }
});
test("shaft-span recursive physical view rejects a geometrically inconsistent state",()=>{
  const system=createShaftRigidityDeflectionSystem({sys:"SI"});
  assert.throws(()=>createShaftBearingSpanSpatialView({...system,b:system.b+10}),/L = a \+ b/);
});

test("constraint propagation solves explicitly determined 2D coordinates without guessing",()=>{
  const solved=solveSpatialModel({
    id:"solved-chain",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},
    entities:[
      {id:"a",type:"point",x:0,y:0},
      {id:"b",type:"point",x:null,y:null},
      {id:"c",type:"point",x:null,y:null},
      {id:"ab",type:"segment",from:"a",to:"b"},
      {id:"bc",type:"segment",from:"b",to:"c"}
    ],
    constraints:[
      {type:"offset",a:"a",b:"b",dx:100,dy:50},
      {type:"distance",a:"b",b:"c",value:80,angle:0}
    ]
  });
  const points=new Map(solved.entities.filter(e=>e.type==="point").map(e=>[e.id,e]));
  assert.deepEqual({x:points.get("b").x,y:points.get("b").y},{x:100,y:50});
  assert.ok(Math.abs(points.get("c").x-180)<1e-9);
  assert.ok(Math.abs(points.get("c").y-50)<1e-9);
});
test("constraint propagation rejects underdetermined geometry instead of inventing coordinates",()=>{
  assert.throws(()=>solveSpatialModel({
    id:"underdetermined",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},
    entities:[{id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:null,y:null}],
    constraints:[{type:"horizontal",a:"a",b:"b"}]
  }),/underdetermined/);
});
test("polygon topology rejects self-intersecting planar outlines",()=>{
  assert.throws(()=>createSpatialModel({
    id:"bow-tie",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},
    entities:[
      {id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:10,y:10},
      {id:"c",type:"point",x:0,y:10},{id:"d",type:"point",x:10,y:0},
      {id:"outline",type:"polygon",points:["a","b","c","d"]}
    ]
  }),/zero area|numerically unresolved area|self-intersects/);
});

test("randomized spur-gear pitch geometry remains tangent and dimensionally coherent in SI and US",async()=>{
  const {createSpurGearMeshSpatialModel}=await import("../src/topics/machine_design/spur_gears/diagram.js");
  const {createGroundTruthSystem}=await import("../src/topics/machine_design/spur_gears/system.js");
  for(const mode of ["SI","US"])for(const seed of [1,2,7,42,2026]){
    const system=withSeededRandom(seed,()=>createGroundTruthSystem({sys:mode}));
    const repeated=withSeededRandom(seed,()=>createGroundTruthSystem({sys:mode}));
    assert.deepEqual(system,repeated,"same seed must reproduce the same physical system");
    const model=createSpurGearMeshSpatialModel(system);
    const repeatedModel=createSpurGearMeshSpatialModel(repeated);
    assert.deepEqual(model,repeatedModel,"same physical system must reproduce the same spatial model");
    const points=new Map(model.entities.filter(e=>e.type==="point").map(p=>[p.id,p]));
    const circles=new Map(model.entities.filter(e=>e.type==="circle").map(e=>[e.id,e]));
    const r1=circles.get("pitch-circle-1").radius,r2=circles.get("pitch-circle-2").radius;
    const expectedR1=convertUnitValue(system.D_P1,system._u.D_P1,"mm",DIMENSIONS.LENGTH)/2;
    const expectedR2=convertUnitValue(system.D_P2,system._u.D_P2,"mm",DIMENSIONS.LENGTH)/2;
    assert.ok(Math.abs(r1-expectedR1)<1e-7,"pitch-circle 1 radius equals the independently converted pitch diameter / 2");
    assert.ok(Math.abs(r2-expectedR2)<1e-7,"pitch-circle 2 radius equals the independently converted pitch diameter / 2");
    const centerDistance=Math.hypot(points.get("center-2").x-points.get("center-1").x,points.get("center-2").y-points.get("center-1").y);
    assert.ok(Math.abs(centerDistance-r1-r2)<1e-6);
    assert.ok(Math.abs(points.get("pitch-point").x-r1)<1e-6);
    assert.ok(Math.abs(points.get("center-2").x-points.get("pitch-point").x-r2)<1e-6);
  }
});

test("straight bevel-gear recursive physical view preserves both pitch cones and their shared rolling generator in SI and US",()=>{
  for(const mode of ["SI","US"])for(const seed of [1,2,7,42,2026]){
    const system=withSeededRandom(seed,()=>createBevelGearSystem({sys:mode}));
    const view=createBevelGearSpatialView(system);
    const nodes=new Map(view.projection.nodes.map(node=>[node.id,node]));
    const lengthMm=key=>convertUnitValue(system[key],system._u[key],"mm",DIMENSIONS.LENGTH);
    const D1=lengthMm("D_P1"),D2=lengthMm("D_P2"),R=lengthMm("R"),b=lengthMm("b");
    const delta1=system.delta1*Math.PI/180,delta2=system.delta2*Math.PI/180;
    const referenceR1=D1/(2*Math.sin(delta1)),referenceR2=D2/(2*Math.sin(delta2));
    const near=(actual,expected,message)=>assert.ok(Math.abs(actual-expected)<1e-7,message+" (actual "+actual+", expected "+expected+")");
    near(R,referenceR1,"cone distance from pinion pitch diameter");
    near(R,referenceR2,"cone distance from gear pitch diameter");
    near(delta1+delta2,Math.PI/2,"right-angle shaft pitch-cone angle sum");
    assert.ok(b<=R/3+1e-7,"face width remains within the documented R/3 bound");
    const pinion=nodes.get("pinion-cone").geometry.points;
    const gear=nodes.get("gear-cone").geometry.points;
    const face=nodes.get("face-width").geometry;
    near(pinion[2].x,R*Math.cos(delta1),"outer pinion-generator x");
    near(pinion[2].y,R*Math.sin(delta1),"outer pinion-generator y");
    near(gear[2].x,R*Math.sin(delta2),"outer gear-generator x");
    near(gear[2].y,R*Math.cos(delta2),"outer gear-generator y");
    near(pinion[3].x,(R-b)*Math.cos(delta1),"inner pinion-generator x");
    near(pinion[3].y,(R-b)*Math.sin(delta1),"inner pinion-generator y");
    near(gear[3].x,(R-b)*Math.sin(delta2),"inner gear-generator x");
    near(gear[3].y,(R-b)*Math.cos(delta2),"inner gear-generator y");
    near(Math.hypot(pinion[2].x-gear[2].x,pinion[2].y-gear[2].y),0,"common outer rolling-generator endpoint");
    near(Math.hypot(pinion[3].x-gear[3].x,pinion[3].y-gear[3].y),0,"common inner rolling-generator endpoint");
    near(Math.hypot(face.to.x-face.from.x,face.to.y-face.from.y),b,"physical face width");
    assert.equal(view.layout.strategy.id,"spatial.physical.preserve-geometry");
    assert.equal(view.projection.nodes.filter(node=>node.geometry.kind==="polygon").length,2);
    assert.equal(nodes.get("pinion-cone").visualClass,"spatial-bevel-cone");
    assert.equal(nodes.get("gear-cone").visualClass,"spatial-bevel-cone-secondary");
  }
});

test("thick-walled cylinder section preserves concentric radii and true wall thickness in SI and US",async()=>{
  const {createThickWalledCylinderSpatialModel}=await import("../src/topics/machine_design/pressure_vessels/thick_walled_cylinders/diagram.js");
  const {createThickWalledCylindersSystem}=await import("../src/topics/machine_design/pressure_vessels/thick_walled_cylinders/system.js");
  for(const mode of ["SI","US"]){
    const system=createThickWalledCylindersSystem({sys:mode}),model=createThickWalledCylinderSpatialModel(system);
    const circles=new Map(model.entities.filter(e=>e.type==="circle").map(e=>[e.id,e]));
    const points=new Map(model.entities.filter(e=>e.type==="point").map(e=>[e.id,e]));
    const ri=convertUnitValue(system.r_i,system._u.r_i,"mm",DIMENSIONS.LENGTH);
    const ro=convertUnitValue(system.r_o,system._u.r_o,"mm",DIMENSIONS.LENGTH);
    const t=convertUnitValue(system.t,system._u.t,"mm",DIMENSIONS.LENGTH);
    assert.ok(Math.abs(circles.get("inner-circle").radius-ri)<1e-7);
    assert.ok(Math.abs(circles.get("outer-circle").radius-ro)<1e-7);
    assert.ok(Math.abs(points.get("outer-radius-end").x-points.get("inner-radius-end").x-t)<1e-7);
    assert.ok(Math.abs(ro-ri-t)<1e-7);
  }
});


test("polygon validation rejects non-adjacent vertex touches, collinear overlaps, and zero-length edges",()=>{
  const scene=(coords)=>({
    id:"adversarial-polygon",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},
    entities:[...coords.map(([x,y],i)=>({id:"p"+i,type:"point",x,y})),
      {id:"outline",type:"polygon",points:coords.map((_,i)=>"p"+i)}]
  });
  // A non-adjacent polygon vertex lies directly on the first edge.
  assert.throws(()=>createSpatialModel(scene([[0,0],[4,0],[4,4],[2,0],[0,4]])),/self-intersects/);
  // Non-adjacent edges overlap on a collinear interval.
  assert.throws(()=>createSpatialModel(scene([[0,0],[6,0],[6,4],[2,0],[4,0],[0,4]])),/self-intersects/);
  // Repeated consecutive vertices create a zero-length edge.
  assert.throws(()=>createSpatialModel(scene([[0,0],[4,0],[4,4],[0,4],[0,4]])),/zero-length edge/);
});


test("polygon topology tolerances preserve thin and translated valid geometry",()=>{
  const scene=(id,coords)=>({
    id,coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},
    entities:[...coords.map(([x,y],i)=>({id:"p"+i,type:"point",x,y})),
      {id:"outline",type:"polygon",points:coords.map((_,i)=>"p"+i)}]
  });
  assert.equal(validateSpatialModel(createSpatialModel(scene("thin-large",[[0,0],[1e12,0],[1e12,1],[0,1]]))),true);
  assert.equal(validateSpatialModel(createSpatialModel(scene("translated",[[1e12,1e12],[1e12+4,1e12],[1e12+4,1e12+4],[1e12,1e12+4]]))),true);
});


test("constraint tolerances reject translated false distances and degenerate directions",()=>{
  const translated={
    id:"translated-distance",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},
    entities:[{id:"a",type:"point",x:1e12,y:1e12},{id:"b",type:"point",x:1e12+100,y:1e12}],
    constraints:[{type:"distance",a:"a",b:"b",value:1}]
  };
  assert.throws(()=>createSpatialModel(translated),/constraint \[distance\] failed/);
  const base={
    id:"zero-direction",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},
    entities:[{id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:0,y:0},
      {id:"c",type:"point",x:0,y:1},{id:"d",type:"point",x:1,y:1}]
  };
  assert.throws(()=>createSpatialModel({...base,constraints:[{type:"parallel",a:"a",b:"b",c:"c",d:"d"}]}),/nonzero|non-zero/);
  assert.throws(()=>createSpatialModel({...base,constraints:[{type:"perpendicular",a:"a",b:"b",c:"c",d:"d"}]}),/nonzero|non-zero/);
});

test("constraint propagation is order-independent and rejects contradictory cycles",()=>{
  const solved=solveSpatialModel({
    id:"reverse-chain",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},
    entities:[{id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:null,y:null},{id:"c",type:"point",x:null,y:null}],
    constraints:[
      {type:"distance",a:"b",b:"c",value:80,angle:0},
      {type:"offset",a:"a",b:"b",dx:100,dy:50}
    ]
  });
  const points=new Map(solved.entities.filter(e=>e.type==="point").map(p=>[p.id,p]));
  assert.ok(Math.abs(points.get("c").x-180)<1e-8);
  assert.ok(Math.abs(points.get("c").y-50)<1e-8);
  assert.throws(()=>solveSpatialModel({
    id:"conflicting-cycle",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},
    entities:[{id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:null,y:null}],
    constraints:[{type:"offset",a:"a",b:"b",dx:10,dy:0},{type:"offset",a:"a",b:"b",dx:11,dy:0}]
  }),/conflicting spatial constraints/i);
});


test("adversarial structure rejects empty, duplicated, dangling, non-finite, and malformed entities",()=>{
  const base={id:"invalid",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"}};
  assert.throws(()=>createSpatialModel({...base,entities:[]}),/requires entities/);
  assert.throws(()=>createSpatialModel({...base,entities:[{id:"p",type:"point",x:0,y:0},{id:"p",type:"point",x:1,y:1}]}),/valid and unique/);
  assert.throws(()=>createSpatialModel({...base,entities:[{id:"p",type:"point",x:Infinity,y:0}]}),/must be finite/);
  assert.throws(()=>createSpatialModel({...base,entities:[{id:"bad",type:"unknown"}]}),/valid and unique/);
  assert.throws(()=>createSpatialModel({...base,entities:[{id:"p",type:"point",x:0,y:0},{id:"line",type:"segment",from:"p",to:"missing"}]}),/must resolve to a point/);
  assert.throws(()=>createSpatialModel({...base,entities:[{id:"p",type:"point",x:0,y:0},{id:"q",type:"point",x:1,y:0},{id:"d",type:"dimension",from:"p",to:"q",offset:NaN,label:"d"}]}),/finite offset/);
  assert.throws(()=>createSpatialModel({...base,entities:[{id:"p",type:"point",x:0,y:0},{id:"l",type:"label",at:"p",text:"bad",fontSize:Infinity}]}),/font size/);
  assert.throws(()=>createSpatialModel({...base,entities:[{id:"p",type:"point",x:0,y:0},{id:"q",type:"point",x:0,y:0},{id:"s",type:"segment",from:"p",to:"q"}]}),/Zero-length/);
  assert.throws(()=>createSpatialModel({...base,entities:[{id:"p",type:"point",x:0,y:0},{id:"c",type:"circle",center:"p",radius:-1}]}),/positive/);
});
test("scale-aware numeric validation preserves tiny and huge finite geometry",()=>{
  const tiny=createSpatialModel({
    id:"tiny",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},
    entities:[{id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:1e-12,y:0},
      {id:"ab",type:"segment",from:"a",to:"b"},{id:"micro-circle",type:"circle",center:"a",radius:1e-12}]
  });
  const tinyBounds=getSpatialBounds(tiny),tinyProjection=projectSpatialModel(tiny,{width:800,height:800,padding:20});
  assert.ok(Math.abs(tinyBounds.width-2e-12)<1e-24);
  assert.ok(Number.isFinite(tinyProjection.scale)&&tinyProjection.scale>0);
  const huge=createSpatialModel({
    id:"huge",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},
    entities:[{id:"a",type:"point",x:-1e150,y:0},{id:"b",type:"point",x:1e150,y:0},
      {id:"ab",type:"segment",from:"a",to:"b"},{id:"large-circle",type:"circle",center:"a",radius:1e149}]
  });
  const hugeProjection=projectSpatialModel(huge,{width:800,height:400,padding:20});
  assert.ok(Number.isFinite(hugeProjection.scale)&&hugeProjection.scale>0);
  assert.ok(Object.values(hugeProjection.toScreen(-1e150,0)).every(Number.isFinite));
  assert.throws(()=>getSpatialBounds(createSpatialModel({
    id:"overflow",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},
    entities:[{id:"a",type:"point",x:-1e308,y:0},{id:"b",type:"point",x:1e308,y:0}]
  })),/representable numeric range/);
});
test("constraint propagation rejects contradictions that appear only after earlier constraints resolve",()=>{
  assert.throws(()=>solveSpatialModel({
    id:"late-conflict",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},
    entities:[{id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:null,y:null},{id:"c",type:"point",x:null,y:null}],
    constraints:[
      {type:"offset",a:"a",b:"b",dx:1,dy:0},
      {type:"offset",a:"b",b:"c",dx:1,dy:0},
      {type:"offset",a:"a",b:"c",dx:3,dy:0}
    ]
  }),/Conflicting spatial constraints/);
});
test("reordered and redundant constraints resolve to the same independent coordinates",()=>{
  const entities=[{id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:null,y:null},
    {id:"c",type:"point",x:null,y:null},{id:"d",type:"point",x:null,y:null}];
  const constraints=[
    {type:"offset",a:"b",b:"c",dx:2,dy:0},
    {type:"offset",a:"c",b:"d",dx:0,dy:3},
    {type:"offset",a:"a",b:"b",dx:1,dy:0},
    {type:"offset",a:"a",b:"b",dx:1,dy:0}
  ];
  const make=items=>solveSpatialModel({id:"order-invariant",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},entities,constraints:items});
  const first=make(constraints),second=make([...constraints].reverse());
  const coords=model=>model.entities.filter(e=>e.type==="point").map(({id,x,y})=>({id,x,y}));
  assert.deepEqual(coords(first),coords(second));
  assert.deepEqual(coords(first),[
    {id:"a",x:0,y:0},{id:"b",x:1,y:0},{id:"c",x:3,y:0},{id:"d",x:3,y:3}
  ]);
});
test("directed distance constraints validate angle, not only magnitude",()=>{
  const base={id:"directed",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},entities:[
    {id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:0,y:10}
  ]};
  assert.equal(validateSpatialModel(createSpatialModel({...base,constraints:[{type:"distance",a:"a",b:"b",value:10,angle:Math.PI/2}]})),true);
  assert.throws(()=>createSpatialModel({...base,constraints:[{type:"distance",a:"a",b:"b",value:10,angle:0}]}),/constraint \[distance\] failed/);
});
test("parallel and perpendicular constraints reject zero-length directions",()=>{
  const entities=[
    {id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:10,y:0},
    {id:"c",type:"point",x:0,y:5},{id:"d",type:"point",x:10,y:5},
    {id:"e",type:"point",x:0,y:0},{id:"f",type:"point",x:0,y:10}
  ];
  const model={id:"direction-tests",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},entities};
  assert.equal(validateSpatialModel(createSpatialModel({...model,constraints:[{type:"parallel",a:"a",b:"b",c:"c",d:"d"}]})),true);
  assert.equal(validateSpatialModel(createSpatialModel({...model,constraints:[{type:"perpendicular",a:"a",b:"b",c:"e",d:"f"}]})),true);
  assert.throws(()=>createSpatialModel({...model,constraints:[{type:"parallel",a:"a",b:"a",c:"c",d:"d"}]}),/nonzero/);
});
test("translation, reflection, and uniform scaling preserve independent distances and normalized projection",()=>{
  const points=[[0,0],[100,0],[100,100],[0,100]];
  const make=(id,fn)=>createSpatialModel({id,coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},
    entities:[...points.map(([x,y],i)=>{const p=fn(x,y);return{id:"p"+i,type:"point",x:p[0],y:p[1]};}),
      {id:"outline",type:"polygon",points:["p0","p1","p2","p3"]}]});
  const base=make("base",(x,y)=>[x,y]);
  const translated=make("translated",(x,y)=>[x+1e9,y-1e9]);
  const scaled=make("scaled",(x,y)=>[x*1e6,y*1e6]);
  const reflected=make("reflected",(x,y)=>[-x,y]);
  const options={width:800,height:400,padding:20};
  const projections=[base,translated,scaled,reflected].map(m=>projectSpatialModel(m,options));
  const screen=model=>model.entities.filter(e=>e.type==="point").map(p=>projectSpatialModel(model,options).toScreen(p.x,p.y));
  const [s0,s1,s2,s3]=[base,translated,scaled,reflected].map(screen);
  for(let i=0;i<4;i++){
    assert.ok(Math.abs(s0[i].x-s1[i].x)<1e-5&&Math.abs(s0[i].y-s1[i].y)<1e-5);
    assert.ok(Math.abs(s0[i].x-s2[i].x)<1e-9&&Math.abs(s0[i].y-s2[i].y)<1e-9);
    assert.ok(Math.abs((options.width-s0[i].x)-s3[i].x)<1e-9&&Math.abs(s0[i].y-s3[i].y)<1e-9);
  }
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  assert.equal(dist(points[0],points[1]),dist([1e9,-1e9],[1e9+100,-1e9]));
  assert.equal(projections.length,4);
  const reversed=createSpatialModel({...base,entities:base.entities.map(e=>e.type==="polygon"?{...e,points:[...e.points].reverse()}:e)});
  const rotated=make("rotated",(x,y)=>[-y,x]);
  const area=model=>{
    const polygon=model.entities.find(e=>e.type==="polygon"),byId=new Map(model.entities.filter(e=>e.type==="point").map(p=>[p.id,p]));
    const ps=polygon.points.map(id=>byId.get(id));
    return ps.reduce((sum,p,i)=>sum+p.x*ps[(i+1)%ps.length].y-ps[(i+1)%ps.length].x*p.y,0)/2;
  };
  assert.equal(area(base),10000);
  assert.equal(area(reflected),-10000);
  assert.equal(area(reversed),-10000);
  assert.equal(area(rotated),10000);
  const squareOptions={width:400,height:400,padding:20},baseSquare=projectSpatialModel(base,squareOptions);
  const rotatedSquare=projectSpatialModel(rotated,squareOptions);
  for(let i=0;i<4;i++){
    const p=baseSquare.toScreen(points[i][0],points[i][1]);
    const q=rotatedSquare.toScreen(-points[i][1],points[i][0]);
    assert.ok(Math.abs(q.x-p.y)<1e-9&&Math.abs(q.y-(400-p.x))<1e-9);
  }
});
test("mixed-unit shaft geometry normalizes each dimension independently",()=>{
  const base=createShaftRigidityDeflectionSystem({sys:"SI"});
  const system={...base,L:1,a:1,b:8.56,_u:{...base._u,L:"m",a:"yd",b:"cm"}};
  const view=createShaftBearingSpanSpatialView(system);
  const nodes=new Map(view.projection.nodes.map(node=>[node.id,node]));
  assert.ok(Math.abs(nodes.get("load").geometry.from.x-914.4)<1e-8);
  assert.ok(Math.abs(nodes.get("shaft").geometry.to.x-1000)<1e-8);
});
test("near-tangent and coincident circles remain numerically stable",()=>{
  const base={id:"circle-pairs",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},entities:[
    {id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:2+1e-8,y:0},
    {id:"c1",type:"circle",center:"a",radius:1},{id:"c2",type:"circle",center:"b",radius:1}
  ]};
  const nearTangent=createSpatialModel(base);
  const gap=Math.hypot(nearTangent.entities[1].x-nearTangent.entities[0].x,nearTangent.entities[1].y-nearTangent.entities[0].y)-2;
  assert.ok(Math.abs(gap-1e-8)<1e-12);
  const coincident=createSpatialModel({...base,entities:[
    {id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:0,y:0},
    {id:"c1",type:"circle",center:"a",radius:1},{id:"c2",type:"circle",center:"b",radius:1}
  ]});
  assert.equal(getSpatialBounds(coincident).width,2);
  const extremeRatio=createSpatialModel({id:"extreme-circle-ratio",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},entities:[
    {id:"center",type:"point",x:0,y:0},{id:"micro",type:"circle",center:"center",radius:1e-12},
    {id:"macro",type:"circle",center:"center",radius:1e12}
  ]});
  const extremeProjection=projectSpatialModel(extremeRatio,{width:800,height:800,padding:20});
  assert.ok(Number.isFinite(extremeProjection.scale)&&extremeProjection.scale>0);
  assert.ok(Math.abs(getSpatialBounds(extremeRatio).width-2e12)<1e-3);
});


test("horizontal, vertical, and component offsets do not inherit tolerance from an unrelated huge axis",()=>{
  const base={id:"axis-tolerance",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},entities:[
    {id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:1e12,y:1}
  ]};
  assert.throws(()=>createSpatialModel({...base,constraints:[{type:"horizontal",a:"a",b:"b"}]}),/constraint \[horizontal\] failed/);
  const offset={id:"offset-axis",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},entities:[
    {id:"a",type:"point",x:1e12,y:0},{id:"b",type:"point",x:1e12,y:1}
  ],constraints:[{type:"offset",a:"a",b:"b",dx:0,dy:0}]};
  assert.throws(()=>createSpatialModel(offset),/constraint \[offset\] failed/);
});
test("near-tangent gear systems reject a center-distance perturbation beyond tolerance",async()=>{
  const {createSpurGearMeshSpatialModel}=await import("../src/topics/machine_design/spur_gears/diagram.js");
  const {createGroundTruthSystem}=await import("../src/topics/machine_design/spur_gears/system.js");
  const system=createGroundTruthSystem({sys:"SI"});
  const tolerance=Math.max(1e-6,Math.abs(system.C)*1e-8);
  assert.throws(()=>createSpurGearMeshSpatialModel({...system,C:system.C+tolerance*2}),/C = \(D1 \+ D2\)\/2/);
});
test("invalid projection dimensions and padding are rejected",()=>{
  const model=createSpatialModel({id:"viewport",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},
    entities:[{id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:10,y:0},{id:"ab",type:"segment",from:"a",to:"b"}]});
  assert.throws(()=>projectSpatialModel(model,{width:0,height:200}),/invalid/);
  assert.throws(()=>projectSpatialModel(model,{width:200,height:200,padding:100}),/invalid/);
});


test("cyclic object graphs and invalid tolerances fail explicitly",()=>{
  const cyclic={id:"cyclic",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},entities:[]};
  cyclic.self=cyclic;
  assert.throws(()=>createSpatialModel(cyclic),/acyclic data structure/);
  const points=[{id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:1,y:0}];
  const base={id:"bad-tolerance",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},entities:points};
  assert.throws(()=>createSpatialModel({...base,constraints:[{type:"distance",a:"a",b:"b",value:1,tolerance:Infinity}]}),/tolerance must be finite/);
  assert.throws(()=>createSpatialModel({...base,constraints:[{type:"distance",a:"a",b:"b",value:1,angle:0,angleTolerance:NaN}]}),/angle tolerance must be finite/);
  const coincident={...base,entities:[{id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:0,y:0}]};
  assert.throws(()=>createSpatialModel({...coincident,constraints:[{type:"distance",a:"a",b:"b",value:0,angle:0}]}),/requires nonzero length/);
  assert.throws(()=>solveSpatialModel({...base,constraints:{type:"horizontal",a:"a",b:"b"}}),/constraints must be an array/);
  assert.throws(()=>createSpatialModel({...base,constraints:{type:"horizontal",a:"a",b:"b"}}),/constraints must be an array/);
});


test("directed zero distance is rejected because its direction is undefined",()=>{
  const model={id:"zero-directed-distance",coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},
    entities:[{id:"a",type:"point",x:0,y:0},{id:"b",type:"point",x:0,y:0}],
    constraints:[{type:"distance",a:"a",b:"b",value:0,angle:Math.PI/2}]};
  assert.throws(()=>createSpatialModel(model),/directed distance requires nonzero length/);
});

test("boiler process schematic is a valid, connected, non-scale process topology", () => {
  const system = createBoilerSystem({ sys: "SI" });
  const model = createBoilerProcessSpatialModel(system);
  assert.equal(validateSpatialModel(model), true);
  assert.equal(model.id, "boiler-process-flow");
  const ids = model.entities.map(entity => entity.id);
  assert.equal(ids.length, new Set(ids).size, "all schematic entities have unique IDs");
  const arrows = model.entities.filter(entity => entity.type === "arrow");
  assert.deepEqual(arrows.map(entity => entity.id), [
    "fuel-flow", "air-flow", "feedwater-flow", "steam-flow", "flue-flow"
  ]);
  assert.ok(model.entities.some(entity => entity.type === "label" && entity.text.includes("Steam")));
  assert.ok(model.entities.some(entity => entity.type === "label" && entity.text.includes("Fuel")));
  const bounds = getSpatialBounds(model);
  assert.ok(bounds.width > 0 && bounds.height > 0);
  const projected = projectSpatialModel(model, { width: 640, height: 360, padding: 24 });
  assert.ok(projected.scale > 0);
  assert.match(model.note, /Conceptual process-flow schematic/);
});

test("boiler schematic rejects corrupted physical state labels without corrupting topology", () => {
  const model = createBoilerProcessSpatialModel({ m_f: NaN, m_flow: Infinity });
  assert.equal(validateSpatialModel(model), true);
  assert.ok(model.entities.some(entity => entity.id === "fuel-name" && entity.text === "Fuel"));
  assert.ok(model.entities.some(entity => entity.id === "steam-name" && entity.text === "Steam"));
});

test("legacy Brayton comparison oracle preserves compressor, combustor, turbine, and shaft topology", () => {
  const model = createBraytonPlantSpatialModel(createIdealBraytonSystem({ sys: "SI" }));
  assert.equal(validateSpatialModel(model), true);
  assert.ok(model.entities.some(e => e.id === "compressor" && e.type === "polygon"));
  assert.ok(model.entities.some(e => e.id === "combustor" && e.type === "polygon"));
  assert.ok(model.entities.some(e => e.id === "turbine" && e.type === "polygon"));
  assert.ok(model.entities.some(e => e.id === "shaft" && e.type === "segment"));
  assert.ok(model.entities.some(e => e.id === "power-name" && e.text.includes("Net power")));
  assert.match(model.note, /not a T–s diagram/);
  assert.ok(projectSpatialModel(model, { width: 720, height: 360 }).scale > 0);
});

test("Diesel-cycle T-v recursive state plot preserves state geometry, cycle continuity, and closure", () => {
  for (const sys of ["SI", "US"]) {
    const system = createDieselCycleSystem({ sys });
    const view = createDieselCycleTvSpatialView(system);
    assert.equal(view.projection.id, "diesel-cycle-tv-diagram-projection");
    assert.equal(view.projection.frame.unit, "normalized-T-v-plot");
    assert.equal(view.projection.representation.semanticClass, "state-plot");
    assert.equal(view.layout.strategy.id, "spatial.state-plot.preserve-declared-geometry");
    const nodes = new Map(view.projection.nodes.map(node => [node.id, node]));
    const compression = nodes.get("compression-curve").geometry.points;
    const expansion = nodes.get("expansion-curve").geometry.points;
    const heatAddition = nodes.get("heat-addition").geometry;
    const heatRejection = nodes.get("heat-rejection").geometry;
    const temperature = key => convertUnitValue(system[key], system._u?.[key] || "K", "K", DIMENSIONS.TEMPERATURE);
    const T1 = temperature("T_1"), T2 = temperature("T_2"), T3 = temperature("T_3"), T4 = temperature("T_4");
    const temperatureScale = Math.max(T3, T4);
    const expected = [
      { id: "state-1", point: compression[0], v: system.r_k, t: T1 },
      { id: "state-2", point: compression[10], v: 1, t: T2 },
      { id: "state-3", point: heatAddition.to, v: system.r_c, t: T3 },
      { id: "state-4", point: expansion[10], v: system.r_k, t: T4 }
    ];
    assert.equal(compression.length, 11);
    assert.equal(expansion.length, 11);
    for (const state of expected) {
      assert.ok(Math.abs(state.point.x - 1.16 * state.v / system.r_k) < 1e-8);
      assert.ok(Math.abs(state.point.y - state.t / temperatureScale) < 1e-8);
      const marker = nodes.get(state.id);
      assert.equal(marker.geometry.kind, "point");
      assert.ok(Math.hypot(marker.geometry.position.x - state.point.x, marker.geometry.position.y - state.point.y) < 1e-10);
    }
    assert.deepEqual(heatAddition.from, compression[10]);
    assert.deepEqual(expansion[0], heatAddition.to);
    assert.deepEqual(heatRejection.from, expansion[10]);
    assert.deepEqual(heatRejection.to, compression[0]);
    assert.equal(nodes.get("compression-curve").visualClass, "spatial-cycle-compression");
    assert.equal(nodes.get("expansion-curve").visualClass, "spatial-cycle-expansion");
    assert.equal(nodes.get("heat-addition").visualClass, "spatial-cycle-heat");
    assert.equal(nodes.get("heat-rejection").visualClass, "spatial-cycle-rejection");
    const root = view.composition.definitions.find(definition => definition.id === "diagram-root");
    assert.equal(root.relationships.length, 4);
    assert.deepEqual(root.relationships.map(item => item.data.state).sort(), ["1", "2", "3", "4"]);
    assert.equal(view.projection.annotations.length, 6);
    assert.equal(view.projection.nodes.length, 14);
    assert.equal(view.layout.placements.length, 14);
  }
});

test("Diesel-cycle state plot fails closed on impossible ratios and state temperatures", () => {
  const valid = createDieselCycleSystem({ sys: "SI" });
  assert.throws(() => createDieselCycleTvSpatialView({ ...valid, r_c: valid.r_k }), RangeError);
  assert.throws(() => createDieselCycleTvSpatialView({ ...valid, T_2: valid.T_2 * 2 }), RangeError);
});

test("open feedwater-heater schematic has two inlets and one mixed outlet in SI and US", () => {
  for (const sys of ["SI","US"]) {
    const model=createOpenFeedwaterSpatialModel(createOpenFeedwaterSystem({sys}));
    assert.equal(validateSpatialModel(model),true);
    assert.equal(model.entities.filter(e=>e.type==="arrow").length,3);
    assert.ok(model.entities.some(e=>e.id==="mixer"&&e.type==="polygon"));
    assert.match(model.note,/mix directly/);
    assert.ok(projectSpatialModel(model,{width:720,height:300}).scale>0);
  }
});

test("closed feedwater-heater schematic keeps steam and feedwater on separate paths", () => {
  for (const sys of ["SI","US"]) {
    const model=createClosedFeedwaterSpatialModel(createClosedFeedwaterSystem({sys}));
    assert.equal(validateSpatialModel(model),true);
    assert.ok(model.entities.some(e=>e.id==="feedwater-flow"&&e.type==="arrow"));
    assert.ok(model.entities.some(e=>e.id==="bleed-flow"&&e.type==="arrow"));
    assert.ok(model.entities.some(e=>e.id==="drain-flow"&&e.type==="arrow"));
    assert.match(model.note,/remain physically separate/);
    assert.ok(projectSpatialModel(model,{width:720,height:300}).scale>0);
  }
});

test("plant energy-balance schematic preserves the first-law boundary and auxiliary-power distinction", () => {
  for (const sys of ["SI","US"]) {
    const system=createPowerplantEnergyBalanceSystem({sys});
    const model=createPowerplantEnergyBalanceSpatialModel(system);
    assert.equal(validateSpatialModel(model),true);
    assert.deepEqual(model.entities.filter(e=>e.type==="arrow").map(e=>e.id),[
      "fuel-flow","gross-flow","condenser-flow","stack-flow","other-flow"
    ]);
    assert.equal(model.entities.some(e=>e.id==="auxiliary-note"&&e.type==="label"),false);
    assert.match(model.note,/Auxiliary power is not added again/);
    assert.match(model.note,/P_net = P_gross/);
    assert.ok(projectSpatialModel(model,{width:760,height:360}).scale>0);
  }
});

test("combustion schematic exposes fuel, actual air, and wet product streams without mixing dry/wet bases", () => {
  for (const sys of ["SI","US"]) {
    const system=createCombustionSystem({sys});
    const model=createCombustionSpatialModel(system);
    assert.equal(validateSpatialModel(model),true);
    assert.deepEqual(model.entities.filter(e=>e.type==="arrow").map(e=>e.id),["fuel-flow","air-flow","products-flow"]);
    assert.ok(model.entities.some(e=>e.id==="product-h2o-name"&&e.type==="label"&&e.text.includes("H₂O")));
    assert.match(model.note,/dry-basis mole fractions are separate/);
    assert.ok(projectSpatialModel(model,{width:760,height:360}).scale>0);
  }
});
test("combustion production view preserves typed streams and independently validated wet products", () => {
  for (const sys of ["SI", "US"]) {
    const system = createCombustionSystem({ sys });
    const view = createCombustionRecursiveSpatialView(system);
    assert.equal(view.projection.id, "combustion-process-flow-projection");
    assert.equal(view.projection.representation.semanticClass, "schematic-topology");
    assert.deepEqual(view.projection.nodes.map(node => node.id), ["fuel", "air", "combustor", "wet-products"]);
    assert.deepEqual(view.projection.edges.map(edge => edge.id).sort(), [
      "air-to-combustor", "combustor-to-wet-products", "fuel-to-combustor"
    ]);
    assert.equal(view.layout.routes.length, 3);
    assert.deepEqual(view.oracle.wetProductSpecies, ["CO2", "H2O", "SO2", "N2", "O2"]);
    assert.ok(Math.abs(Object.values(view.oracle.wetFractions).reduce((sum, value) => sum + value, 0) - 1) < 1e-9);
    assert.ok(Math.abs(view.oracle.mFuel + view.oracle.mAir - view.oracle.productMass) < 1e-8);
  }
  const invalid = createCombustionSystem({ sys: "SI" });
  assert.throws(() => createCombustionRecursiveSpatialView({ ...invalid, n_O2_act: invalid.n_O2_act * 1.1 }), /actual oxygen supply/);
});


test("legacy Wind comparison oracle connects rotor, drivetrain, generator, and electrical export", () => {
  for (const sys of ["SI","US"]) {
    const model=createWindPowerSpatialModel(createWindPowerSystem({sys,count:12}));
    assert.equal(validateSpatialModel(model),true);
    assert.ok(model.entities.some(e=>e.id==="rotor-disc"&&e.type==="circle"));
    assert.ok(model.entities.some(e=>e.id==="tower"&&e.type==="segment"));
    assert.ok(model.entities.some(e=>e.id==="generator"&&e.type==="polygon"));
    const byId = id => model.entities.find(entity => entity.id === id);
    const points = new Map(model.entities.filter(entity => entity.type === "point").map(point => [point.id, point]));

    assert.ok(byId("electric-export")?.type === "arrow");
    assert.match(model.note,/not to scale/);

    // Wind streams must be parallel, directional, and terminate at distinct
    // points on the rotor's upstream circumference.
    const windStreams = ["wind-1", "wind-2", "wind-3"].map(byId);
    assert.equal(windStreams.length, 3);
    assert.ok(windStreams.every(stream => stream?.type === "arrow" && stream.className === "spatial-flow-wind"));
    const streamRows = [];
    for (const stream of windStreams) {
      const from = points.get(stream.from);
      const to = points.get(stream.to);
      assert.ok(from && to);
      assert.equal(from.y, to.y, "each incoming wind stream is horizontal");
      assert.ok(to.x > from.x, "each incoming wind stream points toward the rotor");
      const radius = Math.hypot(to.x - points.get("rotor-center").x, to.y - points.get("rotor-center").y);
      assert.ok(Math.abs(radius - 2.5) < 0.001, "each stream terminates on the rotor circumference");
      streamRows.push(to.y);
    }
    assert.equal(new Set(streamRows).size, 3, "wind streams must enter at distinct rotor heights");

    // The mechanical chain is explicit from the rotor hub through the
    // drivetrain to the generator, then electrical export leaves the generator.
    const rotorShaft = byId("rotor-low-speed-shaft");
    assert.equal(rotorShaft?.type, "segment");
    assert.equal(rotorShaft.from, "rotor-center");
    assert.equal(rotorShaft.to, "drivetrain-input");

    const mechanicalTransfer = byId("shaft-power");
    assert.equal(mechanicalTransfer?.type, "arrow");
    assert.equal(mechanicalTransfer.from, "drivetrain-output");
    assert.equal(mechanicalTransfer.to, "generator-shaft-input");
    assert.ok(mechanicalTransfer.className.includes("spatial-mechanical-transfer"));

    const electricalExport = byId("electric-export");
    assert.equal(electricalExport.from, "generator-shaft-output");
    assert.equal(electricalExport.to, "grid");
    assert.ok(electricalExport.className.includes("spatial-electrical-export"));

    const centerline = id => points.get(id).y;
    assert.equal(centerline("drivetrain-output"), centerline("generator-shaft-input"));
    assert.equal(centerline("generator-shaft-output"), centerline("grid"));

    // The export label must not sit on the electrical line, and wind arrowheads
    // are layered above the rotor outline so their direction stays visible.
    assert.ok(points.get("grid-label").y < centerline("grid") - 0.5);
    const entityOrder = model.entities.map(entity => entity.id);
    assert.ok(entityOrder.indexOf("rotor-disc") < entityOrder.indexOf("wind-1"));
    assert.ok(entityOrder.indexOf("rotor-disc") < entityOrder.indexOf("wind-2"));
    assert.ok(entityOrder.indexOf("rotor-disc") < entityOrder.indexOf("wind-3"));

    // Component names sit above, rather than across, their equipment glyphs.
    assert.ok(points.get("nacelle-label").y > points.get("nacelle-left-top").y);
    assert.ok(points.get("generator-label").y > points.get("generator-left-top").y);

    assert.ok(projectSpatialModel(model,{width:760,height:360}).scale>0);
  }
});

test("chimney schematic distinguishes boiler flue entry, hot-gas rise, and available natural draft", () => {
  for (const sys of ["SI","US"]) {
    const system=createChimneySystem({sys});
    const model=createChimneySpatialModel(system);
    assert.equal(validateSpatialModel(model),true);
    assert.ok(model.entities.some(e=>e.id==="chimney-stack"&&e.type==="polygon"));
    assert.ok(model.entities.some(e=>e.id==="rising-gas"&&e.type==="arrow"));
    assert.ok(model.entities.some(e=>e.id==="draft-name"&&e.type==="label"&&e.text==="Draft"));
    assert.match(model.note,/density difference/);
    assert.ok(projectSpatialModel(model,{width:720,height:360}).scale>0);
  }
});

test("chimney recursive schematic remains renderable for a partially recomputed problem state", async () => {
  for (const sys of ["SI", "US"]) {
    const system = createChimneySystem({ sys });
    const oracle = deriveChimneyDraftOracle(system);
    assert.ok(oracle.available > 0);
    const partiallyResolved = { ...system, V_gas: system.V_gas * 1.01 };
    const view = createChimneyRecursiveSpatialView(partiallyResolved);
    assert.equal(view.projection.id, "chimney-natural-draft-flow-projection");
    assert.equal(view.projection.edges.length, 2);
    assert.equal(view.layout.routes.length, 2);
    assert.match(view.caption, /Conceptual flue-gas path/);
  }
});

test("ideal and actual Brayton topics share one typed recursive process topology", () => {
  assert.equal(idealBraytonTopic.createSpatialView, createBraytonRecursiveSpatialView);
  assert.equal(actualBraytonTopic.createSpatialView, createBraytonRecursiveSpatialView);
  for (const sys of ["SI", "US"]) {
    const ideal = idealBraytonTopic.createSpatialView(createIdealBraytonSystem({ sys }));
    const actual = actualBraytonTopic.createSpatialView(createActualBraytonSystem({ sys }));
    for (const view of [ideal, actual]) {
      assert.equal(view.projection.id, "brayton-gas-turbine-process-projection");
      assert.equal(view.projection.nodes.length, 7);
      assert.equal(view.projection.edges.length, 7);
      assert.equal(view.layout.strategy.id, "spatial.schematic.preserve-declared-geometry");
      assert.equal(view.layout.routes.length, 7);
      assert.match(view.caption, /not a T–s diagram/);
      const root = view.composition.definitions.find(definition => definition.id === "diagram-root");
      assert.equal(root.connections.length, 7);
      assert.equal(root.relationships.length, 7);
      const edges = new Map(view.projection.edges.map(edge => [edge.id, edge]));
      assert.equal(edges.get("air-flow").visualClass, "spatial-flow-air");
      assert.equal(edges.get("fuel-flow").visualClass, "spatial-flow-fuel");
      assert.equal(edges.get("combustion-gas-flow").visualClass, "spatial-flow-gas");
      assert.equal(edges.get("common-shaft").directed, false);
      assert.deepEqual(edges.get("common-shaft").route, [
        { x: 2, y: -1 }, { x: 2, y: -0.4 }, { x: 8, y: -0.4 }, { x: 8, y: -1 }
      ]);
      assert.equal(edges.get("net-shaft-power").directed, true);
      assert.equal(edges.get("net-shaft-power").visualClass, "spatial-flow-power");
    }
    assert.deepEqual(ideal.projection.nodes.map(node => node.id), actual.projection.nodes.map(node => node.id));
    assert.deepEqual(ideal.projection.edges.map(edge => edge.id), actual.projection.edges.map(edge => edge.id));
  }
});

test("recursive wind schematic preserves three wind streams and the mechanical/electrical conversion chain", () => {
  for (const sys of ["SI", "US"]) {
    const system = createWindPowerSystem({ sys, count: 12 });
    const view = createWindPowerRecursiveSpatialView(system);
    assert.equal(view.projection.id, "wind-turbine-energy-conversion-projection");
    assert.equal(view.projection.nodes.length, 12);
    assert.equal(view.projection.edges.length, 6);
    assert.equal(view.layout.strategy.id, "spatial.schematic.preserve-declared-geometry");
    assert.equal(view.layout.routes.length, 6);

    const nodes = new Map(view.projection.nodes.map(node => [node.id, node]));
    const edges = new Map(view.projection.edges.map(edge => [edge.id, edge]));
    const rotor = nodes.get("rotor");
    assert.equal(rotor.geometry.kind, "circle");
    assert.deepEqual(rotor.geometry.center, { x: 3.4, y: -4.5 });
    assert.equal(rotor.geometry.radius, 2.5);
    assert.equal(nodes.get("nacelle").geometry.kind, "rectangle");
    assert.equal(nodes.get("generator").geometry.kind, "rectangle");
    assert.equal(nodes.get("tower").geometry.kind, "line");
    assert.equal(nodes.get("tower-base").geometry.kind, "line");

    const windFlows = ["wind-flow-upper", "wind-flow-center", "wind-flow-lower"].map(id => edges.get(id));
    assert.ok(windFlows.every(edge => edge.directed && edge.visualClass === "spatial-flow-wind"));
    assert.ok(windFlows.every(edge => edge.route.length === 2 && edge.route[0].y === edge.route[1].y));
    assert.equal(new Set(windFlows.map(edge => edge.route[1].y)).size, 3);

    const rotorShaft = edges.get("rotor-low-speed-shaft");
    assert.equal(rotorShaft.directed, false);
    assert.equal(rotorShaft.visualClass, "spatial-shaft spatial-rotor-drive-shaft");
    assert.deepEqual(rotorShaft.route, [{ x: 3.4, y: -4.5 }, { x: 6, y: -4.5 }]);
    assert.equal(edges.get("mechanical-transfer").directed, true);
    assert.equal(edges.get("electrical-export").directed, true);
    assert.equal(edges.get("mechanical-transfer").visualClass, "spatial-flow-power spatial-mechanical-transfer");
    assert.equal(edges.get("electrical-export").visualClass, "spatial-flow-power spatial-electrical-export");

    const root = view.composition.definitions.find(definition => definition.id === "diagram-root");
    assert.equal(root.connections.length, 6);
    assert.equal(root.relationships.length, 6);
    assert.ok(view.caption.includes(system._u.D_rotor));
    assert.ok(view.caption.includes(system._u.V_wind));
    assert.ok(view.caption.includes(system._u.P_output));
    assert.match(view.caption, /not to scale/);
    assert.throws(() => createWindPowerRecursiveSpatialView({ ...system, f_operating: 1.1 }), /operating factor/);
  }
});

 
test("boiler flue label stays beside the stack outlet without inflating vertical bounds", () => {
  const model=createBoilerProcessSpatialModel(createBoilerSystem({sys:"SI"}));
  const flueLabel=model.entities.find(e=>e.id==="flue-name");
  const outlet=model.entities.find(e=>e.id==="flue-out");
  const pointMaxY=Math.max(...model.entities.filter(entity=>entity.type==="point").map(point=>point.y));
  assert.equal(flueLabel.at,"flue-out");
  assert.equal(flueLabel.offset[1],0);
  assert.equal(pointMaxY,4.5);
  assert.equal(pointMaxY-outlet.y,1);
});

test("closed feedwater-heater condensate drain is classified as liquid", () => {
  const model=createClosedFeedwaterSpatialModel(createClosedFeedwaterSystem({sys:"SI"}));
  const drain=model.entities.find(e=>e.id==="drain-flow");
  assert.equal(drain.className,"spatial-flow-water");
});

test("legacy Brayton comparison oracle preserves common shaft and equipment attachments", () => {
  const model=createBraytonPlantSpatialModel(createIdealBraytonSystem({sys:"SI"}));
  const byId=new Map(model.entities.map(e=>[e.id,e]));
  const compressor=byId.get("compressor"), turbine=byId.get("turbine");
  const compressorCoupling=byId.get("compressor-shaft-coupling");
  const turbineCoupling=byId.get("turbine-shaft-coupling");
  const shaft=byId.get("shaft");
  const left=byId.get("shaft-left"), right=byId.get("shaft-right");
  const upper=byId.get("shaft-upper"), lower=byId.get("shaft-lower");
  assert.equal(left.y,byId.get(compressor.points[0]).y);
  assert.ok(left.x>byId.get(compressor.points[0]).x&&left.x<byId.get(compressor.points[1]).x);
  assert.equal(right.y,byId.get(turbine.points[0]).y);
  assert.ok(right.x>byId.get(turbine.points[0]).x&&right.x<byId.get(turbine.points[1]).x);
  assert.deepEqual([compressorCoupling.from,compressorCoupling.to],["shaft-left","shaft-upper"]);
  assert.deepEqual([turbineCoupling.from,turbineCoupling.to],["shaft-lower","shaft-right"]);
  assert.deepEqual([shaft.from,shaft.to],["shaft-upper","shaft-lower"]);
  assert.ok(upper.y>left.y&&lower.y>right.y);
});

test("process-layout labels use coordinate-scale offsets rather than display-pixel offsets", () => {
  const models = [
    createBoilerProcessSpatialModel(createBoilerSystem({ sys: "SI" })),
    createBraytonPlantSpatialModel(createIdealBraytonSystem({ sys: "SI" })),
    createPowerplantEnergyBalanceSpatialModel(createPowerplantEnergyBalanceSystem({ sys: "SI" })),
    createCombustionSpatialModel(createCombustionSystem({ sys: "SI" })),
    createChimneySpatialModel(createChimneySystem({ sys: "SI" })),
    createOpenFeedwaterSpatialModel(createOpenFeedwaterSystem({ sys: "SI" })),
    createClosedFeedwaterSpatialModel(createClosedFeedwaterSystem({ sys: "SI" })),
    createWindPowerSpatialModel(createWindPowerSystem({ sys: "SI" }))
  ];
  for (const model of models) {
    for (const label of model.entities.filter(entity => entity.type === "label")) {
      assert.ok(
        Math.abs(label.offset?.[0] || 0) <= 1 && Math.abs(label.offset?.[1] || 0) <= 1,
        model.id + " / " + label.id + " has an offset outside process-layout coordinates"
      );
    }
  }
});


test("generated-problem topics cannot register a legacy spatial-model adapter", () => {
  assert.throws(
    () => generateProblem({
      id: "legacy-spatial-adapter",
      createSpatialModel() { return { id: "legacy", entities: [], constraints: [] }; }
    }),
    error => error instanceof TypeError && /recursive createSpatialView adapter/.test(error.message)
  );
});
