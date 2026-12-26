// Draws a QR code as one SVG path.
import { encode } from "../vendor/uqr.js";

const SVG = "http://www.w3.org/2000/svg";

export function drawQr(text, label, parent) {
  const { data, size } = encode(text, { ecc: "M", border: 2 });
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
  svg.setAttribute("class", "qr");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", label);
  const path = document.createElementNS(SVG, "path");
  path.setAttribute("d", data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ""))).join(""));
  path.setAttribute("shape-rendering", "crispEdges");
  svg.append(path);
  parent.append(svg);
}
