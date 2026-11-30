/* ============================================
   AdminIcon — the admin's line glyphs
   --------------------------------------------
   <AdminIcon name="leads" size={18} />
   <AdminIcon name="refresh" title="Refresh" />   (meaningful on its own)

   The admin's own glyphs drawn the way the kit's are (src/components/ui/
   Icon/Icon.jsx): a 24 px grid, a 1.5 px round-capped stroke in
   currentColor that stays 1.5 px at every size (non-scaling stroke). Every
   kit glyph is available too, under its kit name (arrow-left, close, menu,
   phone, mail, check, alert, info, chevron-down …).

   They replace the Iconify icons the previous admin fetched from
   api.iconify.design at run time: nothing is requested, and the admin
   speaks the same line language as the public site.

   Decorative by default (aria-hidden). Prefer an accessible name on the
   control that holds the icon; pass `title` only when the icon is the sole
   content of something that needs a name.

   Also here: CheckboxGlyph and the small adapters the MUI theme uses to put
   these glyphs inside MUI components (select chevron, sort arrow,
   pagination arrows, chip delete, alert icons).
   ============================================ */

import React, { forwardRef } from 'react';
import { GLYPHS as KIT_GLYPHS } from '../../components/ui/Icon/Icon';
import styles from './AdminIcon.module.css';

const p = (d) => ({ d });
const circle = (cx, cy, r) => ({ circle: [cx, cy, r] });
const dot = (cx, cy, r = 0.9) => ({ dot: [cx, cy, r] });

/** Tray shared by download and upload. */
const TRAY = 'M4.5 15.5V18C4.5 18.83 5.17 19.5 6 19.5H18C18.83 19.5 19.5 18.83 19.5 18V15.5';

