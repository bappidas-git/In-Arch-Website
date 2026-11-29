/* ============================================
   Portfolio / 04 — the invitation tile (the page's ending)
   --------------------------------------------
   The last cell of the grid in every filter state (ProjectGrid places it):
   a forest tile, 4:5, no photograph — "An invitation", "Your space,
   *next.*" and a TextLink "Start a project" that opens the lead sheet with
   `source: portfolio-invite` and the context label "Portfolio".

   The whole tile is the button: the TextLink is a real <button>, and its
   ::after is stretched over the tile, so a press anywhere on the tile is a
   press on it — while the heading stays a heading and the button's name
   stays "Start a project". Nothing between the button and the tile may
   carry a transform (a transformed ancestor would become the containing
   block of that ::after and shrink the hit area to itself), so the tile
   rises as one block (`motion`, only while it is shown — see ProjectGrid).
   Its focus ring is drawn around the whole tile, in the light surround's
   focus colour (it sits on ivory, 3 px outside the forest). It carries
   `data-primary-cta`: while it is in view the dock steps down to its
   secondary style.
   ============================================ */

import React from 'react';
import { useModal } from '../../../context/ModalContext';
import Heading from '../../../components/ui/Heading/Heading';
import TextLink from '../../../components/ui/TextLink/TextLink';
import styles from './InviteTile.module.css';

export const INVITE_SOURCE = 'portfolio-invite';
export const INVITE_CONTEXT = { context: { label: 'Portfolio' } };

const InviteTile = ({ motion = true }) => {
  const { openLeadModal } = useModal();

  return (
    <div className={styles.ring}>
      <div className={styles.tile} data-tone="dark" data-m={motion ? 'rise' : undefined}>
        <p className={`ia-t-label ${styles.label}`}>An invitation</p>
        <div className={styles.foot}>
          <Heading as="h3" size="md" className={styles.title}>
            Your space, <em>next.</em>
          </Heading>
          <TextLink
            arrow
            className={styles.cta}
            onClick={() => openLeadModal(INVITE_SOURCE, INVITE_CONTEXT)}
            data-primary-cta=""
          >
            Start a project
          </TextLink>
        </div>
      </div>
    </div>
  );
};

export default InviteTile;
