// PDF Export Utility using jsPDF
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

interface Column {
  header: string;
  key: string;
  width?: number;
}

interface ExportOptions {
  title: string;
  subtitle?: string;
  columns: Column[];
  data: Record<string, unknown>[];
  filename: string;
  orientation?: "portrait" | "landscape";
  showDate?: boolean;
  footerText?: string;
}

export function exportToPDF({
  title,
  subtitle,
  columns,
  data,
  filename,
  orientation = "portrait",
  showDate = true,
  footerText,
}: ExportOptions) {
  const doc = new jsPDF({
    orientation,
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  let yPos = 20;

  // Title
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text(title, pageWidth / 2, yPos, { align: "center" });
  yPos += 8;

  // Subtitle
  if (subtitle) {
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100);
    doc.text(subtitle, pageWidth / 2, yPos, { align: "center" });
    doc.setTextColor(0);
    yPos += 6;
  }

  // Date
  if (showDate) {
    doc.setFontSize(10);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(120);
    doc.text(
      `Generated: ${new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })}`,
      pageWidth / 2,
      yPos,
      { align: "center" }
    );
    doc.setTextColor(0);
    yPos += 10;
  }

  // Table
  const tableHeaders = columns.map((col) => col.header);
  const tableData = data.map((row) =>
    columns.map((col) => {
      const value = row[col.key];
      if (value === null || value === undefined) return "-";
      if (typeof value === "number") return value.toLocaleString();
      if (value instanceof Date) return value.toLocaleDateString();
      return String(value);
    })
  );

  autoTable(doc, {
    head: [tableHeaders],
    body: tableData,
    startY: yPos,
    theme: "striped",
    headStyles: {
      fillColor: [41, 128, 185],
      textColor: 255,
      fontStyle: "bold",
      fontSize: 10,
    },
    bodyStyles: {
      fontSize: 9,
    },
    alternateRowStyles: {
      fillColor: [245, 247, 250],
    },
    margin: { left: 14, right: 14 },
    didDrawPage: (data) => {
      // Footer with page numbers
      const pageCount = doc.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(128);
      doc.text(
        `Page ${data.pageNumber} of ${pageCount}`,
        pageWidth / 2,
        doc.internal.pageSize.getHeight() - 10,
        { align: "center" }
      );

      if (footerText) {
        doc.text(
          footerText,
          14,
          doc.internal.pageSize.getHeight() - 10
        );
      }
    },
  });

  // Save the PDF
  doc.save(`${filename}.pdf`);
}

// Utility to format currency
export function formatCurrency(amount: number | null | undefined, currency = "P"): string {
  if (amount === null || amount === undefined) return "-";
  return `${currency}${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

// Utility to format date
export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