export const ADMIN_GLYPHS = {
  // Navigation
  overview: [
    p('M4.5 4.5H10.5V11.5H4.5Z'),
    p('M13.5 4.5H19.5V8.5H13.5Z'),
    p('M13.5 11.5H19.5V19.5H13.5Z'),
    p('M4.5 14.5H10.5V19.5H4.5Z'),
  ],
  leads: [
    circle(9, 8.5, 3.25),
    p('M3.75 19.25C3.75 16.35 6.1 14 9 14C11.9 14 14.25 16.35 14.25 19.25'),
    p('M15.25 5.6C16.65 5.95 17.7 7.2 17.7 8.7C17.7 10.2 16.65 11.45 15.25 11.8'),
    p('M17 14.3C18.95 14.95 20.25 16.85 20.25 19.25'),
  ],
  guide: [
    p('M12 6.75C10.6 5.6 8.6 5 5.25 5H4.5V17.75H5.25C8.6 17.75 10.6 18.35 12 19.5C13.4 18.35 15.4 17.75 18.75 17.75H19.5V5H18.75C15.4 5 13.4 5.6 12 6.75Z'),
    p('M12 6.75V19.5'),
  ],
  logout: [
    p('M9.5 4.5H6C5.17 4.5 4.5 5.17 4.5 6V18C4.5 18.83 5.17 19.5 6 19.5H9.5'),
    p('M15.5 8L19.5 12L15.5 16'),
    p('M19.5 12H9.5'),
  ],

  // Actions
  refresh: [p('M19.25 12A7.25 7.25 0 1 1 17.94 7.84'), p('M18.5 4.25V8.25H14.5')],
  download: [p('M12 4.5V14.5'), p('M8 10.5L12 14.5L16 10.5'), p(TRAY)],
  upload: [p('M12 14.5V4.5'), p('M8 8.5L12 4.5L16 8.5'), p(TRAY)],
  view: [
    p('M2.75 12C4.6 8.1 8 5.75 12 5.75C16 5.75 19.4 8.1 21.25 12C19.4 15.9 16 18.25 12 18.25C8 18.25 4.6 15.9 2.75 12Z'),
    circle(12, 12, 3),
  ],
  hide: [
    p('M10.1 6C10.7 5.85 11.35 5.75 12 5.75C16 5.75 19.4 8.1 21.25 12C20.7 13.15 20 14.2 19.15 15.1'),
    p('M16.6 16.75C15.25 17.7 13.7 18.25 12 18.25C8 18.25 4.6 15.9 2.75 12C3.75 9.9 5.25 8.25 7.1 7.2'),
    p('M9.9 9.9C9.35 10.45 9 11.2 9 12C9 13.66 10.34 15 12 15C12.8 15 13.55 14.65 14.1 14.1'),
    p('M4.5 4.5L19.5 19.5'),
  ],
  trash: [
    p('M4.5 6.5H19.5'),
    p('M9.5 6.5V4.75C9.5 4.34 9.84 4 10.25 4H13.75C14.16 4 14.5 4.34 14.5 4.75V6.5'),
    p('M6.5 6.5L7.35 18.6C7.41 19.12 7.85 19.5 8.37 19.5H15.63C16.15 19.5 16.59 19.12 16.65 18.6L17.5 6.5'),
    p('M10.25 10.25V15.75'),
    p('M13.75 10.25V15.75'),
  ],
  search: [circle(10.75, 10.75, 6.25), p('M15.25 15.25L19.75 19.75')],
  more: [dot(12, 5.75, 1.25), dot(12, 12, 1.25), dot(12, 18.25, 1.25)],
  swap: [p('M7.5 4.5L4.5 7.5L7.5 10.5'), p('M4.5 7.5H17.5'), p('M16.5 13.5L19.5 16.5L16.5 19.5'), p('M19.5 16.5H6.5')],

  // Content
  calendar: [
    p('M5.5 6H18.5C19.05 6 19.5 6.45 19.5 7V18.5C19.5 19.05 19.05 19.5 18.5 19.5H5.5C4.95 19.5 4.5 19.05 4.5 18.5V7C4.5 6.45 4.95 6 5.5 6Z'),
    p('M4.5 10.5H19.5'),
    p('M8.5 4V7.5'),
    p('M15.5 4V7.5'),
  ],
  user: [circle(12, 8.75, 3.75), p('M4.75 19.75C4.75 16.3 8 13.75 12 13.75C16 13.75 19.25 16.3 19.25 19.75')],
  enquiry: [
    p('M9 4.75H6.5C5.67 4.75 5 5.42 5 6.25V19C5 19.83 5.67 20.5 6.5 20.5H17.5C18.33 20.5 19 19.83 19 19V6.25C19 5.42 18.33 4.75 17.5 4.75H15'),
    p('M9.75 3.5H14.25C14.66 3.5 15 3.84 15 4.25V5.75C15 6.16 14.66 6.5 14.25 6.5H9.75C9.34 6.5 9 6.16 9 5.75V4.25C9 3.84 9.34 3.5 9.75 3.5Z'),
    p('M8.75 11H15.25'),
    p('M8.75 14.75H13.25'),
  ],
  note: [
    p('M14 4H6.5C5.67 4 5 4.67 5 5.5V18.5C5 19.33 5.67 20 6.5 20H17.5C18.33 20 19 19.33 19 18.5V9L14 4Z'),
    p('M14 4V9H19'),
    p('M8.5 13H15.5'),
    p('M8.5 16.25H13'),
  ],
  timeline: [dot(5.5, 7, 1.25), p('M9 7H19'), dot(5.5, 12, 1.25), p('M9 12H19'), dot(5.5, 17, 1.25), p('M9 17H15')],
  globe: [
    circle(12, 12, 8.25),
    p('M3.75 12H20.25'),
    p('M12 3.75C14.2 6 15.4 8.9 15.4 12C15.4 15.1 14.2 18 12 20.25C9.8 18 8.6 15.1 8.6 12C8.6 8.9 9.8 6 12 3.75Z'),
  ],
  database: [
    p('M19.25 6.5C19.25 7.88 16 9 12 9C8 9 4.75 7.88 4.75 6.5C4.75 5.12 8 4 12 4C16 4 19.25 5.12 19.25 6.5Z'),
    p('M4.75 6.5V17.5C4.75 18.88 8 20 12 20C16 20 19.25 18.88 19.25 17.5V6.5'),
    p('M4.75 12C4.75 13.38 8 14.5 12 14.5C16 14.5 19.25 13.38 19.25 12'),
  ],
  deploy: [
    p('M7.5 18.5H6.75C4.68 18.5 3 16.82 3 14.75C3 12.85 4.4 11.3 6.22 11.04C6.73 8.17 9.24 6 12.25 6C15.13 6 17.55 8 18.18 10.69C19.83 11.08 21 12.56 21 14.3C21 16.6 19.3 18.5 17.13 18.5H16.5'),
    p('M12 11.5V19.5'),
    p('M9 14.5L12 11.5L15 14.5'),
  ],
  code: [p('M8.5 7.5L4 12L8.5 16.5'), p('M15.5 7.5L20 12L15.5 16.5'), p('M13.25 5.5L10.75 18.5')],
  lock: [
    p('M6.5 10.5H17.5C18.33 10.5 19 11.17 19 12V19C19 19.83 18.33 20.5 17.5 20.5H6.5C5.67 20.5 5 19.83 5 19V12C5 11.17 5.67 10.5 6.5 10.5Z'),
    p('M8 10.5V7.75C8 5.54 9.79 3.75 12 3.75C14.21 3.75 16 5.54 16 7.75V10.5'),
    p('M12 14.5V16.5'),
  ],
  inbox: [
    p('M4.5 13.5L6.75 6.2C6.95 5.5 7.6 5 8.33 5H15.67C16.4 5 17.05 5.5 17.25 6.2L19.5 13.5V18C19.5 18.83 18.83 19.5 18 19.5H6C5.17 19.5 4.5 18.83 4.5 18V13.5Z'),
    p('M4.5 13.5H9L10.25 15.5H13.75L15 13.5H19.5'),
  ],
  tag: [
    p('M4.5 5.25V11.4C4.5 11.8 4.66 12.18 4.94 12.46L11.54 19.06C12.13 19.65 13.08 19.65 13.66 19.06L19.06 13.66C19.65 13.08 19.65 12.13 19.06 11.54L12.46 4.94C12.18 4.66 11.8 4.5 11.4 4.5H5.25C4.84 4.5 4.5 4.84 4.5 5.25Z'),
    dot(8.5, 8.5, 1.1),
  ],
  'chevron-left': [p('M14.5 6.5L9 12L14.5 17.5')],
  'chevron-right': [p('M9.5 6.5L15 12L9.5 17.5')],
};

