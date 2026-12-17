import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { usePropertyDetailActionsViewModel } from './usePropertyDetailActionsViewModel';

describe('usePropertyDetailActionsViewModel', () => {
  it('switches selected gallery image index and toggles sign-in action prompt', () => {
    const { result } = renderHook(() => usePropertyDetailActionsViewModel());

    expect(result.current.selectedImageIndex).toBe(0);
    expect(result.current.promptAction).toBeNull();

    act(() => {
      result.current.selectImage(2);
      result.current.triggerAction('enquire');
    });

    expect(result.current.selectedImageIndex).toBe(2);
    expect(result.current.promptAction).toBe('enquire');

    act(() => {
      result.current.dismissPrompt();
    });

    expect(result.current.promptAction).toBeNull();
  });
});
