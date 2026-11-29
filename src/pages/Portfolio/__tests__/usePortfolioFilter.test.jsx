/* ============================================
   usePortfolioFilter (prompt 11): slug ↔ category, All, the empty states,
   and how a change is written to the URL
   ============================================ */

import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigationType } from 'react-router-dom';
import { categories, projects } from '../../../data/projects';
import usePortfolioFilter, {
  ALL,
  FILTER_NAVIGATION,
  FILTER_PARAM,
  filterOptions,
  resolveFilter,
  resultMessage,
  searchFor,
} from '../usePortfolioFilter';

describe('resolveFilter', () => {
  test('no parameter, or an empty one, is All', () => {
    [null, undefined, ''].forEach((value) => {
      const filter = resolveFilter(value);
      expect(filter.status).toBe('all');
      expect(filter.active).toBe(ALL);
      expect(filter.projects).toEqual(projects);
    });
  });

  test('every category id maps to its category and only its projects', () => {
    categories.forEach((category) => {
      const filter = resolveFilter(category.id);
      expect(filter.category).toBe(category);
      expect(filter.projects.every((p) => p.category === category.id)).toBe(true);
      expect(filter.projects).toHaveLength(projects.filter((p) => p.category === category.id).length);
    });
  });

  test('today: Interior Design holds 4 projects and Modular Kitchens 3', () => {
    expect(resolveFilter('interior-design')).toMatchObject({ status: 'category', active: 'interior-design' });
    expect(resolveFilter('interior-design').projects).toHaveLength(4);
    expect(resolveFilter('modular-kitchens').projects).toHaveLength(3);
  });

  test('a real category without projects is the empty state, with no chip pressed', () => {
    const filter = resolveFilter('landscape-outdoor-spaces');
    expect(filter.status).toBe('empty');
    expect(filter.category.title).toBe('Landscape & Outdoor Spaces');
    expect(filter.projects).toEqual([]);
    expect(filter.active).toBeNull();
  });

  test('an unknown value is the empty state, with no chip pressed', () => {
    ['nonsense', 'Modular-Kitchens', 'all'].forEach((value) => {
      const filter = resolveFilter(value);
      expect(filter.status).toBe('unknown');
      expect(filter.projects).toEqual([]);
      expect(filter.active).toBeNull();
    });
  });
});

describe('filterOptions', () => {
  test('All first, then only the categories that hold a project, with counts', () => {
    expect(filterOptions().map((o) => [o.title, o.count])).toEqual([
      ['All', 7],
      ['Interior Design', 4],
      ['Modular Kitchens', 3],
    ]);
  });

  test('a category gains its chip as soon as it holds a project', () => {
    const extra = { slug: 'x', category: 'landscape-outdoor-spaces' };
    const options = filterOptions(categories, [...projects, extra]);
    expect(options[0]).toMatchObject({ id: ALL, count: 8 });
    expect(options.find((o) => o.id === 'landscape-outdoor-spaces')).toMatchObject({ count: 1 });
  });
});

describe('searchFor and resultMessage', () => {
  test('All removes the parameter; a category sets it; other parameters stay', () => {
    expect(searchFor('?utm_source=test', 'modular-kitchens').toString()).toBe(
      'utm_source=test&category=modular-kitchens'
    );
    expect(searchFor('?category=modular-kitchens&utm_source=test', ALL).toString()).toBe('utm_source=test');
    expect(searchFor('?category=nonsense', null).toString()).toBe('');
  });

  test('the live region sentences', () => {
    expect(resultMessage(resolveFilter(null))).toBe('Showing all 7 projects');
    expect(resultMessage(resolveFilter('modular-kitchens'))).toBe('Showing 3 projects in Modular Kitchens');
    expect(resultMessage(resolveFilter('nonsense'))).toBe('Nothing to show in this category yet.');
    expect(resultMessage({ status: 'category', category: { title: 'X' }, projects: [{}] })).toBe(
      'Showing 1 project in X'
    );
  });
});

describe('usePortfolioFilter', () => {
  let api;
  const Probe = () => {
    api = usePortfolioFilter();
    const location = useLocation();
    const type = useNavigationType();
    return (
      <output data-testid="probe">
        {JSON.stringify({ search: location.search, state: location.state, type, status: api.status })}
      </output>
    );
  };
  const read = () => JSON.parse(screen.getByTestId('probe').textContent);

  const renderAt = (url) =>
    render(
      <MemoryRouter initialEntries={['/', url]} initialIndex={1}>
        <Probe />
      </MemoryRouter>
    );

  test('reads the parameter on load', () => {
    renderAt(`/portfolio?${FILTER_PARAM}=modular-kitchens`);
    expect(api.status).toBe('category');
    expect(api.projects).toHaveLength(3);
    expect(api.message).toBe('Showing 3 projects in Modular Kitchens');
  });

  test('setFilter replaces the entry, keeps other parameters and asks to keep the scroll', () => {
    renderAt('/portfolio?utm_source=test');
    expect(read().status).toBe('all');

    act(() => api.setFilter('interior-design'));
    expect(read()).toEqual({
      search: '?utm_source=test&category=interior-design',
      state: FILTER_NAVIGATION.state,
      type: 'REPLACE',
      status: 'category',
    });

    act(() => api.setFilter(ALL));
    expect(read().search).toBe('?utm_source=test');
    expect(read().status).toBe('all');
    expect(read().type).toBe('REPLACE');
  });

  test('an unknown value resolves to the empty state until cleared', () => {
    renderAt('/portfolio?category=nonsense');
    expect(api.status).toBe('unknown');
    expect(api.active).toBeNull();
    act(() => api.setFilter(ALL));
    expect(read().search).toBe('');
    expect(api.status).toBe('all');
  });
});
