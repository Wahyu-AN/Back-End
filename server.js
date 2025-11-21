import Hapi from "@hapi/hapi";
import Inert from "@hapi/inert";
import Path from "path";
import { fileURLToPath } from "url"; // Tambahan untuk path handling
import fs from "fs"; // <<< TAMBAHAN

import { connectDB } from "./config/database.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import headerRoutes from "./routes/headerRoutes.js";
import homeRoutes from "./routes/homeRoutes.js";
import tentangRoutes from "./routes/tentangRoutes.js";

// Import Routes Baru
import collectionHeaderRoutes from "./routes/collectionHeaderRoutes.js"; // <<< TAMBAHAN
import productRoutes from "./routes/productRoutes.js"; // <<< TAMBAHAN

const __filename = fileURLToPath(import.meta.url);
const __dirname = Path.dirname(__filename);

const init = async () => {
  const server = Hapi.server({
    port: 3000,
    host: "localhost",
    routes: {
      cors: {
        origin: ["http://localhost:5173"], // React frontend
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

  // Register plugin inert untuk static files
  await server.register(Inert);

  // Koneksi ke database
  await connectDB();

  // Pastikan folder upload Product ada  <<<=== TAMBAHAN
  const uploadDir = Path.join(__dirname, "assets", "Product");
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  // Route dasar
  server.route({
    method: "GET",
    path: "/",
    handler: () => ({ message: "Server berjalan 🚀" }),
  });

  // Preflight OPTIONS
  server.route({
    method: "OPTIONS",
    path: "/{any*}",
    handler: (request, h) =>
      h
        .response()
        .header("Access-Control-Allow-Origin", "http://localhost:5173")
        .header(
          "Access-Control-Allow-Headers",
          "Accept, Authorization, Content-Type, If-None-Match, Accept-Language"
        )
        .header(
          "Access-Control-Allow-Methods",
          "GET, POST, PUT, DELETE, OPTIONS"
        )
        .header("Access-Control-Allow-Credentials", "true")
        .code(200),
  });

  // ==========================
  // STATIC FOLDER: /assets/*
  // ==========================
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

  // Routes Lama
  server.route(authRoutes);
  server.route(userRoutes);
  server.route(headerRoutes);
  server.route(homeRoutes);
  server.route(tentangRoutes);

  // ==========================
  // ROUTES BARU DITAMBAHKAN
  // ==========================
  server.route(collectionHeaderRoutes); // <<< TAMBAHAN
  server.route(productRoutes); // <<< TAMBAHAN

  console.log("📍 Routes yang terdaftar:");
  server
    .table()
    .forEach((r) => console.log(`- ${r.method.toUpperCase()} ${r.path}`));

  await server.start();
  console.log(`✅ Server running at: ${server.info.uri}`);
};

// Error global
init().catch((err) => {
  console.error("❌ Server gagal dijalankan:", err);
  process.exit(1);
});
