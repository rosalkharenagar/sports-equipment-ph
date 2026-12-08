# How to Host SPORTS EQUIPMENT on Vercel (Step-by-Step)

## What Was Built for Vercel
Your original XAMPP version (`C:\xampp\htdocs\sports-equipment`) uses PHP and local MySQL (`127.0.0.1`), which cannot run directly on Vercel.  
This Vercel-ready project (`sports-equipment-vercel`) converts all API routes into **Node.js Serverless Functions** (`api/*.js`) with SSL support for **Cloud MySQL** and keeps your exact React + Tailwind frontend (`src/`, `public/images/`).

---

## Step 1: Create a Free Cloud MySQL Database (5 minutes)
Because Vercel runs in the cloud, it cannot reach `127.0.0.1` on your laptop. Pick a free Cloud MySQL provider (no credit card required on **TiDB Cloud Serverless**):

1. Go to **https://tidbcloud.com** (or **https://aiven.io** MySQL) and sign in.
2. Create a **Serverless Cluster** (free tier).
3. Click **Connect** -> note down your:
   - `Host` (e.g., `gateway01.ap-southeast-1.prod.aws.tidbcloud.com`)
   - `Port` (e.g., `4000`)
   - `User`
   - `Password`
   - `Database` (e.g., `test` or `sports_equipment_db`)
4. Open TiDB Cloud's **SQL Editor** (or connect with MySQL Workbench) and run the contents of:
   `database/cloud_import.sql`  
   *(This creates all 12 tables, 5 categories, 50 products, 5 suppliers, and your Admin, Manager, Staff, and sample Customer accounts.)*

---

## Step 2: Deploy to Vercel (Using Terminal / Vercel CLI)
Open PowerShell or Command Prompt in this folder:
```powershell
cd "C:\Users\khare\.gemini\antigravity\scratch\sports-equipment-vercel"
npx vercel login
npx vercel --prod
```
- Follow the browser login prompt.
- Press **Enter** to accept the detected **Vite** settings.

*(Alternative: Upload this folder to a GitHub repository, go to **https://vercel.com/new**, click **Import**, and click **Deploy**.)*

---

## Step 3: Add Your Database Environment Variables in Vercel
1. Open your project in **https://vercel.com/dashboard**.
2. Go to **Settings -> Environment Variables**.
3. Add these variables from Step 1:
   - `DB_HOST` = *(your cloud MySQL host)*
   - `DB_PORT` = `4000` *(or `3306` for Aiven/Railway)*
   - `DB_USER` = *(your cloud DB username)*
   - `DB_PASSWORD` = *(your cloud DB password)*
   - `DB_NAME` = *(your cloud DB name, e.g. `test` or `sports_equipment_db`)*
   - `DB_SSL` = `true`
   - `JWT_SECRET` = *(any long random secret text)*
4. Go to **Deployments -> ... -> Redeploy** so the serverless API functions pick up the environment variables.

---

## Step 4: Verify Your Live Site
Open your live Vercel URL (`https://your-project.vercel.app`):
- Check `/api/health` -> should show `"success": true`.
- Log in using your hidden staff/manager/admin accounts or register a new customer account.
