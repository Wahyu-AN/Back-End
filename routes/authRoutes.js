import {
  register,
  login,
  profile,
  forgotPassword,
  resetPassword,
  verifyResetToken,
  googleLogin, // ⬅️ Tambahkan ini
  registerWithGoogle,
} from "../controllers/authController.js";

export default [
  {
    method: "POST",
    path: "/api/register",
    handler: register,
  },
  {
    method: "POST",
    path: "/api/register-with-google",
    handler: registerWithGoogle,
  },
  {
    method: "POST",
    path: "/api/login",
    handler: login,
  },
  {
    method: "POST",
    path: "/api/google-login",
    handler: googleLogin, // ⬅️ handler baru
  },
  {
    method: "GET",
    path: "/api/profile",
    handler: profile,
  },
  {
    method: "POST",
    path: "/api/forgot-password",
    handler: forgotPassword,
  }, // ✅ Reset password route (Menggantikan handler simulasi)

  {
    method: "POST",
    path: "/api/reset-password",
    options: {
      payload: {
        parse: true,
        allow: ["application/json"],
        output: "data",
        maxBytes: 1048576,
      }, // 👇 PERBAIKAN: Memanggil fungsi resetPassword dari controller
      handler: resetPassword,
    },
  },

  {
    method: "POST",
    path: "/api/verify-reset-token",
    handler: verifyResetToken,
  },
];
