"use client";

import { useMemo } from "react";
import QRCode from "qrcode";

/**
 * Pure React JSX SVG QR Code renderer for
 * scannable chairside salon & barber consultation sharing.
 */
export function QrCodeSvg({
  value,
  size = 112,
  label = "QR code for shareable barber reference card",
}: {
  value: string;
  size?: number;
  label?: string;
}) {
  const matrix = useMemo(() => {
    try {
      const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
      const dim = qr.modules.size;
      const cells: Array<{ x: number; y: number }> = [];
      for (let r = 0; r < dim; r++) {
        for (let c = 0; c < dim; c++) {
          if (qr.modules.get(r, c)) {
            cells.push({ x: c, y: r });
          }
        }
      }
      return { dim, cells };
    } catch {
      return null;
    }
  }, [value]);

  if (!matrix) return null;
  const viewDim = matrix.dim + 4;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${viewDim} ${viewDim}`}
      role="img"
      aria-label={label}
      className="rounded-xl border border-[#E7E3DA] bg-white p-1"
    >
      <rect x={0} y={0} width={viewDim} height={viewDim} fill="#FFFFFF" />
      {matrix.cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x + 2}
          y={cell.y + 2}
          width={1}
          height={1}
          fill="#20211F"
        />
      ))}
    </svg>
  );
}
