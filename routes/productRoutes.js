import { ProductController } from "../controllers/ProductController.js";
import { protectRoute } from "../middlewares/authMiddleware.js";

const productRoutes = [
  // READ ALL
  {
    method: "GET",
    path: "/api/products",
    handler: ProductController.getProducts,
  },

  // CREATE
  {
    method: "POST",
    path: "/api/products",
    options: { pre: [{ method: protectRoute }] },
    handler: ProductController.createProduct,
  },

  // UPDATE
  {
    method: "PUT",
    path: "/api/products/{id}",
    options: { pre: [{ method: protectRoute }] },
    handler: ProductController.updateProduct,
  },

  // RESTORE (PULIHKAN) - BARU
  {
    method: "PUT",
    path: "/api/products/{id}/restore",
    options: { pre: [{ method: protectRoute }] },
    handler: ProductController.restoreProduct,
  },

  // DELETE (ARCHIVE OR HARD DELETE)
  {
    method: "DELETE",
    path: "/api/products/{id}",
    options: { pre: [{ method: protectRoute }] },
    handler: ProductController.deleteProduct,
  },
];

export default productRoutes;
