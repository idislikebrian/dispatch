import { existsSync, readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';

const sidebar = readFileSync(new URL('../components/layout/sidebar.tsx', import.meta.url), 'utf8');

const navItemsSource = sidebar.slice(sidebar.indexOf('const navItems'), sidebar.indexOf('];', sidebar.indexOf('const navItems')));
const parentSource = navItemsSource.replace(/children: \[[\s\S]*?\n    \],/g, '');
const topLevelLabels = [...parentSource.matchAll(/label: '([^']+)'/g)].map((match) => match[1]);

test('sidebar exposes exactly five operator workspaces', () => {
  assert.deepEqual(topLevelLabels, ['Office', 'Work', 'Agents', 'Content', 'Memory']);
});

test('work and agent views remain reachable as nested internal navigation', () => {
  for (const href of [
    '/dashboard/tasks',
    '/dashboard/objectives',
    '/dashboard/team',
    '/dashboard/agents',
    '/dashboard/agents/history',
    '/dashboard/quotas',
  ]) {
    assert.match(sidebar, new RegExp(`href: '${href.replaceAll('/', '\\\/')}'`));
  }
});

test('legacy workspace paths redirect to the authenticated route tree', () => {
  const redirects = {
    tasks: '/dashboard/tasks',
    objectives: '/dashboard/objectives',
    team: '/dashboard/team',
    agents: '/dashboard/agents',
    office: '/dashboard/office',
    content: '/dashboard/content',
    memory: '/dashboard/memory',
    quotas: '/dashboard/quotas',
  };

  for (const [legacy, destination] of Object.entries(redirects)) {
    const path = new URL(`../app/${legacy}/page.tsx`, import.meta.url);
    assert.equal(existsSync(path), true);
    assert.match(readFileSync(path, 'utf8'), new RegExp(`redirect\\('${destination.replaceAll('/', '\\\/')}'\\)`));
  }

  const history = new URL('../app/agents/history/page.tsx', import.meta.url);
  assert.equal(existsSync(history), true);
  assert.match(readFileSync(history, 'utf8'), /redirect\('\/dashboard\/agents\/history'\)/);
});
