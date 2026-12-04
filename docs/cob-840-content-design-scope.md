# COB-840 content design scope

read-only scope prepared separately from Office Phase 2 and COB-838.

## observed issues

- The seven-stage summary row has no mobile breakpoint or horizontal-scroll
  treatment; long labels compete at narrow widths.
- Pipeline cards intentionally scroll horizontally, but owner/project/timestamp
  metadata is a single non-wrapping row without truncation or accessible
  disclosure.
- The content table scrolls horizontally, but long titles and metadata have no
  explicit overflow treatment.
- Summary counts come from all database rows while pipeline/list counts derive
  from the default 50-row content response. Counts can diverge after 50 items.
- Clicking a summary stage filters the pipeline/list while the summary remains
  global; the UI does not currently label that distinction.

## candidate files

- `app/(dashboard)/dashboard/content/page.tsx`
- `app/(dashboard)/dashboard/content/page.module.css`
- `components/content/ContentSummary.tsx`
- `components/content/ContentSummary.module.css`
- `components/content/ContentPipeline.tsx`
- `components/content/ContentPipeline.module.css`
- `components/content/ContentList.tsx`
- `components/content/ContentList.module.css`
- `app/api/content/route.ts`
- `app/api/content/summary/route.ts`

## acceptance criteria

1. Summary stages remain readable at mobile widths.
2. Pipeline overflow is intentional and usable on mobile.
3. Owner, project, title, and timestamp metadata wrap, truncate with accessible
   disclosure, or otherwise never silently clip.
4. Pipeline/list counts reconcile with summary counts for the same dataset and
   active filter, including more than 50 records.
5. Global versus filtered counts are explicit in the interface.
6. Loading, empty, and error states remain intact.

No implementation or production access was performed for COB-840 in this
checkpoint.
