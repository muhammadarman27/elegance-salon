const mongoose = require("mongoose");

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Service name is required"], unique: true, trim: true },
    description: { type: String, trim: true },
    category: {
      type: String,
      enum: ["Hair", "Skin", "Nails", "Makeup", "Bridal", "Spa", "Other"],
      default: "Hair",
    },
    price: { type: Number, required: true, min: 0 },
    duration: { type: Number, required: true, min: 5 }, // minutes
    image: String, // URL shown on the public landing page
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false }, // show on landing page

    // Optional: inventory consumed per service (feeds "Inventory Usage" analytics)
    consumables: [
      {
        item: { type: mongoose.Schema.Types.ObjectId, ref: "Inventory" },
        quantity: { type: Number, min: 0 },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Service", serviceSchema);
