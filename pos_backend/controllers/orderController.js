const Order = require("../models/orderModel");
const OrderCounter = require("../models/orderCounterModel");
const createHttpError = require("http-errors");
const mongoose = require("mongoose");
const OrderTypes = require("../enum/orderTypes");
const connectDB = require("../config/database");

// The till's per-cart id: accept only a short opaque token
const readClientRequestId = (value) =>
  typeof value === "string" && /^[\w-]{8,100}$/.test(value) ? value : null;

const sendExistingOrder = (res, order) =>
  res.status(200).json({
    success: true,
    message: "Order already placed",
    data: order,
    duplicate: true,
  });

const addOrder = async (req, res, next) => {
  try {
    await connectDB();
    const body = { ...req.body };

    // A repeat of a request we've already handled returns that order —
    // a double tap or a retry must never create a second order
    const clientRequestId = readClientRequestId(body.clientRequestId);
    delete body.clientRequestId;
    if (clientRequestId) {
      const existing = await Order.findOne({ clientRequestId });
      if (existing) return sendExistingOrder(res, existing);
      body.clientRequestId = clientRequestId;
    }

    // Validate table only if provided
    if (body.table !== undefined && body.table !== null && body.table !== "") {
      if (!mongoose.Types.ObjectId.isValid(body.table)) {
        return next(createHttpError(400, "Invalid table ID"));
      }
    } else {
      delete body.table;
    }

    // Sanitize mealSession (1: Breakfast, 2: Lunch, 3: Dinner)
    if ([1, 2, 3].includes(Number(body.mealSession))) {
      body.mealSession = Number(body.mealSession);
    } else {
      delete body.mealSession;
    }

    if (!body.orderDate) {
      body.orderDate = new Date();
    }

    // Safely normalize item.product references (handles populated draft objects cleanly)
    if (Array.isArray(body.items)) {
      body.items = body.items.map((item) => {
        const cleanItem = { ...item };
        const rawProd = cleanItem.product?._id || cleanItem.product;
        if (rawProd && mongoose.Types.ObjectId.isValid(rawProd)) {
          cleanItem.product = rawProd;
        } else {
          delete cleanItem.product;
        }
        return cleanItem;
      });
    }

    const order = new Order(body);

    const today = new Date();
    const yy = today.getFullYear().toString().slice(-2);
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    const datePrefix = `${yy}${mm}${dd}`;

    // Use atomic counter increment instead of counting documents
    // This is much faster, especially on Vercel serverless functions
    const counter = await OrderCounter.findOneAndUpdate(
      { date: datePrefix },
      { $inc: { count: 1 } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    order.orderId = `${datePrefix} - ${counter.count}`;
    order.orderStatus = body.orderStatus || OrderTypes.INPROGRESS;

    try {
      await order.save();
    } catch (error) {
      // Two identical requests raced past the check above; the unique index
      // stopped the second one, so answer with the order the first created
      if (clientRequestId && error?.code === 11000) {
        const existing = await Order.findOne({ clientRequestId });
        if (existing) return sendExistingOrder(res, existing);
      }
      throw error;
    }

    return res.status(201).json({
      success: true,
      message: "Order created successfully",
      data: order,
    });
  } catch (error) {
    return next(error);
  }
};

const findOrders = async (req, res, next) => {
  try {
    const { id, status, page = 1, limit = 10, date } = req.body;

    // Build the query object
    const query = {};

    // 1. Filter by ID (if provided)
    if (id) {
      query.orderId = id;
    }

    // 2. Filter by Status (if provided)
    if (status !== undefined) {
      if (status === 3) {
        query.orderStatus = { $in: [OrderTypes.INPROGRESS, OrderTypes.COMPLETE] };
      } else {
        query.orderStatus = status;
      }
    }

    // 3. Filter by Date (e.g., 'today')
    if (date === 'today') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);

      query.createdAt = { $gte: today, $lt: tomorrow };
    }

    // Calculate pagination values
    const pageNumber = parseInt(page);
    const limitNumber = parseInt(limit);
    const skip = (pageNumber - 1) * limitNumber;

    // Execute query with pagination
    const totalOrders = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNumber);

    return res.status(200).json({
      success: true,
      message: "Orders retrieved successfully",
      data: orders,
      pagination: {
        totalOrders,
        currentPage: pageNumber,
        totalPages: Math.ceil(totalOrders / limitNumber),
        limit: limitNumber,
      },
    });

  } catch (error) {
    next(error);
  }
};

const getOrders = async (req, res, next) => {
  try {
    const orders = await Order.find()
      .populate("table")
      .sort({ createdAt: -1 }) // Sort by newest first
      .limit(9); // Limit to last 10 entries

    res.status(200).json({
      success: true,
      message: "Orders retrieved successfully",
      data: orders,
      type: "orders",
    });
  } catch (error) {
    next(error);
  }
};

const updateOrder = async (req, res, next) => {
  try {
    const orderId = req.params.id;
    const { orderStatus } = req.body;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      const error = createHttpError(400, "Invalid Order ID!");
      return next(error);
    }

    const orderUpdate = await Order.findByIdAndUpdate(
      orderId,
      { orderStatus },
      { new: true }
    );

    if (!orderUpdate) {
      const error = createHttpError(404, "Order not found!");
      return next(error);
    }

    res.status(200).json({
      success: true,
      message: "Order updated successfully",
      data: orderUpdate,
    });
  } catch (error) {
    next(error);
  }
};

const getOrdersCount = async (req, res, next) => {
  try {
    const { period } = req.body;
    const match = {};

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (period === "today") {
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);
      match.createdAt = { $gte: today, $lt: tomorrow };
    } else if (period === "yesterday") {
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      match.createdAt = { $gte: yesterday, $lt: today };
    } else if (period === "week") {
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - today.getDay()); // Sunday
      match.createdAt = {
        $gte: startOfWeek,
        $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
      };
    } else if (period === "month") {
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      match.createdAt = {
        $gte: startOfMonth,
        $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
      };
    }

    const ordersCount = await Order.find(match).populate("table");
    res.status(200).json({
      success: true,
      message: "Orders count retrieved successfully",
      data: ordersCount.length,
    });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

const getRecentOrders = async (req, res, next) => {
  try {
    const recentOrders = await Order.find()
      .populate("table") // populate table info if available
      .sort({ createdAt: -1 }) // newest orders first
      .limit(3);

    res.status(200).json({
      success: true,
      message: "Recent Orders retrieved successfully",
      data: recentOrders,
      type: "orders",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  addOrder,
  findOrders,
  getOrders,
  updateOrder,
  getOrdersCount,
  getRecentOrders,
};
