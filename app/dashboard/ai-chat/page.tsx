import Chat from '@/components/dashboard/ai-chat';
import { redirect } from 'next/navigation';

export default async function AiChat() {
  // TODO: Replace with your auth solution
  // const user = await getCurrentUser();
  // const userDetails = await getUserDetails();
  const user = null;
  const userDetails = null;

  if (!user) {
    return redirect('/dashboard/signin');
  }

  return <Chat user={user} userDetails={userDetails} />;
}
