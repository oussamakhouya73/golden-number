# Golden Number

A small Arabic-first referral competition web app, currently running on Cloudflare Workers with D1.

## Current deployment

- Worker: `golden-number`
- Public endpoint: https://golden-number.oussamakhouya73.workers.dev
- Database: Cloudflare D1 database named `golden-number`
- Admin interface: `/admin`
- Main interface: `/`

## Current features found in the deployed Worker

- Participants join using an invitation code.
- Each participant can generate a personal invitation code.
- A participant becomes eligible to submit a phone number after five people join using their code.
- Phone numbers are unique and validated before storage.
- Admin can publish and delete posts, view participant entries and invitation counts.
- Admin login uses a Worker secret; session tokens are stored as hashes.
- Basic rate limiting and secure, HTTP-only cookies are implemented.

## Important security notes

- Never commit `ADMIN_PASSWORD`, `SECRET`, session tokens, private phone numbers, or the root invitation code.
- Keep the repository private if source code or operational details are sensitive.
- The deployed Worker and D1 database are already present in Cloudflare. This repository was empty when inspected, so source-control synchronization and automated deployment still need to be completed.

## Next engineering tasks

1. Bring the deployed Worker source into this repository without exposing secrets.
2. Add a reproducible D1 schema/migration.
3. Add automated tests for invitation eligibility, duplicate phone numbers, rate limiting, and admin access.
4. Add a deployment workflow after validating the source and bindings.
5. Verify the live site in a browser and review the public-facing competition rules and privacy notice.
