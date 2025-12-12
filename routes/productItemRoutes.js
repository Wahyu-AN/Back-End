import { ProductItemController } from "../controllers/ProductItemController.js";
import { protectRoute } from "../middlewares/authMiddleware.js";

const productItemRoutes = [
  // GET Items by Product
  {
    method: "GET",
    path: "/api/products/{productId}/items",
    handler: ProductItemController.getItemsByProduct,
  },

  // CREATE BATCH ITEMS (Pusat Logika)
  {
    method: "POST",
    path: "/api/products/{productId}/items/batch",
    options: { pre: [{ method: protectRoute }] },
    handler: ProductItemController.createBatchItems,
  },

  // DELETE ITEM
  {
    method: "DELETE",
    path: "/api/product-items/{id}",
    options: { pre: [{ method: protectRoute }] },
    handler: ProductItemController.deleteItem,
  },
];

export default productItemRoutes;
