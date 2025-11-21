import { sequelize } from "../config/database.js";
import { QueryTypes } from "sequelize";

export const HomeModel = {
  // Ambil semua data
  async getAll() {
    return await sequelize.query(
      "SELECT * FROM home_contents ORDER BY id DESC",
      { type: QueryTypes.SELECT }
    );
  },

  // Ambil data yang aktif
  async getActive() {
    const rows = await sequelize.query(
      "SELECT * FROM home_contents WHERE is_active = 'digunakan' LIMIT 1",
      { type: QueryTypes.SELECT }
    );
    return rows[0] || null;
  },

  // Ambil berdasarkan ID
  async getById(id) {
    const rows = await sequelize.query(
      "SELECT * FROM home_contents WHERE id = ?",
      {
        replacements: [id],
        type: QueryTypes.SELECT,
      }
    );
    return rows[0] || null;
  },

  // Tambah data
  async create(data) {
    const {
      title,
      subtitle,
      description,
      button_label,
      background_path,
      is_active,
    } = data;

    const result = await sequelize.query(
      `INSERT INTO home_contents 
       (title, subtitle, description, button_label, background_path, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      {
        replacements: [
          title,
          subtitle,
          description,
          button_label,
          background_path,
          is_active,
        ],
        type: QueryTypes.INSERT,
      }
    );

    return result[0]; // insertId
  },

  // Update data
  async update(id, data) {
    const {
      title,
      subtitle,
      description,
      button_label,
      background_path,
      is_active,
    } = data;

    await sequelize.query(
      `UPDATE home_contents SET
        title = ?, 
        subtitle = ?, 
        description = ?, 
        button_label = ?, 
        background_path = ?, 
        is_active = ?
      WHERE id = ?`,
      {
        replacements: [
          title,
          subtitle,
          description,
          button_label,
          background_path,
          is_active,
          id,
        ],
        type: QueryTypes.UPDATE,
      }
    );
  },

  // Delete jika tidak digunakan
  async delete(id) {
    await sequelize.query(
      "DELETE FROM home_contents WHERE id = ? AND is_active = 'tidak_digunakan'",
      {
        replacements: [id],
        type: QueryTypes.DELETE,
      }
    );
  },

  // Nonaktifkan semua kecuali ID tertentu
  async deactivateAllExcept(id = null) {
    if (id) {
      await sequelize.query(
        "UPDATE home_contents SET is_active='tidak_digunakan' WHERE id != ?",
        { replacements: [id], type: QueryTypes.UPDATE }
      );
    } else {
      await sequelize.query(
        "UPDATE home_contents SET is_active='tidak_digunakan'",
        { type: QueryTypes.UPDATE }
      );
    }
  },
};
