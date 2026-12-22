const express = require("express");
const mongoose = require("mongoose");
// const cors = require("cors");
const path = require("path");
require("dotenv").config();

const app = express();

// ========== CORS CONFIGURATION (MUST BE FIRST!) ==========
const cors = require("cors");

app.use(
  cors({
    // origin: ["http://localhost:3000", "http://127.0.0.1:3000"],
    origin: true,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "Accept",
      "Origin",
    ],
    exposedHeaders: ["Content-Range", "X-Content-Range"],
    preflightContinue: false,
    optionsSuccessStatus: 200,
  })
);

// Handle preflight for all routes
app.options("*", cors());

// Additional CORS headers as fallback
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, OPTIONS, PATCH"
  );
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization"
  );
  res.header("Access-Control-Allow-Credentials", "true");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

// ========== SESSION & PASSPORT (ADD AFTER CORS) ==========
const session = require("express-session");
const passport = require("./server/config/passport");

app.use(
  session({
    secret: process.env.SESSION_SECRET || "finflow_session_secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  })
);

app.use(passport.initialize());
app.use(passport.session());

// ========== BODY PARSING MIDDLEWARE ==========
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ========== STATIC FILES ==========
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ========== SWAGGER ==========
const { swaggerUi, specs } = require("./server/config/swagger");
app.use(
  "/api/docs",
  swaggerUi.serve,
  swaggerUi.setup(specs, {
    explorer: true,
    customCss: ".swagger-ui .topbar { display: none }",
  })
);

// ========== HEALTH CHECK ==========
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "FinFlow API is running",
    timestamp: new Date().toISOString(),
    cors: "enabled",
  });
});

// ========== API ROUTES ==========
app.use("/api/auth", require("./server/routes/authRoutes"));
app.use("/api/transactions", require("./server/routes/transactionRoutes"));
app.use("/api/budgets", require("./server/routes/budgetRoutes"));
app.use("/api/admin", require("./server/routes/adminRoutes"));
app.use("/api/chatbot", require("./server/routes/chatbotRoutes"));
app.use("/api/access", require("./server/routes/accessRoutes"));

// ========== 404 HANDLER ==========
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// ========== ERROR HANDLER ==========
const errorHandler = require("./server/middleware/errorHandler");
app.use(errorHandler);

// ========== MONGODB CONNECTION ==========
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/finflow";

mongoose.set("strictQuery", false);

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("✅ MongoDB Connected Successfully");
    console.log("✅ CORS enabled for ALL origins (development mode)");
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📚 Swagger Docs: http://localhost:${PORT}/api/docs`);
      console.log(`🏥 Health Check: http://localhost:${PORT}/api/health`);
    });
  })
  .catch((err) => {
    console.error("❌ MongoDB Connection Error:", err.message);
    process.exit(1);
  });

// Handle unhandled promise rejections
process.on("unhandledRejection", (err) => {
  console.error("❌ Unhandled Rejection:", err.message);
  process.exit(1);
});
