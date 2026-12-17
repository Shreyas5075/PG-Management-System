'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { getBrowserSupabase } from '@/core/api/supabase/browserClient';
import { createRepositories, type Repositories } from './container';

const RepositoryContext = createContext<Repositories | null>(null);

interface RepositoryProviderProps {
  children: ReactNode;
  /**
   * Injected in tests and Storybook. Omitted in the app, where the provider
   * builds the Supabase-backed set itself.
   */
  repositories?: Repositories;
}

export function RepositoryProvider({ children, repositories }: RepositoryProviderProps) {
  const value = useMemo(
    () => repositories ?? createRepositories(getBrowserSupabase()),
    [repositories],
  );

  return <RepositoryContext.Provider value={value}>{children}</RepositoryContext.Provider>;
}

/**
 * ViewModels call this. Views must not — the import-boundary rule in
 * eslint.config.mjs blocks core/di from any views directory.
 *
 * (Note for future edits: never write a glob containing a star-slash inside a
 * block comment. It terminates the comment early and the parse error lands
 * several lines below the actual cause.)
 */
export function useRepositories(): Repositories {
  const repositories = useContext(RepositoryContext);
  if (!repositories) {
    throw new Error('useRepositories must be used within a RepositoryProvider');
  }
  return repositories;
}
