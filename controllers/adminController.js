import User from "../models/user.js";
import AdminStatus from "../models/admin_status.js";
import UserLocation from "../models/user_location.js";
import Location from "../models/locations.js";
import { encrypt, decrypt } from "../utils/cryptoUtils.js";
import { sequelize } from "../config/database.js";
import { Op } from "sequelize";
import { logActivity } from "../utils/activityLogger.js"; // IMPORT LOGGER

// =======================
// GET ALL ADMINS
// =======================
export const getAllAdmins = async (request, h) => {
  try {
    const admins = await User.findAll({
      where: { role: ["Super_Admin", "Admin"] },
      include: [
        { model: AdminStatus, attributes: ["is_active"] },
        {
          model: UserLocation,
          include: [{ model: Location, attributes: ["id", "name"] }],
        },
      ],
      order: [["created_at", "DESC"]],
    });

    const formattedAdmins = admins.map((user) => {
      let status = "Aktif";
      // Cek tabel status, default ke 'Aktif' jika tidak ada record/null
      if (user.role === "Admin") {
        const isActive = user.AdminStatus?.is_active;
        status = isActive === "no" ? "Nonaktif" : "Aktif";
      } else if (user.role === "Super_Admin") {
        // Super Admin selalu Aktif
        status = "Aktif";
      }

      return {
        id: user.id,
        name: decrypt(user.nama_user),
        email: decrypt(user.email),
        phone: decrypt(user.nohp),
        role: user.role === "Super_Admin" ? "Super Admin" : "Admin Lokasi",
        // Super Admin sekarang menampilkan lokasi sesuai DB
        outlet: user.UserLocation?.Location?.name || "Belum Ditentukan",
        outlet_id: user.UserLocation?.Location?.id || null,
        status: status,
        joinedDate: user.created_at,
      };
    });

    return h.response(formattedAdmins).code(200);
  } catch (error) {
    return h.response({ error: error.message }).code(500);
  }
};

// =======================
// CREATE ADMIN
// =======================
export const createAdmin = async (request, h) => {
  const t = await sequelize.transaction();
  try {
    const { name, email, phone, outlet_id, password } = request.payload;

    // 1. Cek Email Duplicate
    const existingUsers = await User.findAll({ attributes: ["email"] });
    for (const u of existingUsers) {
      if (decrypt(u.email) === email) {
        await t.rollback();
        await logActivity(
          request,
          "Admin",
          "Create",
          `Gagal: Email duplikat (${email})`,
          "Failed"
        );
        return h.response({ error: "Email sudah digunakan" }).code(400);
      }
    }

    // 2. Cek Lokasi sudah digunakan (Jika ada outlet_id)
    if (outlet_id) {
      const locationTaken = await UserLocation.findOne({
        where: { location_id: outlet_id },
      });
      if (locationTaken) {
        await t.rollback();
        await logActivity(
          request,
          "Admin",
          "Create",
          `Gagal: Lokasi ID ${outlet_id} sudah dipakai`,
          "Failed"
        );
        return h
          .response({ error: "Lokasi ini sudah digunakan oleh admin lain" })
          .code(400);
      }
    }

    // 3. Create User
    const newUser = await User.create(
      {
        nama_user: encrypt(name),
        email: encrypt(email),
        nohp: encrypt(phone),
        password: encrypt(password || "123456"),
        kelamin: "Laki-laki",
        role: "Admin",
      },
      { transaction: t }
    );

    await AdminStatus.create(
      { user_id: newUser.id, is_active: "yes" },
      { transaction: t }
    );

    if (outlet_id) {
      await UserLocation.create(
        { user_id: newUser.id, location_id: outlet_id },
        { transaction: t }
      );
    }

    await t.commit();

    // LOG SUCCESS
    await logActivity(
      request,
      "Admin",
      "Create",
      `Membuat Admin baru: ${name} (${email})`,
      "Success"
    );

    return h.response({ message: "Admin berhasil dibuat" }).code(201);
  } catch (error) {
    await t.rollback();
    await logActivity(
      request,
      "Admin",
      "Create",
      `Error: ${error.message}`,
      "Failed"
    );
    return h.response({ error: error.message }).code(500);
  }
};

