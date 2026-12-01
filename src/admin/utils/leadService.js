/* ============================================
   Lead Service Utility
   The shared server-side store (public/api/leads.php)
   is the SINGLE SOURCE OF TRUTH for leads. This module
   keeps an in-memory cache that is hydrated from the
   server and refreshed on a poll interval, so every
   admin browser/device shows the same data.

   There is NO localStorage copy of leads — that was the
   cause of cross-device data never matching. All reads
   come from the server-backed cache and all writes are
   mirrored to the server immediately.
   ============================================ */

import { getConfig } from "../../utils/webhookSubmit";
import { readLeadsApiAnswer } from "../../utils/leadsApiAnswer";
import { describeNonApiAnswer } from "./leadsApiProblem";
import { normalizeMobile } from "../../utils/validators";
import { describeStatusChange, STATUS_OPTIONS } from "./leadStatus";

// Shared secret used to authenticate against /api/leads.php admin actions.
// Must match ADMIN_API_KEY in public/api/config.php (or the committed default
// in leads.php) on the server.
const LEADS_ADMIN_KEY = process.env.REACT_APP_LEADS_ADMIN_KEY || "";

// In-memory cache of all leads, hydrated from the server by
// syncLeadsFromServer(). Lives for the lifetime of the admin SPA session.
// Reads filter this cache; writes update it optimistically AND mirror to the
// server so the change is durable and visible to every other device.
let _cache = [];

// ---- Load state (website check, 30 November 2026) -------------------------
// Until the first list call has answered, an empty cache means "not loaded
// yet", not "no leads" — and when that call fails, the admin used to show an
// empty inbox ("No enquiries yet", "Lead not found") with no word of the
// error. Views read this state through onLeadSyncState() to show a loader
// until the store has loaded, and the error (with "Try again") when it could
// not be read.
let _loaded = false;
let _syncError = "";

const SYNC_STATE_EVENT = "lp:leads-sync-state";

const setSyncState = (loaded, error) => {
  if (loaded === _loaded && error === _syncError) return;
  _loaded = loaded;
  _syncError = error;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SYNC_STATE_EVENT));
  }
};

/**
 * `{ loaded, error }`: `loaded` once a list call has succeeded in this tab;
 * `error` is the message of the latest failed one ('' after a success).
 */
export const getLeadSyncState = () => ({ loaded: _loaded, error: _syncError });

/** Call `handler` whenever getLeadSyncState() changes. Returns an unsubscribe. */
export const onLeadSyncState = (handler) => {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(SYNC_STATE_EVENT, handler);
  return () => window.removeEventListener(SYNC_STATE_EVENT, handler);
};

// ---- Writes in flight -------------------------------------------------------
// Every write updates the cache at once and then goes to the server. A list
// call that was already on its way answers with the store as it was BEFORE
// that write, and used to overwrite the fresh change — a status just set
// flipped back until the next poll. While a write is in flight (or one
// started after the list call did), the list answer is therefore set aside,
// and the cache is reconciled with the server once the last write settles.
let _pendingWrites = 0;
let _writeGeneration = 0;

const beginWrite = () => {
  _pendingWrites += 1;
  _writeGeneration += 1;
};

/** One write settled; reconcile once none is left in flight. */
const endWrite = () => {
  _pendingWrites = Math.max(0, _pendingWrites - 1);
  if (_pendingWrites === 0) syncLeadsFromServer();
};

// A write the server refused (or never received). Views show it, so a change
// that was not saved never reads as saved; the reconcile above then puts back
// what the server really holds.
const WRITE_FAILED_EVENT = "lp:leads-write-failed";

const reportWriteFailure = (action, error) => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(WRITE_FAILED_EVENT, { detail: { action, error } }));
};

/**
 * Call `handler({ action, error })` when a status change, note or delete
 * could not be saved on the server. Returns an unsubscribe function.
 */
export const onLeadWriteFailed = (handler) => {
  if (typeof window === "undefined") return () => {};
  const listener = (event) => handler(event.detail || {});
  window.addEventListener(WRITE_FAILED_EVENT, listener);
  return () => window.removeEventListener(WRITE_FAILED_EVENT, listener);
};

// BroadcastChannel notifies every admin tab/window in the SAME browser that a
// lead changed, so a mutation made in one window refreshes the others
// instantly (cross-device sync is handled by the server poll).
const LEADS_CHANNEL = "lp_leads_channel";

let leadsChannel = null;
const getLeadsChannel = () => {
  if (leadsChannel) return leadsChannel;
  if (typeof BroadcastChannel === "undefined") return null;
  try {
    leadsChannel = new BroadcastChannel(LEADS_CHANNEL);
  } catch (err) {
    leadsChannel = null;
  }
  return leadsChannel;
};

