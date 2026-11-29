/* ============================================
   ProjectPage — `/portfolio/:slug`, one case study
   --------------------------------------------
   One template for all seven projects. It reads as a photo essay with a
   facts rail and ends by leading into the next project:

     dark   ProjectCover     the project's photograph, full-bleed, title at
                             the bottom (h1)
     light  ProjectFacts     the two-sentence summary and the facts rail
     sand   ProjectGallery   every photograph (1, 2 or 3), each opening the
                             lightbox
     light  ProjectDetails   the square texture swatches — only when the
                             project has `swatches`
     light  ProjectEnquiry   one quiet line: "Planning something similar?"
     dark   NextProject      the next project's cover as one full-bleed link

   Everything shown comes from src/data/projects.js: the photographs, the
   category, the project type, the scope and the design focus. Location,
   area, year and client are empty for every project today, so the facts
   rail does not show them at all; they appear by themselves the day the
   data gains them.

   An unknown slug renders the site's not-found content (the component the
   `*` route uses) inside this route — never a silent redirect — and
   SEOHead resolves it to `pages.notFound` (noindex, no canonical, no
   schemas).

   The page tells the transition it is ready once the cover photograph has
   loaded (the provider never waits longer than 1200 ms), so the curtain
   lifts onto a finished first screen. The route element is keyed by
   pathname (PublicLayout), so going from one case study to the next mounts
   a fresh page.
   ============================================ */

import React, { useCallback, useState } from 'react';
import { useParams } from 'react-router-dom';
import usePageReady from '../../components/shell/transition/usePageReady';
import { getCategory } from '../../data/projects';
import NotFoundPage from '../NotFound/NotFoundPage';
import useProject from './useProject';
import ProjectCover from './sections/ProjectCover';
import ProjectFacts from './sections/ProjectFacts';
import ProjectGallery from './sections/ProjectGallery';
import ProjectDetails from './sections/ProjectDetails';
import ProjectEnquiry from './sections/ProjectEnquiry';
import NextProject from './sections/NextProject';
import styles from './ProjectPage.module.css';

/** The category's visible title ("Interior Design"), or '' if unknown. */
export const categoryTitle = (project) => (getCategory(project.category) || {}).title || '';

const ProjectPage = () => {
  const { slug } = useParams();
  const entry = useProject(slug);
  const [coverReady, setCoverReady] = useState(false);
  const onCoverReady = useCallback(() => setCoverReady(true), []);

  // An unknown slug has no cover to wait for.
  usePageReady(entry ? coverReady : true);

  if (!entry) return <NotFoundPage />;

  const { project, number, next } = entry;
  const category = categoryTitle(project);

  return (
    <div className={`ia ${styles.page}`} data-project={project.slug}>
      <ProjectCover project={project} number={number} category={category} onReady={onCoverReady} />
      <ProjectFacts project={project} category={category} />
      <ProjectGallery project={project} />
      <ProjectDetails project={project} />
      <ProjectEnquiry project={project} />
      <NextProject project={next} />
    </div>
  );
};

export default ProjectPage;
