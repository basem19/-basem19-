// "Selected work" 02: Wathieq, the real-estate platform. Layout lives in lib/project.mjs.
import { renderProject } from '../lib/project.mjs';

const WATHIEQ = {
  id: 'wathieq',
  name: 'Wathieq',
  url: 'wathieq.com',
  kicker: '02 — Real-estate platform',
  headline: ['From map search to a signed contract,', 'in Arabic and English.'],
  role: 'Role — the web front end and the BFF layer over a .NET API.',
  stats: [
    { value: '7', label: 'user roles' },
    { value: '~100', label: 'admin pages' },
    { value: '2', label: 'languages, RTL + LTR' },
  ],
  solved: [
    [
      'Buyers don’t trust a property deal made online.',
      'Screens for KYC checks, viewings and a tracked proposal → contract → payment flow with legal review.',
      'Every step visible to both sides.',
    ],
    [
      'Seven roles, one product.',
      'Dashboards for brokers, developers, accountants, legal, post-sale and admins, with role switching in the BFF.',
      'Each role gets exactly its own screens.',
    ],
    [
      'Listings felt like a static website.',
      'Real-time chat over SignalR, web push, an installable PWA and MapLibre map search.',
      'It feels like an app, not a page.',
    ],
  ],
  built: {
    sources: [{ title: 'Next.js app' }],
    middle: { title: 'BFF route handlers', sub: 'auth · refresh · role switch' },
    sink: { title: '.NET API' },
    notes: ['SignalR', 'R2 media'],
  },
  chips: ['Next.js 16', 'React 19', 'TypeScript', 'Tailwind 4', 'shadcn/ui', 'TanStack Query', 'Redux Toolkit', 'SignalR', 'MapLibre', 'Playwright'],
  shots: { desktop: 'wathieq-desktop.jpg', phone: 'wathieq-phone.jpg' },
};

/** Wathieq case-study panel for one theme and variant. */
export default function render({ theme, variant }) {
  return renderProject(WATHIEQ, { theme, variant });
}
