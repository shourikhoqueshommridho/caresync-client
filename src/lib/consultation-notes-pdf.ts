import type { ConsultationNotePdfData } from "@/lib/clinical";

const PAGE_WIDTH = 595.28; // A4 width in pt
const PAGE_HEIGHT = 841.89; // A4 height in pt
const MARGIN_X = 48;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
const BOTTOM_MARGIN = 64;

type Rgb = readonly [number, number, number];

const NAVY: Rgb = [0.059, 0.141, 0.278];
const PRIMARY: Rgb = [0.114, 0.306, 0.847];
const TEAL: Rgb = [0.05, 0.58, 0.53];
const SLATE: Rgb = [0.345, 0.412, 0.545];
const MUTED: Rgb = [0.51, 0.57, 0.66];
const BORDER: Rgb = [0.85, 0.89, 0.95];
const SURFACE: Rgb = [0.965, 0.978, 0.996];
const WHITE: Rgb = [1, 1, 1];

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

function wrapParagraphs(text: string, maxChars: number): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const rawPara of paragraphs) {
    const clean = rawPara.replace(/\s+/g, " ").trim();
    if (!clean) {
      if (lines.length > 0 && lines[lines.length - 1] !== "") {
        lines.push("");
      }
      continue;
    }

    const words = clean.split(" ");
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
  }

  return lines.length > 0 ? lines : ["-"];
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

