import Settings from '@/components/dashboard/settings';
import { redirect } from 'next/navigation';

export default async function SettingsPage() {
  // TODO: Replace with your auth solution
  // const user = await getCurrentUser();
  // const userDetails = await getUserDetails();
  const user = null;
  const userDetails = null;

  if (!user) {
    return redirect('/dashboard/signin');
  }

  return <Settings userDetails={userDetails} user={user} />;
}
