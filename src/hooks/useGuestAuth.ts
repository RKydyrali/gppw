import { useState, useEffect } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';

const STORAGE_KEY = 'fighton_guest_user_id';

export function useGuestAuth() {
  const [userId, setUserId] = useState<Id<'users'> | null>(null);
  const [isReady, setIsReady] = useState(false);

  const createGuest = useMutation(api.users.createGuest);
  const user = useQuery(api.users.getCurrentUser, userId ? { userId } : 'skip');

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      setUserId(stored as Id<'users'>);
      setIsReady(true);
    } else {
      createGuest({ name: undefined }).then((id) => {
        localStorage.setItem(STORAGE_KEY, id);
        setUserId(id);
        setIsReady(true);
      });
    }
  }, [createGuest]);

  return { userId, user, isReady };
}
