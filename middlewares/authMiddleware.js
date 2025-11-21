import jwt from "jsonwebtoken";
import User from "../models/user.js";
import { decrypt } from "../utils/cryptoUtils.js";

export const protectRoute = async (request, h) => {
  try {
    const authHeader = request.headers.authorization;
    if (!authHeader) {
      return h.response({ error: "Token tidak ditemukan" }).code(401);
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    request.user = decoded; // <-- simpan id, role, email & nama_user

    return h.continue;
  } catch (err) {
    return h.response({ error: "Token tidak valid" }).code(401);
  }
};

// ====== PEMBATAS HALAMAN =======
export const restrictToOwner = async (request, h) => {
  const user = request.user;

  // Super_Admin bebas akses apa saja
  if (user.role === "Super_Admin") {
    return h.continue;
  }

  // Jika bukan super admin → hanya boleh akses datanya sendiri
  const targetId = request.params.id; // contoh: /users/:id
  if (String(user.id) !== String(targetId)) {
    return h
      .response({ error: "Anda tidak memiliki akses ke data ini" })
      .code(403);
  }

  return h.continue;
};
