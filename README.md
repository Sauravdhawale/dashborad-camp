# Arkentech Campaign Portal

PHP 8.2+ with SQLite for business records and Supabase Auth for verified email and password sign-in. The PHP application starts empty. No Composer packages or frontend build are needed.

## Install on a PHP server

1. Put `public/`, `src/` and `bin/` in one project directory. Point the HTTPS site's document root at **public/** only. Keep the PHP source directory, SQLite files, configuration and backups outside that root. Use one persistent server with PHP sessions, PDO SQLite and cURL enabled. Disable display_errors for production.
2. Give the PHP process write access to a private `var/` directory under the project. The default SQLite path is `var/campaign.sqlite`. To change it, set `PORTAL_DB` to the same absolute path for PHP and CLI. Back up the database with SQLite's backup utility before upgrades.
3. Set the server environment variable `PORTAL_URL` to the portal's HTTPS origin. Alternatively create `config.local.php` beside this guide with the following contents, using your own URL.

   ```php
   <?php
   return ['url' => 'https://portal.example.com'];
   ```

4. In Arkentech Solutions' existing Supabase project (`wjhfzxyngphxjusmjwos`), allow the portal origin with a trailing slash in Authentication → URL Configuration. Set the Site URL for this app if appropriate for the project. Keep email confirmation enabled. Check that email signup and delivery are configured for your users. Only the Auth API and publishable key are used. There is no Supabase SQL migration.
5. When the first Super Admin email is decided, run this once as the PHP service account, replacing the example email.

   ```sh
   php bin/bootstrap-admin.php admin@example.com
   ```

6. Open the portal, select **Activate your account**, choose a password, verify the email, then sign in. Existing verified Supabase users can sign in directly after their address is assigned. No password belongs in the repository. Verify activation, login and recovery on the final host before inviting clients.

## Workflow

- **Super Admin** can use all five views, issue invoices and purchase orders against a campaign, mark invoices paid, and print documents or save PDF copies. The sidebar opens **Dashboard**, **Campaigns**, **Users** and **Configuration**, in order. Invoices and purchase orders are tabs under **Campaigns**. Use **Viewing as** to switch role views. Only the Super Admin sees the role switcher and the last two main tabs.
- **Client Success Manager** and **Campaigns Manager** can create campaigns for a new or existing client, set dates and targets, update status and record deliveries. The client success view groups performance by client. Managers have access to all campaigns.
- **MIS Team** records incremental deliveries, tracks channel totals and exports delivery totals as CSV. Status is controlled by the managers or Super Admin.
- **Client** sees only the selected client's campaigns, invoices and purchase orders. Create a campaign before assigning a client account. Use a distinct client name per organization. Campaign notes are visible to that client.
- In **Users**, assign an email and role. Account assignment does not send email. Share the portal address with the user for activation. Disable access from this same screen.
- **Configuration** controls billing visibility per role and the trend period. Billing uses USD. Delivery dates follow India time. Use **Refresh records** in the profile menu to fetch changes from other users.

## Development and preview

Run `php tests/permissions.php` from the repository for in-memory access and accounting checks. Run `php -S 127.0.0.1:8080 -t public` for a local sign-in page. Use HTTPS for email flows and for secure cookies when PORTAL_URL is set.

The repository also includes a separate static demo. Run `node preview/build.mjs` to build `dist/index.html`. Netlify publishes only that directory. The demo has fictional records, accepts no credentials and resets on reload. Append `#login` to the preview URL or open the profile and select **View sign-in design** to preview the animation. Never enter customer data in the demo.
