import { NextRequest, NextResponse } from 'next/server';
import { authorizeOperator } from '@/lib/security';
import { prisma } from '@/lib/db';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await authorizeOperator(request);
  if (auth.denied) return auth.denied;
  const params = request.nextUrl.searchParams;
  const search = params.get('search')?.trim();
  const limit = Math.max(1, Math.min(Number(params.get('limit') ?? 50), 100));
  const rows = await prisma.linearIssueSnapshot.findMany({
    where: {
      ...(params.get('status') ? { status: params.get('status')! } : {}),
      ...(params.get('project') ? { projectName: params.get('project')! } : {}),
      ...(search ? { OR: [{ identifier: { contains: search, mode: 'insensitive' } }, { title: { contains: search, mode: 'insensitive' } }] } : {}),
    },
    orderBy: [{ archived: 'asc' }, { updatedAt: 'desc' }, { id: 'desc' }],
    ...(params.get('cursor') ? { cursor: { id: params.get('cursor')! }, skip: 1 } : {}),
    take: limit + 1,
  });
  const next = rows.length > limit ? rows.pop() : undefined;
  const sync = await prisma.linearSyncState.findUnique({ where: { key: 'linear' } });
  return NextResponse.json({ data: rows, nextCursor: next?.id ?? null, sync: sync ? { lastAttemptAt: sync.lastAttemptAt, lastSuccessAt: sync.lastSuccessAt, lastError: sync.lastError, itemCount: sync.itemCount } : null }, { status: 200 });
}