// =======================
// UPDATE ADMIN
// =======================
export const updateAdmin = async (request, h) => {
  const t = await sequelize.transaction();
  try {
    const { id } = request.params;
    const { name, email, outlet_id } = request.payload;

    const user = await User.findByPk(id);
    if (!user) {
      await t.rollback();
      return h.response({ error: "User tidak ditemukan" }).code(404);
    }

    // Update Info Dasar
    await user.update(
      {
        nama_user: encrypt(name),
        email: encrypt(email),
      },
      { transaction: t }
    );

    // Update Lokasi
    if (outlet_id) {
      // Cek apakah lokasi sudah dipakai ORANG LAIN (exclude diri sendiri)
      const locationTaken = await UserLocation.findOne({
        where: {
          location_id: outlet_id,
          user_id: { [Op.ne]: id }, // Op.ne = Not Equal
        },
      });

      if (locationTaken) {
        await t.rollback();
        await logActivity(
          request,
          "Admin",
          "Update",
          `Gagal Update ID ${id}: Lokasi bentrok`,
          "Failed"
        );
        return h
          .response({ error: "Lokasi ini sudah digunakan oleh admin lain" })
          .code(400);
      }
    }

    // Hapus lokasi lama lalu insert baru (jika ada perubahan)
    await UserLocation.destroy({ where: { user_id: id }, transaction: t });

    if (outlet_id) {
      await UserLocation.create(
        { user_id: id, location_id: outlet_id },
        { transaction: t }
      );
    }

    await t.commit();

    // LOG SUCCESS
    await logActivity(
      request,
      "Admin",
      "Update",
      `Update data Admin ID: ${id}`,
      "Success"
    );

    return h.response({ message: "Data admin berhasil diperbarui" }).code(200);
  } catch (error) {
    await t.rollback();
    return h.response({ error: error.message }).code(500);
  }
};

// =======================
// SOFT DELETE
// =======================
export const softDeleteAdmin = async (request, h) => {
  try {
    const { id } = request.params;
    const user = await User.findByPk(id);

    if (!user || user.role === "Super_Admin") {
      return h
        .response({ error: "Super Admin tidak dapat dinonaktifkan" })
        .code(403);
    }

    const status = await AdminStatus.findOne({ where: { user_id: id } });
    if (status) await status.update({ is_active: "no" });
    else await AdminStatus.create({ user_id: id, is_active: "no" });

    // LOG SUCCESS
    await logActivity(
      request,
      "Admin",
      "Deactivate",
      `Nonaktifkan Admin ID: ${id}`,
      "Success"
    );

    return h.response({ message: "Admin dinonaktifkan" }).code(200);
  } catch (error) {
    return h.response({ error: error.message }).code(500);
  }
};

// =======================
// RESTORE ADMIN
// =======================
export const restoreAdmin = async (request, h) => {
  try {
    const { id } = request.params;
    const user = await User.findByPk(id);

    if (!user || user.role === "Super_Admin") {
      return h
        .response({ error: "Aksi tidak valid untuk Super Admin" })
        .code(403);
    }

    const status = await AdminStatus.findOne({ where: { user_id: id } });
    if (status) await status.update({ is_active: "yes" });
    else await AdminStatus.create({ user_id: id, is_active: "yes" });

    // LOG SUCCESS
    await logActivity(
      request,
      "Admin",
      "Restore",
      `Mengaktifkan kembali Admin ID: ${id}`,
      "Success"
    );

    return h.response({ message: "Admin berhasil dipulihkan" }).code(200);
  } catch (error) {
    return h.response({ error: error.message }).code(500);
  }
};

// =======================
// HARD DELETE
// =======================
export const hardDeleteAdmin = async (request, h) => {
  try {
    const { id } = request.params;
    const user = await User.findByPk(id);

    if (!user || user.role === "Super_Admin") {
      return h
        .response({ error: "Tidak bisa menghapus Super Admin" })
        .code(403);
    }

    await user.destroy();

    // LOG SUCCESS
    await logActivity(
      request,
      "Admin",
      "Delete",
      `Hapus permanen Admin ID: ${id}`,
      "Success"
    );

    return h.response({ message: "Admin dihapus permanen" }).code(200);
  } catch (error) {
    return h.response({ error: error.message }).code(500);
  }
};

// =======================
// GET LOCATIONS
// =======================
export const getAvailableLocations = async (request, h) => {
  try {
    const locations = await Location.findAll({
      where: { is_active: "yes" },
      attributes: ["id", "name"],
    });
    return h.response(locations).code(200);
  } catch (error) {
    return h.response({ error: error.message }).code(500);
  }
};
