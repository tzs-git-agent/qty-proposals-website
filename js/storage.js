const DB = {
  _key(type) { return `qp_${type}`; },

  _read(type) {
    try { return JSON.parse(localStorage.getItem(this._key(type))) || []; }
    catch { return []; }
  },

  _write(type, data) {
    localStorage.setItem(this._key(type), JSON.stringify(data));
  },

  id() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },

  getAll(type) { return this._read(type); },

  getById(type, id) { return this._read(type).find(r => r.id === id) || null; },

  save(type, record) {
    const all = this._read(type);
    if (record.id) {
      const idx = all.findIndex(r => r.id === record.id);
      if (idx >= 0) {
        record.updatedAt = new Date().toISOString();
        all[idx] = record;
      } else {
        all.push(record);
      }
    } else {
      record.id = this.id();
      record.createdAt = new Date().toISOString();
      record.updatedAt = record.createdAt;
      all.push(record);
    }
    this._write(type, all);
    return record;
  },

  remove(type, id) {
    const all = this._read(type).filter(r => r.id !== id);
    this._write(type, all);
  },

  count(type) { return this._read(type).length; },

  query(type, fn) { return this._read(type).filter(fn); },

  exportAll() {
    return {
      surveys: this.getAll('surveys'),
      costItems: this.getAll('costItems'),
      proposals: this.getAll('proposals'),
      vendors: this.getAll('vendors'),
      exportDate: new Date().toISOString()
    };
  },

  importAll(data) {
    if (data.surveys) this._write('surveys', data.surveys);
    if (data.costItems) this._write('costItems', data.costItems);
    if (data.proposals) this._write('proposals', data.proposals);
    if (data.vendors) this._write('vendors', data.vendors);
  },

  clearAll() {
    ['surveys', 'costItems', 'proposals', 'vendors'].forEach(t => localStorage.removeItem(this._key(t)));
  }
};
