import ProductItemStatusHistory from "../models/product_item_status_history.js";
import ProductItem from "../models/product_items.js";
import Product from "../models/products.js";
import Category from "../models/categories.js";
import Location from "../models/locations.js";
import Color from "../models/colors.js"; // Pastikan import ini ada
import { sequelize } from "../config/database.js";
import { Op } from "sequelize";
import Boom from "@hapi/boom";

export const DashboardController = {
  // ============================================================
  // GET DASHBOARD COMPLETE DATA
  // ============================================================
  async getDashboardStats(request, h) {
    try {
      const { startDate, endDate, locationId, breakdown } = request.query;
      const user = request.user; // Dari Middleware (Token)

      // ==========================================
      // 1. GLOBAL FILTER SETUP (LOCATION & DATE)
      // ==========================================

      // A. Filter Lokasi (Security Check)
      let locationFilter = {}; // Object untuk Where Clause Sequelize

      if (user.role === "Super_Admin") {
        // Super Admin: Bisa pilih 'all' atau ID tertentu
        if (locationId && locationId !== "all") {
          locationFilter.location_id = parseInt(locationId);
        }
      } else {
        // Admin / Staff: TERPAKSA hanya outlet mereka
        if (!user.outlet_id) {
          return Boom.forbidden(
            "Akun Anda tidak terhubung dengan lokasi manapun."
          );
        }
        locationFilter.location_id = user.outlet_id;
      }

      // B. Filter Tanggal
      const dateFilter = {};
      const currentYear = new Date().getFullYear();

      if (startDate && endDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        dateFilter.changed_at = { [Op.between]: [start, end] };
      } else {
        dateFilter.changed_at = {
          [Op.gte]: new Date(`${currentYear}-01-01`),
          [Op.lte]: new Date(`${currentYear}-12-31`),
        };
      }

      // C. Gabungan Filter
      const salesWhere = {
        ...dateFilter,
        ...locationFilter,
        new_status: "sold",
        is_active: "yes",
      };

      // ==========================================
      // 2. QUERY DATA
      // ==========================================

      // A. STATS CARDS (Tetap sama)
      const totalSalesRaw = await ProductItemStatusHistory.sum(
        "price_at_sale",
        { where: salesWhere }
      );
      const totalSales = totalSalesRaw || 0;

      const totalTransactions = await ProductItemStatusHistory.count({
        where: salesWhere,
        distinct: true,
        col: "transaction_ref_id",
      });

      const totalItemsSold = await ProductItemStatusHistory.count({
        where: salesWhere,
      });

      // B. SALES CHART (Tetap sama)
      const salesTrendRaw = await ProductItemStatusHistory.findAll({
        attributes: [
          [
            sequelize.fn("DATE_FORMAT", sequelize.col("changed_at"), "%Y-%m"),
            "period",
          ],
          [sequelize.fn("SUM", sequelize.col("price_at_sale")), "total"],
        ],
        where: salesWhere,
        group: ["period"],
        order: [["period", "ASC"]],
        raw: true,
      });

      const months = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "Mei",
        "Jun",
        "Jul",
        "Ags",
        "Sep",
        "Okt",
        "Nov",
        "Des",
      ];

      const salesChartData = salesTrendRaw.map((item) => {
        let name = item.period;
        if (item.period.length === 7) {
          const monthIndex = parseInt(item.period.split("-")[1]) - 1;
          name = months[monthIndex];
        }
        return {
          name: name,
          value: parseFloat(item.total), // Value Asli (untuk format IDR penuh di FE)
        };
      });

      // C. DISTRIBUTION CHART (Kategori / Produk / Varian)
      // Logic baru: Support breakdown parameter
      const distributionMap = {};

      const soldItemsDistribution = await ProductItemStatusHistory.findAll({
        where: salesWhere,
        include: [
          {
            model: ProductItem,
            attributes: ["id"],
            include: [
              {
                model: Product,
                attributes: ["id", "name"],
                include: [{ model: Category, attributes: ["name"] }],
              },
              {
                model: Color, // Tambahkan include Color
                attributes: ["name", "code"],
              },
            ],
          },
          {
            model: Location, // Tambahkan include Location untuk detail breakdown
            attributes: ["id", "name"],
          },
        ],
      });

      soldItemsDistribution.forEach((row) => {
        const product = row.ProductItem?.Product;
        const color = row.ProductItem?.Color;
        const category = product?.Category;
        const locationName = row.Location?.name || "Unknown";
        const price = parseFloat(row.price_at_sale || 0);

        let keyName = "Lainnya";

        // Tentukan Key Berdasarkan Filter Breakdown
        if (breakdown === "product") {
          keyName = product?.name || "Unknown Product";
        } else if (breakdown === "variant") {
          const pName = product?.name || "Unknown";
          const cName = color?.name || "Standard";
          keyName = `${pName} (${cName})`;
        } else {
          // Default: Category
          keyName = category?.name || "Lainnya";
        }

        // Inisialisasi Group
        if (!distributionMap[keyName]) {
          distributionMap[keyName] = {
            value: 0, // Jumlah Item
            revenue: 0, // Total Uang
            locations: {}, // Breakdown Lokasi
          };
        }

        // Akumulasi Data
        distributionMap[keyName].value++;
        distributionMap[keyName].revenue += price;

        // Breakdown Lokasi (Jika Super Admin melihat Semua Lokasi)
        if (!distributionMap[keyName].locations[locationName]) {
          distributionMap[keyName].locations[locationName] = 0;
        }
        distributionMap[keyName].locations[locationName]++;
      });

      // Format Data untuk Frontend
      const categoryChartData = Object.keys(distributionMap).map((key) => ({
        name: key,
        value: distributionMap[key].value,
        revenue: distributionMap[key].revenue,
        locationDetails: distributionMap[key].locations, // Kirim detail lokasi
      }));

      // Sort by value (terbanyak)
      categoryChartData.sort((a, b) => b.value - a.value);

      // D. PAYMENT METHOD (Tetap sama)
      const paymentStats = await ProductItemStatusHistory.findAll({
        attributes: [
          "payment_method",
          [sequelize.fn("COUNT", sequelize.col("id")), "count"],
        ],
        where: salesWhere,
        group: ["payment_method"],
        raw: true,
      });

      const paymentChartData = paymentStats.map((p) => ({
        name: p.payment_method || "N/A",
        value: parseInt(p.count),
      }));

      // E. TOP PRODUCTS (Tetap sama)
      const topProductsRaw = await ProductItemStatusHistory.findAll({
        where: salesWhere,
        include: [
          {
            model: ProductItem,
            include: [{ model: Product, attributes: ["name", "price"] }],
          },
        ],
        attributes: [
          [
            sequelize.fn("COUNT", sequelize.col("ProductItemStatusHistory.id")),
            "sold_count",
          ],
          [
            sequelize.fn("SUM", sequelize.col("price_at_sale")),
            "total_revenue",
          ],
        ],
        group: ["ProductItem.product_id"],
        order: [[sequelize.literal("sold_count"), "DESC"]],
        limit: 5,
      });

      const topProductsData = topProductsRaw.map((item, index) => ({
        id: index + 1,
        name: item.ProductItem?.Product?.name || "Unknown",
        sold: parseInt(item.getDataValue("sold_count")),
        revenue: parseFloat(item.getDataValue("total_revenue")),
      }));

      // F. OUTLET PERFORMANCE (Tetap sama)
      const locationWhere = { is_active: "yes" };
      if (locationFilter.location_id) {
        locationWhere.id = locationFilter.location_id;
      }
      const locations = await Location.findAll({ where: locationWhere });
      const outletPerformanceData = [];
      const outletRevenueRaw = await ProductItemStatusHistory.findAll({
        where: salesWhere,
        attributes: [
          "location_id",
          [sequelize.fn("SUM", sequelize.col("price_at_sale")), "revenue"],
          [
            sequelize.fn(
              "COUNT",
              sequelize.fn("DISTINCT", sequelize.col("transaction_ref_id"))
            ),
            "trx_count",
          ],
        ],
        group: ["location_id"],
        raw: true,
      });

      for (const loc of locations) {
        const revenueData = outletRevenueRaw.find(
          (r) => r.location_id === loc.id
        );
        outletPerformanceData.push({
          id: loc.id,
          name: loc.name,
          transactions: revenueData ? parseInt(revenueData.trx_count) : 0,
          revenue: revenueData ? parseFloat(revenueData.revenue) : 0,
          revenueFormatted: revenueData
            ? (parseFloat(revenueData.revenue) / 1000000).toFixed(1) + " jt"
            : "0",
        });
      }

      // G. LOW STOCK (Tetap sama)
      const allProducts = await Product.findAll({
        where: { is_active: "yes" },
        attributes: ["id", "name", "sku", "min_stock"],
      });
      const stockWhere = { status: "available", is_active: "yes" };
      if (locationFilter.location_id)
        stockWhere.current_location_id = locationFilter.location_id;
      else stockWhere.current_location_id = { [Op.not]: null };

      const stockCounts = await ProductItem.findAll({
        where: stockWhere,
        attributes: [
          "product_id",
          "current_location_id",
          [sequelize.fn("COUNT", sequelize.col("id")), "total"],
        ],
        group: ["product_id", "current_location_id"],
        raw: true,
      });
      const stockMap = {};
      stockCounts.forEach((row) => {
        const locId = row.current_location_id;
        const prodId = row.product_id;
        if (!stockMap[locId]) stockMap[locId] = {};
        stockMap[locId][prodId] = parseInt(row.total);
      });
      let lowStockList = [];
      let totalLowStockCount = 0;
      for (const loc of locations) {
        for (const prod of allProducts) {
          const minStock = prod.min_stock !== undefined ? prod.min_stock : 0;
          const currentStock = stockMap[loc.id]?.[prod.id] || 0;
          if (currentStock <= minStock) {
            totalLowStockCount++;
            let statusLabel = currentStock === 0 ? "Habis" : "Menipis";
            lowStockList.push({
              key: `${loc.id}-${prod.id}`,
              productName: prod.name,
              sku: prod.sku,
              locationName: loc.name,
              count: currentStock,
              min_stock: minStock,
              status: statusLabel,
            });
          }
        }
      }
      lowStockList.sort((a, b) => {
        if (a.status === "Habis" && b.status !== "Habis") return -1;
        if (a.status !== "Habis" && b.status === "Habis") return 1;
        return a.count - b.count;
      });

      return h
        .response({
          filterUsed: {
            startDate: startDate || `${currentYear}-01-01`,
            endDate: endDate || `${currentYear}-12-31`,
            location: locationFilter.location_id || "All Locations",
            breakdown: breakdown || "category",
          },
          stats: {
            sales: totalSales,
            transactions: totalTransactions,
            items: totalItemsSold,
            lowStock: totalLowStockCount,
          },
          charts: {
            salesTrend: salesChartData,
            categories: categoryChartData, // Data sudah diperkaya
            paymentMethods: paymentChartData,
          },
          lists: {
            topProducts: topProductsData,
            outletPerformance: outletPerformanceData,
            lowStock: lowStockList.slice(0, 20),
          },
        })
        .code(200);
    } catch (error) {
      console.error("[Dashboard Error]:", error);
      return Boom.internal(error.message);
    }
  },
};
