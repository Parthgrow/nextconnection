import type { Contact } from "@/lib/contact";

// Landscape A4 is 842pt wide; with 36pt margins that leaves 770pt for the table.
// Every column gets a fixed width so one long value (e.g. a LinkedIn URL) can't
// squeeze the others down to a letter per line.
const COLUMNS: { header: string; width: number; maxChars: number; value: (c: Contact) => string }[] = [
  { header: "Company", width: 150, maxChars: 60, value: (c) => c.company },
  { header: "Role", width: 190, maxChars: 80, value: (c) => c.role },
  { header: "Status", width: 74, maxChars: 20, value: (c) => c.status },
  { header: "Contact", width: 130, maxChars: 50, value: (c) => c.contactName },
  { header: "Email / link", width: 200, maxChars: 70, value: (c) => c.contactEmail },
];
const INDEX_WIDTH = 26;

function clip(text: string, maxChars: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > maxChars ? clean.slice(0, maxChars - 1) + "…" : clean;
}

function fileName(title: string): string {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  return `${slug}-${new Date().toISOString().slice(0, 10)}.pdf`;
}

// jsPDF is ~300KB, so it is loaded only when a PDF is actually requested.
export async function buildContactsPdf(contacts: Contact[], title: string) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
  const margin = 36;

  doc.setFontSize(16);
  doc.text(title, margin, 44);
  doc.setFontSize(9);
  doc.setTextColor(120);
  doc.text(
    `${contacts.length} entries · Generated ${new Date().toLocaleDateString()}`,
    margin,
    60
  );

  autoTable(doc, {
    startY: 74,
    head: [["#", ...COLUMNS.map((col) => col.header)]],
    body: contacts.map((c, i) => [
      String(i + 1),
      ...COLUMNS.map((col) => clip(col.value(c) ?? "", col.maxChars) || "—"),
    ]),
    tableWidth: INDEX_WIDTH + COLUMNS.reduce((sum, col) => sum + col.width, 0),
    styles: { fontSize: 8.5, cellPadding: 4, overflow: "linebreak", valign: "top" },
    headStyles: { fillColor: [24, 24, 27] },
    columnStyles: {
      0: { cellWidth: INDEX_WIDTH, halign: "right", textColor: 120 },
      ...Object.fromEntries(COLUMNS.map((col, i) => [i + 1, { cellWidth: col.width }])),
    },
    margin: { left: margin, right: margin },
    didDrawPage: () => {
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(
        `Page ${doc.getCurrentPageInfo().pageNumber}`,
        doc.internal.pageSize.getWidth() - margin,
        doc.internal.pageSize.getHeight() - 20,
        { align: "right" }
      );
    },
  });

  return doc;
}

export async function downloadContactsPdf(contacts: Contact[], title: string) {
  const doc = await buildContactsPdf(contacts, title);
  doc.save(fileName(title));
}
