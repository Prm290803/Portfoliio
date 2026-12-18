# BuildCrew dashboard

The dashboard lives at **`/admin`** on the website (for example `https://www.buildcrew.co.in/admin`).
It manages:

- **Inquiries** – every contact-form message, with a status pipeline
  (New → Contacted → In discussion → Proposal sent → Won / Lost / Spam), priority,
  follow-up date, estimated value, an activity log (notes, calls, emails, meetings),
  one-click Email / Call / WhatsApp, and CSV export.
- **Projects**, **Services** and **Team** – edit everything shown on those pages,
  upload images (resized to WebP automatically), hide/show and reorder items.

Data is stored in Supabase. If Supabase is not configured or can't be reached, the
public site keeps showing the content in `src/Data/*.json`.

## One-time setup

1. **Create the database.** In a Supabase project, open SQL Editor, paste all of
   `supabase/setup-all.sql` and click Run. (It is the migration in `supabase/migrations/`
   followed by `supabase/seed.sql`.) The seed copies today's projects, services and team in.
   Run `node scripts/make-seed.mjs` to regenerate it after editing the JSON files.
2. **Connect the site.** In Vercel → Project → Settings → Environment Variables, add
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Supabase → Project Settings → API),
   then redeploy. For local development, put the same values in `.env`
   (see `.env.example`).
3. **Create your admin login.** Supabase → Authentication → Users → *Add user* →
   *Create new user*, with "Auto confirm user" ticked. Then allow that email:

   ```sql
   insert into public.bc_admin_emails (email) values ('you@example.com');
   ```

   Only emails in `bc_admin_emails` can use the dashboard, even if someone else signs up.
4. **Turn off public sign-ups** (recommended): Authentication → Sign In / Providers →
   Email → disable "Allow new users to sign up".
5. **Password reset emails:** Authentication → URL Configuration → set Site URL to
   `https://www.buildcrew.co.in` and add `https://www.buildcrew.co.in/admin` to
   Redirect URLs.

## Adding another admin

Create their user (step 3) and insert their email into `bc_admin_emails`.
To remove someone: `delete from public.bc_admin_emails where email = '…';`
