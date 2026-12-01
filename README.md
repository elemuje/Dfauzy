# D'fauzy Fabrics

The React storefront lists published fabrics from the shared catalog. Customers can filter by category, view the selling price in naira and enquire through WhatsApp.

## Manage the catalog

1. Open the storefront's /admin page.
2. Sign in with the configured admin email and password. On first use, enter the admin email and one-time setup code to choose a password.
3. In **Categories**, add or edit the names and descriptions used on the storefront.
4. In **Fabrics**, enter a name, choose a category, and add optional comma-separated tags. Upload a JPEG, PNG or WebP photo and set a price and selling unit. Leave the price blank to display **Price on request**.
5. Turn on **Show on the website** and save when the listing is ready. Turn it off to take a fabric off the public catalog.
6. Use **Delete** and confirm to remove a fabric from the storefront and dashboard. For Drive-backed listings, the original photo remains in Drive for recovery.

## Local development and Vercel

Use Node.js 20.19 or later. Run npm ci, then use npm run dev to start the storefront and API together. npm run build generates the storefront assets. In Vercel, the two API endpoints run as Node.js Functions.

Set DFAUZY_ADMIN_EMAIL to the address allowed to sign in. For local development, add it to .env.development.local.

Connect a Neon Postgres database (DATABASE_URL) and a public Vercel Blob store (BLOB_READ_WRITE_TOKEN) to the project. Use a separate database for development. To use an explicit database for local testing, set CATALOG_DATABASE_URL in .env.development.local. Keep environment files out of Git.

Initialize the database after adding the database connection to .env.local:

    node --env-file=.env.local scripts/setup-db.js

The setup script creates the schema and restores missing starter categories. It leaves existing edits intact. To generate a one-time admin setup code, give the script a path to a new file outside the repo:

    node --env-file=.env.local scripts/setup-db.js ../admin-setup.txt

Keep the file private and delete it after setup. The code expires after seven days. To recover a forgotten password, run the same command with a new file path followed by --reset. That operation replaces the old password and revokes active sessions.

The logo comes from the graphic supplied by the business. The homepage batik photograph was resized for the web and is displayed with a responsive crop. [Adam Jones, Kente (Batik) Cloth in Market, Kumasi, Ghana](https://commons.wikimedia.org/wiki/File:Kente_(Batik)_Cloth_in_Market_-_Kumasi_-_Ghana_(4755541241).jpg) · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)

## Google Drive storage

The storefront can store its catalogue, fabric photos and admin state in a private Google Drive folder. Google Apps Script runs as the folder's owner. Its `drive.file` scope allows access to files created by the script. The website runs on Vercel.

1. Run `node scripts/prepare-drive.js /path/to/private/output` once. Keep the generated files and `.env.drive.local` private.
2. In the intended owner's Google account, create a standalone [Apps Script project](https://script.google.com/home/projects/create). Paste the generated private code into `Code.gs`. In Project Settings, show the `appsscript.json` manifest and replace its content with the generated manifest. Save both files.
3. Use **Deploy → New deployment → Web app**. Select **Me** under **Execute as** and **Anyone** under **Who has access**. Authorize the app's access and copy the Web app URL ending in `/exec`. The Drive files are private. The web app checks a server-held signature before each operation.
4. Set `DFAUZY_DRIVE_WEB_APP` to the deployed URL in `.env.drive.local`. Keep `DFAUZY_DRIVE_KEY` from preparation. Run `node --env-file=.env.production.local --env-file=.env.drive.local scripts/migrate-drive.js --copy`. It copies existing catalogue records, photos, and admin state, then verifies the copy. It preserves the source.
5. Set `DFAUZY_DRIVE_WEB_APP` and `DFAUZY_DRIVE_KEY` in the linked Vercel environment. Set `CATALOG_STORAGE=drive` only after validating a deployment with the Drive connection and checking the source catalogue and admin state against the copy. Pause admin edits from the final copy through deployment.

Apply changes through the dashboard. The private catalogue file includes hashed admin credentials and sessions. Keep the Drive folder and Apps Script project private. The storefront checks admin access before serving draft photos.

## Storefront settings

The dashboard can store optional listing details, stock, curated collection flags, and approved media and reviews. The production Drive gateway stores these in the catalogue. If using Postgres, run the schema setup before using the extended editor.

Set `VITE_GA4_MEASUREMENT_ID` to the shop’s measurement ID to enable opt-in analytics. Set `VITE_GOOGLE_SITE_VERIFICATION` to the Search Console verification token if using its HTML tag method. The public sitemap lives at `/sitemap.xml`. Saved items, comparisons and prepared enquiry references stay in the shopper’s browser.

## Customer authentication and fabric assistant

Customer sign-in uses the Firebase Web app's public JSON configuration in `CUSTOMER_FIREBASE_CONFIG`. Enable the Google and Email/Password providers in Firebase Authentication and authorize the storefront domain. The optional hosted email action URL is `https://www.dfauzyfabrics.com/customer-account/action`. Firebase can also handle verification and reset using its default hosted page. The admin login uses its own authentication.

Apply `server/assistant-usage.sql` to the linked Postgres database to enable the assistant’s shared daily model request limit. The assistant uses Vercel’s runtime OIDC credential or `AI_GATEWAY_API_KEY`. The option `FABRIC_ASSISTANT_AI=off` enables catalogue matching only. If the model is unavailable or the daily limit is reached, the page labels the reply as catalogue search.
