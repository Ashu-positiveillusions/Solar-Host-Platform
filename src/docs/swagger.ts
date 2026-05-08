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
    path.join(process.cwd(), "dist/modules/**/*.routes.js")
  ]
});
