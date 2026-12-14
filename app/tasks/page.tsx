import { redirect } from 'next/navigation';

/** Preserve the pre-workspace task deep link. */
export default function LegacyTasksPage() {
  redirect('/dashboard/tasks');
}