/**
 * Notify views in THIS tab that the lead store changed. Safe to fire the moment
 * a write updates the cache optimistically — every listener here reads that
 * same cache, so there is nothing to wait for.
 */
const notifyLeadsChanged = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("lp:leads-changed"));
  }
};

/**
 * Notify OTHER tabs/windows of this browser.
 *
 * **Call this only after the server write has landed.** A sibling tab reacts to
 * the broadcast by re-syncing from the server (its own cache is a separate
 * per-tab copy and cannot know about our write). Broadcasting before the write
 * is durable makes that sibling fetch a snapshot that predates the change and
 * render stale data — and because the broadcast has already been consumed,
 * nothing re-triggers it until that tab's next 15s poll or focus sync. That
 * race is exactly what made cross-tab updates look broken.
 */
const broadcastLeadsChanged = () => {
  const channel = getLeadsChannel();
  if (!channel) return;
  try {
    channel.postMessage({ type: "leads-changed", at: Date.now() });
  } catch (err) {
    /* ignore — sibling tabs still converge on their poll / focus sync */
  }
};

/**
 * Subscribe an admin page to lead-store changes: a mutation in this tab
 * (`lp:leads-changed`) or a BroadcastChannel message from another window of the
 * same browser. Returns an unsubscribe function.
 *
 * The two channels are NOT equivalent, and treating them as one was a real bug:
 *
 * - Same tab (`lp:leads-changed`) — the write already updated `_cache`
 *   optimistically, so the handler can re-read it immediately. No round-trip.
 * - Another tab (BroadcastChannel) — `_cache` is per-JS-context, so THIS tab's
 *   copy knows nothing about what the sibling wrote. Calling the handler
 *   straight away just re-reads our own stale copy and renders the same thing,
 *   which is exactly what used to happen: a note added in one tab stayed
 *   invisible in the other until it regained focus or its 15s poll ran. So we
 *   pull the server's merged record first, then re-render.
 *
 * The broadcast path is deliberately NOT gated on `document.visibilityState`
 * (unlike the pollers, which skip work in background tabs). A broadcast is
 * proof a sibling tab in this browser just wrote something; a hidden tab that
 * skipped the sync would keep showing stale data at the instant it is focused,
 * which is precisely when someone is looking at it.
 */
export const onLeadsChanged = (handler) => {
  if (typeof window === "undefined") return () => {};

  const channel = getLeadsChannel();
  let cancelled = false;

  // One list request per broadcast: the admin routes are mutually exclusive, so
  // exactly one page is ever mounted and there is only one subscriber to serve.
  const onMessage = (e) => {
    if (e?.data?.type !== "leads-changed") return;
    syncLeadsFromServer().then((result) => {
      // Unsubscribed while the request was in flight — the view is gone.
      if (cancelled) return;
      // On a failed sync the cache is untouched, so re-rendering would show the
      // same stale data. Leave it to the poll/focus sync to recover.
      if (result?.error) return;
      handler();
    });
  };

  if (channel) channel.addEventListener("message", onMessage);
  window.addEventListener("lp:leads-changed", handler);

  return () => {
    cancelled = true;
    if (channel) channel.removeEventListener("message", onMessage);
    window.removeEventListener("lp:leads-changed", handler);
  };
};

/**
 * Build the URL for the leads API. Returns empty string when disabled.
 */
const getLeadsApiUrl = () => {
  const { LEADS_API_URL } = getConfig();
  return LEADS_API_URL || "";
};

/**
 * Compose the URL for an admin action. The admin key rides in an admin_key
 * query param IN ADDITION to the X-Admin-Key header: some hosting stacks put a
 * proxy/cache/security layer in front of PHP that strips custom request
 * headers, which used to turn every admin call into an unexplainable 401. The
 * key is compiled into this public bundle, so the URL copy exposes nothing new.
 */
const adminActionUrl = (url, action) =>
  `${url}?action=${action}&admin_key=${encodeURIComponent(LEADS_ADMIN_KEY)}`;

/**
 * An admin write to the leads API. The cache has already been updated, so the
 * page does not wait for this; but its outcome is checked, not assumed:
 *
 * - saved: sibling tabs are told (broadcastLeadsChanged);
 * - refused (any HTTP error) or not sent (network): the failure is reported
 *   to the views (onLeadWriteFailed) instead of the success they used to show
 *   for a change the server never stored.
 *
 * Either way, once no other write is in flight, the cache is re-synced from
 * the server, so it holds the server's merged copy — or, after a failure,
 * what the server really has. Resolves to `{ ok, error? }`.
 */
