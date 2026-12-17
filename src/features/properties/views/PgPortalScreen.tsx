'use client';

import type { ReactElement } from 'react';
import { usePropertyDetailActionsViewModel } from '../viewmodels/usePropertyDetailActionsViewModel';
import { usePgPortalViewModel, type PgPortalInitialData } from '../viewmodels/usePgPortalViewModel';
import { PgPortalView } from './PgPortalView';

interface PgPortalScreenProps {
  initial?: PgPortalInitialData;
}

export function PgPortalScreen({ initial }: PgPortalScreenProps): ReactElement {
  const vm = usePgPortalViewModel(initial);
  const actions = usePropertyDetailActionsViewModel();

  return (
    <PgPortalView
      status={vm.status}
      activeSlug={vm.activeSlug}
      branches={vm.branches}
      detail={vm.detail}
      filteredRooms={vm.filteredRooms}
      roomsCountLabel={vm.roomsCountLabel}
      roomFilters={vm.roomFilters}
      hasActiveRoomFilter={vm.hasActiveRoomFilter}
      isSwitchingBranch={vm.isSwitchingBranch}
      errorMessageKey={vm.errorMessageKey}
      selectedImageIndex={actions.selectedImageIndex}
      promptAction={actions.promptAction}
      promptTargetLabel={actions.promptTargetLabel}
      onSelectBranch={vm.selectBranch}
      onSelectRoomFilter={vm.selectRoomFilter}
      onResetRoomFilter={vm.resetRoomFilter}
      onSelectImage={actions.selectImage}
      onTriggerAction={actions.triggerAction}
      onDismissPrompt={actions.dismissPrompt}
      onRetry={vm.retry}
    />
  );
}
