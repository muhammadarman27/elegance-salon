const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { ROLES } = require("../constants");

/** Weekly working-hours entry (used for stylist availability + shift planning). */
const workingHoursSchema = new mongoose.Schema(
  {
    dayOfWeek: { type: Number, min: 0, max: 6, required: true }, // 0 = Sunday
    startTime: { type: String, default: "10:00", match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    endTime: { type: String, default: "19:00", match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    isOff: { type: Boolean, default: false },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true, maxlength: 80 },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false, // never returned by default queries
    },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.RECEPTIONIST },
    phone: { type: String, trim: true },
    avatar: { type: String },
    isActive: { type: Boolean, default: true },
    lastLogin: Date,

    // ---- Stylist / staff-specific fields ----
    specialties: [{ type: mongoose.Schema.Types.ObjectId, ref: "Service" }],
    commissionRate: { type: Number, default: 0, min: 0, max: 100 }, // percentage
    workingHours: [workingHoursSchema],
    hireDate: Date,
  },
  { timestamps: true }
);

// Hash the password only when it is new/changed (Mongoose 8: async hooks need no next()).
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

/** Compare a plain-text password with the stored hash. */
userSchema.methods.matchPassword = function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

// Strip sensitive fields whenever a user is serialised to JSON.
userSchema.set("toJSON", {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("User", userSchema);
