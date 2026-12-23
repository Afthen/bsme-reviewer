import { MATH_DELIMITERS, typesetMath, type MathRenderer, type MathRenderOptions } from "../../src/ui/math_typesetting.js";

const options: MathRenderOptions = { delimiters: MATH_DELIMITERS, throwOnError: false, ignoredTags: ["code"] };
const renderer: MathRenderer = (_element, _renderOptions) => undefined;
const applied: boolean = typesetMath(null, renderer);

void options;
void applied;
