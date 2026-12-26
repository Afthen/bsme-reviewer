export interface SpatialPoint { readonly x: number; readonly y: number }
export interface SpatialCoordinateSystem {
  readonly axis: "cartesian";
  readonly unit: string;
  readonly yDirection: "up" | "down";
}
export interface SpatialPointEntity { type: "point"; id: string; x?: number; y?: number }
export interface SpatialSegmentEntity { type: "segment" | "arrow"; id: string; from: string; to: string }
export interface SpatialDimensionEntity { type: "dimension"; id: string; from: string; to: string; offset?: number; label: string }
export interface SpatialPolygonEntity { type: "polygon"; id: string; points: string[] }
export interface SpatialCircleEntity { type: "circle"; id: string; center: string; radius: number }
export interface SpatialLabelEntity {
  type: "label"; id: string; at: string; text: string;
  offset?: readonly [number, number]; fontSize?: number; anchor?: "start" | "middle" | "end";
}
export type SpatialEntity =
  | SpatialPointEntity | SpatialSegmentEntity | SpatialDimensionEntity
  | SpatialPolygonEntity | SpatialCircleEntity | SpatialLabelEntity;
export interface SpatialConstraintBase {
  readonly a: string; readonly b: string; readonly tolerance?: number; readonly angleTolerance?: number;
}
export type SpatialConstraint =
  | (SpatialConstraintBase & { readonly type: "horizontal" | "vertical" | "coincident" | "ordered-x" })
  | (SpatialConstraintBase & { readonly type: "distance"; readonly value: number; readonly angle?: number })
  | (SpatialConstraintBase & { readonly type: "offset"; readonly dx: number; readonly dy: number })
  | (SpatialConstraintBase & { readonly type: "parallel" | "perpendicular"; readonly c: string; readonly d: string });
export interface SpatialModel {
  id: string;
  coordinateSystem: SpatialCoordinateSystem;
  entities: SpatialEntity[];
  constraints?: SpatialConstraint[];
}
export interface SpatialBounds {
  readonly minX: number; readonly minY: number; readonly maxX: number; readonly maxY: number;
  readonly width: number; readonly height: number;
}
export interface SpatialViewport {
  readonly width: number; readonly height: number; readonly padding: number;
}
export interface SpatialScreenPoint { readonly x: number; readonly y: number }
export interface SpatialProjection {
  readonly width: number; readonly height: number; readonly scale: number; readonly bounds: SpatialBounds;
  readonly toScreen: (x: number, y: number) => SpatialScreenPoint;
}
interface CoordinateResolution { readonly x: number; readonly y: number }
interface MutablePoint extends SpatialPointEntity { x?: number; y?: number }

