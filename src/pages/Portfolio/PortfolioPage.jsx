/* ============================================
   PortfolioPage — `/portfolio`
   --------------------------------------------
   The studio's own, photographed work in one editorial grid, filtered by
   category. It opens with words and a control, not a photograph — the grid
   is the picture — and it has no closing band: the last cell of the grid is
   the invitation. It replaces the old sector page (prompt 11) as the
   place that shows what the studio designs for; `/industries` forwards
   here (src/App.jsx, owner decision D-17).

     light  PortfolioHeader  eyebrow, "Selected work.", lede, "07 projects"
     light  Projects band    FilterBar (sticky from 1024 px)
                             EmptyState (only when the filter yields nothing)
                             ProjectGrid → ProjectTile × n, InviteTile last

   Everything is data: tiles, counts, chips and slugs come from
   src/data/projects.js, so adding a project there makes it appear, be
   counted and be filterable, and a category gets its chip the day it gains
   a project. The filter lives in the URL (`?category=<id>`, see
   usePortfolioFilter.js); a change replaces the history entry and keeps the
   scroll position — no page curtain, no jump.

   The page is ready as soon as it mounts (usePageReady): its first screen
   is type and controls, and the first tile's photograph fades in over its
   placeholder.
   ============================================ */

import React, { useCallback, useEffect, useRef } from 'react';
import usePageReady from '../../components/shell/transition/usePageReady';
import Section from '../../components/ui/Section/Section';
import Container from '../../components/ui/Container/Container';
import VisuallyHidden from '../../components/ui/VisuallyHidden/VisuallyHidden';
import { useMotionScope } from '../../motion';
import usePortfolioFilter, { ALL } from './usePortfolioFilter';
import PortfolioHeader from './sections/PortfolioHeader';
import FilterBar from './sections/FilterBar';
import ProjectGrid from './sections/ProjectGrid';
import EmptyState from './sections/EmptyState';
import styles from './PortfolioPage.module.css';

export const PROJECTS_TITLE_ID = 'portfolio-projects-title';

const PortfolioPage = () => {
  usePageReady();
  const filter = usePortfolioFilter();
  const { setFilter, status } = filter;
  const scope = useMotionScope();
  const barRef = useRef(null);
  const allRef = useRef(null);
  const focusAll = useRef(false);

  // "Show all work" unmounts with the empty state, so focus moves on to the
  // chip that is now pressed rather than falling back to the document.
  const showAll = useCallback(() => {
    focusAll.current = true;
    setFilter(ALL);
  }, [setFilter]);

  useEffect(() => {
    if (!focusAll.current || status !== 'all') return;
    focusAll.current = false;
    if (allRef.current) allRef.current.focus({ preventScroll: true });
  }, [status]);

  const empty = filter.projects.length === 0;
  const filterKey = filter.status === 'all' ? ALL : `${filter.status}:${filter.value}`;

  return (
    <div className={`ia ${styles.page}`}>
      <PortfolioHeader />

      <Section ref={scope} tone="light" rhythm="none" className={styles.work} aria-labelledby={PROJECTS_TITLE_ID}>
        <VisuallyHidden as="h2" id={PROJECTS_TITLE_ID}>
          Projects
        </VisuallyHidden>
        <FilterBar
          ref={barRef}
          options={filter.options}
          active={filter.active}
          onChange={setFilter}
          message={filter.message}
          allRef={allRef}
        />
        <Container>
          {empty && <EmptyState onShowAll={showAll} />}
          <ProjectGrid projects={filter.projects} filterKey={filterKey} barRef={barRef} />
        </Container>
      </Section>
    </div>
  );
};

export default PortfolioPage;