/** Every glyph the admin can draw: the kit's and its own. */
export const GLYPHS = { ...KIT_GLYPHS, ...ADMIN_GLYPHS };
export const ADMIN_ICON_NAMES = Object.keys(GLYPHS);

const Shape = ({ shape }) => {
  if (shape.d) return <path d={shape.d} vectorEffect="non-scaling-stroke" />;
  if (shape.circle) {
    const [x, y, r] = shape.circle;
    return <circle cx={x} cy={y} r={r} vectorEffect="non-scaling-stroke" />;
  }
  const [x, y, r] = shape.dot;
  return <circle cx={x} cy={y} r={r} fill="currentColor" stroke="none" />;
};

const AdminIcon = forwardRef(function AdminIcon({ name, size = 20, title, className, ...rest }, ref) {
  const glyph = GLYPHS[name];
  if (!glyph) {
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.warn(`[IN-ARCH admin] AdminIcon: unknown name "${name}".`);
    }
    return null;
  }
  return (
    <svg
      ref={ref}
      className={className ? `${styles.icon} ${className}` : styles.icon}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title || undefined}
      data-icon={name}
      {...rest}
    >
      {title && <title>{title}</title>}
      {glyph.map((shape, i) => (
        <Shape key={i} shape={shape} />
      ))}
    </svg>
  );
});

export default AdminIcon;

/* ---------- Glyphs inside MUI components ----------
   MUI passes a className (and sometimes style) to the icon slots it renders;
   these adapters keep that and draw an AdminIcon. */

const slotIcon = (name, size) => {
  const SlotIcon = forwardRef(function SlotIcon({ className, style, fontSize, titleAccess, ...rest }, ref) {
    return <AdminIcon ref={ref} name={name} size={size} className={className} style={style} {...rest} />;
  });
  SlotIcon.displayName = `AdminIcon(${name})`;
  return SlotIcon;
};

export const ChevronDownIcon = slotIcon('chevron-down', 18);
export const SortArrowIcon = slotIcon('arrow-down', 14);
export const PreviousPageIcon = slotIcon('chevron-left', 18);
export const NextPageIcon = slotIcon('chevron-right', 18);
export const ChipDeleteIcon = slotIcon('close', 14);
export const AlertCloseIcon = slotIcon('close', 16);

/**
 * The square IN-ARCH checkbox: a 1 px box with a 2 px radius; checked and
 * indeterminate fill it with the current colour and draw the mark in the
 * paper colour.
 */
export const CheckboxGlyph = ({ checked = false, indeterminate = false, className }) => (
  <svg
    className={className ? `${styles.checkbox} ${className}` : styles.checkbox}
    viewBox="0 0 18 18"
    width="18"
    height="18"
    aria-hidden="true"
    focusable="false"
  >
    {checked || indeterminate ? (
      <>
        <rect x="0.5" y="0.5" width="17" height="17" rx="2" fill="currentColor" stroke="currentColor" />
        {indeterminate ? (
          <path d="M5 9H13" stroke="var(--ia-paper, #FAF7F2)" strokeWidth="1.75" strokeLinecap="round" />
        ) : (
          <path
            d="M4.75 9.25L7.6 12.1L13.25 6.4"
            fill="none"
            stroke="var(--ia-paper, #FAF7F2)"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </>
    ) : (
      <rect x="0.5" y="0.5" width="17" height="17" rx="2" fill="var(--ia-paper, #FAF7F2)" stroke="currentColor" />
    )}
  </svg>
);
