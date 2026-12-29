import {
  MASTERY_TEMP_HIGH_K,
  MASTERY_TEMP_LOW_K,
  blackbodyLinearRgb,
  getMasteryOklab,
  getOklabMasteryColor,
  masteryToKelvin
} from "../../src/ui/mastery/mastery_colors.js";

const rgb: readonly [number, number, number] = blackbodyLinearRgb(3200);
const kelvin: number = masteryToKelvin(0.5);
const lab: readonly [number, number, number] = getMasteryOklab(0.5);
const cssColor: string = getOklabMasteryColor(0.5);
const bounds: readonly [number, number] = [MASTERY_TEMP_LOW_K, MASTERY_TEMP_HIGH_K];

void rgb;
void kelvin;
void lab;
void cssColor;
void bounds;