const callLeadsApi = (action, body) => {
  const url = getLeadsApiUrl();
  if (!url || !LEADS_ADMIN_KEY) {
    const error = !url
      ? "LEADS_API_URL not configured"
      : "REACT_APP_LEADS_ADMIN_KEY not set — cannot authenticate";
    reportWriteFailure(action, error);
    return Promise.resolve({ ok: false, error });
  }
  beginWrite();
  return fetch(adminActionUrl(url, action), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Key": LEADS_ADMIN_KEY,
    },
    // admin_key in the body mirrors the header for header-stripping proxies;
    // the server reads it as an auth fallback and never stores it.
    body: JSON.stringify({ ...body, admin_key: LEADS_ADMIN_KEY }),
    keepalive: true,
  })
    .then(
      async (response) => {
        // Saved only when leads.php says so: a 2xx that is not its JSON (the
        // file's source, a page) never reached a running leads.php.
        const answer = await readLeadsApiAnswer(response);
        if (answer.ok) return { ok: true };
        if (!answer.data) return { ok: false, error: describeNonApiAnswer({ ...answer, url }) };
        const detail = typeof answer.data.error === "string" ? answer.data.error : "";
        return { ok: false, error: `Server returned ${response.status}${detail ? ` — ${detail}` : ""}` };
      },
      (err) => ({ ok: false, error: (err && err.message) || "Network error" })
    )
    .then((result) => {
      if (result.ok) {
        broadcastLeadsChanged();
      } else {
        console.error(`[LeadsAPI] ${action} failed:`, result.error);
        reportWriteFailure(action, result.error);
      }
      endWrite();
      return result;
    });
};

/**
 * Query the API's public health action (no auth, no lead data). Returns the
 * parsed diagnostic object, or null when the deployed leads.php predates the
 * health action (it answers 400 "Unknown action") or the call fails outright.
 */
