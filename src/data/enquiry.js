/* ============================================
   enquiry — the option lists of the lead form (prompt 05)
   --------------------------------------------
   - `serviceOptions`: what a lead's `service_interest` may hold — the seven
     service titles from services.js, in order, then "Something else".
     The value stored is always the visible label (the admin shows it as is).
   - `budgetRanges`: the optional "Indicative budget" select. Owner decision
     D-09 adopts these default ranges as an optional field; change them here
     (or turn the field into free text in UnifiedLeadForm) if it is revised.
     No fee is quoted anywhere: these are the visitor's own indication.
   - `whatsappGreetings`: the first line of every pre-filled WhatsApp
     message (prompt 19). The dock, the footer, the index overlay, Home,
     Studio and the Contact page use the generic line (the shell re-exports
     it as `WHATSAPP_GREETING` from Dock.jsx); the Interior Design page and
     the case studies open WhatsApp with their own line, and pass it to the
     lead sheet as `context.greeting` so the form's WhatsApp links say the
     same. No line promises a time or a price.
   ============================================ */

import { serviceTitles, SOMETHING_ELSE } from './services';
import { studio } from './siteConfig';

export const serviceOptions = [...serviceTitles, SOMETHING_ELSE];

export const budgetRanges = [
  'Under ₹10 lakh',
  '₹10 – 25 lakh',
  '₹25 – 50 lakh',
  '₹50 lakh – ₹1 crore',
  'Above ₹1 crore',
  'Not sure yet',
];

/** True for one of the seven service titles or "Something else". */
export const isServiceOption = (value) => serviceOptions.includes(value);

/** The first line of a pre-filled WhatsApp message, by where it is sent from. */
export const whatsappGreetings = Object.freeze({
  general: `Hello ${studio.name}, I would like to discuss a project.`,
  interiors: `Hello ${studio.name}, I would like to discuss an interior project.`,
  /** A case study: "Hello IN-ARCH, I am interested in a project like {title}." */
  project: (title) => `Hello ${studio.name}, I am interested in a project like ${title}.`,
});
