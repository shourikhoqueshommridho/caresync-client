import {
  formatPaymentProviderLabel,
  type PaymentReceiptData,
} from "@/lib/payments";

const PAGE_WIDTH = 595.28; // A4 width in pt
const PAGE_HEIGHT = 841.89; // A4 height in pt
const MARGIN_X = 48;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;

function sanitizePdfText(value: string): string {
  const normalized = value
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, "...")
    .replace(/\u09F3/g, "BDT ")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return normalized
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapText(text: string, maxChars: number): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [""];
  if (clean.length <= maxChars) return [clean];

  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    if (word.length > maxChars) {
      if (current) {
        lines.push(current);
        current = "";
      }
      for (let i = 0; i < word.length; i += maxChars) {
        lines.push(word.slice(i, i + maxChars));
      }
      continue;
    }

    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }

  if (current) {
    lines.push(current);
  }
  return lines;
}

function formatMoney(amountMinorUnits: number, currency: string): string {
  const major = amountMinorUnits / 100;
  const formatted = major.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${currency} ${formatted}`;
}

function formatDisplayDate(isoValue: string): string {
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) return isoValue || "N/A";
  return parsed.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatConsultationModes(receipt: PaymentReceiptData): string {
  const source =
    receipt.appointment.consultationModes.length > 0
      ? receipt.appointment.consultationModes
      : [receipt.appointment.consultationMode];

  const labels = source.map((mode) => {
    const normalized = mode.toLowerCase();
    if (normalized === "video") return "Video";
    if (normalized === "in-person") return "In-person";
    return mode;
  });

  return Array.from(new Set(labels)).join(" + ") || "In-person";
}

function drawRect(
  commands: string[],
  x: number,
  y: number,
  w: number,
  h: number,
  fillRgb?: readonly [number, number, number],
  strokeRgb?: readonly [number, number, number],
  lineWidth = 0.75,
): void {
  commands.push("q");
  if (fillRgb) {
    commands.push(`${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg`);
  }
  if (strokeRgb) {
    commands.push(`${strokeRgb[0]} ${strokeRgb[1]} ${strokeRgb[2]} RG`);
    commands.push(`${lineWidth} w`);
  }
  commands.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`);
  if (fillRgb && strokeRgb) {
    commands.push("B");
  } else if (fillRgb) {
    commands.push("f");
  } else if (strokeRgb) {
    commands.push("S");
  }
  commands.push("Q");
}

