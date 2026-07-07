const mongoose = require('mongoose');

const accountHolderSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  mobileNumber: { type: String, required: true, trim: true },
  address: { type: String, default: '' },
  vehicleNumber: { type: String, required: true, trim: true },
  vehicleModel: { type: String, default: '' },
  driverId: { type: String, default: '' },
  licenseNumber: { type: String, default: '' },
  joiningDate: { type: Date, default: Date.now },
  status: { type: String, enum: ['Active', 'Inactive', 'Pending'], default: 'Active' },
  notes: { type: String, default: '' },
  photoUrl: { type: String, default: '' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('AccountHolder', accountHolderSchema);
