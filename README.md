# Gatebook — Visitor Pass Management System

Gatebook helps a front desk manage visits across multiple locations. Visitors request appointments, hosts approve them, and security officers verify a photo and QR badge before recording entry or exit. The React app and Express API share one origin. MongoDB stores the records.

![Admin dashboard with visit counts and the searchable visitor register](screenshots/overview.png)

[Digital badge](screenshots/badge.png) · [Mobile verification](screenshots/verification.png) · [Scan history](screenshots/reports.png)

## Run the demo

Use Node.js 24, npm and a running MongoDB server. The scripts below use a POSIX shell. Choose an empty database for the demo.

```bash
git clone --branch assignment-9-visitor-pass https://github.com/wakelawn/MERN-NEW.git
cd MERN-NEW
npm ci
cp .env.example .env
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Paste the generated value into `JWT_SECRET` in `.env`. Set `MONGODB_URI` to your local or Atlas connection string including a database name. The default is `mongodb://127.0.0.1:27017/gatebook`. Leave messaging credentials blank for the demo.

```bash
npm run seed
npm run build
npm start
```

Open [localhost:3000](http://localhost:3000). Set `PORT` to change the port. Rebuild after changing the frontend. The [seed script](seed.js) refuses to overwrite an existing set of users. It creates nine visitors with initial avatars, three staff accounts, visits and sample logs. The sample passes have time windows relative to the seed run.

### Demo accounts

All demo accounts use `GatebookDemo42!`. Use these credentials only in a private demo database.

| Role | Email | What to try |
| --- | --- | --- |
| Admin | admin@example.test | Add or deactivate staff, review counts, filter visits and export CSV |
| Security | security@example.test | Issue badges, scan visitors and review entry and exit logs |
| Host | host@example.test | Invite a registered visitor by email or approve and decline personal requests |
| Visitor | visitor@example.test | Request a visit, open an issued QR pass and download the PDF |

### Walk through a visit

1. Sign in as the visitor or register with a JPEG, PNG or WebP photo below 2.8 MB. Choose **New visit**, select a host and provide a location, purpose and time window. For immediate entry, start the visit a few minutes before now and end it within 24 hours.
2. Sign in as the assigned host and select **Approve**. A host invitation to an already registered visitor is approved automatically. The inbox records requests, decisions and badge issuance. Use Refresh to pick up changes from another session.
3. Sign in as security and choose **Issue pass**. The visitor can now use **View pass** and **Download PDF**.
4. Open **Scan pass** on the security account. Scan the QR from a second device or paste the code below it. Choose **Verify pass**, compare the photo and select **Check in**. Camera access needs permission and localhost or HTTPS.
5. Verify the badge again to check out. Open **Reports** to search by visitor, filter by location or direction and export the matching rows. The dashboard counts all visits, unexpired pending requests, people currently inside and completed departures.

Use different browser profiles for simultaneous roles. Dates display in the browser's local time. The PDF and CSV use UTC.

## Configuration

For a clean installation, skip the seed. Set `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` (10–128 characters) in .env, run `npm run admin` once and remove those three settings. Create hosts and security accounts through **Staff**. Never commit .env. For HTTPS hosting set `NODE_ENV=production` to require secure cookies.

| Channel | Configuration |
| --- | --- |
| In-app inbox | Always enabled. No provider account needed. |
| Email | Set SMTP_HOST, SMTP_PORT (default 587), SMTP_USER, SMTP_PASS and MAIL_FROM. Port 465 uses implicit TLS. |
| SMS | Set TWILIO_SID, TWILIO_TOKEN and TWILIO_FROM. Visitors supply an optional international phone number starting with +. |
| Local testing | DISABLE_DELIVERY=1 prevents external sends. Tests enable this automatically. |

Provider credentials enable real delivery attempts and may incur charges. The Notifications collection records provider acceptance or failure. No automated delivery retries are configured.

## Design and implementation challenges

- **Authorization.** [Authentication](api/auth.js) uses salted scrypt password hashes and eight-hour JWTs in HTTP-only cookies. The server checks current role and active status on each request. Public registration always creates a visitor. Hosts and visitors see only their own appointments.
- **Photos and privacy.** Sharp resizes uploads to 240 × 240 pixels. QR codes contain a random pass token. Only authenticated staff at the desk can verify that token. A photo comparison is still a manual step.
- **Duplicate scans.** [Badge routes](api/badges.js) use the appointment ID as the pass key. A conditional MongoDB update permits only one transition from Issued to Inside, then Inside to Exited. Departures remain possible after expiry. The pass stores its history atomically. CheckLogs is written separately, so a database interruption can require reconciliation.
- **Data model.** Users and Visitors store accounts and profiles. Appointments link hosts, visitors and locations. Passes hold admission state. CheckLogs records time, location, direction and operator. Notifications powers the inbox.
- **Scope.** This is a single-organization classroom app. Locations are labels. Visitor email and phone ownership are not verified. Use fictional data for demonstrations.

## Tests

```bash
npm test
BROWSER_TEST=1 npm test
```

The first command runs [integration tests](tests/run.js) with an isolated MongoDB process. The first run downloads the binary. On newer Ubuntu versions, set `MONGOMS_DISTRO=ubuntu-22.04` if needed. The browser suite also requires the production build and Google Chrome. It regenerates the screenshots using temporary demo records.

Coverage includes role restrictions, staff deactivation, photo registration, host approval, invitations, PDF output, time restrictions, simultaneous scans, checkout, the inbox and mobile verification through a simulated camera. Physical camera hardware and live email or SMS delivery are outside the automated tests.
