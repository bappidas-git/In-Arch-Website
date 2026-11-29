/* ============================================
   usePortfolioFilter — the portfolio's category filter, kept in the URL
   --------------------------------------------
   const { status, category, projects, options, active, setFilter } = usePortfolioFilter();

   The filter lives in one search parameter, `category`, whose value is a
   category id from src/data/projects.js:

     /portfolio                            → All (every project)
     /portfolio?category=modular-kitchens  → that category's projects
     /portfolio?category=landscape-outdoor-spaces
                                           → a real category with no project
                                             yet: the empty state
     /portfolio?category=nonsense          → an unknown value: the empty state

   `options` are the chips: "All" followed by only the categories that hold
   at least one project, each with its count, in the data's order. An empty
   category never gets a chip; it appears by itself the day a project is
   added to it.

   `setFilter(id)` writes the parameter with `{ replace: true, state:
   { preserveScroll: true } }`: one history entry however often the visitor
   switches, no page curtain, and ScrollManager (src/App.jsx) leaves the
   scroll position alone. Every other parameter (utm_*) is kept.

   The pure helpers are exported for the unit test.
   ============================================ */

import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { categories as allCategories, projects as allProjects } from '../../data/projects';

/** The search parameter that carries the filter. */
export const FILTER_PARAM = 'category';

/** The id of the "All" chip (never a category id, never written to the URL). */
export const ALL = 'all';

/** Navigation options for every filter change. */
export const FILTER_NAVIGATION = { replace: true, state: { preserveScroll: true } };

/**
 * The chips: "All" and every category with at least one project.
 * @returns {Array<{ id: string, title: string, count: number }>}
 */
export const filterOptions = (categories = allCategories, projects = allProjects) => [
  { id: ALL, title: 'All', count: projects.length },
  ...categories
    .map((category) => ({
      id: category.id,
      title: category.title,
      count: projects.filter((project) => project.category === category.id).length,
    }))
    .filter((option) => option.count > 0),
];

/**
 * Resolve the raw parameter value to what the page shows.
 *
 * status:
 *   'all'      — no parameter (or an empty one): every project
 *   'category' — a category with projects
 *   'empty'    — a real category that has no project yet
 *   'unknown'  — a value that names no category
 *
 * @param {string|null} value - the `category` search parameter
 * @returns {{ status: string, value: string|null, category: Object|null, projects: Array, active: string|null }}
 *   `active` is the id of the chip that is pressed (null in the empty states).
 */
export const resolveFilter = (value, categories = allCategories, projects = allProjects) => {
  if (value === null || value === undefined || value === '') {
    return { status: 'all', value: null, category: null, projects, active: ALL };
  }
  const category = categories.find((c) => c.id === value) || null;
  if (!category) {
    return { status: 'unknown', value, category: null, projects: [], active: null };
  }
  const matching = projects.filter((project) => project.category === category.id);
  return matching.length
    ? { status: 'category', value, category, projects: matching, active: category.id }
    : { status: 'empty', value, category, projects: [], active: null };
};

/**
 * The search string for a filter id, keeping every other parameter.
 * @param {URLSearchParams|string} current - the current search
 * @param {string} id - a category id, or ALL / '' / null for All
 */
export const searchFor = (current, id) => {
  const params = new URLSearchParams(current);
  if (!id || id === ALL) params.delete(FILTER_PARAM);
  else params.set(FILTER_PARAM, id);
  return params;
};

/** The live-region sentence for a resolved filter. */
export const resultMessage = (filter) => {
  const n = filter.projects.length;
  if (!n) return 'Nothing to show in this category yet.';
  const noun = n === 1 ? 'project' : 'projects';
  if (filter.status === 'all') return `Showing all ${n} ${noun}`;
  return `Showing ${n} ${noun} in ${filter.category.title}`;
};

export default function usePortfolioFilter() {
  const [searchParams, setSearchParams] = useSearchParams();
  const value = searchParams.get(FILTER_PARAM);

  const filter = useMemo(() => resolveFilter(value), [value]);
  const options = useMemo(() => filterOptions(), []);

  const setFilter = useCallback(
    (id) => setSearchParams((current) => searchFor(current, id), FILTER_NAVIGATION),
    [setSearchParams]
  );

  return { ...filter, options, setFilter, message: resultMessage(filter) };
}
