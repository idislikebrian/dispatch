import { redirect } from 'next/navigation';

export default function LegacyAgentHistoryPage() {
  redirect('/dashboard/agents/history');
}
