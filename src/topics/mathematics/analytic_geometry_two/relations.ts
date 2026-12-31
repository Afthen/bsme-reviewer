import { defineRelation } from "@core/knowledge/relation_builder.js";
export const CIRCLE_GENERAL_RELATIONS=Object.freeze([
 defineRelation({id:"eq_cg_cx_from_general",name:"Circle Center X from General Form",canonicalTex:"c_x=-A/2",formula:"c_x = -A / 2"}),
 defineRelation({id:"eq_cg_cy_from_general",name:"Circle Center Y from General Form",canonicalTex:"c_y=-C/2",formula:"c_y = -C / 2"}),
 defineRelation({id:"eq_cg_radius_from_general",name:"Radius from General Form",canonicalTex:"r=\\sqrt{A^2/4+C^2/4-F}",formula:"r = sqrt(A**2/4 + C**2/4 - F)"}),
 defineRelation({id:"eq_cg_point_on_circle",name:"Point on Circle",canonicalTex:"x^2+y^2+Ax+Cy+F=0",formula:"x**2 + y**2 + A*x + C*y + F = 0"})
]);