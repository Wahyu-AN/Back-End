import {
  getMyProfile,
  updateProfileInfo,
  uploadProfilePhoto,
  deleteProfilePhoto,
  requestChangePasswordCode,
  verifyChangePasswordCode,
  saveNewPassword,
} from "../controllers/profileController.js";
import { protectRoute } from "../middlewares/authMiddleware.js";

export const profileRoutes = [
  {
    method: "GET",
    path: "/api/my-profile",
    handler: getMyProfile,
    options: { pre: [{ method: protectRoute }] },
  },
  {
    method: "PUT",
    path: "/api/my-profile/info",
    handler: updateProfileInfo,
    options: { pre: [{ method: protectRoute }] },
  },
  {
    method: "POST",
    path: "/api/my-profile/photo",
    handler: uploadProfilePhoto,
    options: {
      pre: [{ method: protectRoute }],
      payload: {
        output: "stream",
        parse: true,
        // FIX: multipart: true SANGAT PENTING agar Hapi mengenali boundary form-data
        multipart: true,
        allow: "multipart/form-data",
        maxBytes: 5 * 1024 * 1024, // Max 5MB
      },
    },
  },
  {
    method: "DELETE",
    path: "/api/my-profile/photo",
    handler: deleteProfilePhoto,
    options: { pre: [{ method: protectRoute }] },
  },
  // Routes Password
  {
    method: "POST",
    path: "/api/my-profile/password/request-code",
    handler: requestChangePasswordCode,
    options: { pre: [{ method: protectRoute }] },
  },
  {
    method: "POST",
    path: "/api/my-profile/password/verify-code",
    handler: verifyChangePasswordCode,
    options: { pre: [{ method: protectRoute }] },
  },
  {
    method: "POST",
    path: "/api/my-profile/password/save",
    handler: saveNewPassword,
    options: { pre: [{ method: protectRoute }] },
  },
];
