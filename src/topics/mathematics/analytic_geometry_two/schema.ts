import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const CIRCLE_GENERAL_VARS_DB=Object.freeze({
 A:{name:"General form coefficient A",symbol:"A",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"},
 C:{name:"General form coefficient C",symbol:"C",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"},
 F:{name:"General form constant F",symbol:"F",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"},
 r:{name:"Radius",symbol:"r",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"},
 c_x:{name:"Circle center X",symbol:"c_x",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"},
 c_y:{name:"Circle center Y",symbol:"c_y",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"},
 x:{name:"Point X",symbol:"x",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"},
 y:{name:"Point Y",symbol:"y",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"}
} satisfies Readonly<Record<string,TopicVariableDefinition>>);