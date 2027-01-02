import mongoose from 'mongoose';

const schema = fields => new mongoose.Schema(fields, { timestamps: true });

export const User = mongoose.model('User', schema({
  name: { type: String, required: true },
  email: { type: String, unique: true, required: true, lowercase: true },
  phone: String,
  phoneVerified: { type: Boolean, default: false },
  phoneOtpHash: { type: String, select: false },
  phoneOtpExpiresAt: { type: Date, select: false },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['farmer', 'buyer', 'middleman', 'officer', 'cold_storage', 'admin'], default: 'farmer' },
  district: String,
  gstin: { type: String, default: '' },
  kycStatus: { type: String, enum: ['unverified', 'pending', 'verified', 'rejected'], default: 'unverified' },
  kycDocType: { type: String, default: '' },
  kycDocRef: { type: String, default: '' },
  kycNote: { type: String, default: '' },
  kycReviewedAt: Date,
  kycReviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifiedBadge: { type: Boolean, default: false },
  ratingAvg: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 },
  privacyNoticeVersion: String,
  privacyAcceptedAt: Date,
  passwordResetTokenHash: { type: String, select: false },
  passwordResetExpiresAt: { type: Date, select: false },
  tokenVersion: { type: Number, default: 0, select: false },
  active: { type: Boolean, default: true }
}));

export const Farm = mongoose.model('Farm', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: String, location: String, district: String, areaAcres: Number, irrigation: String
}));

export const Soil = mongoose.model('Soil', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  farm: { type: mongoose.Schema.Types.ObjectId, ref: 'Farm' },
  ph: Number, nitrogen: Number, phosphorus: Number, potassium: Number, testedOn: Date
}));

export const Crop = mongoose.model('Crop', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  farm: { type: mongoose.Schema.Types.ObjectId, ref: 'Farm' },
  name: String, season: String, sowingDate: Date, areaAcres: Number, status: { type: String, default: 'Growing' }
}));

export const Expense = mongoose.model('Expense', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  crop: { type: mongoose.Schema.Types.ObjectId, ref: 'Crop' },
  category: String, amount: Number, date: Date, note: String
}));

export const Sale = mongoose.model('Sale', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  crop: { type: mongoose.Schema.Types.ObjectId, ref: 'Crop' },
  quantityKg: Number, pricePerKg: Number, buyerName: String, date: Date
}));

export const Listing = mongoose.model('Listing', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  cropName: String, quantityKg: Number, pricePerKg: Number, location: String, district: String,
  hsnCode: { type: String, default: '0709' },
  gstRatePct: { type: Number, default: 0 },
  description: String, status: { type: String, default: 'Open' }
}));

export const Order = mongoose.model('Order', schema({
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing' },
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  quantityKg: Number,
  unitPrice: { type: Number, default: 0 },
  totalAmount: { type: Number, default: 0 },
  paymentStatus: { type: String, enum: ['unpaid', 'escrow_held', 'released', 'refunded'], default: 'unpaid' },
  paymentProvider: { type: String, enum: ['razorpay', 'stripe', ''], default: '' },
  message: String,
  status: { type: String, default: 'Pending' }
}));

export const PaymentTransaction = mongoose.model('PaymentTransaction', schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  provider: { type: String, enum: ['razorpay', 'stripe'], required: true },
  providerOrderId: { type: String, index: true },
  providerPaymentId: { type: String, default: '' },
  amountInr: { type: Number, required: true },
  platformFeeInr: { type: Number, default: 0 },
  farmerPayoutInr: { type: Number, default: 0 },
  currency: { type: String, default: 'INR' },
  status: {
    type: String,
    enum: ['created', 'authorized', 'escrow_held', 'released', 'refunded', 'failed'],
    default: 'created'
  },
  webhookVerified: { type: Boolean, default: false },
  refundId: { type: String, default: '' },
  refundReason: { type: String, default: '' },
  payoutStatus: { type: String, enum: ['pending', 'processing', 'paid', 'failed'], default: 'pending' },
  payoutRef: { type: String, default: '' },
  releasedAt: Date,
  refundedAt: Date
}));

export const Invoice = mongoose.model('Invoice', schema({
  invoiceNumber: { type: String, unique: true, required: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  cropName: String,
  quantityKg: Number,
  unitPrice: Number,
  taxableValue: Number,
  gstRatePct: { type: Number, default: 0 },
  cgst: { type: Number, default: 0 },
  sgst: { type: Number, default: 0 },
  igst: { type: Number, default: 0 },
  grandTotal: Number,
  hsnCode: { type: String, default: '0709' },
  sellerGstin: { type: String, default: '' },
  buyerGstin: { type: String, default: '' }
}));

export const Offer = mongoose.model('Offer', schema({
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true },
  room: { type: String, required: true, index: true },
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  quantityKg: { type: Number, required: true },
  pricePerKg: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'countered', 'accepted', 'rejected', 'ordered'], default: 'pending' },
  proposedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  note: { type: String, default: '' }
}));

export const DealRoom = mongoose.model('DealRoom', schema({
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true },
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  room: { type: String, required: true, unique: true }
}));

