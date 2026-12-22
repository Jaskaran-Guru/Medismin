const mongoose = require('mongoose');

const emergencyRequestSchema = new mongoose.Schema(
  {
    referenceCode: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    patientName: {
      type: String,
      required: true,
      trim: true
    },
    phone: {
      type: String,
      required: true,
      trim: true
    },
    location: {
      type: String,
      required: true,
      trim: true
    },
    emergencyType: {
      type: String,
      required: true,
      trim: true
    },
    severity: {
      type: String,
      enum: ['critical', 'urgent', 'moderate'],
      default: 'critical'
    },
    symptoms: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: ['dispatched', 'en-route', 'arrived', 'resolved'],
      default: 'dispatched'
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true
  }
);

emergencyRequestSchema.index({ createdAt: -1 });

module.exports =
  mongoose.models.EmergencyRequest || mongoose.model('EmergencyRequest', emergencyRequestSchema);
