import type {
  AdminPaymentExportResponseData,
  GlobalAnalyticsData,
} from "@/lib/admin-analytics";
import { formatPaymentProviderLabel } from "@/lib/payments";

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN_X = 40;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
const BOTTOM_MARGIN = 54;

type Rgb = readonly [number, number, number];
const NAVY: Rgb = [0.059, 0.141, 0.278];
const PRIMARY: Rgb = [0.114, 0.306, 0.847];
const SLATE: Rgb = [0.345, 0.412, 0.545];
const MUTED: Rgb = [0.51, 0.57, 0.66];
const BORDER: Rgb = [0.85, 0.89, 0.95];
const SURFACE: Rgb = [0.965, 0.978, 0.996];
const WHITE: Rgb = [1, 1, 1];

function escapeCsvCell(value: string | number | undefined): string {
  const str = String(value ?? "");
  // Guard against CSV formula injection in spreadsheet tools
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatMoney(amountMinorUnits: number, currency: string): string {
  const amount = (amountMinorUnits / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${currency} ${amount}`;
}

function formatDateLabel(iso: string | undefined): string {
  if (!iso) return "All time";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toISOString().slice(0, 10);
}

function sanitizePdf(value: string): string {
  return value
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, "...")
    .replace(/\u09F3/g, "BDT ")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function truncateText(value: string, maxChars: number): string {
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, Math.max(0, maxChars - 3))}...`;
}

function drawRect(
  cmds: string[],
  x: number,
  y: number,
  w: number,
  h: number,
  fill?: Rgb,
  stroke?: Rgb,
  lw = 0.6,
): void {
  cmds.push("q");
  if (fill) cmds.push(`${fill[0]} ${fill[1]} ${fill[2]} rg`);
  if (stroke) {
    cmds.push(`${stroke[0]} ${stroke[1]} ${stroke[2]} RG`);
    cmds.push(`${lw} w`);
  }
  cmds.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`);
  if (fill && stroke) cmds.push("B");
  else if (fill) cmds.push("f");
  else if (stroke) cmds.push("S");
  cmds.push("Q");
}

function drawLine(
  cmds: string[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rgb: Rgb,
  lw = 0.6,
): void {
  cmds.push("q");
  cmds.push(`${rgb[0]} ${rgb[1]} ${rgb[2]} RG`);
  cmds.push(`${lw} w`);
  cmds.push(`${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
  cmds.push("Q");
}

function drawText(
  cmds: string[],
  text: string,
  x: number,
  y: number,
  font: "F1" | "F2",
  size: number,
  rgb: Rgb,
): void {
  cmds.push("BT");
  cmds.push(`/${font} ${size} Tf`);
  cmds.push(`${rgb[0]} ${rgb[1]} ${rgb[2]} rg`);
  cmds.push(`1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm`);
  cmds.push(`(${sanitizePdf(text)}) Tj`);
  cmds.push("ET");
}

function assembleMultiPagePdf(pages: string[][], footerLabel: string): Uint8Array {
  const encoder = new TextEncoder();
  const totalPages = pages.length;

  for (let i = 0; i < totalPages; i += 1) {
    const cmds = pages[i];
    if (!cmds) continue;
    drawLine(cmds, MARGIN_X, 44, PAGE_WIDTH - MARGIN_X, 44, BORDER, 0.6);
    drawText(cmds, footerLabel, MARGIN_X, 32, "F1", 7.5, MUTED);
    drawText(cmds, `Page ${i + 1} of ${totalPages}`, PAGE_WIDTH - MARGIN_X - 48, 32, "F2", 7.8, SLATE);
  }

  const objects: string[] = [];
  const pageIds = pages.map((_, i) => 5 + i * 2);

  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>\nendobj\n`,
  );
  objects.push(
    "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n",
  );
  objects.push(
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n",
  );

  for (let i = 0; i < pages.length; i += 1) {
    const pageId = 5 + i * 2;
    const contentId = pageId + 1;
    const stream = (pages[i] ?? []).join("\n");
    const streamBytes = encoder.encode(stream);
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH.toFixed(2)} ${PAGE_HEIGHT.toFixed(2)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`,
    );
    objects.push(
      `${contentId} 0 obj\n<< /Length ${streamBytes.byteLength} >>\nstream\n${stream}\nendstream\nendobj\n`,
    );
  }

  const header = "%PDF-1.4\n";
  const parts: string[] = [header];
  const offsets: number[] = [0];
  let offset = encoder.encode(header).byteLength;
  for (const obj of objects) {
    offsets.push(offset);
    parts.push(obj);
    offset += encoder.encode(obj).byteLength;
  }

  const xrefOffset = offset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  parts.push(xref, trailer);
  return encoder.encode(parts.join(""));
}

function drawBrandHeader(cmds: string[], title: string, subtitle: string): number {
  drawRect(cmds, 20, 20, PAGE_WIDTH - 40, PAGE_HEIGHT - 40, WHITE, BORDER, 0.7);
  const h = 76;
  const y = PAGE_HEIGHT - 20 - h;
  drawRect(cmds, 20, y, PAGE_WIDTH - 40, h, NAVY);
  drawRect(cmds, MARGIN_X, y + 23, 28, 28, PRIMARY);
  drawText(cmds, "CS", MARGIN_X + 6, y + 33, "F2", 11, WHITE);
  drawText(cmds, "CareSync Admin Report", MARGIN_X + 38, y + 40, "F2", 16, WHITE);
  drawText(cmds, subtitle, MARGIN_X + 38, y + 25, "F1", 8.5, [0.78, 0.84, 0.94]);
  drawText(cmds, title, PAGE_WIDTH - MARGIN_X - 150, y + 34, "F2", 11, WHITE);
  return y - 22;
}

export function downloadAnalyticsCsv(data: GlobalAnalyticsData): void {
  const lines: string[] = [];
  const pushRow = (...cells: Array<string | number | undefined>) => {
    lines.push(cells.map(escapeCsvCell).join(","));
  };

  pushRow("CareSync Global Analytics Report");
  pushRow("Generated At", data.generatedAt);
  pushRow("Date From", formatDateLabel(data.range.from));
  pushRow("Date To", formatDateLabel(data.range.to));
  pushRow();

  pushRow("Section", "Metric", "Value", "Currency / Notes");
  pushRow("Users", "Total Registered Users", data.users.totalUsers, "");
  pushRow("Users", "Total Patients", data.users.totalPatients, "");
  pushRow("Users", "Total Operators", data.users.totalOperators, "");
  pushRow("Users", "Pending Operator Verifications", data.users.pendingOperators, "");
  pushRow("Users", "Approved Operators", data.users.approvedOperators, "");
  pushRow("Users", "Rejected Operators", data.users.rejectedOperators, "");
  pushRow("Appointments", "Total Appointments", data.appointments.totalAppointments, "");
  pushRow("Appointments", "Confirmed Appointments", data.appointments.confirmed, "");
  pushRow("Appointments", "In Progress Appointments", data.appointments.inProgress, "");
  pushRow("Appointments", "Completed Appointments", data.appointments.completed, "");
  pushRow("Appointments", "Cancelled Appointments", data.appointments.cancelled, "");
  pushRow("Payments", "Verified Paid Transactions", data.totalVerifiedPaidTransactions, "");
  pushRow("Payments", "Pending Payments", data.pendingPayments, "");
  pushRow("Payments", "Failed Payments", data.failedPayments, "");

  for (const rev of data.revenueByCurrency) {
    pushRow(
      "Verified Revenue",
      `Total PAID Revenue (${rev.currency})`,
      (rev.totalMinorUnits / 100).toFixed(2),
      `${rev.currency} (${rev.transactionCount} verified transactions)`,
    );
  }

  pushRow();
  pushRow("Department", "Total Appointments", "Confirmed", "Completed", "Cancelled");
  for (const dept of data.departmentAppointments) {
    pushRow(
      dept.departmentName,
      dept.totalAppointments,
      dept.confirmedAppointments,
      dept.completedAppointments,
      dept.cancelledAppointments,
    );
  }

  pushRow();
  pushRow("Monthly Revenue Month", "Currency", "Amount", "Verified Transactions");
  for (const rev of data.monthlyRevenue) {
    pushRow(
      rev.month,
      rev.currency,
      (rev.totalMinorUnits / 100).toFixed(2),
      rev.transactionCount,
    );
  }

  pushRow();
  pushRow("Appointment Trend Month", "Total", "Confirmed", "Completed", "Cancelled");
  for (const trend of data.appointmentTrends) {
    pushRow(trend.month, trend.total, trend.confirmed, trend.completed, trend.cancelled);
  }

  pushRow();
  pushRow("Payment Status", "Count", "Currency Totals");
  for (const row of data.paymentStatusDistribution) {
    const totals = row.totalByCurrency
      .map((t) => formatMoney(t.totalMinorUnits, t.currency))
      .join(" | ");
    pushRow(row.status, row.count, totals || "0");
  }

  const csvContent = `\uFEFF${lines.join("\r\n")}`;
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const stamp = data.generatedAt.slice(0, 10);
  triggerBlobDownload(blob, `caresync-global-analytics-${stamp}.csv`);
}

export function downloadAnalyticsPdf(data: GlobalAnalyticsData): void {
  const pages: string[][] = [];
  let cmds: string[] = [];
  pages.push(cmds);

  const rangeLabel = `Range: ${formatDateLabel(data.range.from)} to ${formatDateLabel(data.range.to)}`;
  let y = drawBrandHeader(cmds, "GLOBAL ANALYTICS", rangeLabel);

  const ensureSpace = (needed: number) => {
    if (y - needed < BOTTOM_MARGIN) {
      cmds = [];
      pages.push(cmds);
      drawRect(cmds, 20, 20, PAGE_WIDTH - 40, PAGE_HEIGHT - 40, WHITE, BORDER, 0.7);
      y = PAGE_HEIGHT - 56;
      drawText(cmds, "CareSync Global Analytics (Continued)", MARGIN_X, y, "F2", 10, NAVY);
      y -= 18;
    }
  };

  const drawKeyValues = (title: string, items: Array<[string, string]>) => {
    ensureSpace(34 + items.length * 16);
    drawRect(cmds, MARGIN_X, y - 18, CONTENT_WIDTH, 18, SURFACE, BORDER, 0.5);
    drawText(cmds, title, MARGIN_X + 8, y - 12, "F2", 8.5, NAVY);
    y -= 22;
    for (const [label, value] of items) {
      drawText(cmds, label, MARGIN_X + 10, y - 9, "F1", 9, SLATE);
      drawText(cmds, value, MARGIN_X + 260, y - 9, "F2", 9, NAVY);
      y -= 15;
    }
    y -= 10;
  };

  drawKeyValues("PLATFORM USERS & OPERATORS", [
    ["Total Registered Users", String(data.users.totalUsers)],
    ["Patients", String(data.users.totalPatients)],
    ["Operators (Total / Approved / Pending / Rejected)", `${data.users.totalOperators} / ${data.users.approvedOperators} / ${data.users.pendingOperators} / ${data.users.rejectedOperators}`],
  ]);

  drawKeyValues("APPOINTMENT SUMMARY", [
    ["Total Appointments", String(data.appointments.totalAppointments)],
    ["Confirmed / In Progress", `${data.appointments.confirmed} / ${data.appointments.inProgress}`],
    ["Completed / Cancelled", `${data.appointments.completed} / ${data.appointments.cancelled}`],
  ]);

  const revItems: Array<[string, string]> = [
    ["Verified PAID Transactions", String(data.totalVerifiedPaidTransactions)],
    ["Pending / Failed Payments", `${data.pendingPayments} / ${data.failedPayments}`],
  ];
  for (const rev of data.revenueByCurrency) {
    revItems.push([
      `Verified Revenue (${rev.currency})`,
      `${formatMoney(rev.totalMinorUnits, rev.currency)} (${rev.transactionCount} paid)`,
    ]);
  }
  drawKeyValues("VERIFIED REVENUE (PAID ONLY)", revItems);

  drawKeyValues(
    "DEPARTMENT-WISE APPOINTMENTS",
    data.departmentAppointments.length > 0
      ? data.departmentAppointments.map((d) => [
          truncateText(d.departmentName, 36),
          `Total: ${d.totalAppointments} | Conf: ${d.confirmedAppointments} | Comp: ${d.completedAppointments} | Canc: ${d.cancelledAppointments}`,
        ])
      : [["No department records in selected range", "-"]],
  );

  drawKeyValues(
    "MONTHLY REVENUE (VERIFIED PAID)",
    data.monthlyRevenue.length > 0
      ? data.monthlyRevenue.map((m) => [
          `${m.month} (${m.currency})`,
          `${formatMoney(m.totalMinorUnits, m.currency)} (${m.transactionCount} tx)`,
        ])
      : [["No verified revenue in selected range", "-"]],
  );

  drawKeyValues(
    "PAYMENT STATUS DISTRIBUTION",
    data.paymentStatusDistribution.map((r) => [
      r.status,
      `${r.count} payment(s)`,
    ]),
  );

  const bytes = assembleMultiPagePdf(
    pages,
    `CareSync Global Analytics  |  Generated: ${data.generatedAt.slice(0, 19).replace("T", " ")} UTC`,
  );
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: "application/pdf" });
  triggerBlobDownload(blob, `caresync-global-analytics-${data.generatedAt.slice(0, 10)}.pdf`);
}