const fetchLeadsHealth = async (url) => {
  try {
    const res = await fetch(adminActionUrl(url, "health"), {
      method: "GET",
      headers: { "X-Admin-Key": LEADS_ADMIN_KEY },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data && data.success ? data : null;
  } catch (err) {
    return null;
  }
};

/**
 * Turn a failed list call into an error message the operator can act on.
 * A bare "Server returned 401" (all the UI used to show) gives no clue that
 * the fix is aligning the server's ADMIN_API_KEY with the key this build was
 * compiled with — so for auth failures we ask the health action WHY the key
 * was rejected and name the exact thing to change.
 */
const describeSyncFailure = async (url, status, data) => {
  const base = `Server returned ${status}`;
  if (status === 503) {
    return `${base} — the server has no admin key configured. Redeploy the api/ folder from this build (its leads.php ships a built-in key).`;
  }
  if (status !== 401) {
    // leads.php's own reason ("Lead store unreadable", …) when it gave one.
    return data && typeof data.error === "string" && data.error ? `${base} — ${data.error}` : base;
  }

  const health = await fetchLeadsHealth(url);
  if (!health) {
    // Deployed leads.php is older than this build (no health action) — the
    // key mismatch itself is still the overwhelmingly likely cause.
    return `${base} — the server rejected this build's admin key. Set ADMIN_API_KEY in api/config.php on the server to this build's REACT_APP_LEADS_ADMIN_KEY (or delete api/config.php to use the built-in key), and redeploy the api/ folder from this build.`;
  }
  if (!health.receivedKey) {
    return `${base} — the admin key never reached the server (a proxy is stripping it). Redeploy the api/ folder from this build so the query-param fallback is active.`;
  }
  if (!health.keyMatches) {
    const sourceHint =
      health.keySource === "config"
        ? "api/config.php on the server defines a different ADMIN_API_KEY"
        : health.keySource === "env"
          ? "a LEADS_ADMIN_KEY / ADMIN_API_KEY server environment variable defines a different key"
          : "the deployed api/leads.php has a different built-in key";
    return `${base} — ${sourceHint} than the key this admin build was compiled with. Make them match: edit or delete api/config.php on the server, or rebuild with the matching REACT_APP_LEADS_ADMIN_KEY.`;
  }
  return base;
};

/**
 * Normalise a raw server lead so the admin UI always has the fields it expects.
 */
const normalizeLead = (lead) => ({
  ...lead,
  status: lead.status || "new",
  // `organization` arrived with the Dulcey form; leads stored before it (and
  // CSV imports without the column) have no such key. Defaulting it here keeps
  // one cache shape so every table/detail/export reads `lead.organization`
  // without optional chaining.
  organization: lead.organization ?? "",
  notes: Array.isArray(lead.notes) ? lead.notes : [],
  activity: Array.isArray(lead.activity)
    ? lead.activity
    : [
        {
          action: "Lead created",
          status: lead.status || "new",
          timestamp: lead.submitted_at || new Date().toISOString(),
        },
      ],
});

/**
 * Replace a lead in the cache with a NEW object built by `updater`. Returning a
 * fresh object (rather than mutating in place) keeps React reference checks
 * working so detail/list views re-render after an edit.
 */
const replaceInCache = (id, updater) => {
  let updated = null;
  _cache = _cache.map((l) => {
    if (l.lead_id !== id) return l;
    updated = updater(l);
    return updated;
  });
  return updated;
};

/**
 * Pull every lead from the server-side store (the source of truth) and replace
 * the in-memory cache with it. Returns counts of what changed versus the
 * previous cache so callers can refresh their UI only when something actually
 * moved.
 *
 * Returns { synced, added, updated, removed, error? }.
 */
export const syncLeadsFromServer = async () => {
  const failed = (error) => {
    setSyncState(_loaded, error);
    return { synced: 0, added: 0, updated: 0, removed: 0, error };
  };
  const url = getLeadsApiUrl();
  if (!url) return failed("LEADS_API_URL not configured");
  if (!LEADS_ADMIN_KEY) return failed("REACT_APP_LEADS_ADMIN_KEY not set — cannot authenticate");

  const generation = _writeGeneration;
  try {
    const response = await fetch(adminActionUrl(url, "list"), {
      method: "GET",
      headers: { "X-Admin-Key": LEADS_ADMIN_KEY },
      // Bypass every HTTP cache between the panel and the store — a cached
      // list response would hide fresh leads until the cache expired.
      cache: "no-store",
    });
    // Not leads.php's JSON — its PHP source (the server does not run PHP:
    // the "Unexpected token '<', "<?php /* ="..." the admin used to show), a
    // web page, an empty answer: say what came back and how to fix it.
    const answer = await readLeadsApiAnswer(response);
    if (!answer.data) return failed(describeNonApiAnswer({ ...answer, url }));
    if (!response.ok) return failed(await describeSyncFailure(url, response.status, answer.data));
    // A write began while this list call was out: its answer predates that
    // write, and applying it would undo the change on screen. The sync that
    // follows the last write (endWrite) brings the server's copy instead.
    if (_pendingWrites > 0 || generation !== _writeGeneration) {
      return { synced: 0, added: 0, updated: 0, removed: 0, stale: true };
    }
    // An answer without the list is not "no enquiries": never show an empty
    // inbox for it.
    if (!answer.ok || !Array.isArray(answer.data.leads)) {
      return failed(`The server answered (HTTP ${response.status}) without the list of enquiries — that is not the lead API’s answer.`);
    }
    const serverLeads = answer.data.leads;
    const normalized = serverLeads.map(normalizeLead);

    // Diff against the previous cache so the UI only refreshes on real change.
    const prevById = new Map(_cache.map((l) => [l.lead_id, l]));
    const serverIds = new Set();
    let added = 0;
    let updated = 0;
    normalized.forEach((lead) => {
      serverIds.add(lead.lead_id);
      const prev = prevById.get(lead.lead_id);
      if (!prev) {
        added++;
      } else if (JSON.stringify(prev) !== JSON.stringify(lead)) {
        updated++;
      }
    });
    const removed = _cache.filter((l) => !serverIds.has(l.lead_id)).length;

    _cache = normalized;
    // Tell every view in this tab when the cache really changed. The layout
    // and the page each sync on mount; whichever lands second saw no change
    // of its own and used to leave its page on the empty cache it rendered
    // first — the "0 leads right after login" race. Views re-read the cache
    // on this event (onLeadsChanged), so the first sync to land fills them.
    if (added || updated || removed) notifyLeadsChanged();
    setSyncState(true, "");
    return { synced: normalized.length, added, updated, removed };
  } catch (err) {
    console.error("[LeadsAPI] sync failed:", err);
    return failed((err && err.message) || "Network error");
  }
};

/**
 * The start of a calendar day given as a date field's "YYYY-MM-DD", in the
 * browser's own time zone — or null.
 *
 * `new Date("2026-11-29")` is UTC midnight, which in India is 05:30: a custom
 * range used to start at 05:30 on its first day (leads from the small hours
 * fell out of it), and west of UTC it ended a day early (website check,
 * 30 November 2026).
 */
export const startOfLocalDay = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || "").trim());
  if (!match) return null;
  const day = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(day.getTime()) ? null : day;
};

