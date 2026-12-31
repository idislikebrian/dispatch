import { NextRequest, NextResponse } from 'next/server';
import { fetchLinearIssues, recordLinearSyncError, syncLinearIssues } from '@/lib/integrations/linear-sync';
import { isCronAuthorized } from '@/lib/cron-auth';

export async function GET(request: NextRequest): Promise<NextResponse> {
  if (!isCronAuthorized(request.headers.get('authorization'), process.env.LINEAR_SYNC_CRON_SECRET)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const issues = await fetchLinearIssues();
    return NextResponse.json(await syncLinearIssues(issues), { status: 200 });
  } catch (error) {
    try { await recordLinearSyncError(error); } catch (recordError) { console.error('Linear sync error recording failed:', recordError); }
    console.error('Scheduled Linear sync failed:', error);
    return NextResponse.json({ error: 'Linear sync failed' }, { status: 502 });
  }
}
