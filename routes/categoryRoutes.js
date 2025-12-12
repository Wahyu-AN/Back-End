import {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} from "../controllers/categoriesController.js";

import { protectRoute } from "../middlewares/authMiddleware.js";

export default [
  // CREATE (Perlu Login & Super_Admin)
  {
    method: "POST",
    path: "/api/categories",
    options: {
      pre: [{ method: protectRoute }], // Middleware Auth dipanggil di sini
    },
    handler: createCategory,
  },

  // READ ALL (Bebas Akses / Public)
  // Tidak pakai protectRoute agar tidak crash reading 'role' of undefined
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