/**
 * Get all leads with optional filters (read from the server-backed cache).
 * @param {Object} filters - { search, status, interest, source, dateRange, startDate, endDate }
 * @returns {Array} Filtered leads
 */
export const getLeads = (filters = {}) => {
  let leads = [..._cache];

  // Search filter — name, email, mobile, organization, interest
  // (service_interest), and legacy `state` on pre-Dulcey records.
  if (filters.search) {
    const q = filters.search.toLowerCase();
    leads = leads.filter(
      (l) =>
        (l.name || "").toLowerCase().includes(q) ||
        (l.email || "").toLowerCase().includes(q) ||
        (l.mobile || "").includes(q) ||
        (l.organization || "").toLowerCase().includes(q) ||
        (l.service_interest || "").toLowerCase().includes(q) ||
        (l.state || "").toLowerCase().includes(q)
    );
  }

  // Status filter
  if (filters.status && filters.status !== "all") {
    leads = leads.filter((l) => l.status === filters.status);
  }

  // Interested-In filter — matches the stored `service_interest` label
  // exactly, so every option the picker offers (expertise titles, "Something
  // else", and legacy values still present in the data) filters correctly.
  if (filters.interest && filters.interest !== "all") {
    leads = leads.filter((l) => (l.service_interest || "") === filters.interest);
  }

  // Source filter
  if (filters.source && filters.source !== "all") {
    leads = leads.filter((l) => l.source === filters.source);
  }

  // Date range filter
  if (filters.dateRange && filters.dateRange !== "all") {
    const now = new Date();
    let startDate;

    switch (filters.dateRange) {
      case "today":
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case "week": {
        const day = now.getDay();
        startDate = new Date(now);
        startDate.setDate(now.getDate() - day);
        startDate.setHours(0, 0, 0, 0);
        break;
      }
      case "month":
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case "custom":
        startDate = startOfLocalDay(filters.startDate);
        break;
      default:
        break;
    }

    if (startDate) {
      leads = leads.filter((l) => new Date(l.submitted_at) >= startDate);
    }
    const endDay = filters.dateRange === "custom" ? startOfLocalDay(filters.endDate) : null;
    if (endDay) {
      endDay.setHours(23, 59, 59, 999);
      leads = leads.filter((l) => new Date(l.submitted_at) <= endDay);
    }
  }

  // Sort by date descending by default
  leads.sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at));

  return leads;
};

/**
 * Get a single lead by ID
 */
export const getLeadById = (id) => {
  return _cache.find((l) => l.lead_id === id) || null;
};

/**
 * Update lead status
 */
export const updateLeadStatus = (id, status) => {
  const existing = _cache.find((l) => l.lead_id === id);
  if (!existing) return null;

  const oldStatus = existing.status;
  const now = new Date().toISOString();
  const updated = replaceInCache(id, (l) => ({
    ...l,
    status,
    activity: [
      ...(l.activity || []),
      {
        // Action text is built from display labels; the timeline also re-maps
        // any quoted status at render time so it always shows present labels.
        action: describeStatusChange(oldStatus, status),
        status,
        timestamp: now,
      },
    ],
    // Last-write-wins marker so the server's merge keeps the newest edit.
    updated_at: now,
  }));

  notifyLeadsChanged();

  // Mirror to the shared server store so other admins/devices see the change.
  // callLeadsApi tells sibling tabs once it is actually there (see
  // broadcastLeadsChanged), and reports it if it could not be saved.
  callLeadsApi("update", {
    lead_id: id,
    patch: {
      status: updated.status,
      activity: updated.activity,
      updated_at: updated.updated_at,
    },
  });

  return updated;
};

/**
 * Add a note to a lead
 */
export const addLeadNote = (id, noteText) => {
  const existing = _cache.find((l) => l.lead_id === id);
  if (!existing) return null;

  const now = new Date().toISOString();
  const note = {
    id: Date.now().toString(),
    text: noteText,
    timestamp: now,
  };
  const updated = replaceInCache(id, (l) => ({
    ...l,
    notes: [...(l.notes || []), note],
    activity: [
      ...(l.activity || []),
      { action: "Note added", status: l.status, timestamp: now },
    ],
    updated_at: now,
  }));

  notifyLeadsChanged();

  // Mirror to the shared server store so notes persist across admins
  // (callLeadsApi tells sibling tabs, or reports a failure).
  callLeadsApi("update", {
    lead_id: id,
    patch: {
      notes: updated.notes,
      activity: updated.activity,
      updated_at: updated.updated_at,
    },
  });

  return updated;
};

