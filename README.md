# Golden Number

Arabic-first referral competition website, currently deployed as a Cloudflare Worker.

## Production resources

- Worker: `golden-number`
- Worker URL: https://golden-number.oussamakhouya73.workers.dev
- D1 database: `golden-number`
- Main page: `/`
- Admin page: `/admin`

## Current application behavior

- A visitor joins with an invitation code.
- A member can generate a personal invitation code.
- The member becomes eligible to submit a phone number after five successful referrals.
- Phone numbers are normalized and unique.
- Admins can publish and delete posts, view participant entries and referral counts.
- Admin sessions use hashed random tokens stored in D1.
- Login and referral attempts have rate limits.

## Repository layout

- `src/index.js`: source synchronized from the deployed Worker.
- `migrations/0001_initial.sql`: baseline D1 schema and indexes.
- `wrangler.toml`: Worker and D1 binding configuration.
- `tests/`: Node.js unit tests for validation rules.
- `.github/workflows/ci.yml`: syntax and test checks on pushes and pull requests.

## Local development

Requirements: Node.js 20+.

```sh
npm install
npm run check
npm test
npx wrangler dev
```

## Deployment safety

The production Worker currently uses the D1 database configured in `wrangler.toml`.
Do not run destructive D1 commands or replace the production database.

The existing production database already contains the baseline tables and a root invitation record. The baseline migration uses `IF NOT EXISTS`, but review the migration state before applying it to an existing database.

Secrets are managed in Cloudflare and are intentionally not stored in this repository:

- `ADMIN_PASSWORD`
- `SECRET`

Set or rotate them with Wrangler only when intentionally changing production credentials. Never commit `.dev.vars`, `.env`, cookies, phone numbers, or invitation secrets.

## Current limitations to review before public launch

- Phone numbers are collected without an SMS ownership verification step.
- The public competition rules, prize details, organizer identity, retention period, and privacy notice need to be stated clearly before collecting real participants' numbers.
- The admin participant list exposes full phone numbers to authenticated admins; access should remain tightly controlled.
- Add end-to-end tests against a disposable D1 database before making behavioral changes to production.
