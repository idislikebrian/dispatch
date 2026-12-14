import { redirect } from 'next/navigation';

export default function LegacyQuotasPage() {
  redirect('/dashboard/quotas');
}
