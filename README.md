# Stupid Gifts

[stupid.gifts](https://stupid.gifts) is a catalog of funny, unusual gifts you can buy.

## How Stupid Gifts works

```mermaid
flowchart TD
    clock["Cloudflare clock"] --> care["Catalog care on GitHub"]
    add["Staff adds a gift"] --> care
    care -->|"Prepare and publish changes"| catalog["Live catalog and collections"]
    edit["Staff reorders the homepage or /h"] -->|"Save directly"| catalog
    catalog --> site["Storefront on Cloudflare"]
    deploy["Deploy website code"] -->|"Change the app, not the gifts"| site
```

**What runs automatically?** All times are Pacific.

- **8:30 a.m. — Full care:** looks for new gifts, refreshes existing listings and picks the [homepage mix](docs/ops/HOMEPAGE_EDITOR.md) from published gifts: four moving weekly favorites and 20 daily picks. A verified Creator Connections bonus can break a tie between good gifts; it never guarantees a spot.
- **8:30 p.m. — Photo care:** refreshes photos that are due; skips if they're current. The [clock](lib/catalog/clock-slot.mjs) gives each job a second chance two hours later without starting a duplicate batch.
- **Daily — Traffic and sales report:** reads GA4 for visitors, GA4 and PostHog for outbound clicks, and Amazon Associates for items ordered and commissions. It doesn't change the site.

**What happens when I change something?** [Reordering a collection](docs/ops/CONTENT_ADMIN.md) updates the live lineup without fetching products or rebuilding the site. Adding a new Amazon gift starts work on that item immediately: fetch its facts and photo, check for duplicates, prepare and review its copy, then publish through the same catalog writer as daily care. Search indexing and cleanup can finish afterward. A [website code deploy](.github/workflows/app-deploy.yml) is separate from both.

**How do I know it worked?** [Recent catalog runs](https://github.com/37-Inc/stupid.gifts/actions/workflows/catalog-manual.yml) show what ran or skipped. Compare the run's accepted catalog release ID with `catalogReleaseId` in the [live catalog version](https://stupid.gifts/.well-known/runtime-catalog.json). For a lineup edit, check the affected page; for a failure, start with the [runbook](docs/ops/RUNBOOK.md). Planned changes live in Beads, not in this map.

## Tech Stack

- Next.js 16 App Router and React 19 with Node.js pinned in [`.nvmrc`](.nvmrc)
- Tailwind CSS
- Cloudflare Workers serve the site; D1 and R2 hold catalog data, and Vectorize supports semantic search
- Separately configured APIs for bounded editorial/embedding maintenance
- Amazon Creators API for verified catalog discovery and refresh

Vercel and Neon are retained for rollback only. Their Git auto-deployment and
old catalog writers are disabled; repository pushes do not publish to Vercel.

## Development

```bash
nvm install  # Install and select this checkout's .nvmrc version
npm ci --ignore-scripts
# Retained legacy app only; not the Cloudflare release target:
npm run dev
```

For local changes and PRs, use the same [test selection as Catalog core](docs/ops/HOSTED_CATALOG.md#verification).

```bash
npm run test:changed -- --list  # Preview the selected files
npm run test:changed            # Run the selected checks
npm run test:core               # Force the broader PR checks
npm run test:staging            # Full local release suite, no hosted staging environment
```

Build the maintained Cloudflare site from clean, committed source using a public
snapshot and explicit reviewed release context. This command does not fetch data,
use Neon credentials, activate a publisher or replace production:

```bash
CATALOG_SNAPSHOT_PATH=/absolute/private/catalog.snapshot.json \
CATALOG_RELEASE_CONTEXT_PATH=/absolute/private/release-context.json npm run build
node --import tsx scripts/staging/verify-release.mts
```

`build:staging` remains compatible. `build:legacy` builds the retained Neon-backed
Next app with its separately authorized rollback environment. See
[build context and verification](docs/ops/STUPID_GIFTS_STAGING.md).

Operational docs live in `docs/ops/`. Start with `docs/ops/RUNBOOK.md`,
`docs/ops/ROADMAP.md`, and `docs/ops/HANDOFF.md`.

## Affiliate Disclosure

Stupid Gifts participates in affiliate programs including Amazon Associates. We
earn commissions from qualifying purchases made through links at no additional
cost to shoppers.

## Local catalog credentials

On macOS the local catalog tools read Amazon Creators credentials through the iCloud Keychain CLI. Keep values out of dotenv files, logs and Git. Hosted jobs use their own scoped credentials.

Run `npm run catalog:keychain` on the Mac to check access to the four Amazon Creators fields without revealing values or contacting Amazon. The check never seeds credentials. A successful check confirms local readability only.
