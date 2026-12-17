import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SectionErrorBoundary, SiteHeader } from './index';

function ThrowingChild() {
  throw new Error('boom');
  return null;
}

describe('core UI primitives', () => {
  it('toggles the sign-in preview notice in SiteHeader', async () => {
    const user = userEvent.setup();
    render(<SiteHeader />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Resident Sign in' }));
    expect(screen.getByRole('status')).toHaveTextContent(
      'Google sign-in for residents & management opens in Feature 2.',
    );
  });

  it('isolates child errors in SectionErrorBoundary', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <SectionErrorBoundary fallback={<p>Section fallback</p>}>
        <ThrowingChild />
      </SectionErrorBoundary>,
    );

    expect(screen.getByText('Section fallback')).toBeInTheDocument();
    errorSpy.mockRestore();
  });
});
