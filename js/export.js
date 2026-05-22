const Export = {
  currency(n) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);
  },

  costAnalysisPDF(survey, costItems) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const W = doc.internal.pageSize.getWidth();
    let y = 20;

    const line = () => { doc.setDrawColor(200); doc.line(14, y, W - 14, y); y += 6; };
    const heading = (txt) => { doc.setFontSize(13); doc.setFont(undefined, 'bold'); doc.text(txt, 14, y); y += 8; };
    const label = (txt) => { doc.setFontSize(9); doc.setFont(undefined, 'bold'); doc.setTextColor(100); doc.text(txt, 14, y); };
    const value = (txt, x) => { doc.setFontSize(9); doc.setFont(undefined, 'normal'); doc.setTextColor(40); doc.text(String(txt), x || 70, y); y += 5; };

    doc.setFontSize(18); doc.setFont(undefined, 'bold'); doc.setTextColor(26, 86, 219);
    doc.text('Cost Analysis Report', W / 2, y, { align: 'center' }); y += 6;
    doc.setFontSize(9); doc.setFont(undefined, 'normal'); doc.setTextColor(120);
    doc.text(`Generated ${new Date().toLocaleDateString()}`, W / 2, y, { align: 'center' }); y += 12;
    line();

    heading('Site Information');
    label('Client:'); value(survey.clientName || '-');
    label('Site:'); value(survey.siteAddress || '-');
    label('Type:'); value(survey.siteType || '-');
    label('Panels:'); value(survey.panelCount || '-');
    y += 4; line();

    const categories = { material: 'Materials', labor: 'Labor', other: 'Other Costs' };
    let grandTotal = 0;

    for (const [cat, title] of Object.entries(categories)) {
      const items = costItems.filter(i => i.category === cat);
      if (!items.length) continue;
      heading(title);

      doc.setFontSize(8); doc.setFont(undefined, 'bold');
      doc.text('Description', 14, y);
      doc.text('Vendor', 80, y);
      doc.text('Qty', 120, y);
      doc.text('Unit Price', 140, y);
      doc.text('Total', W - 14, y, { align: 'right' });
      y += 2; doc.setDrawColor(180); doc.line(14, y, W - 14, y); y += 5;

      doc.setFont(undefined, 'normal');
      let catTotal = 0;
      items.forEach(item => {
        const total = (item.quantity || 0) * (item.unitPrice || 0);
        catTotal += total;
        doc.text(item.description || '-', 14, y);
        doc.text(item.vendor || '-', 80, y);
        doc.text(String(item.quantity || 0), 120, y);
        doc.text(this.currency(item.unitPrice), 140, y);
        doc.text(this.currency(total), W - 14, y, { align: 'right' });
        y += 5;
        if (y > 270) { doc.addPage(); y = 20; }
      });

      doc.setFont(undefined, 'bold');
      doc.text(`Subtotal: ${this.currency(catTotal)}`, W - 14, y, { align: 'right' });
      grandTotal += catTotal;
      y += 8;
    }

    line();
    doc.setFontSize(12); doc.setFont(undefined, 'bold'); doc.setTextColor(26, 86, 219);
    doc.text(`GRAND TOTAL: ${this.currency(grandTotal)}`, W - 14, y, { align: 'right' });

    doc.save(`cost-analysis-${survey.clientName || 'report'}.pdf`);
  },

  vendorPurchasePDF(survey, costItems) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const W = doc.internal.pageSize.getWidth();
    let y = 20;

    const vendors = {};
    costItems.forEach(item => {
      const v = item.vendor || 'Unassigned';
      if (!vendors[v]) vendors[v] = [];
      vendors[v].push(item);
    });

    doc.setFontSize(18); doc.setFont(undefined, 'bold'); doc.setTextColor(26, 86, 219);
    doc.text('Purchase Orders by Vendor', W / 2, y, { align: 'center' }); y += 6;
    doc.setFontSize(9); doc.setFont(undefined, 'normal'); doc.setTextColor(120);
    doc.text(`Client: ${survey.clientName || '-'}  |  Date: ${new Date().toLocaleDateString()}`, W / 2, y, { align: 'center' }); y += 12;

    for (const [vendor, items] of Object.entries(vendors)) {
      if (y > 230) { doc.addPage(); y = 20; }

      doc.setFillColor(240, 240, 240);
      doc.rect(14, y - 4, W - 28, 10, 'F');
      doc.setFontSize(11); doc.setFont(undefined, 'bold'); doc.setTextColor(40);
      doc.text(vendor, 16, y + 2); y += 12;

      doc.setFontSize(8); doc.setFont(undefined, 'bold'); doc.setTextColor(100);
      doc.text('#', 14, y);
      doc.text('Description', 22, y);
      doc.text('Category', 90, y);
      doc.text('Qty', 120, y);
      doc.text('Unit', 135, y);
      doc.text('Unit Price', 152, y);
      doc.text('Total', W - 14, y, { align: 'right' }); y += 5;
      doc.setDrawColor(200); doc.line(14, y - 2, W - 14, y - 2);

      doc.setFont(undefined, 'normal'); doc.setTextColor(40);
      let vendorTotal = 0;
      items.forEach((item, idx) => {
        const total = (item.quantity || 0) * (item.unitPrice || 0);
        vendorTotal += total;
        doc.text(String(idx + 1), 14, y);
        doc.text((item.description || '-').substring(0, 35), 22, y);
        doc.text(item.category || '-', 90, y);
        doc.text(String(item.quantity || 0), 120, y);
        doc.text(item.unit || 'ea', 135, y);
        doc.text(this.currency(item.unitPrice), 152, y);
        doc.text(this.currency(total), W - 14, y, { align: 'right' });
        y += 5;
        if (y > 270) { doc.addPage(); y = 20; }
      });

      doc.setFont(undefined, 'bold');
      doc.text(`Vendor Total: ${this.currency(vendorTotal)}`, W - 14, y, { align: 'right' });
      y += 12;
    }

    doc.save(`purchase-orders-${survey.clientName || 'vendor'}.pdf`);
  },

  proposalPDF(proposal, survey, costItems) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const W = doc.internal.pageSize.getWidth();
    let y = 20;

    doc.setFontSize(20); doc.setFont(undefined, 'bold'); doc.setTextColor(26, 86, 219);
    doc.text(proposal.companyName || 'Your Company', W / 2, y, { align: 'center' }); y += 7;
    doc.setFontSize(9); doc.setFont(undefined, 'normal'); doc.setTextColor(120);
    doc.text(proposal.companyTagline || '', W / 2, y, { align: 'center' }); y += 4;
    doc.setDrawColor(26, 86, 219); doc.setLineWidth(1); doc.line(40, y, W - 40, y); y += 12;

    doc.setFontSize(15); doc.setFont(undefined, 'bold'); doc.setTextColor(40);
    doc.text('Proposal', W / 2, y, { align: 'center' }); y += 6;
    doc.setFontSize(10); doc.setFont(undefined, 'normal'); doc.setTextColor(100);
    doc.text(`Prepared for: ${proposal.clientName || survey.clientName || '-'}`, W / 2, y, { align: 'center' }); y += 5;
    doc.text(`Date: ${new Date(proposal.date || Date.now()).toLocaleDateString()}`, W / 2, y, { align: 'center' }); y += 5;
    doc.text(`Proposal #: ${proposal.proposalNumber || '-'}`, W / 2, y, { align: 'center' }); y += 12;

    const section = (title, body) => {
      if (y > 250) { doc.addPage(); y = 20; }
      doc.setFontSize(11); doc.setFont(undefined, 'bold'); doc.setTextColor(26, 86, 219);
      doc.text(title, 14, y); y += 2;
      doc.setDrawColor(200); doc.line(14, y, W - 14, y); y += 6;
      doc.setFontSize(9); doc.setFont(undefined, 'normal'); doc.setTextColor(60);
      const lines = doc.splitTextToSize(body || '-', W - 28);
      doc.text(lines, 14, y); y += lines.length * 4.5 + 6;
    };

    section('Executive Summary', proposal.executiveSummary);
    section('Site Assessment', proposal.siteAssessment || `Site located at ${survey.siteAddress || '-'}. Installation type: ${survey.siteType || '-'}. Total panels: ${survey.panelCount || '-'}.`);
    section('Recommended Solution', proposal.recommendedSolution);

    if (costItems && costItems.length) {
      if (y > 230) { doc.addPage(); y = 20; }
      doc.setFontSize(11); doc.setFont(undefined, 'bold'); doc.setTextColor(26, 86, 219);
      doc.text('Cost Summary', 14, y); y += 2;
      doc.setDrawColor(200); doc.line(14, y, W - 14, y); y += 6;

      const cats = { material: 0, labor: 0, other: 0 };
      costItems.forEach(i => { cats[i.category] = (cats[i.category] || 0) + (i.quantity || 0) * (i.unitPrice || 0); });
      const grand = Object.values(cats).reduce((a, b) => a + b, 0);

      doc.setFontSize(9); doc.setFont(undefined, 'normal'); doc.setTextColor(60);
      doc.text('Materials:', 14, y); doc.text(this.currency(cats.material), W - 14, y, { align: 'right' }); y += 5;
      doc.text('Labor:', 14, y); doc.text(this.currency(cats.labor), W - 14, y, { align: 'right' }); y += 5;
      doc.text('Other:', 14, y); doc.text(this.currency(cats.other), W - 14, y, { align: 'right' }); y += 3;
      doc.setDrawColor(40); doc.line(100, y, W - 14, y); y += 5;
      doc.setFont(undefined, 'bold'); doc.setTextColor(40);
      doc.text('Total Investment:', 14, y); doc.text(this.currency(grand), W - 14, y, { align: 'right' }); y += 10;
    }

    section('Timeline', proposal.timeline);
    section('Terms & Conditions', proposal.terms);

    doc.save(`proposal-${proposal.clientName || 'draft'}.pdf`);
  },

  toExcel(rows, filename, sheetName) {
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName || 'Sheet1');
    XLSX.writeFile(wb, `${filename}.xlsx`);
  },

  costItemsExcel(survey, costItems) {
    const rows = costItems.map(i => ({
      Category: i.category,
      Description: i.description,
      Vendor: i.vendor,
      Quantity: i.quantity,
      Unit: i.unit,
      'Unit Price': i.unitPrice,
      'Total': (i.quantity || 0) * (i.unitPrice || 0),
      Notes: i.notes
    }));
    this.toExcel(rows, `cost-analysis-${survey.clientName || 'export'}`, 'Cost Analysis');
  },

  vendorPurchaseExcel(survey, costItems) {
    const wb = XLSX.utils.book_new();
    const vendors = {};
    costItems.forEach(i => {
      const v = i.vendor || 'Unassigned';
      if (!vendors[v]) vendors[v] = [];
      vendors[v].push(i);
    });

    for (const [vendor, items] of Object.entries(vendors)) {
      const rows = items.map((i, idx) => ({
        '#': idx + 1,
        Description: i.description,
        Category: i.category,
        Quantity: i.quantity,
        Unit: i.unit || 'ea',
        'Unit Price': i.unitPrice,
        Total: (i.quantity || 0) * (i.unitPrice || 0)
      }));
      const sheetName = vendor.substring(0, 31).replace(/[/\\?*[\]]/g, '');
      const ws = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
    }
    XLSX.writeFile(wb, `purchase-orders-${survey.clientName || 'vendor'}.xlsx`);
  }
};
