/** Seeds demo data (idempotent): `npm run seed` */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Service = require('./models/Service');
const Inventory = require('./models/Inventory');
const Feedback = require('./models/Feedback');
const { ROLES } = require('./constants');

const hours = (open = '10:00', close = '19:00') =>
  [0, 1, 2, 3, 4, 5, 6].map((d) => ({ dayOfWeek: d, startTime: open, endTime: close, isOff: d === 0 })); // Sunday off

const PASS = process.env.SEED_STAFF_PASSWORD || 'Elegance@123';

const users = [
  { name: 'Salon Admin', email: process.env.SEED_ADMIN_EMAIL, password: process.env.SEED_ADMIN_PASSWORD, role: ROLES.ADMIN },
  { name: 'Ayesha Khan', email: 'reception@elegancesalon.com', password: PASS, role: ROLES.RECEPTIONIST, phone: '0300-1112223' },
  { name: 'Sana Malik', email: 'sana@elegancesalon.com', password: PASS, role: ROLES.STYLIST, commissionRate: 20, workingHours: hours() },
  { name: 'Bilal Ahmed', email: 'bilal@elegancesalon.com', password: PASS, role: ROLES.STYLIST, commissionRate: 15, workingHours: hours('11:00', '20:00') },
];

const services = [
  { name: 'Signature Haircut & Blow-dry', category: 'Hair', price: 2500, duration: 45, isFeatured: true, description: 'Consultation, precision cut, wash and a finished blow-dry.' },
  { name: 'Global Hair Colour', category: 'Hair', price: 9000, duration: 120, isFeatured: true, description: 'Full-head colour with premium ammonia-free dyes.' },
  { name: 'Keratin Smoothing', category: 'Hair', price: 14000, duration: 150, description: 'Frizz-free, glossy hair that lasts for months.' },
  { name: 'Gel Manicure', category: 'Nails', price: 3000, duration: 60, isFeatured: true, description: 'Shape, cuticle care and long-wear gel colour.' },
  { name: 'Hydra Facial', category: 'Skin', price: 6500, duration: 60, isFeatured: true, description: 'Deep cleanse, exfoliation and hydration for glowing skin.' },
  { name: 'Bridal Makeup', category: 'Bridal', price: 35000, duration: 180, description: 'Trial included. Long-lasting, camera-ready makeup.' },
];

const inventory = [
  { name: 'Argan Shampoo 1L', sku: 'SHP-001', category: 'Hair Care', quantity: 3, unit: 'bottle', unitCost: 1800, lowStockThreshold: 5, reorderQuantity: 12, supplier: { name: 'Beauty Wholesale Co.', phone: '0321-5550101', email: 'sales@beautywholesale.pk' } },
  { name: 'Hair Colour Tube (Assorted)', sku: 'CLR-010', category: 'Colour', quantity: 40, unit: 'pcs', unitCost: 650, lowStockThreshold: 15, reorderQuantity: 60, supplier: { name: 'ColorPro Distributors', phone: '0333-4440202' } },
  { name: 'Keratin Treatment Kit', sku: 'KRT-004', category: 'Hair Care', quantity: 2, unit: 'kit', unitCost: 9500, lowStockThreshold: 3, reorderQuantity: 6, supplier: { name: 'Beauty Wholesale Co.', phone: '0321-5550101' } },
  { name: 'Gel Polish Set', sku: 'NLP-020', category: 'Nail Care', quantity: 25, unit: 'set', unitCost: 2200, lowStockThreshold: 8, reorderQuantity: 15, supplier: { name: 'NailArt Supplies' } },
  { name: 'Hydra Facial Serum', sku: 'SKN-007', category: 'Skin Care', quantity: 9, unit: 'bottle', unitCost: 3400, lowStockThreshold: 4, reorderQuantity: 10, supplier: { name: 'Derma Trade', email: 'orders@dermatrade.pk' } },
  { name: 'Shine Hair Serum 100ml', sku: 'RET-002', category: 'Retail', quantity: 18, unit: 'bottle', unitCost: 900, sellingPrice: 1600, isRetail: true, lowStockThreshold: 6, reorderQuantity: 24, supplier: { name: 'Beauty Wholesale Co.' } },
];

const feedback = [
  { name: 'Hira S.', rating: 5, comment: 'Sana gave me the best haircut I have had in years. The place is spotless and the team is genuinely warm.', isApproved: true },
  { name: 'Mehwish R.', rating: 5, comment: 'Booked my bridal makeup here. Flawless finish that lasted the whole night. Highly recommend!', isApproved: true },
  { name: 'Zainab A.', rating: 4, comment: 'Loved the keratin treatment. Booking online was quick and the appointment started right on time.', isApproved: true },
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  for (const u of users) if (!(await User.exists({ email: u.email }))) await User.create(u); // pre-save hashes passwords
  for (const s of services) await Service.findOneAndUpdate({ name: s.name }, s, { upsert: true });
  for (const i of inventory) if (!(await Inventory.exists({ sku: i.sku }))) await Inventory.create(i); // save() triggers auto-PO for low items
  if (!(await Feedback.countDocuments())) await Feedback.insertMany(feedback);

  console.log('Seed complete.');
  console.log(`Admin:        ${process.env.SEED_ADMIN_EMAIL} / ${process.env.SEED_ADMIN_PASSWORD}`);
  console.log(`Receptionist: reception@elegancesalon.com / ${PASS}`);
  console.log(`Stylists:     sana@elegancesalon.com, bilal@elegancesalon.com / ${PASS}`);
  await mongoose.disconnect();
})();
