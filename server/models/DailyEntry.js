const mongoose = require('mongoose');

const dailyEntrySchema = new mongoose.Schema({
  accountHolder: { type: mongoose.Schema.Types.ObjectId, ref: 'AccountHolder', required: true },
  date: { type: Date, required: true, default: Date.now },
  income: {
    ola: { type: Number, default: 0, min: 0 },
    uber: { type: Number, default: 0, min: 0 },
    rapido: { type: Number, default: 0, min: 0 },
    nammaYatri: { type: Number, default: 0, min: 0 },
    company: { type: Number, default: 0, min: 0 },
    personal: { type: Number, default: 0, min: 0 }
  },
  expenses: {
    diesel: { type: Number, default: 0, min: 0 },
    platformFees: { type: Number, default: 0, min: 0 },
    toll: { type: Number, default: 0, min: 0 },
    rent: { type: Number, default: 0, min: 0 },
    maintenance: { type: Number, default: 0, min: 0 },
    parking: { type: Number, default: 0, min: 0 },
    other: { type: Number, default: 0, min: 0 }
  },
  workStartTime: { type: String, default: '' },
  workEndTime: { type: String, default: '' },
  workingHours: { type: Number, default: 0, min: 0 },
  kilometersDriven: { type: Number, default: 0, min: 0 },
  fuelFilled: { type: Number, default: 0, min: 0 },
  mileage: { type: Number, default: 0, min: 0 },
  notes: { type: String, default: '' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('DailyEntry', dailyEntrySchema);
