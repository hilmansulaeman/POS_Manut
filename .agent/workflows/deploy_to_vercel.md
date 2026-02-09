---
description: How to deploy the Manut App to Vercel
---

# Deploy to Vercel

This guide assumes you want to deploy the `manut-web` application (Next.js) to Vercel.

## 1. Prepare a Cloud Database
Your local Docker database **cannot** be accessed by Vercel. You must use a Cloud Database.
**Recommendation:** Use [Vercel Postgres](https://vercel.com/docs/storage/vercel-postgres) or [Supabase](https://supabase.com).

1.  **Create Database**: Go to Vercel Storage or Supabase and create a new Postgres project.
2.  **Get Connection String**: Copy the connection string (starts with `postgres://` or `postgresql://`).
    *   *Note: For Supabase, use the "Transaction Pooler" connection string (port 6543) if available.*

## 2. Sync Database Schema
You need to apply your local schema (`prisma/schema.prisma`) to the new cloud database.

1.  Open your terminal in `manut-web`.
2.  Run the following command (replace `<YOUR_CLOUD_DB_URL>` with your actual connection string):
    ```bash
    DATABASE_URL="<YOUR_CLOUD_DB_URL>" npx prisma db push
    ```
3.  This will create all the tables in your cloud database.

## 3. Push Code to GitHub
Vercel deploys automatically when you push to GitHub, GitLab, or Bitbucket.

1.  Create a **New Repository** on GitHub.
2.  Push your local code to this repository:
    ```bash
    git add .
    git commit -m "Ready for deploy"
    git remote add origin <YOUR_GITHUB_REPO_URL>
    git branch -M main
    git push -u origin main
    ```

## 4. Deploy on Vercel
1.  Go to [Vercel Dashboard](https://vercel.com/new).
2.  **Import Project**: Select the GitHub repository you just pushed.
3.  **Configure Project**:
    *   **Framework Preset**: Next.js (should be auto-detected).
    *   **Root Directory**: Edit this and select `manut-web` (since your app is inside a subfolder).
4.  **Environment Variables**:
    Expand the "Environment Variables" section and add the following:
    
    | Name | Value |
    |------|-------|
    | `DATABASE_URL` | Your Cloud Database Connection String |
    | `NEXTAUTH_SECRET` | A random strong string (e.g. run `openssl rand -base64 32` in terminal) |
    | `NEXTAUTH_URL` | `https://<your-project-name>.vercel.app` (You can update this after first deploy if URL changes) |
    | `NEXT_PUBLIC_API_URL` | `https://<your-project-name>.vercel.app` |

5.  **Deploy**: Click "Deploy".

## 5. Finalize
Once deployed, Vercel will give you a domain (e.g., `manut-web-gamma.vercel.app`).
1.  Update `NEXTAUTH_URL` and `NEXT_PUBLIC_API_URL` in Vercel Settings -> Environment Variables to match this real domain.
2.  Redeploy (Project -> Deployments -> Redeploy) to apply the variable changes.

## 6. Update Mobile App
Update your Flutter app to use the new API URL.
1.  Open `manut-mobile/lib/services/api_service.dart`.
2.  Change `baseUrl` to your new Vercel URL: `https://<your-app>.vercel.app/api`.
