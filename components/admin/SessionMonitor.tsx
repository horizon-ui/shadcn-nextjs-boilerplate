/**
 * Session Monitoring Dashboard
 * Admin-only component to view active user sessions
 */

'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';

interface Session {
  userId: string;
  email: string;
  name?: string;
  role: string;
  provider: string;
  createdAt: string;
  lastActivity: string;
}

interface SessionData {
  sessions: Session[];
  totalCount: number;
  timestamp: string;
}

export function SessionMonitor() {
  const [data, setData] = useState<SessionData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSessions();
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchSessions, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchSessions = async () => {
    try {
      const response = await fetch('/api/admin/sessions');
      if (!response.ok) {
        throw new Error('Failed to fetch sessions');
      }
      const sessionData = await response.json();
      setData(sessionData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sessions');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-md bg-red-50 p-4 text-red-800">
        <p className="font-semibold">Error</p>
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div className="rounded-lg border bg-white p-6 shadow-sm">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Session Monitor</h2>
          <p className="text-sm text-gray-500">
            {data.totalCount} active users • Last updated:{' '}
            {new Date(data.timestamp).toLocaleTimeString()}
          </p>
        </div>
        <Button onClick={fetchSessions} variant="outline">
          Refresh
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                Email
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                Name
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                Role
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                Provider
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                Created
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                Last Activity
              </th>
            </tr>
          </thead>
          <tbody>
            {data.sessions.map((session) => (
              <tr key={session.userId} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3 text-sm text-gray-900">
                  {session.email}
                </td>
                <td className="px-4 py-3 text-sm text-gray-900">
                  {session.name || '-'}
                </td>
                <td className="px-4 py-3 text-sm">
                  <span
                    className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                      session.role === 'admin' || session.role === 'super_admin'
                        ? 'bg-purple-100 text-purple-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {session.role}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-900">
                  {session.provider}
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">
                  {new Date(session.createdAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">
                  {new Date(session.lastActivity).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.sessions.length === 0 && (
        <div className="py-8 text-center text-gray-500">No active sessions</div>
      )}
    </div>
  );
}
