export const ROLES = { ADMIN: 'admin', RECEPTIONIST: 'receptionist', STYLIST: 'stylist' };
export const ROLE_LABEL = { admin: 'Administrator', receptionist: 'Receptionist', stylist: 'Stylist' };

export const STATUS_STYLES = {
  Booked: 'bg-sky-50 text-sky-700 ring-sky-200',
  Rescheduled: 'bg-amber-50 text-amber-700 ring-amber-200',
  Completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Cancelled: 'bg-red-50 text-red-600 ring-red-200',
};
// Calendar event colours
export const STATUS_COLORS = {
  Booked: '#0284c7', Rescheduled: '#d97706', Completed: '#059669', Cancelled: '#9ca3af',
};

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const PAYMENT_METHODS = ['Cash', 'Card', 'Online', 'Wallet'];
export const INVENTORY_CATEGORIES = ['Hair Care', 'Skin Care', 'Nail Care', 'Colour', 'Tools', 'Consumables', 'Retail', 'Other'];
