import { existsSync, readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';

const sidebar = readFileSync(new URL('../components/layout/sidebar.tsx', import.meta.url), 'utf8');

const navItemsSource = sidebar.slice(sidebar.indexOf('const navItems'), sidebar.indexOf('];', sidebar.indexOf('const navItems')));
const parentSource = navItemsSource.replace(/children: \[[\s\S]*?\n    \],/g, '');
const topLevelLabels = [...parentSource.matchAll(/label: '([^']+)'/g)].map((match) => match[1]);

test('sidebar hides placeholder workspaces while keeping real workspaces visible', () => {
  assert.deepEqual(topLevelLabels, ['Office', 'Work', 'Agents', 'Content']);
  assert.doesNotMatch(navItemsSource, /label: 'Memory'/);
  assert.doesNotMatch(navItemsSource, /label: 'Tasks'/);
  assert.doesNotMatch(navItemsSource, /label: 'Team'/);
});

test('placeholder pages remain reachable through their stable routes', () => {
  for (const path of [
    '../app/(dashboard)/dashboard/tasks/page.tsx',
    '../app/(dashboard)/dashboard/team/page.tsx',
    '../app/(dashboard)/dashboard/memory/page.tsx',
  ]) {
    assert.equal(existsSync(new URL(path, import.meta.url)), true);
  }
});

