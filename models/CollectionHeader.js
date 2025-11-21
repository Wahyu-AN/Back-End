import { sequelize } from "../config/database.js";
import { QueryTypes } from "sequelize";

export const CollectionHeaderModel = {
  async getAll() {
    return await sequelize.query(
      "SELECT * FROM collection_headers ORDER BY id DESC",
      { type: QueryTypes.SELECT }
    );
  },

  async getActive() {
    const rows = await sequelize.query(
      "SELECT * FROM collection_headers WHERE status = 'digunakan' LIMIT 1",
      { type: QueryTypes.SELECT }
    );
    return rows[0] || null;
  },

  async getById(id) {
    const rows = await sequelize.query(
      "SELECT * FROM collection_headers WHERE id = ?",
      { replacements: [id], type: QueryTypes.SELECT }
    );
    return rows[0] || null;
  },

  async create(data) {
    const { title, subtitle, status } = data;
    await sequelize.query(
      "INSERT INTO collection_headers (title, subtitle, status) VALUES (?, ?, ?)",
      {
        replacements: [title, subtitle, status],
        type: QueryTypes.INSERT,
      }
    );
  },

  async update(id, data) {
    const { title, subtitle, status } = data;
    await sequelize.query(
      "UPDATE collection_headers SET title = ?, subtitle = ?, status = ? WHERE id = ?",
      {
        replacements: [title, subtitle, status, id],
        type: QueryTypes.UPDATE,
      }
    );
  },

  async delete(id) {
    await sequelize.query(
      "DELETE FROM collection_headers WHERE id = ? AND status = 'tidak digunakan'",
      { replacements: [id], type: QueryTypes.DELETE }
    );
  },

  async deactivateAllExcept(id = null) {
    if (id) {
      await sequelize.query(
        "UPDATE collection_headers SET status='tidak digunakan' WHERE id != ?",
        { replacements: [id], type: QueryTypes.UPDATE }
      );
    } else {
      await sequelize.query(
        "UPDATE collection_headers SET status='tidak digunakan'",
        { type: QueryTypes.UPDATE }
      );
    }
  },
};
