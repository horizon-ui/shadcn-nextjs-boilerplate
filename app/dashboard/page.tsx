import { redirect } from 'next/navigation';

export default async function Dashboard() {
  // TODO: Implement authentication check
  // For now, redirect to main dashboard
  // If user is not authenticated, redirect to signin

  redirect('/dashboard/main');
}
