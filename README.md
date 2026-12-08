# SPORTS EQUIPMENT — Philippine Sports Ordering & Management System

Full-stack **SPORTS EQUIPMENT** web application built with **React + Vite + Tailwind CSS + Recharts** and **Node.js Serverless API** on **Vercel**, supporting both **TiDB Cloud (MySQL)** and **Neon / Supabase (PostgreSQL)**.

## Features
- **50+ Sports Equipment Products** across 5 categories (including **Pickleball**, Basketball, Volleyball, Badminton, Tennis, Soccer, Baseball, Golf, Arnis, Sepak Takraw, Boxing, and Gym Fitness gear).
- **3 Separated Portals:**
  - **Customer Portal:** Catalog browsing, search/filters, Product Details, Cart, Checkout (GCash, Maya, COD, Store Pickup), Order Tracking, and Profile.
  - **Staff & Manager Panel:** Unified dashboard, Order processing, Inventory Stock In/Out, Suppliers, Customers, Sales Transactions, and Reports.
  - **Admin Panel:** Full control including Staff/User Management, Activity Logs, Analytics, and System Settings.
- **Smart Sports Assistant:** Live database-backed assistant for product recommendations and low-stock/sales insights.

## Database Setup (TiDB Cloud MySQL or Postgres)
1. **TiDB Cloud Serverless (Free MySQL):**
   - Create a Serverless cluster at [tidbcloud.com](https://tidbcloud.com).
   - Run `database/cloud_import.sql` in the SQL Editor.
   - Set `DB_HOST`, `DB_PORT` (`4000`), `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`, and `JWT_SECRET` in Vercel Environment Variables.
2. **Neon / Supabase (PostgreSQL):**
   - Run `database/schema_pg.sql` and `database/seed_pg.mjs` (with `DATABASE_URL`).
