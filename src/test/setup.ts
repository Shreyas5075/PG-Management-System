import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Default unit tests to the fake driver unless explicitly overridden by a test.
process.env.NEXT_PUBLIC_DATA_DRIVER ??= 'fake';

afterEach(() => {
  cleanup();
});
