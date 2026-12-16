# Restaurant Digest website starter

This is the first website build: a responsive public homepage and a Supabase-connected directory, plus a private sign-in/admin area.

## Files
- `index.html` — public homepage and published restaurant directory
- `admin.html` — administrator sign-in and pending-listing form
- `app.js`, `admin.js`, `styles.css` — website behavior and design
- `config.example.js` — safe configuration template

## 1. Connect your existing Supabase project
1. Copy `config.example.js` and rename the copy to `config.js`.
2. In `config.js`, enter the project URL and the `sb_publishable_...` key.
3. Never use a Supabase secret/service-role key in this website.

Your project URL is `https://mxdpzgefsmidqxaohjaz.supabase.co`.

## 2. Important database note
The current database schema and RLS policies were created in the Supabase project during setup. The website expects:
- `public.restaurants`
- `public.admin_users`
- the `public.is_admin()` function
- the admin RLS policies

The admin page uses Supabase email/password sign-in. The account must exist in Supabase Authentication and its user ID must be present in `public.admin_users`.

## 3. Current limitations
This is a first working foundation, not a finished production launch:
- Admin can sign in and add unpublished pending listings.
- Public directory shows only rows with `is_published = true`.
- Ranking evaluation and publish controls still need to be built and tested.
- Restaurant listings must be fact-checked; no sample restaurant has been presented as reviewed or ranked.
- Add production-grade validation, password recovery, privacy/terms, and deployment settings before public launch.

## 4. Run locally
You can serve this folder with any static web server. For example, with Node installed:
`npx serve .`

For public hosting, upload the project to GitHub and connect it to a static hosting provider. Do not share passwords or secret API keys.
