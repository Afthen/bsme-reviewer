declare const qrcode: (typeNumber: number, errorCorrectionLevel: "L" | "M" | "Q" | "H") => {
  addData: (data: string, mode?: string) => void;
  make: () => void;
  getModuleCount: () => number;
  isDark: (row: number, col: number) => boolean;
  createDataURL: (cellSize: number, margin: number) => string;
  createSvgTag: (cellSize: number, margin: number, alt?: string, title?: string) => string;
  createTableTag: (cellSize: number, margin: number) => string;
};
export default qrcode;
export { qrcode };