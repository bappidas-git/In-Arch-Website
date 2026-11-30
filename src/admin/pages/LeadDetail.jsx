/* ============================================
   Lead Detail — one enquiry, in IN-ARCH
   --------------------------------------------
   Opens with "Back to leads", the date it arrived as the eyebrow, the
   person's name in Fraunces and the lead's id; the status control sits on
   the right (below on phones). Two columns from 1024 px:

   - left: Contact details, Enquiry, Source and Submission details — each a
     paper card of label / value pairs (labels in the eyebrow style);
   - right: Notes (newest first), the Activity timeline (each entry marked
     with its status's swatch) and Delete.

   On phones Delete moves to a footer bar fixed to the bottom edge.

   Behaviour is unchanged: the lead is read from the server-backed cache,
   kept in sync (mount, 15 s poll, focus, cross-tab), its status and notes
   are written through the lead service, delete asks first, and an unknown
   id shows "Lead not found". Added for display only: the page the visitor
   sent the enquiry from (`context_label`), when the form stored one, and
   the message keeps the visitor's own line breaks.

   Website check, 30 November 2026:
   - "Lead not found" is decided only once the store has loaded. On a direct
     load or a refresh it used to show while the first sync was still out
     ("doesn't exist or has been deleted"), then flip to the lead; until
     then the page shows the loader, or the load error with "Try again".
   - A status change or note the server refuses is reported (the snackbar
     used to say "updated" either way); the lead is then re-read from the
     server.
   - "Lead deleted" is shown on the leads list the page returns to (it was
     set on this page as it unmounted, so it never appeared).
   ============================================ */

import React, { useState, useEffect, useCallback } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button as MuiButton,
  Snackbar,
  Alert,
} from "@mui/material";
import {
  getLeadById,
  updateLeadStatus,
  addLeadNote,
  deleteLead,
  syncLeadsFromServer,
  onLeadsChanged,
  onLeadWriteFailed,
} from "../utils/leadService";
import useLeadSyncState from "../utils/useLeadSyncState";
import {
  STATUS_OPTIONS,
  getStatusConfig,
  formatActivityAction,
} from "../utils/leadStatus";
import Button from "../../components/ui/Button/Button";
import TextArea from "../../components/ui/TextArea/TextArea";
import PageHeader from "../components/PageHeader";
import StatusTag from "../components/StatusTag";
import AdminIcon from "../components/AdminIcon";
import AdminLoader from "../components/AdminLoader";
import SyncNotice from "../components/SyncNotice";
import styles from "./LeadDetail.module.css";

const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

/** A card of label / value pairs. */
const InfoCard = ({ title, icon, children, className }) => (
  <section className={[styles.card, className].filter(Boolean).join(" ")}>
    <h2 className={styles.cardTitle}>
      <AdminIcon name={icon} size={18} className={styles.cardIcon} />
      {title}
    </h2>
    {children}
  </section>
);

/** One label / value pair; an empty value shows a quiet dash. */
const Info = ({ label, children, full = false, empty }) => (
  <div className={full ? styles.infoFieldFull : styles.infoField}>
    <dt className={styles.infoLabel}>{label}</dt>
    <dd className={empty ? styles.infoDash : styles.infoValue}>{empty ? "—" : children}</dd>
  </div>
);

/* ============================================
   Notes Section — Isolated component
   Manages its own noteText state to prevent
   full-page re-renders on each keystroke
   ============================================ */
