# Property Management Portal

**One place for landlords to see who has paid rent, who is late, and which repairs are open, with a simple page where tenants pay and report problems.**

![Landlord overview](docs/screenshots/02-overview.png)

## In plain English

Landlords with a few buildings usually track rent in a notebook or a spreadsheet, chase late tenants one by one on WhatsApp, and lose repair requests in long chat threads.

This portal puts all of that in one place:

- **Rent at a glance.** Each month's rent is added for every tenant by itself. The landlord sees what is collected, what is late and by how much.
- **One-tap reminders.** Next to every late payment there is a WhatsApp button with a polite reminder already written.
- **Tenants pay and confirm.** Tenants open their own page, pay by UPI and enter the payment reference. The landlord checks it and marks the rent as received.
- **Repairs that don't get lost.** Tenants report a problem with a few words. The landlord sees every request on a board (open, scheduled, in progress, done), assigns a plumber or electrician, and adds notes the tenant can read.
- **Buildings, flats and tenants.** Which flats are empty, who lives where, the rent, the deposit and when each lease ends.

**Who it is for:** individual landlords, property managers, housing societies and PG or hostel owners.

## See it in action

![The landlord and a tenant using the portal](docs/screenshots/demo.gif)

| Rent ledger with WhatsApp reminders | Repair requests board |
|---|---|
| ![Rent](docs/screenshots/03-rent.png) | ![Repairs](docs/screenshots/04-repairs.png) |

| Tenant's own page | Buildings and flats |
|---|---|
| ![Tenant page](docs/screenshots/05-tenant-portal.png) | ![Properties](docs/screenshots/06-properties.png) |

The screenshots use demo data for two fictional buildings.

---

## For developers

### Run it locally

```bash
npm install
cp .env.example .env
npm run db:push        # creates the SQLite database
npm run db:seed        # two buildings, 11 tenants, rent history and repairs
npm run dev            # http://localhost:3000
```

Demo logins (password `demo1234` for both):

| Role | Email |
|---|---|
| Landlord / manager | `manager@demo.in` |
| Tenant | `tenant@demo.in` |

### How it works

| Part | Where |
|---|---|
| Monthly rent charges, due dates and late status | `src/lib/rent.ts` |
| Login and roles (signed cookie, bcrypt passwords) | `src/lib/auth.ts`, `src/middleware.ts` |
| Every change (mark paid, report payment, repairs) | `src/app/actions.ts` (Next.js server actions) |
| Landlord pages | `src/app/(manager)/` |
| Tenant page | `src/app/portal/` |
| Data model | `prisma/schema.prisma` (SQLite; switch the provider to PostgreSQL for production) |

Rent charges are created when the landlord or tenant opens a page, once per lease per month, so nothing needs a scheduled job. A tenant's "I've paid" only records the UPI reference; the rent counts as received only when the landlord confirms it.

Set a long random `SESSION_SECRET` and your own `LANDLORD_UPI_ID` before putting it online.

### Tests

```bash
npm test
```

Checks due dates (including short months), paid / late / upcoming status, and that monthly charges are never created twice.

### Tech

Next.js 14, TypeScript, Tailwind CSS (dark glass design), Prisma with SQLite, Vitest.
