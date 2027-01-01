export interface JsQrResult {
  data: string;
  location: unknown;
}
declare function jsQR(data: Uint8ClampedArray, width: number, height: number, options?: { inversionAttempts?: string }): JsQrResult | null;
export default jsQR;