const NotesSection = ({ leadId, notes, onNoteAdded }) => {
  const [noteText, setNoteText] = useState("");

  const handleAddNote = () => {
    if (!noteText.trim()) return;
    const updated = addLeadNote(leadId, noteText.trim());
    setNoteText("");
    if (onNoteAdded) onNoteAdded(updated);
  };

  return (
    <InfoCard title="Notes" icon="note">
      <div className={styles.noteComposer}>
        <TextArea
          className={styles.noteTextarea}
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          placeholder="Add notes..."
          aria-label="New note"
          rows={3}
          maxRows={10}
        />
        <Button size="md" icon="plus" onClick={handleAddNote} disabled={!noteText.trim()} className={styles.addNoteBtn}>
          Add Note
        </Button>
      </div>
      <div className={styles.notesList}>
        {(!notes || notes.length === 0) ? (
          <p className={styles.emptyNotes}>No notes yet.</p>
        ) : (
          [...notes].reverse().map((note, i) => (
            <div key={note.id || `${note.timestamp}-${i}`} className={styles.noteItem}>
              <p className={styles.noteText}>{note.text}</p>
              <span className={styles.noteTime}>{formatDate(note.timestamp)}</span>
            </div>
          ))
        )}
      </div>
    </InfoCard>
  );
};

/* ============================================
   Lead Detail Page
   ============================================ */
