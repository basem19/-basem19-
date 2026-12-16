// "Selected work" 01: Sama, the retail operations platform. Layout lives in lib/project.mjs.
import { renderProject } from '../lib/project.mjs';

const SAMA = {
  id: 'sama',
  name: 'Sama',
  url: 'samacomp.net',
  kicker: '01 — Retail operations platform',
  headline: ['The system a multi-branch electronics store', 'runs its whole day on.'],
  headlineMobile: ['The system a multi-branch', 'electronics store runs its', 'whole day on.'],
  role: 'Role — built end to end: product, front end, back end, deploys.',
  stats: [
    { value: '25', label: 'backend modules' },
    { value: '170', label: 'data models' },
    { value: '~585', label: 'API test files' },
    { value: '~200', label: 'web test files' },
  ],
  solved: [
    [
      'The till stopped when the internet dropped.',
      'Offline-first POS: every sale queues in IndexedDB behind a service worker and syncs itself when the connection returns.',
      'The shop never stops selling.',
    ],
    [
      'Reports disagreed by a piastre.',
      'A double-entry ledger, money stored as integer piastres, average-cost stock.',
      'Books that always balance.',
    ],
    [
      'One bad deploy could freeze every branch.',
      '~585 API test files on real PostgreSQL, expand-only migrations, health checks with automatic rollback.',
      'Ships often, without stopping sales.',
    ],
  ],
  built: {
    sources: [{ title: 'Storefront' }, { title: 'Office + POS (offline)' }],
    middle: { title: 'Fastify API' },
    sink: { title: 'PostgreSQL · Redis · R2' },
    notes: ['pg-boss jobs', 'QZ Tray printing'],
  },
  chips: ['Next.js 15', 'React 19', 'TypeScript', 'Fastify 5', 'Prisma 6', 'PostgreSQL 16', 'Redis', 'Zustand', 'Vitest', 'Playwright'],
  shots: { desktop: 'sama-desktop.jpg', phone: 'sama-phone.jpg' },
};

/** Sama case-study panel for one theme and variant. */
export default function render({ theme, variant }) {
  return renderProject(SAMA, { theme, variant });
}