/**
 * Delete a single lead
 */
export const deleteLead = (id) => {
  _cache = _cache.filter((l) => l.lead_id !== id);
  notifyLeadsChanged();
  // Mirror delete to the shared server store (callLeadsApi tells sibling
  // tabs, or reports a failure and the lead comes back on the re-sync).
  callLeadsApi("delete", { lead_ids: [id] });
  return true;
};

/**
 * Bulk delete leads
 */
export const deleteLeads = (ids) => {
  const idSet = new Set(ids);
  _cache = _cache.filter((l) => !idSet.has(l.lead_id));
  notifyLeadsChanged();
  if (ids.length > 0) {
    callLeadsApi("delete", { lead_ids: ids });
  }
  return true;
};

/**
 * Export leads to a CSV file and download it.
 *
 * Website check, 30 November 2026:
 * - the file starts with a UTF-8 byte-order mark, so Excel reads it as UTF-8
 *   (without one it shows a name typed in Devanagari, or a "₹", as mojibake);
 * - "Message" — what the visitor actually wrote — is exported, last, so the
 *   columns before it keep their places. The dashboard's export is the
 *   store's backup (README, "Lead storage"), and it used to lose every
 *   enquiry's message;
 * - the download link is attached while it is clicked and its object URL is
 *   released later, not in the same tick (some browsers cancel the download
 *   when it is revoked at once).
 */
