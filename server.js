import Hapi from "@hapi/hapi";
import Inert from "@hapi/inert";
import Path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

import { connectDB } from "./config/database.js";
import { defineAssociations } from "./config/associations.js";

// ... Import Routes Lainnya ...
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import headerRoutes from "./routes/headerRoutes.js";
import homeRoutes from "./routes/homeRoutes.js";
import tentangRoutes from "./routes/tentangRoutes.js";
import collectionHeaderRoutes from "./routes/collectionHeaderRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import kontakRoutes from "./routes/kontakRoutes.js";
import footerRoutes from "./routes/footerRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import productItemRoutes from "./routes/productItemRoutes.js";
import locationRoutes from "./routes/locationRoutes.js";
import { adminRoutes } from "./routes/adminRoutes.js";
import { inventoryRoutes } from "./routes/inventoryRoutes.js";
import { transactionRoutes } from "./routes/transactionRoutes.js";
import { dashboardRoutes } from "./routes/dashboardRoutes.js";
import { profileRoutes } from "./routes/profileRoutes.js";
import { auditLogRoutes } from "./routes/auditLogRoutes.js"; // <--- IMPORT BARU

const __filename = fileURLToPath(import.meta.url);
const __dirname = Path.dirname(__filename);

const init = async () => {
  const server = Hapi.server({
    port: 3000,
    host: "localhost",
    routes: {
      cors: {
        origin: ["http://localhost:5173"],
        credentials: true,
        headers: [
          "Accept",
          "Authorization",
          "Content-Type",
          "If-None-Match",
          "Accept-Language",
        ],
        additionalHeaders: [
          "X-Requested-With",
          "Access-Control-Allow-Origin",
          "Access-Control-Allow-Headers",
          "Access-Control-Allow-Methods",
        ],
        exposedHeaders: ["Content-Disposition"],
      },
      files: {
        relativeTo: Path.join(Path.resolve(), "assets"),
      },
    },
  });

  await server.register(Inert);

  await connectDB();
  defineAssociations();
  console.log("✅ Database Associations defined...");

  // ... Folder checking logic ...
  const uploadDir = Path.join(__dirname, "assets", "Product");
  const profileDir = Path.join(__dirname, "assets", "Profile");
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  if (!fs.existsSync(profileDir)) {
    fs.mkdirSync(profileDir, { recursive: true });
  }

  server.route({
    method: "GET",
    path: "/",
    handler: () => ({ message: "Server berjalan 🚀" }),
  });

  server.route({
    method: "GET",
    path: "/assets/{param*}",
    handler: {
      directory: {
        path: ".",
        listing: false,
        index: false,
      },
    },
  });

  // Register All Routes
  server.route(authRoutes);
  server.route(userRoutes);
  server.route(headerRoutes);
  server.route(homeRoutes);
  server.route(tentangRoutes);
  server.route(kontakRoutes);
  server.route(footerRoutes);
  server.route(collectionHeaderRoutes);
  server.route(productRoutes);
  server.route(categoryRoutes);
  server.route(productItemRoutes);
  server.route(locationRoutes);
  server.route(adminRoutes);
  server.route(inventoryRoutes);
  server.route(transactionRoutes);
  server.route(dashboardRoutes);
  server.route(profileRoutes);
  server.route(auditLogRoutes); // <--- REGISTER DI SINI

  await server.start();
  console.log(`✅ Server running at: ${server.info.uri}`);
};

init().catch((err) => {
  console.error("❌ Server gagal dijalankan:", err);
  process.exit(1);
});
