/* ============================================
   RouteFallback — the loading state of a public route (prompt 14)
   --------------------------------------------
   The Suspense fallback of every lazy public route (`lazyRoute` in
   src/App.jsx), shown inside the shell's <main> while a route chunk
   downloads. The page curtain covers most navigations, so it is mostly
   seen on a cold direct load on a slow connection — and it must never
   flash white there.

   A static skeleton that echoes how a page opens: a short label bar, two
   heading bars at display height and one 4:5 block, in the placeholder
   colour (stone on light) at 60 % opacity. No spinner, no shimmer, no
   motion. It is `aria-busy` with a visually hidden "Loading page".

   It holds a whole viewport (100svh, 100vh where svh is unknown), so on a
   tall screen the footer never shows and is then pushed away when the
   page arrives (prompt 12 measured a 0.54 layout shift from that).
   ============================================ */

import React from 'react';
import Container from '../ui/Container/Container';
import Grid, { Col } from '../ui/Grid/Grid';
import Skeleton from '../ui/Skeleton/Skeleton';
import VisuallyHidden from '../ui/VisuallyHidden/VisuallyHidden';
import styles from './RouteFallback.module.css';

export const LOADING_TEXT = 'Loading page';

const RouteFallback = () => (
  <div className={`ia ${styles.fallback}`} data-tone="light" aria-busy="true">
    <VisuallyHidden>{LOADING_TEXT}</VisuallyHidden>
    <Container>
      <Grid className={styles.grid}>
        <Col span="full" lg={{ start: 1, span: 7 }} className={styles.words}>
          <Skeleton className={styles.label} />
          <Skeleton className={styles.heading} />
          <Skeleton className={`${styles.heading} ${styles.headingShort}`} />
        </Col>
        <Col span="full" md={{ start: 3, span: 6 }} lg={{ start: 8, span: 5 }} xl={{ start: 9, span: 4 }}>
          <Skeleton ratio="4/5" className={styles.block} />
        </Col>
      </Grid>
    </Container>
  </div>
);

export default RouteFallback;