export function downloadTransactionsCsv(payload: AdminPaymentExportResponseData): void {
  const lines: string[] = [];
  const pushRow = (...cells: Array<string | number | undefined>) => {
    lines.push(cells.map(escapeCsvCell).join(","));
  };

  pushRow(
    "Transaction ID",
    "Payment Reference",
    "Patient Name",
    "Doctor / Operator",
    "Appointment ID",
    "Consultation Type",
    "Amount",
    "Currency",
    "Gateway",
    "Status",
    "Transaction Date (UTC)",
  );

  for (const row of payload.rows) {
    pushRow(
      row.id,
      row.providerReference,
      row.patientName,
      row.doctorName,
      row.appointmentId,
      row.consultationType,
      row.amount.toFixed(2),
      row.currency,
      formatPaymentProviderLabel(row.provider),
      row.status,
      row.transactionDate,
    );
  }

  const csvContent = `\uFEFF${lines.join("\r\n")}`;
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const stamp = payload.generatedAt.slice(0, 10);
  triggerBlobDownload(blob, `caresync-transactions-${stamp}.csv`);
}

export function downloadTransactionsPdf(payload: AdminPaymentExportResponseData): void {
  const pages: string[][] = [];
  let cmds: string[] = [];
  pages.push(cmds);

  const filterSummary = [
    payload.filters.status ? `Status: ${payload.filters.status}` : "All Statuses",
    payload.filters.currency ? `Currency: ${payload.filters.currency}` : "All Currencies",
    payload.filters.search ? `Search: ${payload.filters.search}` : "",
  ]
    .filter(Boolean)
    .join(" | ");

  let y = drawBrandHeader(
    cmds,
    "TRANSACTIONS REPORT",
    truncateText(`${filterSummary} (${payload.exportedCount} of ${payload.totalMatched} rows)`, 74),
  );

  const drawTableHeader = () => {
    drawRect(cmds, MARGIN_X, y - 18, CONTENT_WIDTH, 18, SURFACE, BORDER, 0.5);
    drawText(cmds, "Reference", MARGIN_X + 6, y - 12, "F2", 7.2, NAVY);
    drawText(cmds, "Patient / Doctor", MARGIN_X + 126, y - 12, "F2", 7.2, NAVY);
    drawText(cmds, "Amount", MARGIN_X + 276, y - 12, "F2", 7.2, NAVY);
    drawText(cmds, "Status", MARGIN_X + 362, y - 12, "F2", 7.2, NAVY);
    drawText(cmds, "Date", MARGIN_X + 432, y - 12, "F2", 7.2, NAVY);
    y -= 20;
  };

  drawTableHeader();

  if (payload.rows.length === 0) {
    drawText(cmds, "No transactions match the selected filters.", MARGIN_X + 8, y - 12, "F1", 9, SLATE);
  } else {
    for (const row of payload.rows) {
      if (y - 26 < BOTTOM_MARGIN) {
        cmds = [];
        pages.push(cmds);
        drawRect(cmds, 20, 20, PAGE_WIDTH - 40, PAGE_HEIGHT - 40, WHITE, BORDER, 0.7);
        y = PAGE_HEIGHT - 48;
        drawTableHeader();
      }

      drawText(cmds, truncateText(row.providerReference, 22), MARGIN_X + 6, y - 9, "F2", 7, NAVY);
      drawText(cmds, truncateText(row.patientName, 24), MARGIN_X + 126, y - 8, "F1", 7.2, NAVY);
      drawText(cmds, truncateText(row.doctorName, 24), MARGIN_X + 126, y - 17, "F1", 6.5, MUTED);
      drawText(cmds, formatMoney(row.amountMinorUnits, row.currency), MARGIN_X + 276, y - 11, "F2", 7.2, NAVY);
      drawText(cmds, row.status, MARGIN_X + 362, y - 11, "F1", 7, SLATE);
      drawText(cmds, row.transactionDate.slice(0, 10), MARGIN_X + 432, y - 11, "F1", 7, SLATE);
      drawLine(cmds, MARGIN_X, y - 22, PAGE_WIDTH - MARGIN_X, y - 22, BORDER, 0.4);
      y -= 24;
    }
  }

  const bytes = assembleMultiPagePdf(
    pages,
    `CareSync Transactions Export  |  Generated: ${payload.generatedAt.slice(0, 19).replace("T", " ")} UTC`,
  );
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: "application/pdf" });
  triggerBlobDownload(blob, `caresync-transactions-${payload.generatedAt.slice(0, 10)}.pdf`);
}