function drawRect(
  commands: string[],
  x: number,
  y: number,
  w: number,
  h: number,
  fillRgb?: Rgb,
  strokeRgb?: Rgb,
  lineWidth = 0.75,
): void {
  commands.push("q");
  if (fillRgb) commands.push(`${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg`);
  if (strokeRgb) {
    commands.push(`${strokeRgb[0]} ${strokeRgb[1]} ${strokeRgb[2]} RG`);
    commands.push(`${lineWidth} w`);
  }
  commands.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`);
  if (fillRgb && strokeRgb) commands.push("B");
  else if (fillRgb) commands.push("f");
  else if (strokeRgb) commands.push("S");
  commands.push("Q");
}

function drawLine(
  commands: string[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rgb: Rgb,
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
  rgb: Rgb,
): void {
  commands.push("BT");
  commands.push(`/${font} ${size} Tf`);
  commands.push(`${rgb[0]} ${rgb[1]} ${rgb[2]} rg`);
  commands.push(`1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm`);
  commands.push(`(${sanitizePdfText(text)}) Tj`);
  commands.push("ET");
}

function approximateTextWidth(text: string, size: number, bold: boolean): number {
  return text.length * size * (bold ? 0.56 : 0.51);
}

function drawRightAlignedText(
  commands: string[],
  text: string,
  rightX: number,
  y: number,
  font: "F1" | "F2",
  size: number,
  rgb: Rgb,
): void {
  const width = approximateTextWidth(text, size, font === "F2");
  drawText(commands, text, rightX - width, y, font, size, rgb);
}

function drawPageHeader(
  commands: string[],
  data: ConsultationNotePdfData,
  isFirstPage: boolean,
): number {
  drawRect(commands, 24, 24, PAGE_WIDTH - 48, PAGE_HEIGHT - 48, WHITE, BORDER, 0.75);

  if (isFirstPage) {
    const headerH = 88;
    const headerY = PAGE_HEIGHT - 24 - headerH;
    drawRect(commands, 24, headerY, PAGE_WIDTH - 48, headerH, NAVY);
    drawRect(commands, MARGIN_X, headerY + 29, 32, 32, TEAL);
    drawText(commands, "CS", MARGIN_X + 7, headerY + 40.5, "F2", 12, WHITE);
    drawText(commands, "CareSync", MARGIN_X + 42, headerY + 47, "F2", 20, WHITE);
    drawText(
      commands,
      "Confidential Clinical Consultation Summary",
      MARGIN_X + 42,
      headerY + 31,
      "F1",
      9,
      [0.78, 0.84, 0.94],
    );

    drawRightAlignedText(
      commands,
      "CONSULTATION NOTES",
      PAGE_WIDTH - MARGIN_X,
      headerY + 49,
      "F2",
      12.5,
      WHITE,
    );
    drawRightAlignedText(
      commands,
      `Ref: ${data.documentNumber}`,
      PAGE_WIDTH - MARGIN_X,
      headerY + 33,
      "F1",
      9,
      [0.78, 0.84, 0.94],
    );

    return headerY - 22;
  }

  const miniHeaderY = PAGE_HEIGHT - 64;
  drawText(commands, "CareSync - Consultation Notes (Continued)", MARGIN_X, miniHeaderY, "F2", 10, NAVY);
  drawRightAlignedText(
    commands,
    `Ref: ${data.documentNumber}`,
    PAGE_WIDTH - MARGIN_X,
    miniHeaderY,
    "F1",
    9,
    MUTED,
  );
  drawLine(commands, MARGIN_X, miniHeaderY - 10, PAGE_WIDTH - MARGIN_X, miniHeaderY - 10, BORDER, 0.75);
  return miniHeaderY - 28;
}

export function buildConsultationNotePdfBytes(
  data: ConsultationNotePdfData,
): Uint8Array {
  const pages: string[][] = [];
  let commands: string[] = [];
  pages.push(commands);

  let cursorY = drawPageHeader(commands, data, true);

  const ensureSpace = (neededHeight: number): void => {
    if (cursorY - neededHeight < BOTTOM_MARGIN) {
      commands = [];
      pages.push(commands);
      cursorY = drawPageHeader(commands, data, false);
    }
  };

  // Patient / Appointment / Operator Metadata Card
  const leftFields: Array<{ label: string; value: string }> = [
    { label: "Patient Name", value: data.patient.name },
    { label: "Doctor / Operator", value: data.doctor.name },
    ...(data.doctor.designation
      ? [{ label: "Designation", value: data.doctor.designation }]
      : []),
  ];

  const scheduleText = [
    data.appointment.date || "N/A",
    data.appointment.startTime && data.appointment.endTime
      ? `${data.appointment.startTime} - ${data.appointment.endTime}`
      : data.appointment.startTime || "",
  ]
    .filter(Boolean)
    .join(" | ");

  const rightFields: Array<{ label: string; value: string }> = [
    { label: "Appointment ID", value: data.appointment.id },
    { label: "Appointment Schedule", value: scheduleText },
    { label: "Consultation Date", value: formatDisplayDate(data.note.consultationDate) },
    {
      label: "Mode",
      value:
        data.appointment.consultationMode === "video" ? "Video" : "In-person",
    },
  ];

  const colGap = 24;
  const colW = (CONTENT_WIDTH - colGap) / 2;
  const maxMetaChars = 36;

  const measureCol = (fields: Array<{ label: string; value: string }>): number =>
    fields.reduce(
      (sum, f) => sum + 12 + wrapParagraphs(f.value, maxMetaChars).length * 12 + 8,
      20,
    );

  const cardH = Math.max(measureCol(leftFields), measureCol(rightFields), 120);
  const cardY = cursorY - cardH;
  drawRect(commands, MARGIN_X, cardY, CONTENT_WIDTH, cardH, SURFACE, BORDER, 0.75);

  const renderCol = (
    fields: Array<{ label: string; value: string }>,
    startX: number,
  ): void => {
    let y = cursorY - 16;
    for (const field of fields) {
      drawText(commands, field.label.toUpperCase(), startX, y, "F2", 7.5, MUTED);
      y -= 12;
      for (const line of wrapParagraphs(field.value, maxMetaChars)) {
        drawText(commands, line, startX, y, "F1", 9.8, NAVY);
        y -= 12;
      }
      y -= 7;
    }
  };

  renderCol(leftFields, MARGIN_X + 14);
  drawLine(
    commands,
    MARGIN_X + colW + colGap / 2,
    cardY + 12,
    MARGIN_X + colW + colGap / 2,
    cursorY - 12,
    BORDER,
    0.75,
  );
  renderCol(rightFields, MARGIN_X + colW + colGap + 10);

  cursorY = cardY - 24;

  // Clinical Sections (auto-wrapping & multi-page pagination)
  const sections: Array<{ title: string; content: string }> = [
    { title: "Chief Complaint", content: data.note.chiefComplaint },
    { title: "Symptoms", content: data.note.symptoms },
    { title: "Clinical Observations", content: data.note.clinicalObservations },
    { title: "Diagnosis", content: data.note.diagnosis },
    { title: "Treatment Plan", content: data.note.treatmentPlan },
    { title: "Follow-Up Instructions", content: data.note.followUpInstructions },
    ...(data.note.additionalNotes
      ? [{ title: "Additional Notes", content: data.note.additionalNotes }]
      : []),
  ];

  const maxLineChars = 84;
  const lineHeight = 13.5;

  for (const section of sections) {
    const wrappedLines = wrapParagraphs(section.content, maxLineChars);
    let lineIndex = 0;
    let isContinuation = false;

    while (lineIndex < wrappedLines.length) {
      ensureSpace(56);

      // Section heading bar
      drawRect(commands, MARGIN_X, cursorY - 18, CONTENT_WIDTH, 20, [0.93, 0.955, 0.99]);
      drawRect(commands, MARGIN_X, cursorY - 18, 3, 20, PRIMARY);
      drawText(
        commands,
        isContinuation
          ? `${section.title.toUpperCase()} (CONTINUED)`
          : section.title.toUpperCase(),
        MARGIN_X + 11,
        cursorY - 11.5,
        "F2",
        8.5,
        NAVY,
      );
      cursorY -= 32;

      while (lineIndex < wrappedLines.length && cursorY > BOTTOM_MARGIN + 10) {
        const line = wrappedLines[lineIndex] ?? "";
        if (line) {
          drawText(commands, line, MARGIN_X + 6, cursorY, "F1", 9.8, SLATE);
        }
        cursorY -= lineHeight;
        lineIndex += 1;
      }

      if (lineIndex < wrappedLines.length) {
        isContinuation = true;
        ensureSpace(9999); // Force new page cleanly
      } else {
        cursorY -= 14;
      }
    }
  }

  // Stamp footers with accurate "Page X of Y" on every page
  const totalPages = pages.length;
  const generatedLabel = formatDisplayDate(data.generatedAt);
  for (let i = 0; i < totalPages; i += 1) {
    const pageCommands = pages[i];
    if (!pageCommands) continue;
    drawLine(pageCommands, MARGIN_X, 50, PAGE_WIDTH - MARGIN_X, 50, BORDER, 0.6);
    drawText(
      pageCommands,
      `CareSync Confidential Medical Record  |  Generated: ${generatedLabel}`,
      MARGIN_X,
      37,
      "F1",
      7.8,
      MUTED,
    );
    drawRightAlignedText(
      pageCommands,
      `Page ${i + 1} of ${totalPages}`,
      PAGE_WIDTH - MARGIN_X,
      37,
      "F2",
      8,
      SLATE,
    );
  }

  // Build valid multi-page PDF 1.4 binary
  const encoder = new TextEncoder();
  const objects: string[] = [];

  // Object 1: Catalog, Object 2: Pages, Object 3: Helvetica, Object 4: Helvetica-Bold
  const pageObjectIds: number[] = [];
  for (let i = 0; i < pages.length; i += 1) {
    pageObjectIds.push(5 + i * 2);
  }

  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>\nendobj\n`,
  );
  objects.push(
    "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n",
  );
  objects.push(
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n",
  );

  for (let i = 0; i < pages.length; i += 1) {
    const pageObjId = 5 + i * 2;
    const contentObjId = pageObjId + 1;
    const streamContent = (pages[i] ?? []).join("\n");
    const streamBytes = encoder.encode(streamContent);

    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH.toFixed(2)} ${PAGE_HEIGHT.toFixed(2)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`,
    );
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${streamBytes.byteLength} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    );
  }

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

export function buildConsultationNotePdfBlob(
  data: ConsultationNotePdfData,
): Blob {
  const bytes = buildConsultationNotePdfBytes(data);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy], { type: "application/pdf" });
}

export function downloadConsultationNotePdf(
  data: ConsultationNotePdfData,
): void {
  const blob = buildConsultationNotePdfBlob(data);
  const url = URL.createObjectURL(blob);
  const safeDocNum = data.documentNumber
    .replace(/[^A-Za-z0-9-_]/g, "")
    .toLowerCase();
  const safeDate = (data.appointment.date || "record").replace(/[^0-9-]/g, "");
  const filename = `caresync-consultation-notes-${safeDate}-${safeDocNum || data.note.id}.pdf`;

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
