/* ============================================
   Interior Design / 04 — Interior projects (#projects)
   --------------------------------------------
   The three projects whose photographs have not appeared higher on this
   page (src/data/interiors.js → interiorProjectSlugs), as tiles with their
   4:5 covers, each linking to its case study. The other four are reached
   from the room stories above, so all seven are one tap away from here.
   Each tile shows its portfolio number, its category and its title — no
   location, year, area or client.

   - Phones: one column.
   - From 768 px: three across, offset 0 / 96 / 48 px (tablet: on three
     equal columns; desktop: four of the twelve columns each).

   Motion: the heading rises line by line; the tiles open with a shutter
   and their captions rise.
   ============================================ */

import React from 'react';
import { interiorProjectSlugs } from '../../../data/interiors';
import { getCategory, getProject, projects } from '../../../data/projects';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Eyebrow from '../../../components/ui/Eyebrow/Eyebrow';
import Heading from '../../../components/ui/Heading/Heading';
import ProjectTile from '../../../components/ui/ProjectTile/ProjectTile';
import TextLink from '../../../components/ui/TextLink/TextLink';
import { devWarn } from '../../../components/ui/_shared/dev';
import { useMotionScope } from '../../../motion';
import styles from './InteriorProjects.module.css';

export const PROJECTS_TITLE_ID = 'interiors-projects-title';

// The content column on phones; a third of it from 768 px (485 px at the
// 1680 px cap — measured; it was given as 433).
const TILE_SIZES = '(min-width: 1920px) 485px, (min-width: 768px) 30vw, calc(100vw - 40px)';

/** The tiles: each listed project that exists, with its portfolio number. */
export const interiorTiles = (slugs = interiorProjectSlugs) =>
  slugs
    .map((slug) => {
      const project = getProject(slug);
      if (!project) {
        devWarn(`InteriorProjects: no project "${slug}" in src/data/projects.js.`);
        return null;
      }
      const category = getCategory(project.category);
      return {
        slug: project.slug,
        to: `/portfolio/${project.slug}`,
        title: project.title,
        category: category ? category.title : '',
        index: projects.indexOf(project) + 1,
        image: project.cover.tall,
      };
    })
    .filter(Boolean);

const InteriorProjects = () => {
  const scope = useMotionScope();
  const tiles = interiorTiles();

  return (
    <Section ref={scope} tone="paper" id="projects" className={styles.projects} aria-labelledby={PROJECTS_TITLE_ID}>
      <Container>
        <header className={styles.header}>
          <Eyebrow index={4} className={styles.eyebrow}>
            Interior projects
          </Eyebrow>
          <Heading as="h2" size="lg" lines id={PROJECTS_TITLE_ID}>
            Rooms we have <em>designed.</em>
          </Heading>
        </header>

        <ul className={styles.tiles}>
          {tiles.map((tile) => (
            <li key={tile.slug} className={styles.item}>
              <ProjectTile
                to={tile.to}
                image={tile.image}
                ratio="4/5"
                sizes={TILE_SIZES}
                index={tile.index}
                category={tile.category}
                title={tile.title}
                reveal
                rise
              />
            </li>
          ))}
        </ul>

        <div className={styles.more} data-m="rise">
          <TextLink to="/portfolio" arrow>
            Open the portfolio — all seven projects
          </TextLink>
        </div>
      </Container>
    </Section>
  );
};

export default InteriorProjects;
