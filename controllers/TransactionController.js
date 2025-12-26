import ProductItem from "../models/product_items.js";
import ProductItemStatusHistory from "../models/product_item_status_history.js";
import Product from "../models/products.js";
import Color from "../models/colors.js";
import Location from "../models/locations.js";
import { sequelize } from "../config/database.js";
import Boom from "@hapi/boom";
import { logActivity } from "../utils/activityLogger.js"; // IMPORT LOGGER

export const TransactionController = {
  // 1. CREATE TRANSACTION (PENJUALAN)
  async createTransaction(request, h) {
    const t = await sequelize.transaction();
    try {
      const {
        transactionId,
        date,
        time,
        paymentMethod,
        items,
        locationId, // INI WAJIB ADA
      } = request.payload;

      if (!locationId)
        throw new Error(
          "Lokasi transaksi (Outlet) wajib diisi. Silakan relogin."
        );

      // Validasi ID Lokasi untuk memastikan itu integer
      const parsedLocationId = parseInt(locationId);
      if (isNaN(parsedLocationId)) throw new Error("ID Lokasi tidak valid.");

      const trxRef = transactionId || `TX-${Date.now()}`;
      const fullDate = new Date(`${date} ${time}`);

      // Loop Item
      for (const reqItem of items) {
        const whereClause = {
          product_id: reqItem.productId,
          current_location_id: parsedLocationId,
          status: "available",
          is_active: "yes",
        };

        if (reqItem.colorId) {
          whereClause.color_id = reqItem.colorId;
        }

        const dbItems = await ProductItem.findAll({
          where: whereClause,
          limit: reqItem.qty,
          include: [{ model: Product, attributes: ["price", "name"] }],
          transaction: t,
        });

        if (dbItems.length < reqItem.qty) {
          throw new Error(
            `Stok tidak cukup untuk produk ID ${reqItem.productId}. Tersedia: ${dbItems.length}, Diminta: ${reqItem.qty}`
          );
        }

        for (const item of dbItems) {
          await ProductItemStatusHistory.create(
            {
              item_id: item.id,
              transaction_ref_id: trxRef,
              location_id: parsedLocationId, // Simpan ID Lokasi di History
              old_status: "available",
              new_status: "sold",
              price_at_sale: item.Product.price,
              payment_method: paymentMethod,
              changed_at: fullDate,
              is_active: "yes",
            },
            { transaction: t }
          );

          await item.update({ status: "sold" }, { transaction: t });
        }
      }

      await t.commit();

      // LOG SUCCESS
      await logActivity(
        request,
        "Transaction",
        "Create",
        `Transaksi Berhasil: ${trxRef}`,
        "Success"
      );

      return h
        .response({
          message: "Transaksi berhasil disimpan",
          transactionId: trxRef,
        })
        .code(201);
    } catch (error) {
      await t.rollback();
      console.error("Create Transaction Error:", error);
      await logActivity(
        request,
        "Transaction",
        "Create",
        `Transaksi Gagal: ${error.message}`,
        "Failed"
      );
      return Boom.badRequest(error.message);
    }
  },

  // 2. GET TRANSACTION LIST
  async getTransactions(request, h) {
    try {
      const rawHistory = await ProductItemStatusHistory.findAll({
        where: {
          new_status: "sold",
          is_active: "yes",
        },
        include: [
          {
            model: ProductItem,
            include: [
              { model: Product, attributes: ["id", "name"] },
              { model: Color, attributes: ["id", "name"] },
            ],
          },
          {
            model: Location,
            attributes: ["id", "name"],
            required: false,
          },
        ],
        order: [["changed_at", "DESC"]],
      });

      const grouped = {};

      rawHistory.forEach((row) => {
        const trxId = row.transaction_ref_id;

        if (!grouped[trxId]) {
          grouped[trxId] = {
            id: trxId,
            date: row.changed_at,
            outlet: row.Location?.name || "Unknown Location",
            locationId: row.Location?.id || null,
            paymentMethod: row.payment_method,
            status: "Selesai",
            items: 0,
            total: 0,
            products: [],
            is_active: row.is_active,
          };
        }

        grouped[trxId].items += 1;
        grouped[trxId].total += parseFloat(row.price_at_sale);

        const pId = row.ProductItem?.Product?.id;
        const cId = row.ProductItem?.Color?.id;
        const pName = row.ProductItem?.Product?.name;
        const cName = row.ProductItem?.Color?.name;
        const fullName = cName ? `${pName} (${cName})` : pName;

        const existingProd = grouped[trxId].products.find(
          (p) => p.productId === pId && p.colorId === cId
        );

        if (existingProd) {
          existingProd.qty += 1;
        } else {
          grouped[trxId].products.push({
            productId: pId,
            colorId: cId,
            name: fullName,
            qty: 1,
            price: parseFloat(row.price_at_sale),
          });
        }
      });

      return h.response(Object.values(grouped)).code(200);
    } catch (error) {
      console.error(error);
      return Boom.internal(error.message);
    }
  },
};
