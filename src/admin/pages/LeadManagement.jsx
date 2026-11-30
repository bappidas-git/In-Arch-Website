/* ============================================
   Lead Management — every enquiry, in IN-ARCH
   --------------------------------------------
   The page opens like the others (eyebrow, Fraunces title, lede, actions),
   then a ledger strip of four figures and one paper card holding the
   filters, the active-filter chips, the selection bar, the leads and the
   pagination.

   - Filters: a full-width search, then Status, Interested In, Source and
     Date Range (two columns on phones, one row from 1024 px); a custom
     range adds two date fields.
   - The table from 768 px (Email and Interested In from 1025 px), cards
     below. A lead's status is its swatch and label (StatusTag) and is
     changed in place; selection reveals a forest bar, sticky under the top
     bar, with "Change status" and "Delete selected".

   Behaviour is the previous page's, unchanged: search, the four filters
   and Clear All, sorting on every column, 10 / 25 / 50 per page, select
   and select-all, bulk status and bulk delete (with confirm), inline
   status, view, single delete (with confirm), CSV import and export,
   refresh, the server sync on mount, the 15 s poll and cross-tab updates.

   Website check, 30 November 2026:
   - Selection is what you can see. The header checkbox reflects the leads
     on the current page (it used to compare counts, so page 2 showed "all
     selected" after selecting page 1, and unticking it dropped page 1's
     selection); a lead that a filter, a search or a delete takes off the
     list leaves the selection, so "Delete selected" never reaches a lead
     that is not on screen.
   - The page is kept in range: deleting the last lead of the last page (or
     narrowing a filter) used to leave an empty table ("21–20 of 20").
   - The delete dialog keeps its wording while it closes (it flashed
     "Delete 0 leads?"), and deletes exactly what was confirmed.
   - The custom range's dates bound each other, and change the page back to
     the first; its chip names the dates.
   - Until the store has loaded the list area is a loader (it said "No
     enquiry leads found"); a failed load shows its reason with "Try again";
     a change the server refuses is reported instead of a false success;
     the import reports rows the server refused, and a file that is not a
     leads CSV; "Lead deleted" from a lead's page is shown here.
   ============================================ */

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  TextField,
  InputAdornment,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TablePagination,
  TableSortLabel,
  Checkbox,
  Chip,
  Button as MuiButton,
  Menu,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Snackbar,
  Alert,
} from "@mui/material";
import {
  getLeads,
  updateLeadStatus,
  deleteLead,
  deleteLeads,
  exportLeadsCSV,
  importLeadsCSV,
  getLeadStats,
  syncLeadsFromServer,
  onLeadsChanged,
  onLeadWriteFailed,
  startOfLocalDay,
} from "../utils/leadService";
import useLeadSyncState from "../utils/useLeadSyncState";
import { STATUS_OPTIONS, getStatusConfig } from "../utils/leadStatus";
import { expertiseTitles } from "../../data/expertiseData";
import useMediaQuery from "../../hooks/useMediaQuery";
import Button from "../../components/ui/Button/Button";
import PageHeader from "../components/PageHeader";
import StatusTag from "../components/StatusTag";
import ToolButton from "../components/ToolButton";
import AdminIcon from "../components/AdminIcon";
import AdminLoader from "../components/AdminLoader";
import SyncNotice from "../components/SyncNotice";
import styles from "./LeadManagement.module.css";

// The enquiry form's catch-all option, mirrored from UnifiedLeadForm.
const SOMETHING_ELSE = "Something else";

const DATE_RANGE_OPTIONS = [
  { value: "all", label: "All Time" },
  { value: "today", label: "Today" },
  { value: "week", label: "This Week" },
  { value: "month", label: "This Month" },
  { value: "custom", label: "Custom Range" },
];

/** The date filter's chip: the option's name, or a custom range's dates. */
const dateChipLabel = (dateRange, start, end) => {
  if (dateRange !== "custom") {
    return DATE_RANGE_OPTIONS.find((d) => d.value === dateRange)?.label || "";
  }
  const day = (value) => {
    const d = startOfLocalDay(value);
    return d ? d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "";
  };
  const from = day(start);
  const to = day(end);
  if (from && to) return `${from} – ${to}`;
  if (from) return `from ${from}`;
  if (to) return `until ${to}`;
  return "Custom Range";
};

