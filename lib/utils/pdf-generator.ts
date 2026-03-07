import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { Pig, Breed, Pen } from '@/lib/types/database';
import { format } from 'date-fns';

interface PigWithRelations extends Pig {
  breeds?: Breed | null;
  pens?: Pen | null;
}

declare global {
  namespace jsPDF {
    interface jsPDF {
      autoTable: any;
    }
  }
}

export function generatePigsPDF(
  pigs: PigWithRelations[],
  filters?: {
    class?: string;
    status?: string;
    pen?: string;
    search?: string;
  }
) {
  const doc = new jsPDF();
  
  // Set up the document
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  
  // Add header
  doc.setFontSize(16);
  doc.text('Pig Registry Report', pageWidth / 2, 15, { align: 'center' });
  
  // Add generation date
  doc.setFontSize(10);
  doc.setTextColor(128, 128, 128);
  doc.text(`Generated on ${format(new Date(), 'MMM dd, yyyy HH:mm')}`, pageWidth / 2, 22, { align: 'center' });
  
  // Add filter info if any
  if (filters && (filters.class || filters.status || filters.pen || filters.search)) {
    doc.setFontSize(9);
    doc.setTextColor(64, 64, 64);
    let filterText = 'Filters: ';
    const filterParts = [];
    if (filters.class) filterParts.push(`Class: ${filters.class}`);
    if (filters.status) filterParts.push(`Status: ${filters.status}`);
    if (filters.pen) filterParts.push(`Pen: ${filters.pen}`);
    if (filters.search) filterParts.push(`Search: ${filters.search}`);
    filterText += filterParts.join(', ');
    doc.text(filterText, 14, 28);
  }
  
  // Reset text color
  doc.setTextColor(0, 0, 0);
  
  // Prepare table data
  const tableData = pigs.map((pig) => [
    pig.tag_number,
    pig.name || '-',
    pig.pig_class || '-',
    pig.breeds?.name || '-',
    pig.pens?.name || '-',
    pig.weight_kg ? `${pig.weight_kg} kg` : '-',
    pig.status,
    pig.birth_date ? format(new Date(pig.birth_date), 'MMM dd, yyyy') : '-',
  ]);
  
  // Add table
  doc.autoTable({
    head: [['Tag/ID', 'Name', 'Class', 'Breed', 'Pen', 'Weight', 'Status', 'Birth Date']],
    body: tableData,
    startY: 35,
    theme: 'grid',
    headerStyles: {
      fillColor: [41, 128, 185],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    bodyStyles: {
      textColor: [0, 0, 0],
    },
    alternateRowStyles: {
      fillColor: [240, 240, 240],
    },
    margin: { left: 14, right: 14 },
    didDrawPage: (data) => {
      // Footer
      const pageCount = doc.getNumberOfPages();
      const currentPage = data.pageNumber;
      doc.setFontSize(8);
      doc.setTextColor(128, 128, 128);
      doc.text(
        `Page ${currentPage} of ${pageCount}`,
        pageWidth / 2,
        pageHeight - 10,
        { align: 'center' }
      );
    },
  });
  
  return doc;
}

export function downloadPigsPDF(
  pigs: PigWithRelations[],
  filters?: {
    class?: string;
    status?: string;
    pen?: string;
    search?: string;
  }
) {
  const doc = generatePigsPDF(pigs, filters);
  doc.save(`pig-registry-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
}