function drawLine(
  commands: string[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rgb: readonly [number, number, number],
  lineWidth = 0.75,
): void {
  commands.push("q");
  commands.push(`${rgb[0]} ${rgb[1]} ${rgb[2]} RG`);
  commands.push(`${lineWidth} w`);
  commands.push(`${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
  commands.push("Q");
}

function drawText(
  commands: string[],
  text: string,
  x: number,
  y: number,
  font: "F1" | "F2",
  size: number,
  rgb: readonly [number, number, number],
): void {
  commands.push("BT");
  commands.push(`/${font} ${size} Tf`);
  commands.push(`${rgb[0]} ${rgb[1]} ${rgb[2]} rg`);
  commands.push(`1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm`);
  commands.push(`(${sanitizePdfText(text)}) Tj`);
  commands.push("ET");
}

function approximateTextWidth(text: string, size: number, bold: boolean): number {
  const avgFactor = bold ? 0.56 : 0.51;
  return text.length * size * avgFactor;
}

function drawRightAlignedText(
  commands: string[],
  text: string,
  rightX: number,
  y: number,
  font: "F1" | "F2",
  size: number,
  rgb: readonly [number, number, number],
): void {
  const width = approximateTextWidth(text, size, font === "F2");
  drawText(commands, text, rightX - width, y, font, size, rgb);
}

export function buildPaymentReceiptPdfBytes(
  receipt: PaymentReceiptData,
): Uint8Array {
  const NAVY: readonly [number, number, number] = [0.059, 0.141, 0.278];
  const PRIMARY: readonly [number, number, number] = [0.114, 0.306, 0.847];
  const SLATE: readonly [number, number, number] = [0.345, 0.412, 0.545];
  const MUTED: readonly [number, number, number] = [0.51, 0.57, 0.66];
  const BORDER: readonly [number, number, number] = [0.85, 0.89, 0.95];
  const SURFACE: readonly [number, number, number] = [0.965, 0.978, 0.996];
  const EMERALD_BG: readonly [number, number, number] = [0.91, 0.98, 0.945];
  const EMERALD_BORDER: readonly [number, number, number] = [0.65, 0.89, 0.76];
  const EMERALD_TEXT: readonly [number, number, number] = [0.055, 0.44, 0.26];
  const WHITE: readonly [number, number, number] = [1, 1, 1];
  const AMBER_BG: readonly [number, number, number] = [1, 0.97, 0.91];
  const AMBER_BORDER: readonly [number, number, number] = [0.96, 0.82, 0.56];
  const AMBER_TEXT: readonly [number, number, number] = [0.61, 0.32, 0.04];

  const commands: string[] = [];

  // Subtle outer sheet border
  drawRect(commands, 24, 24, PAGE_WIDTH - 48, PAGE_HEIGHT - 48, WHITE, BORDER, 0.8);

  // Header brand bar
  const headerHeight = 96;
  const headerY = PAGE_HEIGHT - 24 - headerHeight;
  drawRect(commands, 24, headerY, PAGE_WIDTH - 48, headerHeight, NAVY);

  // CareSync logo accent pill
  drawRect(commands, MARGIN_X, headerY + 34, 34, 34, PRIMARY);
  drawText(commands, "CS", MARGIN_X + 7.5, headerY + 46, "F2", 13, WHITE);

  drawText(commands, "CareSync", MARGIN_X + 44, headerY + 52, "F2", 22, WHITE);
  drawText(
    commands,
    "Digital Healthcare & Consultation Platform",
    MARGIN_X + 44,
    headerY + 35,
    "F1",
    9.5,
    [0.78, 0.84, 0.94],
  );

  drawRightAlignedText(
    commands,
    "PAYMENT RECEIPT",
    PAGE_WIDTH - MARGIN_X,
    headerY + 54,
    "F2",
    13,
    WHITE,
  );
  drawRightAlignedText(
    commands,
    `Receipt No: ${receipt.receiptNumber}`,
    PAGE_WIDTH - MARGIN_X,
    headerY + 37,
    "F1",
    9.5,
    [0.78, 0.84, 0.94],
  );

  let cursorY = headerY - 28;

  // Status badge & payment date row
  drawRect(commands, MARGIN_X, cursorY - 20, 118, 24, EMERALD_BG, EMERALD_BORDER, 0.8);
  drawText(commands, "STATUS: PAID", MARGIN_X + 16, cursorY - 12, "F2", 9.5, EMERALD_TEXT);

  drawRightAlignedText(
    commands,
    `Payment Date: ${formatDisplayDate(receipt.paidAt)}`,
    PAGE_WIDTH - MARGIN_X,
    cursorY - 12,
    "F1",
    9.5,
    SLATE,
  );

  cursorY -= 44;

  // Details grid card
  const leftFields: Array<{ label: string; value: string }> = [
    { label: "Patient Name", value: receipt.patient.name },
    { label: "Doctor / Specialist", value: receipt.doctor.name },
    ...(receipt.doctor.designation
      ? [{ label: "Designation", value: receipt.doctor.designation }]
      : []),
    { label: "Consultation Type", value: formatConsultationModes(receipt) },
  ];

  const appointmentDateTime = [
    receipt.appointment.date || "N/A",
    receipt.appointment.startTime && receipt.appointment.endTime
      ? `${receipt.appointment.startTime} - ${receipt.appointment.endTime}`
      : receipt.appointment.startTime || "",
  ]
    .filter(Boolean)
    .join(" | ");

  const rightFields: Array<{ label: string; value: string }> = [
    { label: "Transaction ID", value: receipt.transactionId },
    { label: "Payment Gateway", value: formatPaymentProviderLabel(receipt.provider) },
    { label: "Appointment ID", value: receipt.appointment.id },
    { label: "Appointment Schedule", value: appointmentDateTime },
  ];

  const colGap = 24;
  const colWidth = (CONTENT_WIDTH - colGap) / 2;
  const maxCharsPerCol = 36;

  const measureColumnHeight = (fields: Array<{ label: string; value: string }>): number => {
    let total = 24;
    for (const field of fields) {
      const lines = wrapText(field.value, maxCharsPerCol);
      total += 12 + lines.length * 13 + 10;
    }
    return total;
  };

  const cardHeight = Math.max(
    measureColumnHeight(leftFields),
    measureColumnHeight(rightFields),
    156,
  );
  const cardY = cursorY - cardHeight;

  drawRect(commands, MARGIN_X, cardY, CONTENT_WIDTH, cardHeight, SURFACE, BORDER, 0.75);

  const renderColumn = (
    fields: Array<{ label: string; value: string }>,
    startX: number,
  ): void => {
    let y = cursorY - 18;
    for (const field of fields) {
      drawText(commands, field.label.toUpperCase(), startX, y, "F2", 7.8, MUTED);
      y -= 13;
      const lines = wrapText(field.value, maxCharsPerCol);
      for (const line of lines) {
        drawText(commands, line, startX, y, "F1", 10, NAVY);
        y -= 13;
      }
      y -= 8;
    }
  };

  renderColumn(leftFields, MARGIN_X + 16);
  drawLine(
    commands,
    MARGIN_X + colWidth + colGap / 2,
    cardY + 14,
    MARGIN_X + colWidth + colGap / 2,
    cursorY - 14,
    BORDER,
    0.75,
  );
  renderColumn(rightFields, MARGIN_X + colWidth + colGap + 12);

  cursorY = cardY - 30;

  // Fee Breakdown Section
  drawText(commands, "FEE BREAKDOWN", MARGIN_X, cursorY, "F2", 9.5, NAVY);
  cursorY -= 12;

  const tableHeaderH = 26;
  drawRect(
    commands,
    MARGIN_X,
    cursorY - tableHeaderH,
    CONTENT_WIDTH,
    tableHeaderH,
    [0.93, 0.955, 0.99],
    BORDER,
    0.75,
  );
  drawText(commands, "DESCRIPTION", MARGIN_X + 14, cursorY - 16, "F2", 8.5, SLATE);
  drawRightAlignedText(
    commands,
    `AMOUNT (${receipt.currency})`,
    PAGE_WIDTH - MARGIN_X - 14,
    cursorY - 16,
    "F2",
    8.5,
    SLATE,
  );
  cursorY -= tableHeaderH;

  for (const line of receipt.feeBreakdown) {
    const wrapped = wrapText(line.label, 52);
    const rowH = Math.max(28, wrapped.length * 14 + 14);
    drawRect(commands, MARGIN_X, cursorY - rowH, CONTENT_WIDTH, rowH, WHITE, BORDER, 0.6);

    let lineY = cursorY - 17;
    for (const part of wrapped) {
      drawText(commands, part, MARGIN_X + 14, lineY, "F1", 10, NAVY);
      lineY -= 13;
    }

    drawRightAlignedText(
      commands,
      formatMoney(line.amountMinorUnits, receipt.currency),
      PAGE_WIDTH - MARGIN_X - 14,
      cursorY - 17,
      "F1",
      10,
      NAVY,
    );
    cursorY -= rowH;
  }

  // Total Paid Row
  const totalH = 38;
  drawRect(
    commands,
    MARGIN_X,
    cursorY - totalH,
    CONTENT_WIDTH,
    totalH,
    SURFACE,
    BORDER,
    0.9,
  );
  drawText(commands, "Total Amount Paid", MARGIN_X + 14, cursorY - 23, "F2", 11, NAVY);
  drawRightAlignedText(
    commands,
    formatMoney(receipt.amountMinorUnits, receipt.currency),
    PAGE_WIDTH - MARGIN_X - 14,
    cursorY - 23,
    "F2",
    12,
    PRIMARY,
  );
  cursorY -= totalH + 22;

  // Optional refund review notice
  if (receipt.reconciliationStatus === "MANUAL_REFUND_REQUIRED") {
    const noteH = 38;
    drawRect(
      commands,
      MARGIN_X,
      cursorY - noteH,
      CONTENT_WIDTH,
      noteH,
      AMBER_BG,
      AMBER_BORDER,
      0.75,
    );
    drawText(
      commands,
      "Notice: This transaction is flagged for manual refund review. Please contact CareSync support.",
      MARGIN_X + 12,
      cursorY - 23,
      "F1",
      9,
      AMBER_TEXT,
    );
    cursorY -= noteH + 18;
  }

  // Confirmation statement
  drawLine(commands, MARGIN_X, 118, PAGE_WIDTH - MARGIN_X, 118, BORDER, 0.75);
  drawText(
    commands,
    "Payment Verification Note",
    MARGIN_X,
    98,
    "F2",
    9,
    NAVY,
  );
  drawText(
    commands,
    "This receipt confirms a verified PAID transaction recorded in CareSync. Amounts and transaction details",
    MARGIN_X,
    83,
    "F1",
    8.5,
    SLATE,
  );
  drawText(
    commands,
    "are retrieved directly from authenticated server records. No physical signature is required.",
    MARGIN_X,
    71,
    "F1",
    8.5,
    SLATE,
  );
  drawText(
    commands,
    `Payment ID: ${receipt.paymentId}  |  Generated: ${formatDisplayDate(new Date().toISOString())}`,
    MARGIN_X,
    46,
    "F1",
    8,
    MUTED,
  );

  // Assemble PDF 1.4 objects
  const streamContent = commands.join("\n");
  const encoder = new TextEncoder();
  const streamBytes = encoder.encode(streamContent);

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH.toFixed(2)} ${PAGE_HEIGHT.toFixed(2)}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n`,
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n",
    `6 0 obj\n<< /Length ${streamBytes.byteLength} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  const header = "%PDF-1.4\n";
  const parts: string[] = [header];
  const offsets: number[] = [0];
  let currentOffset = encoder.encode(header).byteLength;

  for (const obj of objects) {
    offsets.push(currentOffset);
    parts.push(obj);
    currentOffset += encoder.encode(obj).byteLength;
  }

  const xrefOffset = currentOffset;
  let xref = `xref\n0 ${objects.length + 1}\n`;
  xref += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i += 1) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }

  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  parts.push(xref, trailer);

  return encoder.encode(parts.join(""));
}

export function buildPaymentReceiptPdfBlob(receipt: PaymentReceiptData): Blob {
  const bytes = buildPaymentReceiptPdfBytes(receipt);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy], { type: "application/pdf" });
}

export function downloadPaymentReceiptPdf(receipt: PaymentReceiptData): void {
  const blob = buildPaymentReceiptPdfBlob(receipt);
  const url = URL.createObjectURL(blob);
  const safeReceiptNumber = receipt.receiptNumber
    .replace(/[^A-Za-z0-9-_]/g, "")
    .toLowerCase();
  const filename = `caresync-receipt-${safeReceiptNumber || receipt.paymentId}.pdf`;

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