export const exportLeadsCSV = (leads) => {
  const headers = [
    "Lead ID",
    "Name",
    "Mobile",
    "Email",
    "Organization",
    "Interested In",
    "Source",
    "Status",
    "Submitted At",
    "Page URL",
    "UTM Source",
    "UTM Medium",
    "UTM Campaign",
    "UTM Term",
    "UTM Content",
    "Notes",
    "Message",
  ];

  // CSV/formula injection (website audit, 30 November 2026): a cell that
  // starts with = + - @ or a tab / carriage return would run as a formula
  // when the file is opened in Excel, Sheets or LibreOffice — and several
  // exported fields come from visitors (the name, the utm_* values from the
  // page's URL). A leading apostrophe makes the spreadsheet show the value
  // as text; importLeadsCSV removes it again.
  const neutralise = (str) => (/^[=+\-@\t\r]/.test(str) ? `'${str}` : str);

  const escapeCSV = (val) => {
    const str = neutralise(String(val || ""));
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = leads.map((l) => [
    l.lead_id,
    l.name,
    l.mobile,
    l.email,
    l.organization,
    l.service_interest,
    l.source,
    l.status,
    l.submitted_at,
    l.page_url,
    l.utm_source,
    l.utm_medium,
    l.utm_campaign,
    l.utm_term,
    l.utm_content,
    (Array.isArray(l.notes) ? l.notes : []).map((n) => (n && n.text) || "").join(" | "),
    l.message,
  ]);

  const csvContent =
    [headers.map(escapeCSV).join(","), ...rows.map((r) => r.map(escapeCSV).join(","))].join("\n");

  const blob = new Blob(["\uFEFF", csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const date = new Date().toISOString().split("T")[0];
  link.href = url;
  link.download = `leads_export_${date}.csv`;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

/**
 * Parse CSV text into rows of cells, as RFC 4180 and every spreadsheet write
 * it: a quoted cell may hold commas, line breaks and doubled quotes (`""`);
 * CRLF, LF or CR ends a row; a leading byte-order mark is dropped.
 *
 * The import used to split each line on every comma, so one value with a
 * comma in it — "Sharma, Rakesh", an organisation, a note, the exported notes
 * column — shifted every later column: the mobile became a name, the status
 * an interest (website check, 30 November 2026).
 *
 * @param {string} text
 * @returns {string[][]}
 */
export const parseCSV = (text) => {
  const src = String(text || "").replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (src[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else quoted = false;
    } else if (ch === '"' && cell.trim() === "") {
      cell = "";
      quoted = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
};

// CSV header (lower case) → lead key. Any other header becomes its snake_case
// key ("Page URL" → page_url, "UTM Source" → utm_source).
const IMPORT_FIELDS = {
  "lead id": "lead_id",
  name: "name",
  mobile: "mobile",
  email: "email",
  // Canonical key is `service_interest` (kept from the public form); the
  // exported header label is "Interested In", and older "Service Interest"
  // CSVs still import into the same key.
  "interested in": "service_interest",
  "service interest": "service_interest",
  organization: "organization",
  // Pre-Dulcey exports carried a State column instead of Organization —
  // still mapped so an old CSV round-trips into the same (unused) key.
  state: "state",
  source: "source",
  status: "status",
  "submitted at": "submitted_at",
  message: "message",
  notes: "notes",
};

// Keys the admin writes itself; a column of that name is ignored.
const IMPORT_RESERVED = new Set(["activity", "updated_at", "admin_key"]);

// A status as exported (its key) or as a person would type it (its label).
const STATUS_BY_TEXT = STATUS_OPTIONS.reduce((acc, s) => {
  acc[s.value.toLowerCase()] = s.value;
  acc[s.label.toLowerCase()] = s.value;
  return acc;
}, {});

const newLeadId = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);

/**
 * Import leads from a CSV (an export of this admin, or a sheet with at least a
 * Name, Mobile or Email column). Each new lead is created on the server (the
 * source of truth) and shown at once.
 *
 * - Rows already held — the same lead id, mobile, or (without a mobile) email
 *   — are skipped as duplicates, and so is a row the server itself answers as
 *   a duplicate; a row the server refuses is counted as failed. Neither stays
 *   on screen.
 * - A mobile number is stored as its 10 digits (as the form stores it), so the
 *   server's duplicate check recognises it.
 * - Status: a key or a label ("Proposal Sent"); anything else is "new".
 *   "Notes" (the export's notes, joined with " | ") become notes again.
 *   "Submitted At" is kept when it is a date, else the import time is used.
 *
 * @param {string} csvText - Raw CSV content
 * @returns {Promise<{ imported: number, duplicates: number, failed: number, error?: string }>}
 */
export const importLeadsCSV = async (csvText) => {
  const result = { imported: 0, duplicates: 0, failed: 0 };
  const rows = parseCSV(csvText).filter((row) => row.some((cell) => cell.trim() !== ""));
  if (rows.length < 2) return result;

  const keys = rows[0].map((header) => {
    const label = header.trim().toLowerCase();
    return IMPORT_FIELDS[label] || label.replace(/\s+/g, "_");
  });
  if (!keys.some((key) => key === "name" || key === "mobile" || key === "email")) {
    return { ...result, error: "No Name, Mobile or Email column found — is this a leads CSV?" };
  }

  const existingIds = new Set(_cache.map((l) => l.lead_id));
  const existingMobiles = new Set(_cache.map((l) => l.mobile).filter(Boolean));
  // A lead without a mobile is matched by its email instead.
  const existingEmails = new Set(_cache.map((l) => (l.email || "").toLowerCase()).filter(Boolean));

  const newLeads = [];
  for (let i = 1; i < rows.length; i += 1) {
    const record = {};
    keys.forEach((key, idx) => {
      if (!key || IMPORT_RESERVED.has(key)) return;
      // The apostrophe exportLeadsCSV puts before a formula-like value is
      // the export's, not the lead's: drop it.
      const value = String(rows[i][idx] ?? "")
        .trim()
        .replace(/^'(?=[=+\-@\t\r])/, "");
      if (value) record[key] = value;
    });
    if (!record.name && !record.mobile && !record.email) continue;

    if (record.mobile) {
      const digits = normalizeMobile(record.mobile);
      if (digits.length === 10) record.mobile = digits;
    }
    const mobile = record.mobile || "";
    const email = (record.email || "").toLowerCase();
    if (
      (record.lead_id && existingIds.has(record.lead_id)) ||
      (mobile && existingMobiles.has(mobile)) ||
      (!mobile && email && existingEmails.has(email))
    ) {
      result.duplicates += 1;
      continue;
    }

    const now = new Date().toISOString();
    const status = STATUS_BY_TEXT[(record.status || "").toLowerCase()] || "new";
    const submitted = Date.parse(record.submitted_at || "");
    const lead = {
      ...record,
      lead_id: record.lead_id || newLeadId(),
      // Same default as normalizeLead, so a CSV without the column still
      // lands in the cache with the shape the admin UI expects.
      organization: record.organization || "",
      status,
      submitted_at: Number.isNaN(submitted) ? now : new Date(submitted).toISOString(),
      updated_at: now,
      notes: (record.notes || "")
        .split(" | ")
        .map((text) => text.trim())
        .filter(Boolean)
        .map((text, n) => ({ id: `${Date.now()}-${i}-${n}`, text, timestamp: now })),
      activity: [{ action: "Imported from CSV", status, timestamp: now }],
    };
    newLeads.push(lead);
    existingIds.add(lead.lead_id);
    if (mobile) existingMobiles.add(mobile);
    if (email) existingEmails.add(email);
  }
  if (newLeads.length === 0) return result;

  const url = getLeadsApiUrl();
  if (!url) return { ...result, failed: newLeads.length, error: "LEADS_API_URL not configured" };

  // Shown at once. The creates count as writes, so a poll that answers
  // mid-import cannot take the new rows off screen again (see beginWrite).
  _cache = [..._cache, ...newLeads.map(normalizeLead)];
  notifyLeadsChanged();
  beginWrite();
  // Why the server stored nothing, when its answer was not leads.php's (the
  // import used to count any 2xx as stored).
  let problem = "";
  const outcomes = await Promise.all(
    newLeads.map((lead) =>
      fetch(`${url}?action=create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead }),
      })
        .then(async (response) => {
          const answer = await readLeadsApiAnswer(response);
          if (!answer.data && !problem) problem = describeNonApiAnswer({ ...answer, url });
          if (!answer.ok) return "failed";
          return answer.data.duplicate ? "duplicate" : "imported";
        })
        .catch((err) => {
          console.error("[LeadsAPI] import create failed:", err);
          return "failed";
        })
    )
  );
  if (problem) {
    console.error("[LeadsAPI] import create failed:", problem);
    result.error = problem;
  }

  // What the server did not store leaves the screen again.
  const notStored = new Set();
  outcomes.forEach((outcome, idx) => {
    if (outcome === "imported") {
      result.imported += 1;
      return;
    }
    notStored.add(newLeads[idx].lead_id);
    if (outcome === "duplicate") result.duplicates += 1;
    else result.failed += 1;
  });
  if (notStored.size > 0) {
    _cache = _cache.filter((l) => !notStored.has(l.lead_id));
    notifyLeadsChanged();
  }
  // Every create has been answered, so the server is up to date and sibling
  // tabs can re-sync.
  if (result.imported > 0) broadcastLeadsChanged();
  endWrite();
  return result;
};

/**
 * Get summary stats for the dashboard
 */
export const getLeadStats = () => {
  const leads = _cache;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());
  weekStart.setHours(0, 0, 0, 0);

  const totalLeads = leads.length;
  const newLeads24h = leads.filter(
    (l) => new Date(l.submitted_at) >= today
  ).length;
  const weekLeads = leads.filter(
    (l) => new Date(l.submitted_at) >= weekStart
  ).length;
  // A lead counts as converted once its status reaches the terminal
  // `completed` key (labelled "Converted" in the UI) — that is the status the
  // convert flow actually sets. The old code counted a non-existent
  // "converted" status, which is why the dashboard Conversion Rate was always
  // 0%.
  const convertedLeads = leads.filter((l) => l.status === "completed").length;
  const conversionRate = totalLeads > 0 ? ((convertedLeads / totalLeads) * 100).toFixed(1) : "0";

  // Top source
  const sourceCounts = {};
  leads.forEach((l) => {
    const src = l.source || "unknown";
    sourceCounts[src] = (sourceCounts[src] || 0) + 1;
  });
  const topSource =
    Object.entries(sourceCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "N/A";

  // Recent leads (last 5)
  const recentLeads = [...leads]
    .sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at))
    .slice(0, 5);

  // Unique sources
  const sources = [...new Set(leads.map((l) => l.source).filter(Boolean))];

  // Unique "Interested In" values actually present in the store. The filter
  // picker unions these with the current expertise titles, so a legacy value
  // (e.g. "General Enquiry") stays selectable instead of being unfilterable.
  const interests = [
    ...new Set(leads.map((l) => l.service_interest).filter(Boolean)),
  ];

  // 14-day enquiry trend — submissions per calendar day for the last 14 days
  // (oldest first). Powers the hand-rolled SVG sparkline on the dashboard.
  const trend = [];
  for (let i = 13; i >= 0; i--) {
    const dayStart = new Date(today);
    dayStart.setDate(today.getDate() - i);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayStart.getDate() + 1);
    const count = leads.filter((l) => {
      const t = new Date(l.submitted_at);
      return t >= dayStart && t < dayEnd;
    }).length;
    trend.push({ date: dayStart.toISOString(), count });
  }

  // Status breakdown — count of leads per status, in the canonical order with
  // the display label + color, for the dashboard breakdown row.
  const statusCounts = leads.reduce((acc, l) => {
    const key = l.status || "new";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const statusBreakdown = STATUS_OPTIONS.map((s) => ({
    value: s.value,
    label: s.label,
    color: s.color,
    count: statusCounts[s.value] || 0,
  }));

  return {
    totalLeads,
    newLeads24h,
    weekLeads,
    conversionRate,
    convertedLeads,
    topSource,
    recentLeads,
    sources,
    interests,
    trend,
    statusBreakdown,
  };
};
