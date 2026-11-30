/* ============================================
   Lead Status — Single Source of Truth
   ============================================
   Every admin surface (Lead Management table, Lead Detail, Dashboard,
   activity timeline, snackbars, filter chips) renders the SAME set of
   statuses from this list, so a raw internal key (e.g. "contacted",
   "completed") never leaks into the UI:

     New · Contacted · Proposal Sent · Follow-Up · Converted · Not Interested

   The `value` keys are the canonical workflow keys persisted on each lead
   and sent in sync/export payloads. DO NOT rename them — only the human
   `label` and its `color` are shown in the UI.

   `color` is the status's MARK colour — the swatch beside its label, the
   segment in the dashboard's breakdown bar, the dot on the activity
   timeline. Text is never set in it (labels stay in the ink colours). The
   set was validated with the dataviz palette checks on the admin's paper
   card surface (#FAF7F2):
   - the four pipeline stages are one ordinal ramp of the IN-ARCH
     terracotta, darkest first, so the stage that needs action reads
     loudest: New is terracotta-700 itself (6.2:1), the lightest step
     (Follow-Up, terracotta-300) still clears 2:1, and each step is at
     least 0.06 lighter (OKLCH L) than the one before;
   - Converted is a green with enough chroma to read as a hue (4.9:1);
   - Not Interested is a warm grey, light enough to stay apart from the
     green under deuteranopia (ΔE 11.7) — at 2.9:1 it relies on the label
     beside it, which every status mark has.
   ============================================ */

export const STATUS_OPTIONS = [
  { value: "new", label: "New", color: "#8F4A2B" },
  { value: "contacted", label: "Contacted", color: "#AB6140" },
  { value: "consultation_booked", label: "Proposal Sent", color: "#C6805B" },
  { value: "procedure_scheduled", label: "Follow-Up", color: "#DDA27F" },
  { value: "completed", label: "Converted", color: "#2F7A4A" },
  { value: "not_interested", label: "Not Interested", color: "#9A9086" },
];

// Quick lookup maps derived from the canonical list above.
export const STATUS_LABELS = STATUS_OPTIONS.reduce((acc, s) => {
  acc[s.value] = s.label;
  return acc;
}, {});

const STATUS_BY_VALUE = STATUS_OPTIONS.reduce((acc, s) => {
  acc[s.value] = s;
  return acc;
}, {});

// Reverse map (label -> option) so we can also recognise entries that were
// already stored with a label.
const STATUS_BY_LABEL = STATUS_OPTIONS.reduce((acc, s) => {
  acc[s.label] = s;
  return acc;
}, {});

/**
 * Resolve a status value to its full config (label/color). Falls back to
 * the first option ("New") so the UI never renders an unknown raw key.
 */
export const getStatusConfig = (status) =>
  STATUS_BY_VALUE[status] || STATUS_OPTIONS[0];

/**
 * Resolve a status value to its display label, falling back to the raw value.
 */
export const statusLabel = (value) => STATUS_LABELS[value] || value || "";

/**
 * Build the activity-log text for a status change using display labels, e.g.
 * `Status changed from "New" to "Hot"`.
 */
export const describeStatusChange = (from, to) =>
  `Status changed from "${statusLabel(from)}" to "${statusLabel(to)}"`;

/**
 * Normalise any activity-log action text so it always reads with the present
 * labels. Older entries (and sync payloads from older clients) stored the raw
 * status keys inside the quoted text (e.g. `... to "completed"`); this maps
 * any quoted raw key — or stale label — to its current label so the timeline
 * never shows "contacted"/"completed"/etc.
 */
export const formatActivityAction = (action) => {
  if (!action) return "";
  return action.replace(/"([^"]+)"/g, (match, token) => {
    const opt = STATUS_BY_VALUE[token] || STATUS_BY_LABEL[token];
    return opt ? `"${opt.label}"` : match;
  });
};
