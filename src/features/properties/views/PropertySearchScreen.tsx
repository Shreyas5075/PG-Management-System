'use client';

import type { ReactElement } from 'react';
import { usePropertySearchViewModel } from '../viewmodels/usePropertySearchViewModel';
import { PropertySearchView } from './PropertySearchView';

export function PropertySearchScreen(): ReactElement {
  const vm = usePropertySearchViewModel();
  return <PropertySearchView vm={vm} />;
}
