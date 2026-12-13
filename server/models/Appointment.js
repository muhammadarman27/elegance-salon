const mongoose = require("mongoose");
const { APPOINTMENT_STATUS, PAYMENT_METHODS } = require("../constants");

/** Snapshot of each service at booking time, so later price changes do not alter history. */
const serviceLineSchema = new mongoose.Schema(
  {
    service: { type: mongoose.Schema.Types.ObjectId, ref: "Service", required: true },
    name: String,
    price: { type: Number, required: true, min: 0 },
    duration: { type: Number, required: true, min: 5 }, // minutes
  },
  { _id: false }
);

const appointmentSchema = new mongoose.Schema(
  {
    client: { type: mongoose.Schema.Types.ObjectId, ref: "Client", required: true },
    stylist: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    services: {
      type: [serviceLineSchema],
      validate: [(v) => v.length > 0, "At least one service is required"],
    },

    startTime: { type: Date, required: true },
    endTime: { type: Date }, // auto-computed from services total duration
    totalDuration: Number,
    discount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, default: 0 }, // before discount

    status: {
      type: String,
      enum: Object.values(APPOINTMENT_STATUS),
      default: APPOINTMENT_STATUS.BOOKED,
    },
    notes: String,

    // ---- Reschedule / cancel tracking ----
    rescheduleHistory: [
      {
        from: Date,
        to: Date,
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        changedAt: { type: Date, default: Date.now },
      },
    ],
    cancellationReason: String,
    cancelledAt: Date,

    // ---- Payment (full invoicing lives in an Invoice model later) ----
    payment: {
      status: { type: String, enum: ["Unpaid", "Partial", "Paid"], default: "Unpaid" },
      method: { type: String, enum: PAYMENT_METHODS },
      amountPaid: { type: Number, default: 0 },
      paidAt: Date,
    },

    bookedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // empty when booked via public page
    source: { type: String, enum: ["Online", "Walk-in", "Phone"], default: "Walk-in" },
  },
  { timestamps: true }
);

// Recompute totals + end time whenever services or start time change.
appointmentSchema.pre("validate", function () {
  if (this.isModified("services") || this.isModified("startTime") || !this.endTime) {
    this.totalDuration = this.services.reduce((sum, s) => sum + s.duration, 0);
    this.totalAmount = this.services.reduce((sum, s) => sum + s.price, 0);
    if (this.startTime) {
      this.endTime = new Date(this.startTime.getTime() + this.totalDuration * 60000);
    }
  }
});

/**
 * Double-booking guard. Returns true if the stylist already has a non-cancelled
 * appointment overlapping [start, end). Pass excludeId when rescheduling.
 */
appointmentSchema.statics.hasConflict = async function (stylistId, start, end, excludeId = null) {
  const query = {
    stylist: stylistId,
    status: { $ne: APPOINTMENT_STATUS.CANCELLED },
    startTime: { $lt: end },
    endTime: { $gt: start },
  };
  if (excludeId) query._id = { $ne: excludeId };
  return !!(await this.exists(query));
};

// Fast calendar + availability + analytics queries
appointmentSchema.index({ stylist: 1, startTime: 1, endTime: 1 });
appointmentSchema.index({ client: 1, startTime: -1 });
appointmentSchema.index({ status: 1, startTime: -1 });

module.exports = mongoose.model("Appointment", appointmentSchema);
