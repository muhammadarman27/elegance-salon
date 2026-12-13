const mongoose = require("mongoose");

const feedbackSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true },
    email: { type: String, lowercase: true, trim: true },
    rating: { type: Number, required: [true, "Rating is required"], min: 1, max: 5 },
    comment: { type: String, required: [true, "Comment is required"], trim: true, maxlength: 1000 },
    service: { type: mongoose.Schema.Types.ObjectId, ref: "Service" },
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment" },
    // Admin moderates which feedback appears as a testimonial on the landing page
    isApproved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Feedback", feedbackSchema);
