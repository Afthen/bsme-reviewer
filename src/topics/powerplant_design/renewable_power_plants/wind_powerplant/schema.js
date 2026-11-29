/**
 * Variables for wind resource, rotor geometry, aerodynamic capture, and electric output.
 */
import { DIMENSIONS } from "../../../../core/dimensions.js";
export const WIND_POWER_VARS_DB = Object.freeze({
  rho_air:{name:"Ambient Air Density",symbol:"\\rho",dimension:DIMENSIONS.DENSITY,unit:"kg/m^3"},
  D_rotor:{name:"Rotor Diameter",symbol:"D",dimension:DIMENSIONS.LENGTH,unit:"m"},
  A_rotor:{name:"Rotor Swept Area",symbol:"A",dimension:DIMENSIONS.AREA,unit:"m^2"},
  V_wind:{name:"Undisturbed Wind Speed",symbol:"V",dimension:DIMENSIONS.VELOCITY,unit:"m/s"},
  C_p:{name:"Rotor Power Coefficient",symbol:"C_p",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"},
  eta_drive:{name:"Drivetrain Efficiency",symbol:"\\eta_{drive}",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"},
  eta_gen:{name:"Generator Efficiency",symbol:"\\eta_{gen}",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"},
  P_wind:{name:"Kinetic Power Available in Wind",symbol:"P_{wind}",dimension:DIMENSIONS.POWER,unit:"W"},
  P_shaft:{name:"Captured Rotor Shaft Power",symbol:"P_{shaft}",dimension:DIMENSIONS.POWER,unit:"W"},
  P_e:{name:"Electrical Power Output",symbol:"P_e",dimension:DIMENSIONS.POWER,unit:"W"},
  omega:{name:"Rotor Angular Speed",symbol:"\\omega",dimension:DIMENSIONS.ROT_SPEED,unit:"rad/s"},
  R_rotor:{name:"Rotor Radius",symbol:"R",dimension:DIMENSIONS.LENGTH,unit:"m"},
  lambda_tip:{name:"Tip-Speed Ratio",symbol:"\\lambda",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"},
  P_rated:{name:"Rated Electrical Power",symbol:"P_{rated}",dimension:DIMENSIONS.POWER,unit:"W"},
  t_op:{name:"Operating Duration",symbol:"t",dimension:DIMENSIONS.TIME,unit:"s"},
  E_gen:{name:"Electrical Energy Generated",symbol:"E_{gen}",dimension:DIMENSIONS.ENERGY,unit:"J"},
  CF:{name:"Capacity Factor over the Operating Interval",symbol:"CF",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"}
});
