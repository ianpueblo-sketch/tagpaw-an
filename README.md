<p align="center"><img src="src/assets/logo.webp" width="96" alt="TagPaw-an logo"></p>

# TagPaw-an

Web app for A Heart for Paws Gensan: stray reporting, field rescue dispatch, pet adoption and volunteer management.
React + Vite on the front end, Supabase (Postgres, Auth, Storage) as the database. Works on phones and desktops.

## Roles
| Role | Lands on | Can do |
|---|---|---|
| User | `/dashboard` | Browse pets, take the compatibility test, apply to adopt, report strays, apply as volunteer, donate |
| Field Rescuer | `/rescuer` | See dispatches, claim one (first claim wins), update Pending / Ongoing / Rescued |
| Administrator | `/admin` | Verify reports and dispatch, hotspot map with filters, manage pets, review adoption and volunteer applications, donations, users and settings, audit log, CSV export |

## Install it like an app (PWA)
On Android and desktop Chrome or Edge, the home page shows an **Install** card. On iPhone, open the site and use **Share > Add to Home Screen**.
The build writes `sw.js` (from `sw.template.js`), which keeps the site's own files so it opens without a signal. Supabase data is never stored in that cache.

## Forgot password
The link in the email opens `/#/reset`. Supabase's own mail service only sends to members of the Supabase organization, so set up **Custom SMTP** (Authentication > Emails) before real users sign up or reset a password.

## Possible duplicate reports
Run `supabase/update-duplicates.sql` once. A new report is flagged when it is for the same kind of animal as an open report, within the distance and time set in **Users and settings**.

## Language and text size
The **Language** button at the top opens a list with English, Filipino and Bisaya. **A+** turns larger text on or off. Translations are in `src/words.js`; a line that is not listed there shows in English. All pages are translated, including the member, field rescuer and administrator dashboards. Text typed by people (pet stories, notes, messages) and CSV exports stay as entered.

## Set up Supabase
1. Create a project at supabase.com.
2. Open **SQL Editor**, paste all of `supabase/schema.sql` and run it. This creates the tables, row level security, the `photos` storage bucket and sample pets.
3. In **Authentication > Providers > Email**, leave email sign in on. For quick testing you can turn off "Confirm email".
4. Copy **Project URL** and **anon public key** from **Project Settings > API**.

## Run locally
```bash
cp .env.example .env     # then paste your URL and anon key
npm install
npm run dev
```

## Check the code and the access rules
```bash
npm run lint
npx playwright install chromium   # first time only
npm test
```
The tests cover signing in and out, sign-up, forgot password, which role can open which page, and unsafe text. They use a stand-in for Supabase, so they never touch live data. GitHub runs them on every push, and the site is not updated if one fails.

The pages a role can open are only for convenience. The database decides what each role can read or change. To test those rules, run `supabase/check-access.sql` in the SQL Editor: every row should say `ok = true`, and everything it does is undone. A database made before 27 December 2026 needs `supabase/update-security.sql` first; a new one needs it after `schema.sql` and the other update files.

## Make yourself the first admin
Sign up in the app, then run in the SQL Editor:
```sql
update profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```
Volunteers become Field Rescuers when an admin approves their application. Admins can change roles under **Users & settings**.

## Put it on GitHub and host it
```bash
git init && git add . && git commit -m "TagPaw-an"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/YOUR-REPO.git
git push -u origin main
```
To host on GitHub Pages: in the repo go to **Settings > Pages** and set Source to **GitHub Actions**, then run the workflow from the **Actions** tab. The public Supabase URL and publishable key are in `.env.production`, so no secrets are needed. Every push to `main` deploys. The anon key is meant to be public; the row level security rules in `schema.sql` are what protect the data. Never put the `service_role` key in this project.

## Statuses (from the paper)
- Incident: Reported, Verified or Cancelled, Dispatched, Pending, Ongoing, Rescued
- Applications: Submitted, Approved, Rejected
- Pets: Not Yet Ready, In Rehabilitation, Ready for Adoption, Adopted
- A Rescued case adds the animal to the pets list as In Rehabilitation.

## Notes
- Donations are kept but are not part of the use case diagrams, as the adviser has not finalised them.
- Matching weights live in the `settings` table and can be changed by an admin.
