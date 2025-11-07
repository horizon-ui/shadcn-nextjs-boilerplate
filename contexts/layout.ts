import { createContext } from 'react';

interface OpenContextType {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

// TODO: Replace with your own User type when implementing authentication
type User = {
  id: string;
  email?: string;
  [key: string]: any;
} | null;

type UserDetails = { [x: string]: any } | null;

export const OpenContext = createContext<OpenContextType>(undefined);
export const UserContext = createContext<User | undefined>(undefined);
export const UserDetailsContext = createContext<UserDetails | undefined | null>(
  undefined
);
