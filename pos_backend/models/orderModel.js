const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    customerDetails: {
      name: { type: String },
      phone: { type: String },
      guests: { type: Number },
    },
    orderId: {
      type: String,
      required: true,
    },
    orderStatus: {
      type: Number,
      required: true,
    },
    orderDate: {
      type: Date,
      default: Date.now,
    },
    mealSession: {
      type: Number,
      enum: [1, 2, 3], // 1: Breakfast, 2: Lunch, 3: Dinner
    },
    bills: {
      total: { type: Number, required: true },
      tax: { type: Number, required: true },
      discount: { type: Number },
      totalPayable: { type: Number, required: true },
    },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        name: { type: String, required: true },
        pricePerQuantity: { type: Number, required: true },
        quantity: { type: Number, required: true },
        price: { type: Number, required: true },
      },
    ],
    table: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Table",
    },
    paymentMethod: { type: String, default: "Cash" },
    // Sent by the till for each cart. A repeat with the same id (double tap,
    // retry after a network error) returns this order instead of a duplicate.
    clientRequestId: { type: String },
  },
  { timestamps: true }
);

// Add index on orderDate for better query performance
orderSchema.index({ orderDate: 1 });

// Unique only where set, so orders created before this field existed are unaffected
orderSchema.index(
  { clientRequestId: 1 },
  { unique: true, partialFilterExpression: { clientRequestId: { $type: "string" } } }
);

module.exports = mongoose.model("Order", orderSchema);
