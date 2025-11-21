import { sequelize } from "../config/database.js";
import { QueryTypes } from "sequelize";

export const ProductModel = {
  async getAll() {
    return await sequelize.query("SELECT * FROM products ORDER BY id DESC", {
      type: QueryTypes.SELECT,
    });
  },

  async getById(id) {
    const rows = await sequelize.query("SELECT * FROM products WHERE id = ?", {
      replacements: [id],
      type: QueryTypes.SELECT,
    });
    return rows[0] || null;
  },

  async create(data) {
    const { tag, tag_color, title, price, image_url, external_link } = data;
    await sequelize.query(
      `INSERT INTO products (tag, tag_color, title, price, image_url, external_link) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      {
        replacements: [tag, tag_color, title, price, image_url, external_link],
        type: QueryTypes.INSERT,
      }
    );
  },

  async delete(id) {
    await sequelize.query("DELETE FROM products WHERE id = ?", {
      replacements: [id],
      type: QueryTypes.DELETE,
    });
  },
};
