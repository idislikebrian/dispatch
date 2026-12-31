import { redirect } from 'next/navigation';

export default function LegacyObjectivesPage() {
  redirect('/dashboard/objectives');
}
