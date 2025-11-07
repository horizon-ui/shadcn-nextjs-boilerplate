import Main from '@/components/dashboard/main';
import { redirect } from 'next/navigation';

export default async function Account() {
  // TODO: Replace with your auth solution
  // const user = await getCurrentUser();
  // const userDetails = await getUserDetails();
  const user = null;
  const userDetails = null;

  if (!user) {
    return redirect('/dashboard/signin');
  }

  return <Main user={user} userDetails={userDetails} />;
}
