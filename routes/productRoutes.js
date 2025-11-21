import { ProductController } from "../controllers/ProductController.js";

const productRoutes = [
  {
    method: "GET",
    path: "/products",
    handler: ProductController.getProducts,
  },
  {
    method: "POST",
    path: "/products",
    handler: ProductController.createProduct,
    options: {
      payload: {
        output: "stream",
        parse: true,
        allow: "multipart/form-data",
        maxBytes: 5 * 1024 * 1024, // 5MB
        multipart: true,
      },
    },
  },
  {
    method: "DELETE",
    path: "/products/{id}",
    handler: ProductController.deleteProduct,
  },
];

export default productRoutes;
