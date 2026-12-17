'use client';

import { useCallback, useState } from 'react';

export type PendingPropertyAction = 'shortlist' | 'enquire' | 'book';

export interface PropertyDetailActionsState {
  selectedImageIndex: number;
  selectImage: (index: number) => void;
  promptAction: PendingPropertyAction | null;
  promptTargetLabel: string | null;
  triggerAction: (action: PendingPropertyAction, targetLabel?: string) => void;
  dismissPrompt: () => void;
}

/**
 * Coordinates interactive UI state on Shree Swami Samarth Krupa PG views.
 * Signed-out visitors click Shortlist/Schedule Visit/Book Bed and receive
 * an explicit sign-in prompt rather than seeing hidden buttons (Doc 03).
 */
export function usePropertyDetailActionsViewModel(): PropertyDetailActionsState {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [promptAction, setPromptAction] = useState<PendingPropertyAction | null>(null);
  const [promptTargetLabel, setPromptTargetLabel] = useState<string | null>(null);

  const selectImage = useCallback((index: number) => {
    setSelectedImageIndex(index);
  }, []);

  const triggerAction = useCallback((action: PendingPropertyAction, targetLabel?: string) => {
    setPromptAction(action);
    setPromptTargetLabel(targetLabel ?? null);
  }, []);

  const dismissPrompt = useCallback(() => {
    setPromptAction(null);
    setPromptTargetLabel(null);
  }, []);

  return {
    selectedImageIndex,
    selectImage,
    promptAction,
    promptTargetLabel,
    triggerAction,
    dismissPrompt,
  };
}
