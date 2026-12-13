const mongoose = require("mongoose");

const commissionSchema = new mongoose.Schema(
  {
    stylist: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment", required: true, unique: true }, // one record per appointment
    baseAmount: { type: Number, required: true }, // billable amount after discount
    rate: { type: Number, required: true }, // % snapshot at time of completion
    amount: { type: Number, required: true }, // commission earned
    status: { type: String, enum: ["Pending", "Paid"], default: "Pending" },
    paidAt: Date,
    period: { type: String, index: true }, // "YYYY-MM" for monthly payroll grouping
  },
  { timestamps: true }
);

/**
 * Create the commission for a COMPLETED appointment (idempotent).
 * Call from the "complete appointment" controller:
 *   await Commission.createForAppointment(appointment);
 */
commissionSchema.statics.createForAppointment = async function (appointment) {
  const existing = await this.findOne({ appointment: appointment._id });
  if (existing) return existing;

  const User = mongoose.model("User");
  const stylist = await User.findById(appointment.stylist).select("commissionRate");
  if (!stylist) throw new Error("Stylist not found for commission calculation");

  const baseAmount = Math.max(appointment.totalAmount - (appointment.discount || 0), 0);
  const amount = Math.round(baseAmount * (stylist.commissionRate / 100) * 100) / 100;
  const d = appointment.startTime;

  return this.create({
    stylist: stylist._id,
    appointment: appointment._id,
    baseAmount,
    rate: stylist.commissionRate,
    amount,
    period: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
  });
};

module.exports = mongoose.model("Commission", commissionSchema);
