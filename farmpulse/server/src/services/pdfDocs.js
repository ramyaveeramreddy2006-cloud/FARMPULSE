import PDFDocument from 'pdfkit';

export function streamGstInvoicePdf(res, { invoice, seller, buyer, companyName }) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${invoice.invoiceNumber}.pdf"`);
  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  doc.pipe(res);

  doc.fontSize(20).fillColor('#0f3822').text(companyName || 'FarmPulse Marketplace', { align: 'left' });
  doc.fontSize(11).fillColor('#476052').text('TAX INVOICE (GST COMPLIANT FORMAT)');
  doc.moveDown(0.6);
  doc.fontSize(10).fillColor('#17352a')
    .text(`Invoice Number: ${invoice.invoiceNumber}`)
    .text(`Date: ${new Date(invoice.createdAt || Date.now()).toLocaleDateString('en-IN')}`)
    .text(`Order ID: ${String(invoice.order).slice(-8).toUpperCase()}`);
  doc.moveDown();

  doc.fontSize(11).fillColor('#0f3822').text('Seller (Farmer)', { underline: true });
  doc.fontSize(10).fillColor('#17352a')
    .text(seller?.name || 'Farmer')
    .text(`District: ${seller?.district || 'Telangana'}`)
    .text(`GSTIN: ${invoice.sellerGstin || 'Exempt / Unregistered'}`);
  doc.moveDown(0.6);

  doc.fontSize(11).fillColor('#0f3822').text('Buyer', { underline: true });
  doc.fontSize(10).fillColor('#17352a')
    .text(buyer?.name || 'Buyer')
    .text(`District: ${buyer?.district || 'Telangana'}`)
    .text(`GSTIN: ${invoice.buyerGstin || 'B2C / Unregistered'}`);
  doc.moveDown();

  doc.fontSize(11).fillColor('#0f3822').text('Line Item Summary', { underline: true });
  doc.moveDown(0.3);
  doc.fontSize(10).fillColor('#17352a')
    .text(`Produce: ${invoice.cropName} (HSN: ${invoice.hsnCode})`)
    .text(`Quantity: ${invoice.quantityKg} kg`)
    .text(`Unit Price: INR ${Number(invoice.unitPrice || 0).toFixed(2)} / kg`)
    .text(`Taxable Value: INR ${Number(invoice.taxableValue || 0).toFixed(2)}`)
    .text(`GST Rate: ${invoice.gstRatePct}%`)
    .text(`CGST: INR ${Number(invoice.cgst || 0).toFixed(2)}  |  SGST: INR ${Number(invoice.sgst || 0).toFixed(2)}  |  IGST: INR ${Number(invoice.igst || 0).toFixed(2)}`);
  doc.moveDown(0.5);
  doc.fontSize(14).fillColor('#0f3822').text(`Grand Total: INR ${Number(invoice.grandTotal || 0).toFixed(2)}`);
  doc.moveDown(1.5);
  doc.fontSize(8).fillColor('#6b7280').text('Note: Fresh unprocessed agricultural produce is generally GST-exempt (0%). Confirm applicable HSN/GST rates with your chartered accountant.');
  doc.end();
}

export function streamWaybillPdf(res, { shipment, companyName }) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="waybill-${shipment.batch}.pdf"`);
  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  doc.pipe(res);

  doc.fontSize(20).fillColor('#0f3822').text(companyName || 'FarmPulse Logistics', { align: 'left' });
  doc.fontSize(12).fillColor('#476052').text('CONSIGNMENT WAYBILL & ROUTE DISPATCH');
  doc.moveDown();
  doc.fontSize(11).fillColor('#17352a')
    .text(`Shipment ID: ${String(shipment._id).slice(-8).toUpperCase()}`)
    .text(`Batch / Order: ${shipment.batch}`)
    .text(`Vehicle: ${shipment.vehicle}`)
    .text(`Origin: ${shipment.from}`)
    .text(`Destination: ${shipment.to}`)
    .text(`Status: ${shipment.status}`)
    .text(`Generated At: ${new Date().toLocaleString('en-IN')}`);
  if (Number.isFinite(shipment.currentLat) && Number.isFinite(shipment.currentLng)) {
    doc.moveDown(0.5).text(`Latest Driver GPS: ${shipment.currentLat.toFixed(5)}, ${shipment.currentLng.toFixed(5)} (${shipment.lastGpsAt ? new Date(shipment.lastGpsAt).toLocaleString('en-IN') : 'recent'})`);
  }
  doc.moveDown(2).fontSize(9).fillColor('#6b7280').text('Sign-off — Sender: ____________________     Driver: ____________________     Receiver: ____________________');
  doc.end();
}
