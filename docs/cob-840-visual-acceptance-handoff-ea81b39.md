# COB-840 visual acceptance handoff

branch: `cob-840-content-design`
commit: `ea81b39`
base: `origin/main` at `d88b436`

This is a content-design-only slice. It preserves the existing editorial
workflow and content records. It adds no publishing or scheduling behavior;
those remain COB-841.

## implementation evidence

- Summary stages now remain horizontally usable on narrow screens.
- Pipeline columns retain intentional horizontal scrolling; card metadata wraps
  instead of silently overflowing.
- Content tables have a deliberate minimum width, touch scrolling, title
  wrapping, and an accessible full-title hover value.
- The content API keeps its existing array response by default. The dashboard
  opts into `includeCounts=true`, receiving exact stage counts and total counts
  alongside the displayed items.
- Pipeline and list headers expose the active filter and exact dataset total.
- When the displayed card set is smaller than the exact stage count, the UI says
  `showing x of y cards` rather than presenting a partial count as complete.

## verification

```text
npm ci                  passed (declared repository dependencies only)
npx tsc --noEmit -p .   passed
npm run test:synthetic  32/32 passed
npm run build           passed
git diff --check        passed
```

No production database, credentials, deployment, migration, Gateway reload,
publishing, or scheduling path was used.

## local MacBook setup

Use a disposable local PostgreSQL database and synthetic data only. Do not use
production environment values.

```bash
docker run --rm --name dispatch-cob840-pg \
  -e POSTGRES_PASSWORD=rehearsal \
  -e POSTGRES_DB=dispatch \
  -p 55440:5432 postgres:16
```

In a second terminal from the repository root:

```bash
export DATABASE_URL='postgresql://postgres:rehearsal@127.0.0.1:55440/dispatch'
export SESSION_SECRET='use-a-local-throwaway-secret-at-least-32-characters'
export DISPATCH_IDENTITY_ENCRYPTION_KEY='use-a-local-throwaway-key-at-least-32-characters'
export DISPATCH_OPERATOR_USER_IDS='local-synthetic-operator'
export NEXT_PUBLIC_APP_URL='http://127.0.0.1:3100'

npx prisma migrate deploy
npm run db:seed
npx tsx -e 'import { PrismaClient } from "@prisma/client"; import bcrypt from "bcryptjs"; const p = new PrismaClient(); const run = async () => { await p.user.upsert({ where: { id: "local-synthetic-operator" }, update: {}, create: { id: "local-synthetic-operator", email: "operator@example.test", passwordHash: await bcrypt.hash("synthetic-password", 10) } }); await p.$disconnect(); }; run();'
npm run dev -- --hostname 127.0.0.1 --port 3100
```

Sign in at `http://127.0.0.1:3100` with the local synthetic operator, then
open `/dashboard/content`.

## MacBook acceptance checklist

1. Desktop: summary shows all seven stages without clipped labels.
2. Desktop: pipeline and list headers show `all content` and the exact total.
3. Select a summary stage; pipeline/list show `filtered: <stage>` and counts
   reconcile with that active dataset.
4. Add enough synthetic records to exceed the display limit; confirm the stage
   total stays exact and any partial display says `showing x of y cards`.
5. Use long synthetic owner, project, and title values; confirm metadata wraps
   or is fully discoverable and never silently clips.
6. Mobile viewport: summary stages can be swiped horizontally and remain
   readable.
7. Mobile viewport: pipeline columns can be swiped horizontally; cards remain
   readable and metadata wraps.
8. Mobile viewport: content table scrolls horizontally without changing data.
9. Verify loading, empty, and error states still render.
10. Confirm no new publish, schedule, or editorial state transition controls
    appear. Record viewport, browser version, screenshots, and findings against
    COB-840.