const LeadDetail = () => {
  const { leadId } = useParams();
  const navigate = useNavigate();

  const [lead, setLead] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });
  const [retrying, setRetrying] = useState(false);
  const { loaded, error: syncError } = useLeadSyncState();

  const loadLead = useCallback(() => {
    const data = getLeadById(leadId);
    if (!data) {
      setNotFound(true);
    } else {
      setLead(data);
      setNotFound(false);
    }
  }, [leadId]);

  useEffect(() => {
    loadLead();
  }, [loadLead]);

  // Keep this lead in sync with the shared server store so status/note changes
  // made on another browser or device show up here without a manual reload.
  // We sync on mount, poll while the tab is visible, re-sync when the tab
  // regains focus, and react to cross-tab changes. The merge in
  // syncLeadsFromServer is last-write-wins, so an open detail view converges
  // to whatever the most recent edit was, wherever it was made.
  useEffect(() => {
    let cancelled = false;
    const POLL_MS = 15000;
    let intervalId = null;

    // Re-read from the cache after ANY successful sync, not only one that
    // reported a delta. The list pages can gate on the delta counters because
    // they always render whatever the cache holds — but this page also decides
    // "not found" from it, and the counters describe what THIS call changed,
    // not what the cache contains. On a direct load of /admin/lms/lead/:id,
    // AdminLayout's own mount sync often wins the race and fills the cache
    // first; ours then reports 0/0/0 and the gate would strand the page on
    // "Lead not found" for a lead that is sitting right there.
    // loadLead() is a cache lookup plus two setStates that React bails out of
    // when nothing changed, so running it every poll costs nothing.
    const reloadAfterSync = (result) => {
      if (cancelled || result.error) return;
      loadLead();
    };

    const syncAndReload = () => {
      if (document.visibilityState !== "visible") return;
      syncLeadsFromServer().then(reloadAfterSync);
    };

    const start = () => {
      if (intervalId) return;
      intervalId = setInterval(syncAndReload, POLL_MS);
    };
    const stop = () => {
      if (!intervalId) return;
      clearInterval(intervalId);
      intervalId = null;
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        syncAndReload();
        start();
      } else {
        stop();
      }
    };

    // Reload instantly when this lead is mutated in another tab/window of the
    // same browser (BroadcastChannel / storage / same-tab event).
    const unsubscribe = onLeadsChanged(() => loadLead());

    // Initial sync on mount (independent of visibility-change events).
    syncLeadsFromServer().then(reloadAfterSync);

    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      stop();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      unsubscribe();
    };
  }, [loadLead]);

  const showSnackbar = (message, severity = "success") => {
    setSnackbar({ open: true, message, severity });
  };

  // A change the server did not store: say so, instead of the success shown
  // a moment ago. The lead service re-reads the store, and the page follows.
  useEffect(
    () =>
      onLeadWriteFailed(({ error }) => {
        setSnackbar({
          open: true,
          message: `Couldn’t save the change${error ? ` (${error})` : ""}. The lead has been reloaded from the server.`,
          severity: "error",
        });
      }),
    []
  );

  const retryLoad = async () => {
    if (retrying) return;
    setRetrying(true);
    try {
      const result = await syncLeadsFromServer();
      if (!result.error) loadLead();
    } finally {
      setRetrying(false);
    }
  };

  const handleStatusChange = (newStatus) => {
    updateLeadStatus(leadId, newStatus);
    loadLead();
    showSnackbar(`Status updated to "${getStatusConfig(newStatus).label}"`);
  };

  const handleNoteAdded = (updatedLead) => {
    setLead(updatedLead);
    showSnackbar("Note added");
  };

  const handleDelete = () => {
    deleteLead(leadId);
    setDeleteDialogOpen(false);
    // The list shows the confirmation: this page is gone once it navigates.
    navigate("/admin/lms", { state: { flash: "Lead deleted" } });
  };

  const backLink = (
    <Link to="/admin/lms" className={styles.backBtn}>
      <AdminIcon name="arrow-left" size={16} />
      Back to Leads
    </Link>
  );

  // Not in the store — known only once the store has loaded. Until then:
  // the loader, or why the store could not be read.
  if (notFound && !loaded) {
    if (!syncError) return <AdminLoader label="Loading enquiry" />;
    return (
      <div className={styles.page}>
        <PageHeader before={backLink} eyebrow="Enquiry" title="Enquiry unavailable" />
        <SyncNotice error={syncError} loaded={false} onRetry={retryLoad} retrying={retrying} />
      </div>
    );
  }

  // Not found state
  if (notFound) {
    return (
      <div className={styles.notFound}>
        <span className={styles.notFoundIcon}>
          <AdminIcon name="search" size={40} />
        </span>
        <h2 className={styles.notFoundTitle}>Lead not found</h2>
        <p className={styles.notFoundText}>
          The enquiry you're looking for doesn't exist or has been deleted.
        </p>
        {backLink}
      </div>
    );
  }

  // Loading state
  if (!lead) return null;

  return (
    <div className={styles.page}>
      <PageHeader
        before={backLink}
        eyebrow={`Enquiry — received ${formatDate(lead.submitted_at)}`}
        title={lead.name || "Unknown Lead"}
        titleClassName={styles.leadName}
        lede={
          <span className={styles.leadId}>
            ID: <span className={styles.leadIdValue}>{lead.lead_id}</span>
          </span>
        }
        actions={
          <div className={styles.statusControl}>
            <span className={styles.statusLabel} id="lead-status-label">
              Status
            </span>
            <Select
              value={lead.status || "new"}
              size="small"
              onChange={(e) => handleStatusChange(e.target.value)}
              renderValue={(value) => <StatusTag status={value} variant="plain" />}
              className={styles.statusSelect}
              SelectDisplayProps={{ "aria-labelledby": "lead-status-label" }}
            >
              {STATUS_OPTIONS.map((s) => (
                <MenuItem key={s.value} value={s.value}>
                  <StatusTag status={s.value} variant="plain" />
                </MenuItem>
              ))}
            </Select>
          </div>
        }
      />

      <SyncNotice error={syncError} loaded={loaded} onRetry={retryLoad} retrying={retrying} />

      {/* Two-Column Layout */}
      <div className={styles.columns}>
        {/* Left Column — Lead Information */}
        <div className={styles.leftColumn}>
          <InfoCard title="Contact details" icon="user">
            <dl className={styles.infoGrid}>
              <Info label="Full Name" empty={!lead.name}>
                {lead.name}
              </Info>
              <Info label="Mobile" empty={!lead.mobile}>
                <a href={`tel:${lead.mobile}`} className={styles.infoLink}>
                  {lead.mobile}
                </a>
              </Info>
              <Info label="Email" full empty={!lead.email}>
                <a href={`mailto:${lead.email}`} className={styles.infoLink}>
                  {lead.email}
                </a>
              </Info>
              <Info label="Organization" full empty={!lead.organization}>
                {lead.organization}
              </Info>
            </dl>
          </InfoCard>

          <InfoCard title="Enquiry" icon="enquiry">
            <dl className={styles.infoGrid}>
              <Info label="Interested In" full empty={!lead.service_interest}>
                {lead.service_interest}
              </Info>
              <Info label="Message" full empty={!lead.message}>
                <span className={styles.message}>{lead.message}</span>
              </Info>
            </dl>
          </InfoCard>

          <InfoCard title="Source" icon="globe">
            <dl className={styles.infoGrid}>
              <Info label="Source" empty={!lead.source}>
                <span className={styles.sourceChip}>{lead.source}</span>
              </Info>
              {lead.context_label && <Info label="Sent From">{lead.context_label}</Info>}
              <Info label="Page URL" full empty={!lead.page_url}>
                <span className={styles.breakAll} title={lead.page_url}>
                  {lead.page_url && lead.page_url.length > 60 ? lead.page_url.slice(0, 60) + "..." : lead.page_url}
                </span>
              </Info>
              {[
                { label: "UTM Source", value: lead.utm_source },
                { label: "UTM Medium", value: lead.utm_medium },
                { label: "UTM Campaign", value: lead.utm_campaign },
                { label: "UTM Term", value: lead.utm_term },
                { label: "UTM Content", value: lead.utm_content },
              ].map((item) => (
                <Info key={item.label} label={item.label} empty={!item.value}>
                  {item.value}
                </Info>
              ))}
            </dl>
          </InfoCard>

          <InfoCard title="Submission details" icon="info">
            <dl className={styles.infoGrid}>
              <Info label="Submitted At" full>
                {formatDate(lead.submitted_at)}
              </Info>
              <Info label="User Agent" full empty={!lead.user_agent}>
                <span className={styles.userAgent} title={lead.user_agent}>
                  {lead.user_agent && lead.user_agent.length > 80
                    ? lead.user_agent.slice(0, 80) + "..."
                    : lead.user_agent}
                </span>
              </Info>
            </dl>
          </InfoCard>
        </div>

        {/* Right Column — Actions & Activity */}
        <div className={styles.rightColumn}>
          <NotesSection
            leadId={lead.lead_id}
            notes={lead.notes}
            onNoteAdded={handleNoteAdded}
          />

          <InfoCard title="Activity timeline" icon="timeline">
            {(!lead.activity || lead.activity.length === 0) ? (
              <p className={styles.emptyTimeline}>No activity recorded.</p>
            ) : (
              <ol className={styles.timeline}>
                {[...(lead.activity || [])].reverse().map((act, i) => {
                  const actSc = getStatusConfig(act.status);
                  return (
                    <li key={i} className={styles.timelineItem}>
                      <span
                        className={styles.timelineDot}
                        style={{ backgroundColor: actSc.color }}
                        aria-hidden="true"
                      />
                      <div className={styles.timelineContent}>
                        <p className={styles.timelineAction}>{formatActivityAction(act.action)}</p>
                        <p className={styles.timelineTime}>{formatDate(act.timestamp)}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </InfoCard>

          {/* Action Buttons (desktop) */}
          <div className={`${styles.card} ${styles.desktopActions}`}>
            <div className={styles.actionButtons}>
              <MuiButton
                variant="outlined"
                color="error"
                fullWidth
                startIcon={<AdminIcon name="trash" size={18} />}
                onClick={() => setDeleteDialogOpen(true)}
                className={styles.deleteBtn}
              >
                Delete Lead
              </MuiButton>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Footer */}
      <div className={styles.mobileFooter}>
        <MuiButton
          variant="outlined"
          color="error"
          fullWidth
          startIcon={<AdminIcon name="trash" size={18} />}
          onClick={() => setDeleteDialogOpen(true)}
          className={styles.deleteBtn}
        >
          Delete Lead
        </MuiButton>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        aria-labelledby="lead-delete-title"
      >
        <DialogTitle id="lead-delete-title">Delete this lead?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this lead? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <MuiButton onClick={() => setDeleteDialogOpen(false)}>Cancel</MuiButton>
          <MuiButton onClick={handleDelete} color="error" variant="contained">
            Delete
          </MuiButton>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
          severity={snackbar.severity}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </div>
  );
};

export default LeadDetail;
