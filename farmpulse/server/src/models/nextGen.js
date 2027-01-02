import mongoose from 'mongoose';

const schema = fields => new mongoose.Schema(fields, { timestamps: true });

export const FieldPolygon = mongoose.model('FieldPolygon', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  district: { type: String, default: 'Hyderabad' },
  crop: { type: String, default: '' },
  areaAcres: { type: Number, default: 0 },
  coordinates: { type: Array, default: [] }, // [[lat, lng], ...]
  ndviScore: { type: Number, default: 0.62 },
  ndviStatus: { type: String, default: 'Moderate-Healthy (estimated)' },
  ndviSource: { type: String, default: 'estimated' },
  lastAssessedAt: { type: Date, default: Date.now }
}));

export const Auction = mongoose.model('Auction', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  cropName: { type: String, required: true },
  type: { type: String, enum: ['auction', 'forward_contract'], default: 'auction' },
  district: { type: String, default: 'Hyderabad' },
  quantityKg: { type: Number, required: true },
  basePricePerKg: { type: Number, required: true },
  currentHighBid: { type: Number, default: 0 },
  highBidder: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  harvestOrEndDate: { type: Date, required: true },
  status: { type: String, enum: ['open', 'closed', 'awarded'], default: 'open' },
  bids: {
    type: [{
      bidder: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      bidderName: String,
      pricePerKg: Number,
      at: { type: Date, default: Date.now }
    }],
    default: []
  }
}));

export const QualityGrade = mongoose.model('QualityGrade', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  lotRef: { type: String, required: true },
  cropName: { type: String, required: true },
  grade: { type: String, enum: ['A', 'B', 'C'], default: 'A' },
  moisturePct: { type: Number, default: 12 },
  foreignMatterPct: { type: Number, default: 0.5 },
  certificateCode: { type: String, unique: true, required: true },
  labName: { type: String, default: 'Self-declared / Pending Lab Assay' },
  notes: { type: String, default: '' }
}));

export const TraceabilityLot = mongoose.model('TraceabilityLot', schema({
  code: { type: String, unique: true, required: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  cropName: { type: String, required: true },
  farmName: { type: String, default: '' },
  district: { type: String, default: 'Hyderabad' },
  harvestDate: String,
  coldStorageSummary: { type: String, default: 'Not stored yet' },
  grade: { type: String, default: 'Pending' },
  organicVerified: { type: Boolean, default: false },
  labVerified: { type: Boolean, default: false },
  notes: { type: String, default: '' }
}));

export const ReturnTruck = mongoose.model('ReturnTruck', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  vehicle: { type: String, required: true },
  fromDistrict: { type: String, required: true },
  toDistrict: { type: String, required: true },
  capacityTons: { type: Number, required: true },
  ratePerKm: { type: Number, required: true },
  availableDate: String,
  contactHint: { type: String, default: '' },
  status: { type: String, enum: ['available', 'booked'], default: 'available' },
  bookedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}));

export const EquipmentRental = mongoose.model('EquipmentRental', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  category: { type: String, enum: ['tractor', 'harvester', 'drone', 'tiller', 'sprayer', 'other'], default: 'tractor' },
  district: { type: String, default: 'Hyderabad' },
  ratePerHour: { type: Number, required: true },
  ratePerAcre: { type: Number, default: 0 },
  available: { type: Boolean, default: true },
  bookings: {
    type: [{
      renter: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      renterName: String,
      date: String,
      hours: Number,
      totalInr: Number,
      status: { type: String, default: 'requested' }
    }],
    default: []
  }
}));

export const LabourJob = mongoose.model('LabourJob', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  taskType: { type: String, enum: ['sowing', 'weeding', 'harvesting', 'packing', 'other'], default: 'harvesting' },
  district: { type: String, default: 'Hyderabad' },
  workersNeeded: { type: Number, default: 5 },
  dailyWageInr: { type: Number, required: true },
  workDate: String,
  status: { type: String, enum: ['open', 'filled', 'completed'], default: 'open' },
  workers: {
    type: [{
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      name: String,
      daysPresent: { type: Number, default: 0 },
      paid: { type: Boolean, default: false }
    }],
    default: []
  }
}));

export const FpoOrganization = mongoose.model('FpoOrganization', schema({
  manager: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  registrationNo: { type: String, default: '' },
  district: { type: String, default: 'Hyderabad' },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  notes: { type: String, default: '' }
}));

export const DisputeTicket = mongoose.model('DisputeTicket', schema({
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: String, required: true },
  category: { type: String, enum: ['payment', 'quality', 'delivery', 'fraud', 'other'], default: 'other' },
  referenceId: { type: String, default: '' },
  description: { type: String, default: '' },
  status: { type: String, enum: ['open', 'investigating', 'resolved', 'dismissed'], default: 'open' },
  resolutionNote: { type: String, default: '' }
}));

export const HardwareDevice = mongoose.model('HardwareDevice', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  deviceName: { type: String, required: true },
  nodeType: { type: String, enum: ['esp32-field', 'esp8266-cold-storage'], default: 'esp8266-cold-storage' },
  batchId: { type: String, default: '' },
  location: { type: String, default: '' },
  lastSeenAt: Date,
  status: { type: String, enum: ['awaiting-hardware', 'online', 'offline'], default: 'awaiting-hardware' }
}));
