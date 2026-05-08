import swaggerJSDoc from "swagger-jsdoc";
import path from "path";
import { config } from "../config/env";

export const swaggerSpec = swaggerJSDoc({
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Solar Host Platform API",
      version: "1.0.0"
    },
    servers: [{ url: `http://localhost:${config.port}` }],
    components: {
      schemas: {
        ErrorResponse: {
          type: "object",
          properties: {
            message: { type: "string", example: "Invalid request body" },
            requestId: { type: "string", example: "1c8ef2f8-d6f9-4e2f-9d8d-9c3a3b6a1f21" },
            details: { type: "array", items: { type: "object" } }
          }
        },
        UnauthorizedResponse: {
          type: "object",
          properties: {
            message: { type: "string", example: "Invalid token" },
            requestId: { type: "string" }
          }
        },
        TooManyRequestsResponse: {
          type: "object",
          properties: {
            message: { type: "string", example: "Too many requests, please try again later." }
          }
        }
      },
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT"
        }
      }
    }
  },
  apis: [
    path.join(process.cwd(), "src/modules/**/*.routes.ts"),
    path.join(process.cwd(), "src/routes/**/*.ts"),
    path.join(process.cwd(), "dist/modules/**/*.routes.js"),
    path.join(process.cwd(), "dist/routes/**/*.js")
  ]
});
