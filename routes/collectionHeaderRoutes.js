import { CollectionHeaderController } from "../controllers/CollectionHeaderController.js";

const collectionHeaderRoutes = [
  {
    method: "GET",
    path: "/collection-header/active",
    handler: CollectionHeaderController.getActiveHeader,
  },
  {
    method: "GET",
    path: "/collection-headers",
    handler: CollectionHeaderController.getHeaders,
  },
  {
    method: "POST",
    path: "/collection-headers",
    handler: CollectionHeaderController.createHeader,
  },
  {
    method: "PUT",
    path: "/collection-headers/{id}",
    handler: CollectionHeaderController.updateHeader,
  },
  {
    method: "DELETE",
    path: "/collection-headers/{id}",
    handler: CollectionHeaderController.deleteHeader,
  },
];

export default collectionHeaderRoutes;
