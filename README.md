# D'fauzy Fabrics

The React storefront lists published fabrics from the shared catalog. Customers can filter by category, view the selling price in naira and enquire through WhatsApp.

## Manage the catalog

1. Open the storefront's /admin page.
2. On first use, enter the one-time setup code and set an admin password.
3. In **Categories**, add or edit the names and descriptions used on the storefront.
4. In **Fabrics**, enter a name, choose a category, and add optional comma-separated tags. Upload a JPEG, PNG or WebP photo and set a price and selling unit. Leave the price blank to display **Price on request**.
5. Turn on **Show on the website** and save when the listing is ready. Turn it off to take a fabric off the public catalog.

## Local development and Vercel

Use Node.js 20.19 or later. Run npm ci, then use npm run dev to start the storefront and API together. npm run build generates the storefront assets. In Vercel, the two API endpoints run as Node.js Functions.

Connect a Neon Postgres database (DATABASE_URL) and a public Vercel Blob store (BLOB_READ_WRITE_TOKEN) to the project. Use a separate database for development. To use an explicit database for local testing, set CATALOG_DATABASE_URL in .env.development.local. Keep environment files out of Git.

Initialize the database after adding the database connection to .env.local:

    node --env-file=.env.local scripts/setup-db.js

The setup script creates the schema and restores missing starter categories. It leaves existing edits intact. To generate a one-time admin setup code, give the script a path to a new file outside the repo:

    node --env-file=.env.local scripts/setup-db.js ../admin-setup.txt

Keep the file private and delete it after setup. The code expires after seven days. To recover a forgotten password, run the same command with a new file path followed by --reset. That operation replaces the old password and revokes active sessions.

The logo comes from the graphic supplied by the business. The homepage batik photograph was resized for the web and is displayed with a responsive crop. [Adam Jones, Kente (Batik) Cloth in Market, Kumasi, Ghana](https://commons.wikimedia.org/wiki/File:Kente_(Batik)_Cloth_in_Market_-_Kumasi_-_Ghana_(4755541241).jpg) · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)
