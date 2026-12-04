import { NextRequest, NextResponse } from 'next/server';
import { authorizeAgent, hasIdentityScope } from '@/lib/security';
import { recordObservation, type ObservationInput } from '@/lib/phase2/ingest';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const auth = await authorizeAgent(request, 'events:write');
    if (auth.denied) return auth.denied;
    const body = await request.json() as ObservationInput;
    if (!(await hasIdentityScope(auth.actor.principal, body.agentName, body.project))) {
      return NextResponse.json({ error: 'Agent scope denied' }, { status: 403 });
    }
    const result = await recordObservation(body);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Observation ingest failed';
    const status = /required|must be|supported/.test(message) ? 400 : 500;
    return NextResponse.json({ error: status === 400 ? message : 'Internal server error' }, { status });
  }
}