export const Review = mongoose.model('Review', schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing' },
  reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reviewee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, default: '' }
}));

export const Advisory = mongoose.model('Advisory', schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  title: String, body: String, crop: String, district: String, language: { type: String, default: 'English' }
}));

export const MarketPrice = mongoose.model('MarketPrice', schema({
  crop: String, market: String, district: String, date: Date, pricePerQuintal: Number,
  minPrice: Number, maxPrice: Number,
  source: { type: String, default: 'seeded-demo' }
}));

export const PriceAlert = mongoose.model('PriceAlert', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  crop: { type: String, required: true },
  district: { type: String, required: true },
  direction: { type: String, enum: ['above', 'below'], required: true },
  targetPrice: { type: Number, required: true },
  phone: { type: String, default: '' },
  active: { type: Boolean, default: true },
  lastTriggeredAt: Date
}));

export const Upload = mongoose.model('Upload', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  filename: String, originalName: String, mimeType: String, size: Number,
  analysisStatus: String, analysisNote: String,
  malwareScanStatus: { type: String, default: 'not-configured' },
  aiProvider: { type: String, default: 'none' },
  topLabel: { type: String, default: '' },
  topConfidence: { type: Number, default: 0 },
  predictions: { type: Array, default: [] },
  escalatedToOfficer: { type: Boolean, default: false },
  escalationReason: { type: String, default: '' },
  reviewStatus: { type: String, enum: ['pending-review', 'approved', 'flagged', 'rejected'], default: 'pending-review' },
  reviewNote: { type: String, default: '' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: Date
}));

export const LifecycleRecord = mongoose.model('LifecycleRecord', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  stage: String, crop: String, date: String, status: { type: String, default: 'Planned' }, notes: String
}));

export const ColdStorageBatch = mongoose.model('ColdStorageBatch', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  produce: String, batch: String, quantity: Number, temperature: Number, chamber: String,
  minTemp: { type: Number, default: 1 },
  maxTemp: { type: Number, default: 8 },
  lastHumidity: { type: Number, default: 65 },
  lastReadingAt: Date,
  breachActive: { type: Boolean, default: false }
}));

export const IoTDevice = mongoose.model('IoTDevice', schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  batch: { type: mongoose.Schema.Types.ObjectId, ref: 'ColdStorageBatch', required: true, index: true },
  tokenHash: { type: String, required: true, select: false, unique: true },
  active: { type: Boolean, default: true },
  lastSeenAt: Date,
  lastIp: String
}));

export const SensorReading = mongoose.model('SensorReading', schema({
  batch: { type: mongoose.Schema.Types.ObjectId, ref: 'ColdStorageBatch', required: true, index: true },
  device: { type: mongoose.Schema.Types.ObjectId, ref: 'IoTDevice', index: true },
  batchCode: String,
  chamber: String,
  temperature: { type: Number, required: true },
  humidity: { type: Number, default: 0 },
  soilMoisturePct: { type: Number, min: 0, max: 100 },
  rainDetected: { type: Boolean },
  lightLux: { type: Number, min: 0, max: 200000 },
  irrigationAdvice: { type: String, enum: ['irrigation-review', 'rain-lock', 'soil-moisture-ok', 'not-applicable'], default: 'not-applicable' },
  breached: { type: Boolean, default: false },
  source: { type: String, default: 'manual' },
  recordedAt: { type: Date, default: Date.now, index: true }
}));

export const Shipment = mongoose.model('Shipment', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  batch: String, vehicle: String, from: String, to: String, driver: String,
  status: { type: String, default: 'Scheduled' },
  currentLat: Number,
  currentLng: Number,
  lastGpsAt: Date,
  gpsHistory: {
    type: [{ lat: Number, lng: Number, speedKmh: Number, at: Date }],
    default: []
  }
}));

export const DeviceToken = mongoose.model('DeviceToken', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  token: { type: String, required: true, unique: true },
  platform: { type: String, enum: ['web', 'android'], default: 'web' },
  active: { type: Boolean, default: true }
}));

export const SmsAlert = mongoose.model('SmsAlert', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  order: String, phone: String, channels: String, message: String,
  eventType: { type: String, default: 'manual' },
  provider: { type: String, default: 'log-only' },
  providerMessageId: { type: String, default: '' },
  error: { type: String, default: '' },
  status: { type: String, default: 'queued-demo' }
}));

export const OtpChallenge = mongoose.model('OtpChallenge', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  phone: { type: String, required: true },
  codeHash: { type: String, required: true, select: false },
  expiresAt: { type: Date, required: true },
  attempts: { type: Number, default: 0 },
  consumedAt: Date
}));

export const ChatMessage = mongoose.model('ChatMessage', schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  sender: String, role: { type: String, default: 'Farmer' }, text: String,
  room: { type: String, default: 'general', index: true }
}));

export const AuditEvent = mongoose.model('AuditEvent', schema({
  action: { type: String, required: true },
  actorRole: { type: String, default: 'system' },
  targetType: { type: String, default: '' },
  outcome: { type: String, default: 'ok' },
  note: { type: String, default: '' }
}));
