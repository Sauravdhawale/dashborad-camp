# Arkentech Campaign Portal

PHP 8.2+ with MySQL, MariaDB or SQLite for business records and Supabase Auth for verified email and password sign-in. The PHP application starts empty. No Composer packages or frontend build are needed.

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

## Hostinger subdomain deployment

For a new MySQL 8.0.16+ or MariaDB 10.6+ installation, enable PDO MySQL, PHP sessions, cURL and zlib. Use an empty, dedicated database and a database user limited to it. Set the server upload and packet limits to support the file sizes below. No SQLite data is imported.

1. Save this private PHP configuration as `campportal-config.php` in the domain directory above `public_html`. Restrict access to the website owner. Replace all placeholders.

   ```php
   <?php
   return [
       'url'=>'https://portal.example.com',
       'mysql'=>['host'=>'localhost','name'=>'DATABASE','user'=>'USERNAME','password'=>'PASSWORD']
   ];
   ```

2. Run `php bin/build-hostinger.php` from the repository. Upload only `dist/index.php` into `public_html/portal/`. Keep the private configuration out of Git. The first API request creates the tables, settings and dropdown options. This build requires MySQL and serves the assets from the same PHP file.
3. Configure Supabase Auth as in step 4 above. To reserve the first Super Admin, run the CLI bootstrap from a private copy of the source with the same MySQL configuration in `config.local.php`. Alternatively use phpMyAdmin in this portal database once, after verifying the email, with the following statement.

   ```sql
   INSERT INTO members (id,email,name,role)
   SELECT 'admin','verified-address@example.com','Super Admin','admin'
   WHERE NOT EXISTS (SELECT 1 FROM members);
   ```

For an unbundled installation the same MySQL settings work in the private `config.local.php` in place of SQLite. Tests default to an isolated SQLite database.

## Workflow

- **Super Admin** can use all five views, issue invoices and purchase orders against a campaign, mark invoices paid, and print documents or save PDF copies. The sidebar opens **Dashboard**, **Campaigns**, **Users** and **Configuration**, in order. Invoices and purchase orders are tabs under **Campaigns**. Use **Viewing as** to switch role views. Only the Super Admin sees the role switcher and the last two main tabs.
- **Client Success Manager** and **Campaigns Manager** can create campaigns for a new or existing client, set dates and targets, update status and record deliveries. The client success view groups performance by client. Managers have access to all campaigns.
- **MIS Team** records incremental deliveries, tracks channel totals and exports delivery totals as CSV. Status is controlled by the managers or Super Admin.
- **Client** sees only the selected client's campaigns, invoices and purchase orders. Create the organisation in Configuration or when creating its first campaign. Use a distinct client name per organization. Campaign notes are visible to that client.
- In **Users**, assign an email and role. Account assignment does not send email. Share the portal address with the user for activation. Disable access from this same screen.
- **Configuration** controls billing visibility per role and the trend period. Billing uses USD. Delivery dates follow India time. Use **Refresh records** in the profile menu to fetch changes from other users.

## Configuration and menus

Super Admins can manage Organisations, Campaign types, Lead qualifications and Pacing. Archived choices disappear from new forms. Existing campaigns keep the original values. An organisation already linked to users or campaigns cannot be renamed. Archiving an organisation leaves its existing accounts active. Disable a user in Users to revoke access.

Active guides appear under the account menu. Email templates are reusable drafts for copying to your mail app. Authentication emails continue to use the provider settings. The audit log shows the last 100 successful portal changes in India time. On upgrade, version 3 seeds options using existing records and starts the log.

On the sign-in screen, the illustration follows the pointer and looks away during password entry. Reduced-motion mode disables pointer tracking.

## Campaign delivery

The first PHP request adds brief, file and lead tables to an existing version 1 SQLite database. Back up the database before upgrading. All file contents stay in the private SQLite database. Enable PHP file uploads. To support the full limit, set `upload_max_filesize=10M`, `post_max_size=32M` and allow a 32 MB request at the proxy. Each file is limited to 10 MB. Backups contain the original files and lead data.

1. Create a campaign with a specification (PDF, DOC or DOCX). Optional target account lists (TAL) and suppression files accept CSV, XLS and XLSX. These are reference attachments. The portal does not automatically apply list matching or scan files for malware. Only internal roles can download attachments or original CSVs. The organisation cannot be reassigned after creation.
2. Start a created campaign or select **In progress** during creation. Managers and Super Admin can edit, pause, resume, complete and reopen campaigns. Only Super Admin can remove a created campaign with no lead uploads, deliveries or billing documents. The table scrolls automatically when rows overflow. Hover, focus or use the Auto-scroll button to pause.
3. Super Admin, both managers and MIS can upload a UTF-8 comma-separated CSV of up to 50,000 data rows. Use the template in **Upload leads**. Include a single Email column. A valid row must have the right column count and a syntactically valid email. Duplicate addresses are excluded case-insensitively within the campaign. Validation does not check mailbox availability or lead qualification. Invalid rows in accepted files count toward Invalid. A file with no new valid rows or too many new leads is rejected in full.
4. New valid leads count immediately unless held for review. Pending leads reserve allocation. Approving a batch adds the accepted count to delivery once. Rejection marks pending rows invalid and releases their email addresses for resubmission. Review all pending leads before completing the campaign. Validation progress measures processed rows, separate from delivery against allocation. Manual counts represent already validated deliveries outside the portal and cannot be deduplicated against CSV files.
5. The **Configuration** checkboxes independently control PO references and purchase orders, and invoices. CPL is visible to users with at least one billing permission. A client only sees their own organisation. Only Super Admin can issue documents.

The optional sign-in preference stores the email address in local browser storage after a successful login. Clear the checkbox to remove it.

## Development and preview

Run `php tests/permissions.php` from the repository for in-memory access and accounting checks. Run `php -S 127.0.0.1:8080 -t public` for a local sign-in page. Use HTTPS for email flows and for secure cookies when PORTAL_URL is set.

The repository also includes a separate static demo. Run `node preview/build.mjs` to build `dist/index.html`. Netlify publishes only that directory. The demo has fictional records, accepts no credentials and resets on reload. Append `#login` to the preview URL or open the profile and select **View sign-in design** to preview the animation. Never enter customer data in the demo.
