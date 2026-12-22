const swaggerJsdoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "FinFlow API Documentation",
      version: "2.0.0",
      description:
        "Student Finance Management System API - Complete documentation for all endpoints",
      contact: {
        name: "FinFlow Team",
        email: "team@finflow.com",
      },
      license: {
        name: "MIT",
        url: "https://opensource.org/licenses/MIT",
      },
    },
    servers: [
      {
        // ✅ CHANGED: Use environment variable with correct default port
        url: process.env.BACKEND_URL || "http://localhost:8000",
        description: "Development server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter JWT token obtained from login/register",
        },
      },
      schemas: {
        User: {
          type: "object",
          properties: {
            _id: { type: "string" },
            name: { type: "string" },
            email: { type: "string" },
            role: { type: "string", enum: ["user", "admin"] },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Transaction: {
          type: "object",
          properties: {
            _id: { type: "string" },
            user: { type: "string" },
            type: { type: "string", enum: ["income", "expense"] },
            category: { type: "string" },
            amount: { type: "number" },
            description: { type: "string" },
            date: { type: "string", format: "date-time" },
            receipt: { type: "string" },
          },
        },
        Budget: {
          type: "object",
          properties: {
            _id: { type: "string" },
            user: { type: "string" },
            category: { type: "string" },
            amount: { type: "number" },
            period: { type: "string", enum: ["weekly", "monthly", "yearly"] },
            startDate: { type: "string", format: "date" },
            endDate: { type: "string", format: "date" },
          },
        },
        Error: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string" },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ["./server/routes/*.js", "./server/controllers/*.js"],
};

const specs = swaggerJsdoc(options);

module.exports = { swaggerUi, specs };
