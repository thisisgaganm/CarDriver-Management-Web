const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  theme: { type: String, default: 'light' },
  primaryColor: { type: String, default: '#1565C0' },
  darkMode: { type: Boolean, default: false },
  backupEnabled: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Setting', settingSchema);
