'use client';

import { useCallback, useState } from 'react';

export type PendingPropertyAction = 'shortlist' | 'enquire' | 'book';

export interface PropertyDetailActionsState {
  selectedImageIndex: number;
  selectImage: (index: number) => void;
  promptAction: PendingPropertyAction | null;
  triggerAction: (action: PendingPropertyAction) => void;
  dismissPrompt: () => void;
}

/**
 * Coordinates interactive UI state on Property Detail.
 * Signed-out visitors click Shortlist/Enquire/Book and receive an explicit
 * sign-in prompt rather than seeing hidden buttons (Doc 03).
 */
export function usePropertyDetailActionsViewModel(): PropertyDetailActionsState {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [promptAction, setPromptAction] = useState<PendingPropertyAction | null>(null);

  const selectImage = useCallback((index: number) => {
    setSelectedImageIndex(index);
  }, []);

  const triggerAction = useCallback((action: PendingPropertyAction) => {
    setPromptAction(action);
  }, []);

  const dismissPrompt = useCallback(() => {
    setPromptAction(null);
  }, []);

  return {
    selectedImageIndex,
    selectImage,
    promptAction,
    triggerAction,
    dismissPrompt,
  };
}
