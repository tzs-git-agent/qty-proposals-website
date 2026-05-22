const App = {
  currentView: 'dashboard',
  currentSurveyId: null,
  currentProposalId: null,

  init() {
    this.bindNav();
    this.bindMobile();
    this.navigate('dashboard');
  },

  // ── Navigation ──
  bindNav() {
    document.querySelectorAll('[data-view]').forEach(el => {
      el.addEventListener('click', e => {
        e.preventDefault();
        this.navigate(el.dataset.view, el.dataset.id);
      });
    });
  },

  bindMobile() {
    const toggle = document.getElementById('mobile-toggle');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (toggle) toggle.addEventListener('click', () => { sidebar.classList.toggle('open'); overlay.classList.toggle('open'); });
    if (overlay) overlay.addEventListener('click', () => { sidebar.classList.remove('open'); overlay.classList.remove('open'); });
  },

  navigate(view, id) {
    this.currentView = view;
    document.querySelectorAll('.view-section').forEach(s => s.classList.add('hidden'));
    const target = document.getElementById(`view-${view}`);
    if (target) target.classList.remove('hidden');

    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const navItem = document.querySelector(`.nav-item[data-view="${view}"]`);
    if (navItem) navItem.classList.add('active');

    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (sidebar) sidebar.classList.remove('open');
    if (overlay) overlay.classList.remove('open');

    switch (view) {
      case 'dashboard': this.renderDashboard(); break;
      case 'surveys': this.renderSurveys(); break;
      case 'survey-form': this.renderSurveyForm(id); break;
      case 'survey-detail': this.renderSurveyDetail(id); break;
      case 'analysis': this.renderAnalysis(id); break;
      case 'purchases': this.renderPurchases(id); break;
      case 'proposals': this.renderProposals(); break;
      case 'proposal-form': this.renderProposalForm(id); break;
      case 'proposal-preview': this.renderProposalPreview(id); break;
    }
  },

  toast(msg, type = 'success') {
    const c = document.getElementById('toast-container');
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = msg;
    c.appendChild(t);
    setTimeout(() => t.remove(), 3000);
  },

  fmt(n) { return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0); },
  fmtDate(d) { return d ? new Date(d).toLocaleDateString() : '-'; },

  // ── Dashboard ──
  renderDashboard() {
    const surveys = DB.getAll('surveys');
    const proposals = DB.getAll('proposals');
    const costItems = DB.getAll('costItems');

    const totalCost = costItems.reduce((s, i) => s + (i.quantity || 0) * (i.unitPrice || 0), 0);
    const completedSurveys = surveys.filter(s => s.status === 'completed' || s.status === 'analyzed').length;

    document.getElementById('stat-surveys').textContent = surveys.length;
    document.getElementById('stat-completed').textContent = completedSurveys;
    document.getElementById('stat-proposals').textContent = proposals.length;
    document.getElementById('stat-total-cost').textContent = this.fmt(totalCost);

    const recent = document.getElementById('recent-surveys');
    if (!surveys.length) {
      recent.innerHTML = `<div class="empty-state"><div class="empty-icon">&#128203;</div><h3>No surveys yet</h3><p>Create your first field survey to get started.</p><button class="btn btn-primary" onclick="App.navigate('survey-form')">+ New Survey</button></div>`;
      return;
    }

    recent.innerHTML = `<table><thead><tr><th>Client</th><th>Site Type</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead><tbody>${
      surveys.slice(-5).reverse().map(s => `<tr>
        <td><strong>${s.clientName || '-'}</strong></td>
        <td>${s.siteType || '-'}</td>
        <td>${this.fmtDate(s.createdAt)}</td>
        <td><span class="badge-status badge-${s.status || 'draft'}">${s.status || 'draft'}</span></td>
        <td class="actions">
          <button class="btn btn-sm btn-ghost" onclick="App.navigate('survey-detail','${s.id}')">View</button>
          <button class="btn btn-sm btn-ghost" onclick="App.navigate('analysis','${s.id}')">Analyze</button>
        </td>
      </tr>`).join('')
    }</tbody></table>`;
  },

  // ── Surveys List ──
  renderSurveys() {
    const surveys = DB.getAll('surveys');
    const el = document.getElementById('surveys-list');

    if (!surveys.length) {
      el.innerHTML = `<div class="empty-state"><div class="empty-icon">&#128203;</div><h3>No surveys yet</h3><p>Create your first field survey.</p><button class="btn btn-primary" onclick="App.navigate('survey-form')">+ New Survey</button></div>`;
      return;
    }

    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Client</th><th>Contact</th><th>Site</th><th>Type</th><th>Panels</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead><tbody>${
      surveys.reverse().map(s => `<tr>
        <td><strong>${s.clientName || '-'}</strong></td>
        <td>${s.clientContact || '-'}</td>
        <td>${(s.siteAddress || '-').substring(0, 30)}</td>
        <td>${s.siteType || '-'}</td>
        <td>${s.panelCount || '-'}</td>
        <td>${this.fmtDate(s.createdAt)}</td>
        <td><span class="badge-status badge-${s.status || 'draft'}">${s.status || 'draft'}</span></td>
        <td class="actions">
          <button class="btn btn-sm btn-ghost" onclick="App.navigate('survey-detail','${s.id}')" title="View">&#128065;</button>
          <button class="btn btn-sm btn-ghost" onclick="App.navigate('survey-form','${s.id}')" title="Edit">&#9998;</button>
          <button class="btn btn-sm btn-ghost" onclick="App.navigate('analysis','${s.id}')" title="Cost Analysis">&#128200;</button>
          <button class="btn btn-sm btn-ghost" onclick="App.navigate('proposal-form','${s.id}')" title="Create Proposal">&#128196;</button>
          <button class="btn btn-sm btn-danger" onclick="App.deleteSurvey('${s.id}')" title="Delete">&#128465;</button>
        </td>
      </tr>`).join('')
    }</tbody></table></div>`;
  },

  deleteSurvey(id) {
    if (!confirm('Delete this survey and all associated cost items?')) return;
    DB.remove('surveys', id);
    const items = DB.getAll('costItems').filter(i => i.surveyId === id);
    items.forEach(i => DB.remove('costItems', i.id));
    this.toast('Survey deleted');
    this.renderSurveys();
  },

  // ── Survey Form ──
  renderSurveyForm(id) {
    this.currentSurveyId = id || null;
    const survey = id ? DB.getById('surveys', id) : {};
    const form = document.getElementById('survey-form');

    const fields = ['clientName','clientContact','clientEmail','clientPhone','siteAddress','siteType','panelCount','panelType','panelWattage','panelDimensions','siteArea','roofType','mountingType','tiltAngle','orientation','dustLevel','waterAvailability','accessConditions','terrain','existingEquipment','robotModel','surveyorName','surveyorDate','notes'];
    fields.forEach(f => {
      const el = form.querySelector(`[name="${f}"]`);
      if (el) el.value = survey[f] || '';
    });

    document.getElementById('survey-form-title').textContent = id ? 'Edit Survey' : 'New Field Survey';
  },

  saveSurvey() {
    const form = document.getElementById('survey-form');
    const fd = new FormData(form);
    const data = Object.fromEntries(fd.entries());

    if (!data.clientName) { this.toast('Client name is required', 'error'); return; }

    if (this.currentSurveyId) {
      const existing = DB.getById('surveys', this.currentSurveyId);
      Object.assign(existing, data);
      DB.save('surveys', existing);
    } else {
      data.status = 'draft';
      DB.save('surveys', data);
    }

    this.toast(this.currentSurveyId ? 'Survey updated' : 'Survey created');
    this.navigate('surveys');
  },

  completeSurvey() {
    const form = document.getElementById('survey-form');
    const fd = new FormData(form);
    const data = Object.fromEntries(fd.entries());

    if (!data.clientName) { this.toast('Client name is required', 'error'); return; }

    if (this.currentSurveyId) {
      const existing = DB.getById('surveys', this.currentSurveyId);
      Object.assign(existing, data);
      existing.status = 'completed';
      DB.save('surveys', existing);
    } else {
      data.status = 'completed';
      DB.save('surveys', data);
    }

    this.toast('Survey marked as completed');
    this.navigate('surveys');
  },

  // ── Survey Detail ──
  renderSurveyDetail(id) {
    const s = DB.getById('surveys', id);
    if (!s) { this.navigate('surveys'); return; }
    this.currentSurveyId = id;

    const el = document.getElementById('survey-detail-content');
    const field = (label, val) => val ? `<div class="form-group"><span class="form-label">${label}</span><div>${val}</div></div>` : '';

    el.innerHTML = `
      <div class="flex justify-between items-center mb-4">
        <h2>${s.clientName} <span class="badge-status badge-${s.status || 'draft'}">${s.status || 'draft'}</span></h2>
        <div class="header-actions">
          <button class="btn btn-secondary" onclick="App.navigate('survey-form','${id}')">&#9998; Edit</button>
          <button class="btn btn-primary" onclick="App.navigate('analysis','${id}')">&#128200; Cost Analysis</button>
          <button class="btn btn-success" onclick="App.navigate('proposal-form','${id}')">&#128196; Create Proposal</button>
        </div>
      </div>
      <div class="card"><div class="card-body">
        <div class="form-section"><div class="form-section-title"><span class="section-icon">&#128100;</span> Client Information</div>
          <div class="form-grid">
            ${field('Client Name', s.clientName)}${field('Contact Person', s.clientContact)}
            ${field('Email', s.clientEmail)}${field('Phone', s.clientPhone)}
          </div>
        </div>
        <div class="form-section"><div class="form-section-title"><span class="section-icon">&#127981;</span> Site Details</div>
          <div class="form-grid">
            ${field('Address', s.siteAddress)}${field('Site Type', s.siteType)}
            ${field('Panel Count', s.panelCount)}${field('Panel Type', s.panelType)}
            ${field('Panel Wattage', s.panelWattage)}${field('Panel Dimensions', s.panelDimensions)}
            ${field('Site Area', s.siteArea)}${field('Roof Type', s.roofType)}
            ${field('Mounting Type', s.mountingType)}${field('Tilt Angle', s.tiltAngle)}
            ${field('Orientation', s.orientation)}
          </div>
        </div>
        <div class="form-section"><div class="form-section-title"><span class="section-icon">&#127782;</span> Environmental Conditions</div>
          <div class="form-grid">
            ${field('Dust Level', s.dustLevel)}${field('Water Availability', s.waterAvailability)}
            ${field('Access Conditions', s.accessConditions)}${field('Terrain', s.terrain)}
          </div>
        </div>
        <div class="form-section"><div class="form-section-title"><span class="section-icon">&#9881;</span> Equipment</div>
          <div class="form-grid">
            ${field('Existing Equipment', s.existingEquipment)}${field('Recommended Robot', s.robotModel)}
          </div>
        </div>
        <div class="form-section"><div class="form-section-title"><span class="section-icon">&#128221;</span> Survey Info</div>
          <div class="form-grid">
            ${field('Surveyor', s.surveyorName)}${field('Survey Date', s.surveyorDate)}
            ${field('Notes', s.notes)}
          </div>
        </div>
      </div></div>`;
  },

  // ── Cost Analysis ──
  renderAnalysis(id) {
    if (!id) {
      const surveys = DB.getAll('surveys');
      const picker = document.getElementById('analysis-survey-picker');
      picker.classList.remove('hidden');
      document.getElementById('analysis-main').classList.add('hidden');
      picker.innerHTML = `<div class="card"><div class="card-header"><h2>Select a Survey for Cost Analysis</h2></div><div class="card-body">
        ${!surveys.length ? '<p class="text-muted">No surveys available. Create a survey first.</p>' :
        `<table><thead><tr><th>Client</th><th>Type</th><th>Status</th><th></th></tr></thead><tbody>${
          surveys.map(s => `<tr><td>${s.clientName}</td><td>${s.siteType || '-'}</td><td><span class="badge-status badge-${s.status}">${s.status}</span></td><td><button class="btn btn-sm btn-primary" onclick="App.navigate('analysis','${s.id}')">Select</button></td></tr>`).join('')
        }</tbody></table>`}
      </div></div>`;
      return;
    }

    this.currentSurveyId = id;
    document.getElementById('analysis-survey-picker').classList.add('hidden');
    document.getElementById('analysis-main').classList.remove('hidden');

    const survey = DB.getById('surveys', id);
    if (!survey) { this.navigate('surveys'); return; }

    document.getElementById('analysis-client').textContent = survey.clientName || '-';
    this.renderCostItems(id);
  },

  renderCostItems(surveyId) {
    const items = DB.query('costItems', i => i.surveyId === surveyId);
    const cats = { material: 0, labor: 0, other: 0 };
    items.forEach(i => { cats[i.category] = (cats[i.category] || 0) + (i.quantity || 0) * (i.unitPrice || 0); });
    const grand = Object.values(cats).reduce((a, b) => a + b, 0);

    document.getElementById('cost-materials').textContent = this.fmt(cats.material);
    document.getElementById('cost-labor').textContent = this.fmt(cats.labor);
    document.getElementById('cost-other').textContent = this.fmt(cats.other);
    document.getElementById('cost-total').textContent = this.fmt(grand);

    const renderTable = (cat) => {
      const catItems = items.filter(i => i.category === cat);
      if (!catItems.length) return '<p class="text-muted text-sm">No items yet. Click + Add Item below.</p>';
      return `<div class="table-wrap"><table class="line-items-table"><thead><tr><th>Description</th><th>Vendor</th><th>Qty</th><th>Unit</th><th>Unit Price</th><th>Total</th><th>Notes</th><th></th></tr></thead><tbody>${
        catItems.map(i => `<tr>
          <td>${i.description || '-'}</td>
          <td>${i.vendor || '-'}</td>
          <td class="text-right">${i.quantity || 0}</td>
          <td>${i.unit || 'ea'}</td>
          <td class="text-right">${this.fmt(i.unitPrice)}</td>
          <td class="text-right"><strong>${this.fmt((i.quantity || 0) * (i.unitPrice || 0))}</strong></td>
          <td class="text-sm">${i.notes || ''}</td>
          <td class="actions">
            <button class="btn btn-sm btn-ghost" onclick="App.editCostItem('${i.id}')">&#9998;</button>
            <button class="btn btn-sm btn-danger" onclick="App.removeCostItem('${i.id}')">&#128465;</button>
          </td>
        </tr>`).join('')
      }</tbody></table></div>`;
    };

    document.getElementById('items-material').innerHTML = renderTable('material');
    document.getElementById('items-labor').innerHTML = renderTable('labor');
    document.getElementById('items-other').innerHTML = renderTable('other');
  },

  addCostItem(category) {
    this._costItemCategory = category;
    this._editingCostItemId = null;
    document.getElementById('cost-item-modal-title').textContent = `Add ${category.charAt(0).toUpperCase() + category.slice(1)} Item`;
    const form = document.getElementById('cost-item-form');
    form.reset();
    form.querySelector('[name="category"]').value = category;
    document.getElementById('cost-item-modal').classList.add('active');
  },

  editCostItem(id) {
    const item = DB.getById('costItems', id);
    if (!item) return;
    this._editingCostItemId = id;
    document.getElementById('cost-item-modal-title').textContent = 'Edit Item';
    const form = document.getElementById('cost-item-form');
    ['description','vendor','quantity','unit','unitPrice','category','notes'].forEach(f => {
      const el = form.querySelector(`[name="${f}"]`);
      if (el) el.value = item[f] || '';
    });
    document.getElementById('cost-item-modal').classList.add('active');
  },

  saveCostItem() {
    const form = document.getElementById('cost-item-form');
    const fd = new FormData(form);
    const data = Object.fromEntries(fd.entries());
    data.quantity = parseFloat(data.quantity) || 0;
    data.unitPrice = parseFloat(data.unitPrice) || 0;
    data.surveyId = this.currentSurveyId;

    if (!data.description) { this.toast('Description is required', 'error'); return; }

    if (this._editingCostItemId) {
      const existing = DB.getById('costItems', this._editingCostItemId);
      Object.assign(existing, data);
      DB.save('costItems', existing);
    } else {
      DB.save('costItems', data);
    }

    document.getElementById('cost-item-modal').classList.remove('active');
    this.renderCostItems(this.currentSurveyId);
    this.toast('Item saved');

    const survey = DB.getById('surveys', this.currentSurveyId);
    if (survey && survey.status !== 'analyzed') {
      survey.status = 'analyzed';
      DB.save('surveys', survey);
    }
  },

  removeCostItem(id) {
    if (!confirm('Remove this item?')) return;
    DB.remove('costItems', id);
    this.renderCostItems(this.currentSurveyId);
    this.toast('Item removed');
  },

  closeCostItemModal() {
    document.getElementById('cost-item-modal').classList.remove('active');
  },

  exportCostPDF() {
    const survey = DB.getById('surveys', this.currentSurveyId);
    const items = DB.query('costItems', i => i.surveyId === this.currentSurveyId);
    Export.costAnalysisPDF(survey, items);
    this.toast('PDF exported');
  },

  exportCostExcel() {
    const survey = DB.getById('surveys', this.currentSurveyId);
    const items = DB.query('costItems', i => i.surveyId === this.currentSurveyId);
    Export.costItemsExcel(survey, items);
    this.toast('Excel exported');
  },

  // ── Purchases ──
  renderPurchases(id) {
    if (!id) {
      const surveys = DB.getAll('surveys');
      const picker = document.getElementById('purchases-survey-picker');
      picker.classList.remove('hidden');
      document.getElementById('purchases-main').classList.add('hidden');
      picker.innerHTML = `<div class="card"><div class="card-header"><h2>Select a Survey for Vendor Purchases</h2></div><div class="card-body">
        ${!surveys.length ? '<p class="text-muted">No surveys available.</p>' :
        `<table><thead><tr><th>Client</th><th>Type</th><th>Status</th><th></th></tr></thead><tbody>${
          surveys.map(s => `<tr><td>${s.clientName}</td><td>${s.siteType || '-'}</td><td><span class="badge-status badge-${s.status}">${s.status}</span></td><td><button class="btn btn-sm btn-primary" onclick="App.navigate('purchases','${s.id}')">Select</button></td></tr>`).join('')
        }</tbody></table>`}
      </div></div>`;
      return;
    }

    this.currentSurveyId = id;
    document.getElementById('purchases-survey-picker').classList.add('hidden');
    document.getElementById('purchases-main').classList.remove('hidden');

    const survey = DB.getById('surveys', id);
    const items = DB.query('costItems', i => i.surveyId === id);

    document.getElementById('purchases-client').textContent = survey ? survey.clientName : '-';

    const vendors = {};
    items.forEach(i => {
      const v = i.vendor || 'Unassigned';
      if (!vendors[v]) vendors[v] = [];
      vendors[v].push(i);
    });

    const el = document.getElementById('vendor-cards');
    if (!Object.keys(vendors).length) {
      el.innerHTML = '<div class="empty-state"><div class="empty-icon">&#128722;</div><h3>No cost items</h3><p>Add cost items in the Cost Analysis section first.</p></div>';
      return;
    }

    el.innerHTML = Object.entries(vendors).map(([vendor, vendorItems]) => {
      const vendorTotal = vendorItems.reduce((s, i) => s + (i.quantity || 0) * (i.unitPrice || 0), 0);
      return `<div class="vendor-card">
        <div class="vendor-card-header">
          <h3>${vendor}</h3>
          <span class="vendor-total">${this.fmt(vendorTotal)}</span>
        </div>
        <div class="table-wrap"><table><thead><tr><th>#</th><th>Description</th><th>Category</th><th>Qty</th><th>Unit</th><th>Unit Price</th><th>Total</th></tr></thead><tbody>${
          vendorItems.map((i, idx) => `<tr>
            <td>${idx + 1}</td>
            <td>${i.description || '-'}</td>
            <td>${i.category}</td>
            <td class="text-right">${i.quantity}</td>
            <td>${i.unit || 'ea'}</td>
            <td class="text-right">${this.fmt(i.unitPrice)}</td>
            <td class="text-right"><strong>${this.fmt((i.quantity || 0) * (i.unitPrice || 0))}</strong></td>
          </tr>`).join('')
        }</tbody></table></div>
      </div>`;
    }).join('');
  },

  exportPurchasePDF() {
    const survey = DB.getById('surveys', this.currentSurveyId);
    const items = DB.query('costItems', i => i.surveyId === this.currentSurveyId);
    Export.vendorPurchasePDF(survey, items);
    this.toast('PDF exported');
  },

  exportPurchaseExcel() {
    const survey = DB.getById('surveys', this.currentSurveyId);
    const items = DB.query('costItems', i => i.surveyId === this.currentSurveyId);
    Export.vendorPurchaseExcel(survey, items);
    this.toast('Excel exported');
  },

  // ── Proposals ──
  renderProposals() {
    const proposals = DB.getAll('proposals');
    const el = document.getElementById('proposals-list');

    if (!proposals.length) {
      el.innerHTML = `<div class="empty-state"><div class="empty-icon">&#128196;</div><h3>No proposals yet</h3><p>Create a proposal from a completed survey.</p><button class="btn btn-primary" onclick="App.navigate('proposal-form')">+ New Proposal</button></div>`;
      return;
    }

    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Proposal #</th><th>Client</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead><tbody>${
      proposals.reverse().map(p => `<tr>
        <td><strong>${p.proposalNumber || '-'}</strong></td>
        <td>${p.clientName || '-'}</td>
        <td>${this.fmtDate(p.date || p.createdAt)}</td>
        <td><span class="badge-status badge-${p.status || 'draft'}">${p.status || 'draft'}</span></td>
        <td class="actions">
          <button class="btn btn-sm btn-ghost" onclick="App.navigate('proposal-preview','${p.id}')">&#128065; Preview</button>
          <button class="btn btn-sm btn-ghost" onclick="App.navigate('proposal-form','${p.id}')">&#9998; Edit</button>
          <button class="btn btn-sm btn-danger" onclick="App.deleteProposal('${p.id}')">&#128465;</button>
        </td>
      </tr>`).join('')
    }</tbody></table></div>`;
  },

  deleteProposal(id) {
    if (!confirm('Delete this proposal?')) return;
    DB.remove('proposals', id);
    this.toast('Proposal deleted');
    this.renderProposals();
  },

  renderProposalForm(id) {
    this.currentProposalId = null;
    const form = document.getElementById('proposal-form');
    let proposal = {};

    const existingProposal = DB.getById('proposals', id);
    if (existingProposal) {
      proposal = existingProposal;
      this.currentProposalId = id;
    } else if (id) {
      const survey = DB.getById('surveys', id);
      if (survey) {
        proposal.surveyId = survey.id;
        proposal.clientName = survey.clientName;
        proposal.clientContact = survey.clientContact;
        proposal.siteAssessment = `Site located at ${survey.siteAddress || 'TBD'}.\nInstallation type: ${survey.siteType || 'TBD'}.\nTotal panels: ${survey.panelCount || 'TBD'}.\nPanel type: ${survey.panelType || 'TBD'}.`;
      }
    }

    const fields = ['companyName','companyTagline','proposalNumber','clientName','clientContact','date','surveyId','executiveSummary','siteAssessment','recommendedSolution','timeline','terms'];
    fields.forEach(f => {
      const el = form.querySelector(`[name="${f}"]`);
      if (el) el.value = proposal[f] || '';
    });

    const surveySelect = form.querySelector('[name="surveyId"]');
    const surveys = DB.getAll('surveys');
    surveySelect.innerHTML = '<option value="">-- None --</option>' + surveys.map(s => `<option value="${s.id}" ${proposal.surveyId === s.id ? 'selected' : ''}>${s.clientName} (${s.siteType || '-'})</option>`).join('');

    document.getElementById('proposal-form-title').textContent = this.currentProposalId ? 'Edit Proposal' : 'New Proposal';
  },

  saveProposal(andPreview) {
    const form = document.getElementById('proposal-form');
    const fd = new FormData(form);
    const data = Object.fromEntries(fd.entries());

    if (!data.clientName) { this.toast('Client name is required', 'error'); return; }

    if (this.currentProposalId) {
      const existing = DB.getById('proposals', this.currentProposalId);
      Object.assign(existing, data);
      existing.status = existing.status || 'draft';
      DB.save('proposals', existing);
    } else {
      data.status = 'draft';
      DB.save('proposals', data);
      this.currentProposalId = data.id;
    }

    this.toast('Proposal saved');
    if (andPreview) {
      this.navigate('proposal-preview', this.currentProposalId || data.id);
    }
  },

  renderProposalPreview(id) {
    const p = DB.getById('proposals', id);
    if (!p) { this.navigate('proposals'); return; }
    this.currentProposalId = id;

    const survey = p.surveyId ? DB.getById('surveys', p.surveyId) : {};
    const costItems = p.surveyId ? DB.query('costItems', i => i.surveyId === p.surveyId) : [];

    const cats = { material: 0, labor: 0, other: 0 };
    costItems.forEach(i => { cats[i.category] = (cats[i.category] || 0) + (i.quantity || 0) * (i.unitPrice || 0); });
    const grand = Object.values(cats).reduce((a, b) => a + b, 0);

    const el = document.getElementById('proposal-preview-content');
    el.innerHTML = `
      <div class="company-header">
        <h1>${p.companyName || 'Your Company'}</h1>
        <p>${p.companyTagline || ''}</p>
      </div>
      <div class="proposal-title">Proposal ${p.proposalNumber ? '#' + p.proposalNumber : ''}</div>
      <p class="text-sm text-muted">Prepared for: ${p.clientName || '-'} | Date: ${this.fmtDate(p.date || p.createdAt)} | Contact: ${p.clientContact || '-'}</p>

      <div class="proposal-section"><h3>Executive Summary</h3><p>${(p.executiveSummary || '-').replace(/\n/g, '<br>')}</p></div>
      <div class="proposal-section"><h3>Site Assessment</h3><p>${(p.siteAssessment || '-').replace(/\n/g, '<br>')}</p></div>
      <div class="proposal-section"><h3>Recommended Solution</h3><p>${(p.recommendedSolution || '-').replace(/\n/g, '<br>')}</p></div>

      ${costItems.length ? `<div class="proposal-section"><h3>Cost Summary</h3>
        <table class="cost-table"><tbody>
          <tr><td>Materials</td><td class="text-right">${this.fmt(cats.material)}</td></tr>
          <tr><td>Labor</td><td class="text-right">${this.fmt(cats.labor)}</td></tr>
          <tr><td>Other</td><td class="text-right">${this.fmt(cats.other)}</td></tr>
          <tr class="total-row"><td>Total Investment</td><td class="text-right">${this.fmt(grand)}</td></tr>
        </tbody></table>
      </div>` : ''}

      <div class="proposal-section"><h3>Timeline</h3><p>${(p.timeline || '-').replace(/\n/g, '<br>')}</p></div>
      <div class="proposal-section"><h3>Terms & Conditions</h3><p>${(p.terms || '-').replace(/\n/g, '<br>')}</p></div>
    `;
  },

  exportProposalPDF() {
    const p = DB.getById('proposals', this.currentProposalId);
    const survey = p && p.surveyId ? DB.getById('surveys', p.surveyId) : {};
    const costItems = p && p.surveyId ? DB.query('costItems', i => i.surveyId === p.surveyId) : [];
    Export.proposalPDF(p, survey || {}, costItems);
    this.toast('Proposal PDF exported');
  },

  markProposalSent() {
    const p = DB.getById('proposals', this.currentProposalId);
    if (p) { p.status = 'sent'; DB.save('proposals', p); this.toast('Marked as sent'); }
  },

  // ── Data management ──
  exportData() {
    const data = DB.exportAll();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `qty-proposals-backup-${new Date().toISOString().slice(0,10)}.json`;
    a.click(); URL.revokeObjectURL(url);
    this.toast('Data exported');
  },

  importData() {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.json';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = JSON.parse(ev.target.result);
          DB.importAll(data);
          this.toast('Data imported successfully');
          this.navigate('dashboard');
        } catch { this.toast('Invalid file format', 'error'); }
      };
      reader.readAsText(file);
    };
    input.click();
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());