const formatShortDate = (dateStr) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Columns config — `service_interest` is the canonical key (kept from the
// public form), displayed as "Interested In" in the UI. `organization` took
// the slot the retired `state` column used to occupy.
const COLUMNS = [
  { id: "name", label: "Name", sortable: true },
  { id: "mobile", label: "Mobile", sortable: true, width: 130 },
  { id: "email", label: "Email", sortable: true, hideTablet: true },
  { id: "organization", label: "Organization", sortable: true, width: 160 },
  {
    id: "service_interest",
    label: "Interested In",
    sortable: true,
    hideTablet: true,
  },
  { id: "source", label: "Source", sortable: true, width: 130 },
  { id: "status", label: "Status", sortable: true, width: 168 },
  { id: "submitted_at", label: "Date", sortable: true, width: 112 },
];

/** A lead's status, changed in place (table rows and cards). */
const StatusSelect = ({ lead, onChange, className }) => (
  <Select
    value={lead.status || "new"}
    size="small"
    onChange={(e) => onChange(lead.lead_id, e.target.value)}
    renderValue={(value) => <StatusTag status={value} variant="plain" />}
    className={className}
    SelectDisplayProps={{ "aria-label": `Status of ${lead.name || "this lead"}` }}
  >
    {STATUS_OPTIONS.map((s) => (
      <MenuItem key={s.value} value={s.value}>
        <StatusTag status={s.value} variant="plain" />
      </MenuItem>
    ))}
  </Select>
);

const LeadManagement = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { loaded, error: syncError } = useLeadSyncState();

  // Data state
  const [leads, setLeads] = useState([]);
  const [stats, setStats] = useState(null);

  // Filter state
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [interestFilter, setInterestFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [dateRange, setDateRange] = useState("all");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  // Table state
  const [orderBy, setOrderBy] = useState("submitted_at");
  const [order, setOrder] = useState("desc");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [selected, setSelected] = useState([]);

  // UI state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  // What the open dialog asks about — kept after it closes, so its wording
  // does not change while it fades out: { ids, single }.
  const [deleteRequest, setDeleteRequest] = useState({ ids: [], single: false });
  const [bulkStatusMenu, setBulkStatusMenu] = useState(null);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [moreMenuAnchor, setMoreMenuAnchor] = useState(null);
  const fileInputRef = useRef(null);
  const isMobile = useMediaQuery("(max-width: 768px)");
  const isTablet = useMediaQuery("(max-width: 1024px)");

  // Sources + "Interested In" values present in the data
  const [availableSources, setAvailableSources] = useState([]);
  const [leadInterests, setLeadInterests] = useState([]);

  // Manual refresh state
  const [refreshing, setRefreshing] = useState(false);

  // Load data
  const loadData = useCallback(() => {
    const filters = {
      search,
      status: statusFilter,
      interest: interestFilter,
      source: sourceFilter,
      dateRange,
      startDate: customStart,
      endDate: customEnd,
    };
    const data = getLeads(filters);
    setLeads(data);

    const s = getLeadStats();
    setStats(s);
    setAvailableSources(s.sources);
    setLeadInterests(s.interests);
  }, [
    search,
    statusFilter,
    interestFilter,
    sourceFilter,
    dateRange,
    customStart,
    customEnd,
  ]);

  // "Interested In" options = the service titles + the form's catch-all,
  // unioned with whatever is actually stored (so legacy values such as
  // "General Enquiry" stay selectable instead of being unfilterable).
  const interestOptions = useMemo(() => {
    const known = [...expertiseTitles, SOMETHING_ELSE];
    const extras = leadInterests.filter((i) => !known.includes(i)).sort();
    return [...known, ...extras];
  }, [leadInterests]);

  // Keep the latest loadData in a ref so event listeners below don't need
  // to re-bind every time filters change.
  const loadDataRef = useRef(loadData);
  useEffect(() => {
    loadDataRef.current = loadData;
  }, [loadData]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Refresh from the server on mount so newly submitted leads from
  // other browsers/devices appear without requiring a full app reload.
  // Leads from paid traffic (Meta/Google ads) are submitted from a visitor's
  // browser, so the admin's localStorage is never the source of truth — the
  // server is. We sync on mount, then poll on an interval below.
  useEffect(() => {
    syncLeadsFromServer().then((result) => {
      if (
        !result.error &&
        (result.added > 0 || result.updated > 0 || result.removed > 0)
      ) {
        loadDataRef.current();
      }
    });
  }, []);

  // Auto-poll the server for new leads while the admin tab is visible.
  // Without this, leads submitted by ad visitors on other devices don't
  // appear until the admin clicks Refresh or the tab regains focus.
  useEffect(() => {
    const POLL_MS = 15000;
    let intervalId = null;

    const poll = () => {
      if (document.visibilityState !== "visible") return;
      syncLeadsFromServer().then((result) => {
        if (
          !result.error &&
          (result.added > 0 || result.updated > 0 || result.removed > 0)
        ) {
          loadDataRef.current();
        }
      });
    };

    const start = () => {
      if (intervalId) return;
      intervalId = setInterval(poll, POLL_MS);
    };
    const stop = () => {
      if (!intervalId) return;
      clearInterval(intervalId);
      intervalId = null;
    };

    if (document.visibilityState === "visible") start();
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        poll();
        start();
      } else {
        stop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      stop();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // Live-sync: reflect new leads and admin edits (status, notes, deletes)
  // without a hard reload. `onLeadsChanged` covers every channel — a new
  // public submission, a mutation in this same tab, a cross-tab `storage`
  // write, and a BroadcastChannel message from another window of the same
  // browser — so a status change in one window appears in all of them.
  useEffect(() => onLeadsChanged(() => loadDataRef.current()), []);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const result = await syncLeadsFromServer();
      loadData();
      if (result.error) {
        showSnackbar(`Refresh failed: ${result.error}`, "error");
      } else {
        const parts = [];
        if (result.added > 0)
          parts.push(`${result.added} new`);
        if (result.updated > 0)
          parts.push(`${result.updated} updated`);
        if (result.removed > 0)
          parts.push(`${result.removed} removed`);
        showSnackbar(
          parts.length > 0
            ? `Refreshed — ${parts.join(", ")}`
            : "Refreshed — already up to date",
        );
      }
    } finally {
      setRefreshing(false);
    }
  };

  // Sorting
  const sortedLeads = useMemo(() => {
    const sorted = [...leads];
    sorted.sort((a, b) => {
      let aVal = a[orderBy] || "";
      let bVal = b[orderBy] || "";
      if (orderBy === "submitted_at") {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      } else {
        aVal = String(aVal).toLowerCase();
        bVal = String(bVal).toLowerCase();
      }
      if (aVal < bVal) return order === "asc" ? -1 : 1;
      if (aVal > bVal) return order === "asc" ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [leads, orderBy, order]);

  // Keep the page in range when the list shrinks (a delete, a filter, a
  // sync): the last page that exists is drawn at once — never an empty
  // table — and stored.
  const lastPage = Math.max(0, Math.ceil(sortedLeads.length / rowsPerPage) - 1);
  const currentPage = Math.min(page, lastPage);
  useEffect(() => {
    if (page !== currentPage) setPage(currentPage);
  }, [page, currentPage]);

  // Paginated leads
  const paginatedLeads = useMemo(
    () =>
      sortedLeads.slice(currentPage * rowsPerPage, currentPage * rowsPerPage + rowsPerPage),
    [sortedLeads, currentPage, rowsPerPage],
  );

  // The leads on this page, and how many of them are selected — what the
  // header checkbox shows and toggles.
  const pageIds = useMemo(() => paginatedLeads.map((l) => l.lead_id), [paginatedLeads]);
  const selectedOnPage = pageIds.filter((id) => selected.includes(id)).length;

  // Selection is what can be seen: a lead that a filter, a search, a delete
  // or a sync takes off the list leaves the selection, so a bulk action
  // never reaches a lead that is not on screen.
  useEffect(() => {
    const visible = new Set(leads.map((l) => l.lead_id));
    setSelected((prev) => {
      const next = prev.filter((id) => visible.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [leads]);

  // Handlers
  const handleSort = (column) => {
    if (orderBy === column) {
      setOrder(order === "asc" ? "desc" : "asc");
    } else {
      setOrderBy(column);
      setOrder("asc");
    }
  };

  // Ticks or unticks this page's leads; a selection on other pages stays.
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelected((prev) => [...prev, ...pageIds.filter((id) => !prev.includes(id))]);
    } else {
      setSelected((prev) => prev.filter((id) => !pageIds.includes(id)));
    }
  };

  const handleSelectOne = (id) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    );
  };

  const handleStatusChange = (id, newStatus) => {
    updateLeadStatus(id, newStatus);
    loadData();
    showSnackbar(`Status updated to "${getStatusConfig(newStatus).label}"`);
  };

  const handleBulkStatusChange = (newStatus) => {
    const count = selected.length;
    selected.forEach((id) => updateLeadStatus(id, newStatus));
    setBulkStatusMenu(null);
    setSelected([]);
    loadData();
    showSnackbar(`Updated ${count} leads to "${getStatusConfig(newStatus).label}"`);
  };

  const handleViewDetail = (lead) => {
    navigate(`/admin/lms/lead/${lead.lead_id}`);
  };

  // null = the selection (bulk), a lead id = that one lead.
  const askDelete = (leadId) => {
    setDeleteRequest(leadId ? { ids: [leadId], single: true } : { ids: [...selected], single: false });
    setDeleteDialogOpen(true);
  };

  // Deletes exactly what the dialog asked about.
  const handleDeleteConfirm = () => {
    const { ids, single } = deleteRequest;
    if (single) {
      deleteLead(ids[0]);
      showSnackbar("Lead deleted");
    } else {
      deleteLeads(ids);
      showSnackbar(`${ids.length} lead${ids.length === 1 ? "" : "s"} deleted`);
    }
    setSelected((prev) => prev.filter((id) => !ids.includes(id)));
    setDeleteDialogOpen(false);
    loadData();
  };

  const handleExport = () => {
    const dataToExport =
      selected.length > 0
        ? leads.filter((l) => selected.includes(l.lead_id))
        : leads;
    exportLeadsCSV(dataToExport);
    showSnackbar(`Exported ${dataToExport.length} leads`);
  };

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const result = await importLeadsCSV(ev.target.result);
      loadData();
      if (result.error && !result.imported) {
        showSnackbar(`Import failed: ${result.error}`, "error");
        return;
      }
      showSnackbar(
        `Imported ${result.imported} leads (${result.duplicates} duplicates skipped${
          result.failed ? `, ${result.failed} not saved — try importing the file again` : ""
        })`,
        result.failed ? "warning" : "success",
      );
    };
    reader.onerror = () => showSnackbar("Couldn’t read that file.", "error");
    reader.readAsText(file);
    e.target.value = "";
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setInterestFilter("all");
    setSourceFilter("all");
    setDateRange("all");
    setCustomStart("");
    setCustomEnd("");
    setPage(0);
  };

  const showSnackbar = (message, severity = "success") => {
    setSnackbar({ open: true, message, severity });
  };

  // A change the server did not store: say so, instead of the success shown a
  // moment ago. The lead service re-reads the store and the list follows.
  useEffect(
    () =>
      onLeadWriteFailed(({ action, error }) => {
        setSnackbar({
          open: true,
          message: `Couldn’t ${action === "delete" ? "delete" : "save the change"}${
            error ? ` (${error})` : ""
          }. The list has been reloaded from the server.`,
          severity: "error",
        });
      }),
    [],
  );

  // A confirmation handed over by another page (a lead's "Delete"): shown
  // once, then cleared so a refresh or Back does not show it again.
  useEffect(() => {
    const flash = location.state && location.state.flash;
    if (!flash) return;
    setSnackbar({ open: true, message: flash, severity: "success" });
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
  }, [location.state, location.pathname, location.search, navigate]);

  const hasActiveFilters =
    search ||
    statusFilter !== "all" ||
    interestFilter !== "all" ||
    sourceFilter !== "all" ||
    dateRange !== "all";

  const visibleColumns = COLUMNS.filter((col) => !(col.hideTablet && isTablet));

  const statCells = stats
    ? [
        { label: "Total Leads", value: stats.totalLeads },
        { label: "New Today", value: stats.newLeads24h },
        { label: "Conversion Rate", value: `${stats.conversionRate}%` },
        { label: "Top Source", value: stats.topSource, text: true },
      ]
    : [];

  return (
    <div className={styles.page}>
      <input
        type="file"
        accept=".csv"
        ref={fileInputRef}
        className={styles.fileInput}
        onChange={handleImport}
        tabIndex={-1}
        aria-hidden="true"
      />

      <PageHeader
        eyebrow="Leads"
        title={
          <>
            Enquiry <span className="ia-accent">Leads</span>
          </>
        }
        lede="View and manage every enquiry from your website in one place."
        actions={
          <>
            <div className={styles.headerActions}>
              <Tooltip title="Refresh leads">
                <span>
                  <ToolButton
                    label="Refresh leads"
                    icon="refresh"
                    onClick={handleRefresh}
                    disabled={refreshing}
                    spinning={refreshing}
                  />
                </span>
              </Tooltip>
              <Button variant="secondary" size="md" icon="arrow-up" onClick={() => fileInputRef.current?.click()}>
                Import CSV
              </Button>
              <Button variant="secondary" size="md" icon="arrow-down" onClick={handleExport}>
                Export CSV
              </Button>
            </div>
            {/* Phones: the same three actions in a menu */}
            <span className={styles.moreMenuBtn}>
              <ToolButton
                label="More actions"
                icon="more"
                onClick={(e) => setMoreMenuAnchor(e.currentTarget)}
                aria-haspopup="menu"
                aria-expanded={Boolean(moreMenuAnchor)}
              />
            </span>
          </>
        }
      />
      <Menu
        anchorEl={moreMenuAnchor}
        open={Boolean(moreMenuAnchor)}
        onClose={() => setMoreMenuAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <MenuItem
          onClick={() => {
            handleRefresh();
            setMoreMenuAnchor(null);
          }}
          disabled={refreshing}
        >
          <AdminIcon name="refresh" size={18} />
          Refresh
        </MenuItem>
        <MenuItem
          onClick={() => {
            fileInputRef.current?.click();
            setMoreMenuAnchor(null);
          }}
        >
          <AdminIcon name="upload" size={18} />
          Import CSV
        </MenuItem>
        <MenuItem
          onClick={() => {
            handleExport();
            setMoreMenuAnchor(null);
          }}
        >
          <AdminIcon name="download" size={18} />
          Export CSV
        </MenuItem>
      </Menu>

      <SyncNotice error={syncError} loaded={loaded} onRetry={handleRefresh} retrying={refreshing} />

      {/* Stats Summary — one ledger strip */}
      {loaded && stats && (
        <dl className={styles.statsGrid}>
          {statCells.map((cell) => (
            <div key={cell.label} className={styles.statCard}>
              <dt className={styles.statLabel}>{cell.label}</dt>
              <dd
                className={cell.text ? `${styles.statValue} ${styles.statText}` : styles.statValue}
                title={cell.text ? String(cell.value) : undefined}
              >
                {cell.value}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {/* Filters & Table Card */}
      <section className={styles.card} aria-label="Leads">
        {/* Filter Bar */}
        <div className={styles.filtersBar}>
          <TextField
            size="small"
            placeholder="Search by name, email, mobile, organization, or interest..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className={styles.search}
            inputProps={{ "aria-label": "Search leads" }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <AdminIcon name="search" size={18} />
                </InputAdornment>
              ),
            }}
          />
          <FormControl size="small" className={styles.filter}>
            <InputLabel id="lms-filter-status-label">Status</InputLabel>
            <Select
              labelId="lms-filter-status-label"
              value={statusFilter}
              label="Status"
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="all">All Status</MenuItem>
              {STATUS_OPTIONS.map((s) => (
                <MenuItem key={s.value} value={s.value}>
                  {s.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" className={`${styles.filter} ${styles.filterWide}`}>
            <InputLabel id="lms-filter-interest-label">Interested In</InputLabel>
            <Select
              labelId="lms-filter-interest-label"
              value={interestFilter}
              label="Interested In"
              onChange={(e) => {
                setInterestFilter(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="all">All Interests</MenuItem>
              {interestOptions.map((i) => (
                <MenuItem key={i} value={i}>
                  {i}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" className={styles.filter}>
            <InputLabel id="lms-filter-source-label">Source</InputLabel>
            <Select
              labelId="lms-filter-source-label"
              value={sourceFilter}
              label="Source"
              onChange={(e) => {
                setSourceFilter(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="all">All Sources</MenuItem>
              {availableSources.map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" className={styles.filter}>
            <InputLabel id="lms-filter-date-label">Date Range</InputLabel>
            <Select
              labelId="lms-filter-date-label"
              value={dateRange}
              label="Date Range"
              onChange={(e) => {
                setDateRange(e.target.value);
                setPage(0);
              }}
            >
              {DATE_RANGE_OPTIONS.map((d) => (
                <MenuItem key={d.value} value={d.value}>
                  {d.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          {dateRange === "custom" && (
            <>
              <TextField
                size="small"
                type="date"
                label="Start Date"
                value={customStart}
                onChange={(e) => {
                  setCustomStart(e.target.value);
                  setPage(0);
                }}
                InputLabelProps={{ shrink: true }}
                inputProps={{ max: customEnd || undefined }}
                className={styles.filter}
              />
              <TextField
                size="small"
                type="date"
                label="End Date"
                value={customEnd}
                onChange={(e) => {
                  setCustomEnd(e.target.value);
                  setPage(0);
                }}
                InputLabelProps={{ shrink: true }}
                inputProps={{ min: customStart || undefined }}
                className={styles.filter}
              />
            </>
          )}
        </div>

        {/* Active filter chips */}
        {hasActiveFilters && (
          <div className={styles.filterChips}>
            <span className={styles.chipsLabel}>Filtered by</span>
            {search && (
              <Chip label={`Search: "${search}"`} size="small" onDelete={() => setSearch("")} />
            )}
            {statusFilter !== "all" && (
              <Chip
                label={`Status: ${getStatusConfig(statusFilter).label}`}
                size="small"
                onDelete={() => setStatusFilter("all")}
              />
            )}
            {interestFilter !== "all" && (
              <Chip
                label={`Interested In: ${interestFilter}`}
                size="small"
                onDelete={() => setInterestFilter("all")}
              />
            )}
            {sourceFilter !== "all" && (
              <Chip label={`Source: ${sourceFilter}`} size="small" onDelete={() => setSourceFilter("all")} />
            )}
            {dateRange !== "all" && (
              <Chip
                label={`Date: ${dateChipLabel(dateRange, customStart, customEnd)}`}
                size="small"
                onDelete={() => {
                  setDateRange("all");
                  setCustomStart("");
                  setCustomEnd("");
                }}
              />
            )}
            <Chip label="Clear All" size="small" variant="outlined" onClick={clearFilters} />
          </div>
        )}

        {/* Bulk actions bar */}
        {selected.length > 0 && (
          <div className={styles.bulkBar} data-tone="dark">
            <p className={styles.bulkCount}>
              {selected.length} lead{selected.length > 1 ? "s" : ""} selected
            </p>
            <div className={styles.bulkActions}>
              <MuiButton
                size="small"
                variant="outlined"
                onClick={(e) => setBulkStatusMenu(e.currentTarget)}
                startIcon={<AdminIcon name="swap" size={16} />}
                className={styles.bulkButton}
                aria-haspopup="menu"
              >
                Change Status
              </MuiButton>
              <MuiButton
                size="small"
                variant="outlined"
                onClick={() => askDelete(null)}
                startIcon={<AdminIcon name="trash" size={16} />}
                className={`${styles.bulkButton} ${styles.bulkDanger}`}
              >
                Delete Selected
              </MuiButton>
            </div>
            <Menu
              anchorEl={bulkStatusMenu}
              open={Boolean(bulkStatusMenu)}
              onClose={() => setBulkStatusMenu(null)}
            >
              {STATUS_OPTIONS.map((s) => (
                <MenuItem key={s.value} onClick={() => handleBulkStatusChange(s.value)}>
                  <StatusTag status={s.value} variant="plain" />
                </MenuItem>
              ))}
            </Menu>
          </div>
        )}

        {/* Content: Loading / Empty / Table / Cards */}
        {!loaded ? (
          !syncError && <AdminLoader label="Loading leads" />
        ) : leads.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyIcon}>
              <AdminIcon name={hasActiveFilters ? "search" : "inbox"} size={40} />
            </span>
            <p className={styles.emptyText}>No enquiry leads found</p>
            <p className={styles.emptySubtext}>
              {hasActiveFilters
                ? "No results match your current filters. Try adjusting your search or filters."
                : "New enquiry leads will appear here as they come in from your website forms."}
            </p>
            {hasActiveFilters && (
              <Button variant="secondary" size="md" icon="close" onClick={clearFilters}>
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className={styles.desktopTable}>
              <div className={styles.tableWrap}>
                <Table size="small" className={styles.table}>
                  <TableHead>
                    <TableRow>
                      <TableCell padding="checkbox">
                        <Checkbox
                          indeterminate={
                            selectedOnPage > 0 &&
                            selectedOnPage < pageIds.length
                          }
                          checked={
                            pageIds.length > 0 &&
                            selectedOnPage === pageIds.length
                          }
                          onChange={handleSelectAll}
                          size="small"
                          inputProps={{ "aria-label": "Select every lead on this page" }}
                        />
                      </TableCell>
                      {visibleColumns.map((col) => (
                        <TableCell
                          key={col.id}
                          style={col.width ? { width: col.width } : undefined}
                          sortDirection={orderBy === col.id ? order : false}
                        >
                          {col.sortable ? (
                            <TableSortLabel
                              active={orderBy === col.id}
                              direction={orderBy === col.id ? order : "asc"}
                              onClick={() => handleSort(col.id)}
                            >
                              {col.label}
                            </TableSortLabel>
                          ) : (
                            col.label
                          )}
                        </TableCell>
                      ))}
                      <TableCell align="right" style={{ width: 104 }}>
                        Actions
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedLeads.map((lead) => {
                      const isSelected = selected.includes(lead.lead_id);
                      return (
                        <TableRow
                          key={lead.lead_id}
                          onClick={() => handleViewDetail(lead)}
                          className={isSelected ? `${styles.row} ${styles.rowSelected}` : styles.row}
                        >
                          <TableCell
                            padding="checkbox"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Checkbox
                              checked={isSelected}
                              onChange={() => handleSelectOne(lead.lead_id)}
                              size="small"
                              inputProps={{ "aria-label": `Select ${lead.name || "lead"}` }}
                            />
                          </TableCell>
                          <TableCell className={styles.cellName}>
                            {lead.name || "—"}
                          </TableCell>
                          <TableCell className={styles.cellMobile}>
                            {lead.mobile || "—"}
                          </TableCell>
                          {!isTablet && (
                            <TableCell className={styles.cellEmail} title={lead.email || undefined}>
                              {lead.email || "—"}
                            </TableCell>
                          )}
                          <TableCell className={styles.cellMuted} title={lead.organization || undefined}>
                            <span className={styles.clamp}>{lead.organization || "—"}</span>
                          </TableCell>
                          {!isTablet && (
                            <TableCell className={styles.cellMuted} title={lead.service_interest || undefined}>
                              <span className={styles.clamp}>{lead.service_interest || "—"}</span>
                            </TableCell>
                          )}
                          <TableCell>
                            <span className={styles.sourceTag} title={lead.source || undefined}>
                              {lead.source || "—"}
                            </span>
                          </TableCell>
                          <TableCell onClick={(e) => e.stopPropagation()}>
                            <StatusSelect lead={lead} onChange={handleStatusChange} className={styles.statusSelect} />
                          </TableCell>
                          <TableCell className={styles.cellDate}>
                            {formatShortDate(lead.submitted_at)}
                          </TableCell>
                          <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                            <span className={styles.rowActions}>
                              <Tooltip title="View Details">
                                <ToolButton
                                  label={`View details for ${lead.name || "this lead"}`}
                                  icon="view"
                                  size={36}
                                  onClick={() => handleViewDetail(lead)}
                                />
                              </Tooltip>
                              <Tooltip title="Delete">
                                <ToolButton
                                  label={`Delete ${lead.name || "this lead"}`}
                                  icon="trash"
                                  size={36}
                                  tone="danger"
                                  onClick={() => askDelete(lead.lead_id)}
                                />
                              </Tooltip>
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Mobile Card Layout */}
            <ul className={styles.mobileCards}>
              {paginatedLeads.map((lead) => {
                const isSelected = selected.includes(lead.lead_id);
                return (
                  <li
                    key={lead.lead_id}
                    className={`${styles.leadCard} ${isSelected ? styles.leadCardSelected : ""}`}
                  >
                    <div className={styles.leadCardTop}>
                      <Checkbox
                        checked={isSelected}
                        onChange={() => handleSelectOne(lead.lead_id)}
                        size="small"
                        className={styles.leadCardCheck}
                        inputProps={{ "aria-label": `Select ${lead.name || "lead"}` }}
                      />
                      <span className={styles.leadCardName}>{lead.name || "—"}</span>
                      <span className={styles.leadCardDate}>
                        {formatShortDate(lead.submitted_at)}
                      </span>
                    </div>
                    <div className={styles.leadCardBody}>
                      <span className={styles.leadCardMobile}>{lead.mobile || "—"}</span>
                      <span className={styles.leadCardInterest}>
                        {lead.service_interest || "—"}
                        {lead.organization ? ` · ${lead.organization}` : ""}
                      </span>
                      <div className={styles.leadCardChips}>
                        <span className={styles.sourceTag}>{lead.source || "—"}</span>
                        <StatusSelect lead={lead} onChange={handleStatusChange} className={styles.statusSelect} />
                      </div>
                    </div>
                    <div className={styles.leadCardActions}>
                      <ToolButton
                        label={`View details for ${lead.name || "this lead"}`}
                        icon="view"
                        onClick={() => handleViewDetail(lead)}
                      />
                      <ToolButton
                        label={`Delete ${lead.name || "this lead"}`}
                        icon="trash"
                        tone="danger"
                        onClick={() => askDelete(lead.lead_id)}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Pagination */}
            <TablePagination
              component="div"
              count={sortedLeads.length}
              page={currentPage}
              onPageChange={(_, p) => setPage(p)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={[10, 25, 50]}
              labelRowsPerPage="Per page"
              sx={
                isMobile
                  ? {
                      "& .MuiTablePagination-selectLabel": { display: "none" },
                      "& .MuiTablePagination-select": { display: "none" },
                      "& .MuiInputBase-root": { display: "none" },
                    }
                  : undefined
              }
            />
          </>
        )}
      </section>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        aria-labelledby="lms-delete-title"
      >
        <DialogTitle id="lms-delete-title">
          {deleteRequest.single
            ? "Delete this lead?"
            : `Delete ${deleteRequest.ids.length} lead${deleteRequest.ids.length === 1 ? "" : "s"}?`}
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            {deleteRequest.single
              ? "Are you sure you want to delete this lead? This action cannot be undone."
              : `Are you sure you want to delete ${deleteRequest.ids.length} selected lead(s)? This action cannot be undone.`}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <MuiButton onClick={() => setDeleteDialogOpen(false)}>Cancel</MuiButton>
          <MuiButton onClick={handleDeleteConfirm} color="error" variant="contained">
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

export default LeadManagement;
