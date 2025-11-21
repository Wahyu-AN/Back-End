// back end/routes/tentangRoutes.js
import { TentangController } from "../controllers/tentangController.js";

const tentangRoutes = [
  { method: "GET", path: "/tentang-kami", handler: TentangController.getAll },
  {
    method: "GET",
    path: "/tentang-kami/active",
    handler: TentangController.getActive,
  },
  {
    method: "GET",
    path: "/tentang-kami/{id}",
    handler: TentangController.getById,
  },

  {
    method: "POST",
    path: "/tentang-kami",
    handler: TentangController.create,
    options: {
      payload: {
        parse: true,
        output: "data",
        multipart: true,
        maxBytes: 10 * 1024 * 1024,
      },
    },
  },

  {
    method: "PUT",
    path: "/tentang-kami/{id}",
    handler: TentangController.update,
    options: {
      payload: {
        parse: true,
        output: "data",
        multipart: true,
        maxBytes: 10 * 1024 * 1024,
      },
    },
  },

  {
    method: "DELETE",
    path: "/tentang-kami/{id}",
    handler: TentangController.remove,
  },

  // Upload image
  {
    method: "POST",
    path: "/tentang-kami/upload-image",
    handler: TentangController.uploadImage,
    options: {
      payload: {
        parse: true,
        output: "stream",
        multipart: true,
        maxBytes: 10 * 1024 * 1024,
      },
    },
  },
];

export default tentangRoutes;
