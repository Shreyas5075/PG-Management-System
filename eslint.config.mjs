// @ts-check
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import importPlugin from 'eslint-plugin-import';
import reactHooks from 'eslint-plugin-react-hooks';
import next from '@next/eslint-plugin-next';
import prettier from 'eslint-config-prettier';

/**
 * Layering: View → ViewModel → Repository → Data source.
 * A layer may import only from the layer directly below it.
 *
 * These rules are the enforcement. Section 13 says a View importing the
 * Supabase client should fail CI; that is rule group 2 below.
 */
const LAYER_ZONES = [
  // --- 1. Views may not reach past their ViewModel -----------------------
  {
    target: './src/features/*/views/**',
    from: './src/features/*/repositories/**',
    message: 'Views must not import repositories. Go through the feature ViewModel.',
  },
  {
    target: './src/features/*/views/**',
    from: './src/core/api',
    message: 'Views must not import the data source layer. Go through the feature ViewModel.',
  },
  {
    target: './src/features/*/views/**',
    from: './src/core/di',
    message: 'Views must not resolve repositories. Accept props from the ViewModel instead.',
  },

  // --- 2. ViewModels may not skip the repository ------------------------
  {
    target: './src/features/*/viewmodels/**',
    from: './src/core/api',
    message: 'ViewModels must talk to repositories, never to the data source directly.',
  },

  // --- 3. Repositories may not depend upwards ---------------------------
  {
    target: './src/features/*/repositories/**',
    from: './src/features/*/viewmodels/**',
    message: 'Repositories must not import ViewModels. Dependencies point downward only.',
  },
  {
    target: './src/features/*/repositories/**',
    from: './src/features/*/views/**',
    message: 'Repositories must not import Views.',
  },

  // --- 4. core/ is infrastructure and must not know about features ------
  // core/di is the deliberate exception: it is the composition root and is
  // therefore allowed to import concrete repositories.
  {
    target: [
      './src/core/api',
      './src/core/errors',
      './src/core/hooks',
      './src/core/ui',
      './src/lib',
    ],
    from: './src/features',
    message: 'core/ and lib/ are feature-agnostic. Only core/di may wire concrete features.',
  },
  {
    target: './src/lib',
    from: ['./src/core', './src/app'],
    message: 'lib/ holds pure utilities and must not depend on app or core modules.',
  },

  // --- 5. Routes stay thin ----------------------------------------------
  {
    target: './src/app',
    from: './src/features/*/repositories/**',
    message: 'Route files compose Views. They must not construct repositories.',
  },
];

/** Role and lifecycle literals that must not be compared against inside a View. */
const DOMAIN_STATE_LITERALS = [
  'seeker',
  'owner',
  'admin',
  'draft',
  'pending_review',
  'active',
  'suspended',
  'pending',
  'approved',
  'rejected',
  'cancelled',
  'ended',
  'created',
  'paid',
  'failed',
  'refunded',
].join('|');

export default defineConfig(
  { ignores: ['.next/**', 'node_modules/**', 'coverage/**', 'playwright-report/**', 'supabase/functions/**'] },

  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,

  {
    languageOptions: {
      parserOptions: {
        // allowDefaultProject lets the flat config and postcss config be linted
        // without adding .mjs files to tsconfig's include.
        projectService: {
          allowDefaultProject: ['eslint.config.mjs', 'postcss.config.mjs'],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      import: importPlugin,
      'react-hooks': reactHooks,
      '@next/next': next,
    },
    settings: {
      'import/resolver': { typescript: { project: './tsconfig.json' } },
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...next.configs['core-web-vitals'].rules,

      'import/no-restricted-paths': ['error', { basePath: '.', zones: LAYER_ZONES }],

      // Section 1: no `any`, no dead code.
      '@typescript-eslint/no-explicit-any': 'error',
      // Interpolating a number into a message string is intentional, not a bug.
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/no-unsafe-assignment': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-console': ['error', { allow: ['warn', 'error'] }],

      // Section 13: the Supabase driver is reachable from exactly one directory.
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@supabase/supabase-js',
              message:
                'Only src/core/api/ may import the Supabase driver. Need the type? Import it from @/core/api/supabase/types.',
            },
            {
              name: '@supabase/ssr',
              message: 'Only src/core/api/ may create Supabase clients.',
            },
          ],
        },
      ],

      // Section 6: the service role key must never appear in client code.
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Identifier[name=/SERVICE_ROLE/i]',
          message:
            'The service role key belongs to Edge Function environments only. Referencing it under src/ is a build failure.',
        },
      ],
    },
  },

  // core/api is the one place the driver may be imported.
  {
    files: ['src/core/api/**/*.ts', 'src/core/api/**/*.tsx'],
    rules: { 'no-restricted-imports': 'off' },
  },

  /**
   * Section 13, second acceptance criterion, made enforceable.
   *
   * The criterion as written ("no component contains a conditional based on
   * user role or booking state") would also outlaw `{state.canApprove && ...}`,
   * which is exactly the pattern we want. What actually matters is that a View
   * never compares against a domain literal — that decision belongs upstream.
   * See docs/adr/0005.
   */
  {
    files: ['src/features/*/views/**/*.tsx', 'src/core/ui/**/*.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: `BinaryExpression[operator=/^[!=]==?$/] > Literal[value=/^(${DOMAIN_STATE_LITERALS})$/]`,
          message:
            'Views must not branch on a role or status literal. Expose a boolean flag from the ViewModel instead.',
        },
        {
          selector: 'Identifier[name=/SERVICE_ROLE/i]',
          message: 'The service role key must never appear in client code.',
        },
      ],
    },
  },

  // Tests may reach anywhere and may use fixtures freely.
  {
    files: ['**/*.test.ts', '**/*.test.tsx', 'src/test/**/*', 'e2e/**/*'],
    rules: {
      'import/no-restricted-paths': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },

  prettier,
);
