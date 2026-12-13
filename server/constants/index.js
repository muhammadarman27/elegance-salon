/**
 * Shared constants. Keep every "magic string" here so the backend
 * (and later the frontend) can never drift out of sync.
 */
const ROLES = Object.freeze({
  ADMIN: "admin",
  RECEPTIONIST: "receptionist",
  STYLIST: "stylist",
});

const APPOINTMENT_STATUS = Object.freeze({
  BOOKED: "Booked",
  RESCHEDULED: "Rescheduled",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
});

const PAYMENT_METHODS = ["Cash", "Card", "Online", "Wallet"];

module.exports = { ROLES, APPOINTMENT_STATUS, PAYMENT_METHODS };