const TYPES=new Set(["point","segment","arrow","polygon","circle","dimension","label"]);
const CONSTRAINTS=new Set(["horizontal","vertical","coincident","distance","ordered-x","offset","parallel","perpendicular"]);
const REL_TOL=1e-9, ULP_FACTOR=16;
function finite(v: unknown, n: string): asserts v is number { if (typeof v !== "number" || !Number.isFinite(v)) throw new TypeError("Spatial " + n + " must be finite."); }
const clone = <T>(v: T, stack = new WeakSet<object>()): T => {
  if(!v||typeof v!=="object")return v;
  if(stack.has(v))throw new TypeError("Spatial model input must be an acyclic data structure.");
  stack.add(v);
  const out=Array.isArray(v)?v.map(x=>clone(x,stack)):Object.fromEntries(Object.entries(v).map(([k,x])=>[k,clone(x,stack)]));
  stack.delete(v);return out as T;
};
const freeze = <T>(v: T): Readonly<T> => {if(v&&typeof v==="object"&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
const maxAbs = (values: readonly number[]) =>Math.max(Number.MIN_VALUE,...values.filter(Number.isFinite).map(v=>Math.abs(v)));
function coordinateResolution(...points: readonly SpatialPoint[]): CoordinateResolution {
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  return {
    x:Math.max(Number.MIN_VALUE,Number.EPSILON*ULP_FACTOR*maxAbs(xs)),
    y:Math.max(Number.MIN_VALUE,Number.EPSILON*ULP_FACTOR*maxAbs(ys))
  };
}
function vectorTolerance(a: SpatialPoint, b: SpatialPoint, scale: number): number {
  const r=coordinateResolution(a,b),dx=b.x-a.x,dy=b.y-a.y;
  const resolution=Math.hypot(dx===0?0:r.x,dy===0?0:r.y);
  return Math.max(Number.MIN_VALUE,REL_TOL*Math.abs(scale),resolution);
}
function axisTolerance(a: SpatialPoint, b: SpatialPoint, axis: keyof CoordinateResolution, scale: number): number {
  const r=coordinateResolution(a,b);
  return Math.max(Number.MIN_VALUE,REL_TOL*Math.abs(scale),r[axis]);
}
function lengthResolution(a: SpatialPoint, b: SpatialPoint): number {return vectorTolerance(a,b,distance(a,b));}
const near = (a: number, b: number, t: number): boolean =>Math.abs(a-b)<=t;
const distance = (a: SpatialPoint, b: SpatialPoint): number =>Math.hypot(b.x-a.x,b.y-a.y);
function orient(a: SpatialPoint, b: SpatialPoint, c: SpatialPoint): number {return(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);}
function onSegment(a: SpatialPoint, b: SpatialPoint, p: SpatialPoint, resolution: CoordinateResolution): boolean {
  return p.x>=Math.min(a.x,b.x)-resolution.x&&p.x<=Math.max(a.x,b.x)+resolution.x&&
    p.y>=Math.min(a.y,b.y)-resolution.y&&p.y<=Math.max(a.y,b.y)+resolution.y;
}
function orientationTolerance(a: SpatialPoint, b: SpatialPoint, c: SpatialPoint, resolution: CoordinateResolution): number {
  const ux=b.x-a.x,uy=b.y-a.y,vx=c.x-a.x,vy=c.y-a.y;
  const lu=Math.hypot(ux,uy),lv=Math.hypot(vx,vy);
  return Math.max(Number.MIN_VALUE,REL_TOL*lu*lv+
    resolution.x*(Math.abs(uy)+Math.abs(vy))+
    resolution.y*(Math.abs(ux)+Math.abs(vx)));
}
function segmentsCross(a: SpatialPoint, b: SpatialPoint, c: SpatialPoint, d: SpatialPoint, resolution: CoordinateResolution): boolean {
  const o1=orient(a,b,c),o2=orient(a,b,d),o3=orient(c,d,a),o4=orient(c,d,b);
  if(![o1,o2,o3,o4].every(Number.isFinite))throw new RangeError("Polygon orientation is outside the representable numeric range.");
  const s1=o1>orientationTolerance(a,b,c,resolution)?1:o1< -orientationTolerance(a,b,c,resolution)?-1:0;
  const s2=o2>orientationTolerance(a,b,d,resolution)?1:o2< -orientationTolerance(a,b,d,resolution)?-1:0;
  const s3=o3>orientationTolerance(c,d,a,resolution)?1:o3< -orientationTolerance(c,d,a,resolution)?-1:0;
  const s4=o4>orientationTolerance(c,d,b,resolution)?1:o4< -orientationTolerance(c,d,b,resolution)?-1:0;
  if(s1*s2<0&&s3*s4<0)return true;
  return (s1===0&&onSegment(a,b,c,resolution))||
    (s2===0&&onSegment(a,b,d,resolution))||
    (s3===0&&onSegment(c,d,a,resolution))||
    (s4===0&&onSegment(c,d,b,resolution));
}
function validatePolygon(entity: SpatialPolygonEntity, point: (id: string) => SpatialPoint): void {
  const pts=entity.points.map(point);
  const minX=Math.min(...pts.map(p=>p.x)),maxX=Math.max(...pts.map(p=>p.x));
  const minY=Math.min(...pts.map(p=>p.y)),maxY=Math.max(...pts.map(p=>p.y));
  const scale=Math.max(maxX-minX,maxY-minY);
  if(!Number.isFinite(scale)||scale===0)throw new RangeError("Spatial polygon ["+entity.id+"] has zero area.");
  const resolution=coordinateResolution(...pts);
  const origin = pts[0]!; let area=0;
  for(let i=0;i<pts.length;i++){
    const a=pts[i]!, b=pts[(i+1)%pts.length]!, edgeLength=distance(a,b), edgeTol=vectorTolerance(a,b,edgeLength);
    if(!Number.isFinite(edgeLength)||edgeLength<=edgeTol)
      throw new RangeError("Spatial polygon ["+entity.id+"] has a zero-length edge or numerically unresolved edge.");
    area+=(a.x-origin.x)*(b.y-origin.y)-(b.x-origin.x)*(a.y-origin.y);
  }
  if(!Number.isFinite(area))throw new RangeError("Spatial polygon ["+entity.id+"] has non-finite area.");
  const areaTol=Math.max(Number.MIN_VALUE,resolution.x*(maxY-minY)+resolution.y*(maxX-minX),REL_TOL*Math.abs(area));
  if(Math.abs(area)<=areaTol)throw new RangeError("Spatial polygon ["+entity.id+"] has zero area or numerically unresolved area.");
  for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){
    if(j===i||j===(i+1)%pts.length||i===(j+1)%pts.length)continue;
    if(segmentsCross(pts[i]!,pts[(i+1)%pts.length]!,pts[j]!,pts[(j+1)%pts.length]!,resolution))
      throw new RangeError("Spatial polygon ["+entity.id+"] self-intersects.");
  }
}
function constraintTolerance(c: SpatialConstraintBase, a: SpatialPoint, b: SpatialPoint, scale: number): number {
  return typeof c.tolerance === "number" && Number.isFinite(c.tolerance) ? Math.max(0,c.tolerance) : vectorTolerance(a,b,scale);
}
function angleDifference(a: number, b: number): number {return Math.atan2(Math.sin(a-b),Math.cos(a-b));}

export function validateSpatialModel(model: SpatialModel): true {
  if(!model||typeof model!=="object"||typeof model.id!=="string"||!model.id.trim())throw new TypeError("A spatial model requires a stable id.");
  const cs=model.coordinateSystem;
  if(!cs||cs.axis!=="cartesian"||!["up","down"].includes(cs.yDirection)||typeof cs.unit!=="string"||!cs.unit.trim())
    throw new TypeError("Spatial coordinates require a Cartesian axis, unit, and y direction.");
  if(!Array.isArray(model.entities)||!model.entities.length)throw new TypeError("A spatial model requires entities.");
  if(model.constraints!==undefined&&!Array.isArray(model.constraints))throw new TypeError("Spatial constraints must be an array.");
  const byId=new Map();
  for(const e of model.entities){
    if(!e||!TYPES.has(e.type)||typeof e.id!=="string"||!e.id.trim()||byId.has(e.id))
      throw new TypeError("Spatial entity types and ids must be valid and unique.");
    byId.set(e.id,e);
    if(e.type==="point"){finite(e.x,e.id+".x");finite(e.y,e.id+".y");}
  }
  const point = (id: string): SpatialPoint => {
    const p = byId.get(id);
    if (!p || p.type !== "point") throw new TypeError("Spatial reference [" + id + "] must resolve to a point.");
    return p as SpatialPoint;
  };
  for(const e of model.entities){
    if(e.type==="segment"||e.type==="arrow"||e.type==="dimension"){
      const a=point(e.from),b=point(e.to),length=distance(a,b);
      if(!Number.isFinite(length))throw new RangeError("Spatial entity ["+e.id+"] exceeds the representable numeric range.");
      if(length<=lengthResolution(a,b))throw new RangeError("Zero-length or numerically unresolved spatial entity ["+e.id+"].");
      if(e.type==="dimension"&&(!Number.isFinite(e.offset??0)||typeof e.label!=="string"||!e.label.trim()))
        throw new TypeError("A dimension requires a finite offset and label.");
    }else if(e.type==="polygon"){
      if(!Array.isArray(e.points)||e.points.length<3)throw new TypeError("A polygon needs at least three points.");
      e.points.forEach(point);validatePolygon(e,point);
    }else if(e.type==="circle"){
      point(e.center);finite(e.radius,e.id+".radius");if(e.radius<=0)throw new RangeError("Circle radius must be positive.");
    }else if(e.type==="label"){
      point(e.at);
      if(typeof e.text!=="string"||!e.text.trim())throw new TypeError("A label requires text.");
      const o=e.offset??[0,0];if(!Array.isArray(o)||o.length!==2)throw new TypeError("Label offset must be a 2D vector.");
      finite(o[0],"label offset x");finite(o[1],"label offset y");
      if(e.fontSize!==undefined&&(!Number.isFinite(e.fontSize)||e.fontSize<=0))throw new RangeError("Label font size must be positive and finite.");
      if(e.anchor!==undefined&&!["start","middle","end"].includes(e.anchor))throw new TypeError("Label anchor must be start, middle, or end.");
    }
  }
  for(const c of model.constraints||[]){
    if(!c||!CONSTRAINTS.has(c.type))throw new TypeError("Unsupported spatial constraint.");
    if(c.tolerance!==undefined&&(!Number.isFinite(c.tolerance)||c.tolerance<0))throw new RangeError("Spatial constraint tolerance must be finite and non-negative.");
    if(c.angleTolerance!==undefined&&(!Number.isFinite(c.angleTolerance)||c.angleTolerance<0))throw new RangeError("Spatial angle tolerance must be finite and non-negative.");
    const a=point(c.a),b=point(c.b),dx=b.x-a.x,dy=b.y-a.y,actual=distance(a,b);
    if(!Number.isFinite(actual))throw new RangeError("Spatial constraint distance is outside the representable numeric range.");
    const tol=constraintTolerance(c,a,b,actual);let ok=true;
    if(c.type==="horizontal")ok=near(dy,0,axisTolerance(a,b,"y",dy));
    if(c.type==="vertical")ok=near(dx,0,axisTolerance(a,b,"x",dx));
    if(c.type==="coincident")ok=actual<=tol;
    if(c.type==="distance"){
      finite(c.value,"distance");if(c.value<0)throw new RangeError("Distance cannot be negative.");
      ok=near(actual,c.value,constraintTolerance(c,a,b,Math.max(actual,Math.abs(c.value))));
      if(ok&&c.angle!==undefined){
        finite(c.angle,"distance angle");
        if(actual<=lengthResolution(a,b))throw new RangeError("A directed distance requires nonzero length.");
        const angularTol=typeof c.angleTolerance === "number" && Number.isFinite(c.angleTolerance) ? Math.max(0,c.angleTolerance) : REL_TOL*10;
        ok=Math.abs(angleDifference(Math.atan2(dy,dx),c.angle))<=angularTol;
      }
    }
    if(c.type==="ordered-x")ok=dx>axisTolerance(a,b,"x",dx);
    if(c.type==="offset"){
      finite(c.dx,"offset dx");finite(c.dy,"offset dy");
      ok=near(dx,c.dx,typeof c.tolerance === "number" && typeof c.tolerance === "number" && typeof c.tolerance === "number" && Number.isFinite(c.tolerance)?Math.max(0,c.tolerance):axisTolerance(a,b,"x",Math.max(Math.abs(dx),Math.abs(c.dx))))&&
        near(dy,c.dy,typeof c.tolerance === "number" && Number.isFinite(c.tolerance)?Math.max(0,c.tolerance):axisTolerance(a,b,"y",Math.max(Math.abs(dy),Math.abs(c.dy))));
    }
    if(c.type==="parallel"||c.type==="perpendicular"){
      const d=point(c.d),cc=point(c.c),u={x:dx,y:dy},v={x:d.x-cc.x,y:d.y-cc.y};
      const lu=Math.hypot(u.x,u.y),lv=Math.hypot(v.x,v.y);
      if(!Number.isFinite(lu)||!Number.isFinite(lv)||lu<=lengthResolution(a,b)||lv<=lengthResolution(cc,d))
        throw new RangeError("Parallel/perpendicular constraints require two nonzero, numerically resolved directions.");
      const angularTol=typeof c.tolerance === "number" && Number.isFinite(c.tolerance)?Math.max(0,c.tolerance):REL_TOL*10;
      const normalized=c.type==="parallel"?(u.x*v.y-u.y*v.x)/(lu*lv):(u.x*v.x+u.y*v.y)/(lu*lv);
      ok=Math.abs(normalized)<=angularTol;
    }
    if(!ok)throw new RangeError("Spatial constraint ["+c.type+"] failed between ["+c.a+"] and ["+c.b+"].");
  }
  return true;
}
export function createSpatialModel(input: SpatialModel): Readonly<SpatialModel> {
  const model=clone(input);
  if(model?.constraints!==undefined&&!Array.isArray(model.constraints))throw new TypeError("Spatial constraints must be an array.");
  model.constraints=model.constraints??[];
  validateSpatialModel(model);return freeze(model);
}

/**
 * Resolve a small, explicit constraint language by deterministic propagation.
 * Free coordinates are never guessed: underdetermined or conflicting systems
 * fail rather than producing a visually plausible but physically arbitrary scene.
 */
export function solveSpatialModel(input: SpatialModel): Readonly<SpatialModel> {
  const model=clone(input);
  if(!model||typeof model!=="object"||!Array.isArray(model.entities))throw new TypeError("A spatial solver input requires an entity array.");
  if(model.constraints!==undefined&&!Array.isArray(model.constraints))throw new TypeError("Spatial constraints must be an array.");
  const points = new Map<string, MutablePoint>(model.entities.filter((e): e is SpatialPointEntity => e.type === "point").map(p => [p.id, p]));
  const constraints=model.constraints||[];let changed=true;
  const known = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
  const set = (p: MutablePoint, key: "x" | "y", value: number, c: SpatialConstraint, a: MutablePoint, b: MutablePoint, scale?: number): boolean => {
    if(!known(value))throw new RangeError("Spatial constraint produced a non-finite coordinate.");
    const tol=constraintTolerance(c,(a||p) as SpatialPoint,(b||p) as SpatialPoint,scale??Math.abs(value));
    if(known(p[key])){if(!near(p[key],value,tol))throw new RangeError("Conflicting spatial constraints at point ["+p.id+"].");return false;}
    p[key]=value;return true;
  };
  for(let pass=0;pass<Math.max(1,points.size*constraints.length+1)&&changed;pass++){
    changed=false;
    for(const c of constraints){
      const a=points.get(c.a),b=points.get(c.b);
      if(!a||!b)throw new TypeError("Constraint references an unknown point.");
      if(c.type==="coincident"||c.type==="horizontal"||c.type==="vertical"){
        const keys: Array<"x" | "y"> = c.type==="horizontal" ? ["y"] : c.type==="vertical" ? ["x"] : ["x","y"];
        for(const key of keys){
          if(known(a[key])&&!known(b[key]))changed=set(b,key,a[key],c,a,b,Math.abs(a[key]))||changed;
          else if(known(b[key])&&!known(a[key]))changed=set(a,key,b[key],c,a,b,Math.abs(b[key]))||changed;
        }
      }else if(c.type==="offset"){
        finite(c.dx,"offset dx");finite(c.dy,"offset dy");
        if(known(a.x)&&known(a.y)){changed=set(b,"x",a.x+c.dx,c,a,b,Math.max(Math.abs(a.x),Math.abs(c.dx)))||changed;changed=set(b,"y",a.y+c.dy,c,a,b,Math.max(Math.abs(a.y),Math.abs(c.dy)))||changed;}
        else if(known(b.x)&&known(b.y)){changed=set(a,"x",b.x-c.dx,c,a,b,Math.max(Math.abs(b.x),Math.abs(c.dx)))||changed;changed=set(a,"y",b.y-c.dy,c,a,b,Math.max(Math.abs(b.y),Math.abs(c.dy)))||changed;}
      }else if(c.type==="distance"&&typeof c.value==="number"&&Number.isFinite(c.value)&&typeof c.angle==="number"&&Number.isFinite(c.angle)){
        const dx=c.value*Math.cos(c.angle),dy=c.value*Math.sin(c.angle);
        if(known(a.x)&&known(a.y)){changed=set(b,"x",a.x+dx,c,a,b,Math.max(Math.abs(a.x),Math.abs(dx)))||changed;changed=set(b,"y",a.y+dy,c,a,b,Math.max(Math.abs(a.y),Math.abs(dy)))||changed;}
        else if(known(b.x)&&known(b.y)){changed=set(a,"x",b.x-dx,c,a,b,Math.max(Math.abs(b.x),Math.abs(dx)))||changed;changed=set(a,"y",b.y-dy,c,a,b,Math.max(Math.abs(b.y),Math.abs(dy)))||changed;}
      }
    }
  }
  const unresolved = [...points.values()].filter((p): p is MutablePoint => !known(p.x) || !known(p.y));
  if(unresolved.length)throw new RangeError("Spatial constraints are underdetermined for points: "+unresolved.map(p=>p.id).join(", "));
  return createSpatialModel(model);
}
export function getSpatialBounds(model: SpatialModel): SpatialBounds {
  validateSpatialModel(model);const pts = new Map<string, SpatialPoint>(model.entities.filter((e): e is SpatialPointEntity => e.type === "point").map(p => [p.id, p as SpatialPoint]));
  const point = (id: string): SpatialPoint => {
    const resolved = pts.get(id);
    if (!resolved) throw new TypeError("Spatial reference [" + id + "] must resolve to a point.");
    return resolved;
  };
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  const add = (x: number, y: number): void => {finite(x,"bound x");finite(y,"bound y");minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);};
  for(const e of model.entities){
    if(e.type==="point")add(e.x as number,e.y as number);
    if(e.type==="circle"){const p=point(e.center);add(p.x-e.radius,p.y-e.radius);add(p.x+e.radius,p.y+e.radius);}
    if(e.type==="label"){const p=point(e.at);add(p.x+(e.offset?.[0]??0),p.y+(e.offset?.[1]??0));}
    if(e.type==="dimension"){
      const a=point(e.from),b=point(e.to),d=distance(a,b),o=e.offset??0,ox=-(b.y-a.y)/d*o,oy=(b.x-a.x)/d*o;
      add(a.x+ox,a.y+oy);add(b.x+ox,b.y+oy);
    }
  }
  if(![minX,minY,maxX,maxY].every(Number.isFinite))throw new RangeError("Spatial model has no finite bounds.");
  let width=maxX-minX,height=maxY-minY;
  if(!Number.isFinite(width)||!Number.isFinite(height))throw new RangeError("Spatial model bounds exceed the representable numeric range.");
  if(width===0){minX-=.5;maxX+=.5;width=1;}
  if(height===0){minY-=.5;maxY+=.5;height=1;}
  return {minX,minY,maxX,maxY,width,height};
}
export function projectSpatialModel(model: SpatialModel, { width = 760, height = 280, padding = 28 }: Partial<SpatialViewport> = {}): SpatialProjection {
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||!Number.isFinite(padding)||padding<0||padding*2>=Math.min(width,height))
    throw new RangeError("Spatial viewport dimensions and padding are invalid.");
  const bounds=getSpatialBounds(model),scale=Math.min((width-2*padding)/bounds.width,(height-2*padding)/bounds.height);
  if(!Number.isFinite(scale)||scale<=0)throw new RangeError("Spatial model cannot be projected at this numeric scale.");
  const cx=bounds.minX/2+bounds.maxX/2,cy=bounds.minY/2+bounds.maxY/2,flip=model.coordinateSystem.yDirection==="up"?-1:1;
  return {width,height,scale,bounds,toScreen: (x: number, y: number): SpatialScreenPoint => {
    finite(x,"projected x");finite(y,"projected y");
    return {x:width/2+(x-cx)*scale,y:height/2+(y-cy)*scale*flip};
  }};
}
