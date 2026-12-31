import { redirect } from 'next/navigation';

export default function LegacyContentPage() {
  redirect('/dashboard/content');
}
