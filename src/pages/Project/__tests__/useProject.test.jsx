/* ============================================
   Case study (prompt 12): useProject — slug → project, number, successor
   ============================================ */

import { renderHook } from '@testing-library/react';
import { projects } from '../../../data/projects';
import useProject, { projectEntry } from '../useProject';

describe('useProject', () => {
  test('returns the project, its index and number, and its successor', () => {
    const { result } = renderHook(() => useProject('panelled-living-hall'));
    const i = projects.findIndex((p) => p.slug === 'panelled-living-hall');
    expect(result.current.project).toBe(projects[i]);
    expect(result.current.index).toBe(i);
    expect(result.current.number).toBe(i + 1);
    expect(result.current.next).toBe(projects[i + 1]);
  });

  test('every project resolves, in data order', () => {
    projects.forEach((p, i) => {
      const entry = projectEntry(p.slug);
      expect(entry.project).toBe(p);
      expect(entry.index).toBe(i);
    });
  });

  test('wraps from the last project to the first', () => {
    const last = projects[projects.length - 1];
    const { result } = renderHook(() => useProject(last.slug));
    expect(result.current.next).toBe(projects[0]);
  });

  test('following "next" visits every project once and returns to the first', () => {
    const seen = [];
    let slug = projects[0].slug;
    for (let step = 0; step < projects.length; step += 1) {
      seen.push(slug);
      slug = projectEntry(slug).next.slug;
    }
    expect(new Set(seen).size).toBe(projects.length);
    expect(slug).toBe(projects[0].slug);
  });

  test('returns null for an unknown, empty or missing slug', () => {
    ['does-not-exist', 'Prayer-Units', '', undefined, null].forEach((slug) => {
      const { result } = renderHook(() => useProject(slug));
      expect(result.current).toBeNull();
    });
  });

  test('is stable across renders for the same slug', () => {
    const { result, rerender } = renderHook(({ slug }) => useProject(slug), { initialProps: { slug: 'ivory-kitchen' } });
    const first = result.current;
    rerender({ slug: 'ivory-kitchen' });
    expect(result.current).toBe(first);
    rerender({ slug: 'prayer-units' });
    expect(result.current.project.slug).toBe('prayer-units');
  });
});
