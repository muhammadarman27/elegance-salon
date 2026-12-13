const mongoose = require("mongoose");

const clientSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Client name is required"], trim: true },
    phone: { type: String, required: [true, "Phone is required"], unique: true, trim: true },
    email: { type: String, lowercase: true, trim: true },
    gender: { type: String, enum: ["Female", "Male", "Other", "Prefer not to say"] },
    dateOfBirth: Date,
    address: String,

    // ---- Preferences (CRM) ----
    preferences: {
      preferredStylist: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      preferredServices: [{ type: mongoose.Schema.Types.ObjectId, ref: "Service" }],
      productNotes: String, // e.g. "uses sulphate-free shampoo only"
      allergies: String,
      generalNotes: String,
    },

    // ---- Denormalised stats, updated when an appointment is completed ----
    totalVisits: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
    lastVisit: Date,
    loyaltyPoints: { type: Number, default: 0 },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// Full service history is derived from appointments (single source of truth).
clientSchema.virtual("appointments", {
  ref: "Appointment",
  localField: "_id",
  foreignField: "client",
});

clientSchema.index({ name: "text", phone: "text", email: "text" }); // powers the search bar

module.exports = mongoose.model("Client", clientSchema);
