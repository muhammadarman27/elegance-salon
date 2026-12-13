const mongoose = require("mongoose");

const inventorySchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Item name is required"], trim: true },
    sku: { type: String, unique: true, sparse: true, trim: true, uppercase: true },
    category: {
      type: String,
      enum: ["Hair Care", "Skin Care", "Nail Care", "Colour", "Tools", "Consumables", "Retail", "Other"],
      default: "Consumables",
    },
    quantity: { type: Number, required: true, min: 0, default: 0 },
    unit: { type: String, default: "pcs" }, // pcs, ml, bottle...
    unitCost: { type: Number, required: true, min: 0 }, // what the salon pays
    sellingPrice: { type: Number, min: 0, default: 0 }, // for retail items sold on invoices
    isRetail: { type: Boolean, default: false },

    supplier: {
      name: { type: String, trim: true },
      contactPerson: String,
      phone: String,
      email: { type: String, lowercase: true },
      address: String,
    },

    // ---- Low-stock system ----
    lowStockThreshold: { type: Number, default: 5, min: 0 },
    reorderQuantity: { type: Number, default: 20, min: 1 }, // quantity used for auto purchase orders
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

inventorySchema.virtual("isLowStock").get(function () {
  return this.quantity <= this.lowStockThreshold;
});

/**
 * Auto Purchase-Order trigger.
 * After ANY `doc.save()`, if stock is at/below the threshold and there is no
 * open PO for this item, a Pending PO is generated automatically.
 * NOTE: use `doc.save()` (not findByIdAndUpdate) for stock changes so this hook fires.
 * Prefer the `adjustStock` method below.
 */
inventorySchema.post("save", async function (doc) {
  try {
    if (doc.quantity > doc.lowStockThreshold) return;
    const PurchaseOrder = mongoose.model("PurchaseOrder");
    const hasOpenPO = await PurchaseOrder.exists({
      item: doc._id,
      status: { $in: ["Pending", "Ordered"] },
    });
    if (hasOpenPO) return;

    await PurchaseOrder.create({
      item: doc._id,
      itemName: doc.name,
      supplier: doc.supplier,
      quantity: doc.reorderQuantity,
      unitCost: doc.unitCost,
      triggeredBy: "auto",
      notes: `Auto-generated: stock (${doc.quantity}) fell to/below threshold (${doc.lowStockThreshold}).`,
    });
  } catch (err) {
    console.error("Auto PO generation failed:", err.message); // never break the main save
  }
});

/**
 * Safely change stock and log the movement (used by appointments, sales, restocks).
 * @param {number} delta   negative = consumed/sold, positive = restocked
 * @param {string} reason  "Service Usage" | "Retail Sale" | "Restock" | "Adjustment" | "Wastage"
 */
inventorySchema.methods.adjustStock = async function (delta, reason, userId, reference) {
  if (this.quantity + delta < 0) throw new Error(`Insufficient stock for ${this.name}`);
  this.quantity += delta;
  await this.save(); // triggers low-stock hook
  await mongoose.model("StockMovement").create({
    item: this._id,
    change: delta,
    reason,
    performedBy: userId,
    reference,
  });
  return this;
};

/** Ledger of every stock change - the data source for the "Inventory Usage" chart. */
const stockMovementSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: "Inventory", required: true, index: true },
    change: { type: Number, required: true },
    reason: {
      type: String,
      enum: ["Service Usage", "Retail Sale", "Restock", "Adjustment", "Wastage"],
      required: true,
    },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reference: { type: mongoose.Schema.Types.ObjectId }, // appointment / invoice / PO id
  },
  { timestamps: true }
);

const purchaseOrderSchema = new mongoose.Schema(
  {
    poNumber: { type: String, unique: true },
    item: { type: mongoose.Schema.Types.ObjectId, ref: "Inventory", required: true },
    itemName: String,
    supplier: { name: String, contactPerson: String, phone: String, email: String, address: String },
    quantity: { type: Number, required: true, min: 1 },
    unitCost: { type: Number, required: true, min: 0 },
    totalCost: Number,
    status: { type: String, enum: ["Pending", "Ordered", "Received", "Cancelled"], default: "Pending" },
    triggeredBy: { type: String, enum: ["auto", "manual"], default: "manual" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    receivedAt: Date,
    notes: String,
  },
  { timestamps: true }
);

purchaseOrderSchema.pre("validate", function () {
  if (!this.poNumber) {
    this.poNumber = `PO-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 90 + 10)}`;
  }
  this.totalCost = this.quantity * this.unitCost;
});

// Secondary models live in this file because they are tightly coupled to Inventory.
mongoose.model("StockMovement", stockMovementSchema);
mongoose.model("PurchaseOrder", purchaseOrderSchema);

module.exports = mongoose.model("Inventory", inventorySchema);
