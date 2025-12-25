import { ProductController } from "../controllers/ProductController.js";
import { protectRoute } from "../middlewares/authMiddleware.js";

const productRoutes = [
  // =========================================================
  // NEW: PUBLIC CATALOG ROUTE (TANPA AUTH)
  // =========================================================
  {
    method: "GET",
    path: "/api/public/products",
    options: {
      auth: false, // Penting: akses publik (frontend)
    },
    handler: ProductController.getPublicProducts,
  },

  // =========================================================
  // READ ALL (ADMIN)
  // =========================================================
  {
    method: "GET",
    path: "/api/products",
    handler: ProductController.getProducts,
  },

  // =========================================================
  // CREATE PRODUCT (ADMIN)
  // =========================================================
  {
    method: "POST",
    path: "/api/products",
    options: {
      pre: [{ method: protectRoute }],
      payload: {
        output: "stream",
        parse: true,
        allow: "multipart/form-data",
        multipart: true,
        maxBytes: 5 * 1024 * 1024,
      },
    },
    handler: ProductController.createProduct,
  },

  // =========================================================
  // UPDATE PRODUCT (ADMIN)
  // =========================================================
  {
    method: "PUT",
    path: "/api/products/{id}",
    options: {
      pre: [{ method: protectRoute }],
      payload: {
        output: "stream",
        parse: true,
        allow: "multipart/form-data",
        multipart: true,
        maxBytes: 5 * 1024 * 1024,
      },
    },
    handler: ProductController.updateProduct,
  },

  // =========================================================
  // RESTORE PRODUCT
  // =========================================================
  {
    method: "PUT",
    path: "/api/products/{id}/restore",
    options: { pre: [{ method: protectRoute }] },
    handler: ProductController.restoreProduct,
  },

  // =========================================================
  // DELETE PRODUCT
  // =========================================================
  {
    method: "DELETE",
    path: "/api/products/{id}",
    options: { pre: [{ method: protectRoute }] },
    handler: ProductController.deleteProduct,
  },
];

export default productRoutes;
