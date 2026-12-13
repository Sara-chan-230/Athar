import type { PlatformSettings } from "../state/AdminStore";
import type { DonationRecord } from "../types";

/**
 * Pure TypeScript PDF 1.4 receipt generator (zero external packages).
 * Produces an authentic, crisp downloadable A4 Athar donation receipt PDF
 * with vector Athar arcs + coral emblem, transaction metadata, platform contact
 * details, and thank-you message.
 */

function escapePdfText(input: string): string {
  // Replace common non-WinAnsi characters cleanly so PDF text streams stay valid ASCII/Latin-1
  const normalized = input
    .replace(/è|é|ê|ë/g, "e")
    .replace(/à|â|ä/g, "a")
    .replace(/ù|û|ü/g, "u")
    .replace(/î|ï/g, "i")
    .replace(/ô|ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/É|È|Ê/g, "E")
    .replace(/—|–/g, "-")
    .replace(/[^\x20-\x7E]/g, "");
  return normalized.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function pdfText(
  font: "F1" | "F2",
  size: number,
  x: number,
  y: number,
  text: string,
  rgb: [number, number, number] = [0.08, 0.07, 0.17],
): string {
  return [
    `${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg`,
    "BT",
    `/${font} ${size} Tf`,
    `1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm`,
    `(${escapePdfText(text)}) Tj`,
    "ET",
  ].join("\n");
}

function pdfRect(
  x: number,
  y: number,
  w: number,
  h: number,
  fillRgb: [number, number, number],
  strokeRgb?: [number, number, number],
): string {
  const lines = [
    `${fillRgb[0].toFixed(3)} ${fillRgb[1].toFixed(3)} ${fillRgb[2].toFixed(3)} rg`,
  ];
  if (strokeRgb) {
    lines.push(
      `${strokeRgb[0].toFixed(3)} ${strokeRgb[1].toFixed(3)} ${strokeRgb[2].toFixed(3)} RG 0.8 w`,
      `${x} ${y} ${w} ${h} re B`,
    );
  } else {
    lines.push(`${x} ${y} ${w} ${h} re f`);
  }
  return lines.join("\n");
}

function pdfCircleStroke(cx: number, cy: number, r: number, lw: number): string {
  const k = 0.5522847 * r;
  return [
    `${lw} w 0.357 0.294 0.859 RG`,
    `${(cx + r).toFixed(2)} ${cy.toFixed(2)} m`,
    `${(cx + r).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx + k).toFixed(2)} ${(cy + r).toFixed(2)} ${cx.toFixed(2)} ${(cy + r).toFixed(2)} c`,
    `${(cx - k).toFixed(2)} ${(cy + r).toFixed(2)} ${(cx - r).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx - r).toFixed(2)} ${cy.toFixed(2)} c`,
    `${(cx - r).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx - k).toFixed(2)} ${(cy - r).toFixed(2)} ${cx.toFixed(2)} ${(cy - r).toFixed(2)} c`,
    `${(cx + k).toFixed(2)} ${(cy - r).toFixed(2)} ${(cx + r).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx + r).toFixed(2)} ${cy.toFixed(2)} c`,
    "S",
  ].join("\n");
}

function pdfCircleFill(cx: number, cy: number, r: number): string {
  const k = 0.5522847 * r;
  return [
    "1.000 0.420 0.290 rg",
    `${(cx + r).toFixed(2)} ${cy.toFixed(2)} m`,
    `${(cx + r).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx + k).toFixed(2)} ${(cy + r).toFixed(2)} ${cx.toFixed(2)} ${(cy + r).toFixed(2)} c`,
    `${(cx - k).toFixed(2)} ${(cy + r).toFixed(2)} ${(cx - r).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx - r).toFixed(2)} ${cy.toFixed(2)} c`,
    `${(cx - r).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx - k).toFixed(2)} ${(cy - r).toFixed(2)} ${cx.toFixed(2)} ${(cy - r).toFixed(2)} c`,
    `${(cx + k).toFixed(2)} ${(cy - r).toFixed(2)} ${(cx + r).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx + r).toFixed(2)} ${cy.toFixed(2)} c`,
    "f",
  ].join("\n");
}

export function buildDonationReceiptPdfBlob(
  donation: DonationRecord,
  settings: PlatformSettings,
): Blob {
  const receiptNo = donation.receiptNumber ?? `RCP-${donation.reference}`;
  const formattedDate = new Date(donation.date).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // A4 width=595pt height=842pt
  const commands: string[] = [
    // Deep Night Top Header Banner
    pdfRect(0, 710, 595, 132, [0.071, 0.063, 0.169]),
    // Coral accent bar
    pdfRect(0, 706, 595, 4, [1.0, 0.42, 0.29]),
    // Athar vector logo mark inside dark banner
    pdfCircleStroke(66, 776, 17, 2.2),
    pdfCircleStroke(66, 776, 11.5, 2.0),
    pdfCircleStroke(66, 776, 6.2, 1.8),
    pdfCircleFill(66, 776, 2.3),
    // Header text
    pdfText("F2", 18, 98, 782, "ATHAR", [1, 1, 1]),
    pdfText("F1", 9.5, 98, 766, "HUMAN IMPACT PLATFORM  |  MOROCCO", [0.76, 0.74, 0.92]),
    pdfText("F2", 14, 345, 784, "DONATION RECEIPT", [1, 1, 1]),
    pdfText("F1", 10, 345, 766, `Receipt No: ${receiptNo}`, [1.0, 0.62, 0.52]),

    // Hero amount card
    pdfRect(48, 590, 499, 86, [0.96, 0.955, 0.985], [0.88, 0.87, 0.94]),
    pdfText("F1", 9.5, 68, 650, "VERIFIED CONTRIBUTION AMOUNT", [0.357, 0.294, 0.859]),
    pdfText(
      "F2",
      28,
      68,
      614,
      `${donation.amount.toLocaleString("en-US")} ${donation.currency}`,
      [0.071, 0.063, 0.169],
    ),
    pdfText("F1", 9.5, 415, 650, "STATUS", [0.42, 0.4, 0.56]),
    pdfText("F2", 11, 415, 632, donation.status.toUpperCase(), [0.055, 0.624, 0.431]),
    pdfText("F1", 9, 415, 610, `ID: ${donation.reference}`, [0.42, 0.4, 0.56]),
  ];

  // Metadata rows
  const rows: Array<[string, string]> = [
    ["Donor Full Name", donation.donorName],
    ["Donor Email", donation.donorEmail],
    ["Campaign Supported", donation.campaignTitle],
    ["Payment Method", donation.method.toUpperCase()],
    ["Transaction Reference", donation.transactionRef],
    ["Donation Date", formattedDate],
    ["Receipt Number", receiptNo],
  ];

  let rowY = 548;
  commands.push(
    pdfText("F2", 11, 48, rowY + 18, "TRANSACTION DETAILS", [0.357, 0.294, 0.859]),
  );

  rows.forEach(([label, value], idx) => {
    const y = rowY - idx * 36;
    commands.push(pdfRect(48, y - 10, 499, 30, idx % 2 === 0 ? [0.985, 0.985, 0.995] : [1, 1, 1]));
    commands.push(pdfText("F1", 10, 62, y, label, [0.42, 0.4, 0.56]));
    commands.push(pdfText("F2", 10.5, 225, y, value, [0.071, 0.063, 0.169]));
  });

  // Thank-you box
  commands.push(
    pdfRect(48, 198, 499, 74, [1.0, 0.945, 0.928], [1.0, 0.42, 0.29]),
    pdfText("F2", 11.5, 68, 245, "A note from the Athar coordination team", [0.76, 0.26, 0.12]),
    pdfText("F1", 10.5, 68, 223, settings.receiptThankYou.slice(0, 82), [0.18, 0.14, 0.22]),
  );

  // Footer contact strip
  commands.push(
    pdfRect(48, 72, 499, 86, [0.97, 0.97, 0.985], [0.88, 0.87, 0.94]),
    pdfText("F2", 10, 66, 134, settings.platformName, [0.071, 0.063, 0.169]),
    pdfText("F1", 9, 66, 118, settings.hqAddress, [0.42, 0.4, 0.56]),
    pdfText("F1", 9, 66, 104, `Contact: ${settings.contactEmail}  |  ${settings.contactPhone}`, [0.42, 0.4, 0.56]),
    pdfText(
      "F1",
      8,
      66,
      86,
      "Prototype Demonstration Receipt - Simulated frontend preview prior to live Laravel API issuance.",
      [0.52, 0.5, 0.65],
    ),
  );

  const streamContent = commands.join("\n");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new Blob([pdf], { type: "application/pdf" });
}

export function downloadDonationReceiptPdf(
  donation: DonationRecord,
  settings: PlatformSettings,
): void {
  const blob = buildDonationReceiptPdfBlob(donation, settings);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${donation.receiptNumber ?? `RCP-${donation.reference}`}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function buildDemoDonationConfirmationPdfBlob(donation: DonationRecord): Blob {
  const formattedDate = new Date(donation.date).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const visibleDonor = donation.isAnonymous ? "Anonymous" : donation.donorName;
  const campaignTitle = donation.campaignTitle.length > 58
    ? `${donation.campaignTitle.slice(0, 55)}...`
    : donation.campaignTitle;
  const commands: string[] = [
    pdfRect(0, 710, 595, 132, [0.071, 0.063, 0.169]),
    pdfRect(0, 706, 595, 4, [0.357, 0.294, 0.859]),
    pdfCircleStroke(66, 776, 17, 2.2),
    pdfCircleStroke(66, 776, 11.5, 2),
    pdfCircleStroke(66, 776, 6.2, 1.8),
    pdfCircleFill(66, 776, 2.3),
    pdfText("F2", 18, 98, 782, "ATHAR", [1, 1, 1]),
    pdfText("F1", 9.5, 98, 766, "HUMAN IMPACT PLATFORM  |  MOROCCO", [0.76, 0.74, 0.92]),
    pdfText("F2", 13, 332, 784, "DEMO DONATION", [1, 1, 1]),
    pdfText("F2", 13, 332, 767, "CONFIRMATION", [1, 1, 1]),
    pdfText("F1", 9.5, 332, 748, donation.reference, [1, 0.62, 0.52]),
    pdfRect(48, 584, 499, 92, [0.96, 0.955, 0.985], [0.88, 0.87, 0.94]),
    pdfText("F1", 9.5, 68, 650, "DEMO DONATION AMOUNT", [0.357, 0.294, 0.859]),
    pdfText("F2", 28, 68, 614, `${donation.amount.toLocaleString("en-US")} MAD`),
    pdfText("F2", 10, 372, 647, "Donation Submitted - Demo Mode", [0.357, 0.294, 0.859]),
    pdfText("F1", 9, 372, 625, "No payment processed", [0.42, 0.4, 0.56]),
  ];

  const rows: Array<[string, string]> = [
    ["Donor", visibleDonor],
    ["Campaign", campaignTitle],
    ["Donation reference", donation.reference],
    ["Submission date", formattedDate],
    ["Status", "Demo Donation - No Payment Processed"],
  ];
  rows.forEach(([label, value], index) => {
    const y = 536 - index * 42;
    commands.push(
      pdfRect(48, y - 10, 499, 34, index % 2 === 0 ? [0.985, 0.985, 0.995] : [1, 1, 1]),
      pdfText("F1", 10, 62, y + 2, label, [0.42, 0.4, 0.56]),
      pdfText("F2", 10.5, 210, y + 2, value),
    );
  });

  commands.push(
    pdfRect(48, 100, 499, 136, [1, 0.97, 0.955], [1, 0.42, 0.29]),
    pdfText("F2", 11.5, 68, 210, "ACADEMIC DEMONSTRATION ONLY", [0.76, 0.26, 0.12]),
    pdfText("F1", 10, 68, 188, "This confirmation records a local demo submission only.", [0.18, 0.14, 0.22]),
    pdfText("F1", 10, 68, 170, "No real payment was collected, processed, or transferred.", [0.18, 0.14, 0.22]),
    pdfText("F1", 9, 68, 130, "Not an official tax receipt or proof of a financial transaction.", [0.42, 0.4, 0.56]),
  );

  const streamContent = commands.join("\n");
  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (const object of objects) {
    offsets.push(pdf.length);
    pdf += object;
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
}

export function downloadDemoDonationConfirmationPdf(donation: DonationRecord): void {
  const blob = buildDemoDonationConfirmationPdfBlob(donation);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `ATHAR-DEMO-${donation.reference}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
