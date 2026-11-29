/* ============================================
   useProject — a case study's project, its number and its successor
   --------------------------------------------
   const entry = useProject(slug);
   // → { project, index, number, next } or null for an unknown slug

   - `project`  the entry in src/data/projects.js
   - `index`    its 0-based position in the data (the portfolio order)
   - `number`   index + 1: the "01 — Interior Design" eyebrow, the same
                number the portfolio tiles show
   - `next`     the project after it, wrapping from the last to the first,
                so following "Next project" visits all seven and returns

   `projectEntry` is the same lookup as a plain function (tests, SEO).
   ============================================ */

import { useMemo } from 'react';
import { projects as allProjects } from '../../data/projects';

/** The entry for `slug` in `list`, or null. */
export const projectEntry = (slug, list = allProjects) => {
  if (typeof slug !== 'string' || !slug) return null;
  const index = list.findIndex((p) => p.slug === slug);
  if (index < 0) return null;
  return {
    project: list[index],
    index,
    number: index + 1,
    next: list[(index + 1) % list.length],
  };
};

export default function useProject(slug) {
  return useMemo(() => projectEntry(slug), [slug]);
}
