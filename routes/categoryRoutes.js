import {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
  restoreCategory, // <-- TAMBAHKAN INI (Sebelumnya kurang)
} from "../controllers/categoriesController.js";

import { protectRoute } from "../middlewares/authMiddleware.js";

export default [
  // CREATE (Perlu Login & Super_Admin)
  {
    method: "POST",
    path: "/api/categories",
    options: {
      pre: [{ method: protectRoute }],
    },
    handler: createCategory,
  },

  // READ ALL (Bebas Akses / Public)
  {
    method: "GET",
    path: "/api/categories",
    handler: getAllCategories,
  },

  // READ BY ID
  {
    method: "GET",
    path: "/api/categories/{id}",
    handler: getCategoryById,
  },

  // UPDATE (Perlu Login & Super_Admin)
  {
    method: "PUT",
    path: "/api/categories/{id}",
    options: {
      pre: [{ method: protectRoute }],
    },
    handler: updateCategory,
  },

  // RESTORE (Endpoint Baru)
  {
    method: "PUT",
    path: "/api/categories/{id}/restore",
    options: {
      pre: [{ method: protectRoute }],
    },
    handler: restoreCategory, // Sekarang variabel ini sudah ada isinya
  },

  // DELETE / ARSIP (Perlu Login & Super_Admin)
  {
    method: "DELETE",
    path: "/api/categories/{id}",
    options: {
      pre: [{ method: protectRoute }],
    },
    handler: deleteCategory,
  },
];
