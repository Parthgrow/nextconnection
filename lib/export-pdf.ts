import type { Contact } from "@/lib/contact";

// jsPDF is ~300KB, so it is loaded only when the user actually clicks "Download PDF".
export async function downloadContactsPdf(contacts: Contact[], title: string) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const generatedOn = new Date().toLocaleDateString();

  doc.setFontSize(16);
  doc.text(title, 40, 48);
  doc.setFontSize(9);
  doc.setTextColor(120);
  doc.text(`${contacts.length} entries · Generated ${generatedOn}`, 40, 64);

  autoTable(doc, {
    startY: 80,
    head: [["#", "Company", "Role", "Status", "Email"]],
    body: contacts.map((c, i) => [
      String(i + 1),
      c.company || "—",
      c.role || "—",
      c.status || "—",
      c.contactEmail || "",
    ]),
    styles: { fontSize: 9, cellPadding: 4, overflow: "linebreak" },
    headStyles: { fillColor: [24, 24, 27] },
    columnStyles: { 0: { cellWidth: 28, halign: "right" } },
    margin: { left: 40, right: 40 },
  });

  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const date = new Date().toISOString().slice(0, 10);
  doc.save(`${slug}-${date}.pdf`);
}
