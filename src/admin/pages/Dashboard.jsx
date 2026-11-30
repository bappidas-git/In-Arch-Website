/* ============================================
   Dashboard — the enquiry desk at a glance
   --------------------------------------------
   Opens like an IN-ARCH page: today's date as the eyebrow, a greeting in
   Fraunces with its one italic terracotta word, and the screen's actions
   (refresh, export, all leads). Then:

   - the key figures as one ledger strip (four cells between hairlines,
     figures in Fraunces with lining numerals);
   - the 14-day trend (TrendChart) and the status breakdown — a thin
     segmented bar in the status colours with a labelled legend (count and
     share), so no status is read by colour alone;
   - the five most recent enquiries: a table from 768 px, cards below.

   Data and behaviour are unchanged: stats from the server-backed cache,
   sync on mount, cross-tab updates, a 15 s poll while visible, refresh
   with a snackbar, CSV export.

   Website check, 30 November 2026: until the store has loaded, the figures
   and lists below the header are a loader — they used to read "0" and
   "No enquiries yet" while the first sync was still out, and stayed that
   way when it failed. A failed load or refresh now shows its reason with
   "Try again" (SyncNotice), and the refresh message counts updates and
   removals as well as new enquiries.
   ============================================ */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Tooltip, Snackbar, Alert } from '@mui/material';
import { useAdminAuth } from '../context/AdminAuthContext';
import { getLeadStats, exportLeadsCSV, getLeads, syncLeadsFromServer, onLeadsChanged } from '../utils/leadService';
import useLeadSyncState from '../utils/useLeadSyncState';
import { siteConfig } from '../../data/siteConfig';
import Button from '../../components/ui/Button/Button';
import PageHeader from '../components/PageHeader';
import AdminLoader from '../components/AdminLoader';
import SyncNotice from '../components/SyncNotice';
import StatusTag from '../components/StatusTag';
import TrendChart from '../components/TrendChart';
import ToolButton from '../components/ToolButton';
import AdminIcon from '../components/AdminIcon';
import styles from './Dashboard.module.css';

const formatDate = () =>
  new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
};

// Short "x ago" label for the recent-enquiries table.
const timeAgo = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

const fullDate = (dateStr) => {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const share = (count, total) => (total > 0 ? Math.round((count / total) * 100) : 0);

/* ── Status breakdown — thin segmented bar + labelled legend ── */
const StatusBreakdown = ({ breakdown = [], total = 0 }) => (
  <>
    <div className={styles.breakdownBar} aria-hidden="true">
      {total === 0 ? (
        <div className={styles.breakdownEmptyBar} />
      ) : (
        breakdown
          .filter((s) => s.count > 0)
          .map((s) => (
            <div
              key={s.value}
              className={styles.breakdownSegment}
              style={{ flexGrow: s.count, background: s.color }}
              title={`${s.label}: ${s.count} (${share(s.count, total)}%)`}
            />
          ))
      )}
    </div>
    <ul className={styles.breakdownLegend}>
      {breakdown.map((s) => (
        <li key={s.value} className={styles.legendItem} data-empty={s.count === 0 ? '' : undefined}>
          <span className={styles.legendDot} style={{ background: s.color }} aria-hidden="true" />
          <span className={styles.legendLabel}>{s.label}</span>
          <span className={styles.legendCount}>{s.count}</span>
          <span className={styles.legendShare}>{share(s.count, total)}%</span>
        </li>
      ))}
    </ul>
  </>
);

const Dashboard = () => {
  useAdminAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });
  const { loaded, error: syncError } = useLeadSyncState();

  useEffect(() => {
    const refresh = () => setStats(getLeadStats());
    refresh();

    // Initial server sync so leads submitted on other devices appear. React to
    // BOTH new leads and updated ones (e.g. a status change made on another
    // device) so the recent-enquiries status chips stay current.
    syncLeadsFromServer().then((result) => {
      if (!result.error && (result.added > 0 || result.updated > 0)) refresh();
    });

    // Reflect new leads and admin edits from any tab/window of this browser.
    const unsubscribe = onLeadsChanged(refresh);

    // Poll the server every 15s while visible to catch new leads and status
    // changes synced from other devices.
    const POLL_MS = 15000;
    let intervalId = null;
    const poll = () => {
      if (document.visibilityState !== "visible") return;
      syncLeadsFromServer().then((result) => {
        if (!result.error && (result.added > 0 || result.updated > 0)) refresh();
      });
    };
    const startPolling = () => {
      if (!intervalId) intervalId = setInterval(poll, POLL_MS);
    };
    const stopPolling = () => {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        poll();
        refresh();
        startPolling();
      } else {
        stopPolling();
      }
    };

    if (document.visibilityState === "visible") startPolling();

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      stopPolling();
      unsubscribe();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const rate = stats?.conversionRate ?? 0;
  const statCards = [
    { label: 'Total Enquiries', value: stats?.totalLeads ?? 0, note: 'All time' },
    { label: 'New Today', value: stats?.newLeads24h ?? 0, note: 'Since midnight' },
    { label: 'This Week', value: stats?.weekLeads ?? 0, note: 'Since Sunday' },
    { label: 'Conversion Rate', value: rate, unit: '%', note: 'Enquiries marked Converted' },
  ];

  const recentLeads = stats?.recentLeads || [];
  const trend = stats?.trend || [];
  const trendTotal = trend.reduce((sum, d) => sum + d.count, 0);
  const breakdown = stats?.statusBreakdown || [];
  const total = stats?.totalLeads ?? 0;

  const handleExportCSV = () => {
    const leads = getLeads();
    exportLeadsCSV(leads);
  };

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const result = await syncLeadsFromServer();
      setStats(getLeadStats());
      if (result.error) {
        setSnackbar({ open: true, message: `Refresh failed: ${result.error}`, severity: "error" });
      } else {
        const parts = [];
        if (result.added > 0) parts.push(`${result.added} new enquir${result.added === 1 ? "y" : "ies"}`);
        if (result.updated > 0) parts.push(`${result.updated} updated`);
        if (result.removed > 0) parts.push(`${result.removed} removed`);
        setSnackbar({
          open: true,
          message: parts.length > 0 ? `Refreshed — ${parts.join(", ")}` : "Refreshed — already up to date",
          severity: "success",
        });
      }
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className={styles.dashboard}>
      <PageHeader
        eyebrow={formatDate()}
        title={
          <>
            Good <span className="ia-accent">{greeting()}.</span>
          </>
        }
        lede="Here’s the latest from your enquiry desk."
        actions={
          <>
            <Tooltip title="Refresh enquiries">
              <span>
                <ToolButton
                  label="Refresh enquiries"
                  icon="refresh"
                  onClick={handleRefresh}
                  disabled={refreshing}
                  spinning={refreshing}
                />
              </span>
            </Tooltip>
            <Button variant="secondary" size="md" icon="arrow-down" onClick={handleExportCSV}>
              Export CSV
            </Button>
            <Button size="md" to="/admin/lms">
              View all leads
            </Button>
          </>
        }
      />

      <SyncNotice error={syncError} loaded={loaded} onRetry={handleRefresh} retrying={refreshing} />

      {!loaded ? (
        !syncError && <AdminLoader label="Loading enquiries" />
      ) : (
        <>
          {/* Key figures — one ledger strip */}
          <dl className={styles.statsGrid}>
            {statCards.map((stat) => (
              <div key={stat.label} className={styles.statCard}>
                <dt className={styles.statLabel}>{stat.label}</dt>
                <dd className={styles.statValue}>
                  {stat.value}
                  {stat.unit && <span className={styles.statUnit}>{stat.unit}</span>}
                </dd>
                <dd className={styles.statNote}>{stat.note}</dd>
              </div>
            ))}
          </dl>

          {/* Insights: 14-day trend + status breakdown */}
          <div className={styles.insightsGrid}>
            <section className={styles.insightCard} aria-labelledby="dash-trend">
              <div className={styles.insightHeader}>
                <h2 id="dash-trend" className={styles.insightTitle}>
                  14-day enquiry trend
                </h2>
                <span className={styles.insightMeta}>{trendTotal} in last 14 days</span>
              </div>
              <TrendChart data={trend} />
            </section>

            <section className={styles.insightCard} aria-labelledby="dash-status">
              <div className={styles.insightHeader}>
                <h2 id="dash-status" className={styles.insightTitle}>
                  Status breakdown
                </h2>
                <span className={styles.insightMeta}>{total} total</span>
              </div>
              <StatusBreakdown breakdown={breakdown} total={total} />
            </section>
          </div>

          {/* Recent Enquiries */}
          <section className={styles.recentSection} aria-labelledby="dash-recent">
            <div className={styles.recentHeader}>
              <h2 id="dash-recent" className={styles.sectionTitle}>
                Recent enquiries
              </h2>
              <Link to="/admin/lms" className={styles.viewAllLink}>
                View all
                <AdminIcon name="arrow-right" size={16} />
              </Link>
            </div>

            {recentLeads.length === 0 ? (
              <div className={styles.emptyState}>
                <span className={styles.emptyIcon}>
                  <AdminIcon name="inbox" size={40} />
                </span>
                <p className={styles.emptyText}>No enquiries yet</p>
                <p className={styles.emptySubtext}>
                  New enquiries will appear here as they come in from your website forms.
                </p>
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className={styles.tableWrapper}>
                  <table className={styles.recentTable}>
                    <thead>
                      <tr>
                        <th scope="col">Name</th>
                        <th scope="col">Mobile</th>
                        <th scope="col">Organization</th>
                        <th scope="col">Interested In</th>
                        <th scope="col">Status</th>
                        <th scope="col">Received</th>
                        <th scope="col">
                          <span className="ia-visually-hidden">Open</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentLeads.map((lead) => (
                        <tr key={lead.lead_id}>
                          <td className={styles.leadName}>
                            <Link to={`/admin/lms/lead/${lead.lead_id}`} className={styles.leadLink}>
                              {lead.name || '—'}
                            </Link>
                          </td>
                          <td className={styles.leadMobile}>{lead.mobile || '—'}</td>
                          <td className={styles.leadMuted}>{lead.organization || '—'}</td>
                          <td className={styles.leadInterest}>{lead.service_interest || '—'}</td>
                          <td>
                            <StatusTag status={lead.status} />
                          </td>
                          <td className={styles.leadDate} title={fullDate(lead.submitted_at)}>
                            {timeAgo(lead.submitted_at)}
                          </td>
                          <td className={styles.leadAction}>
                            <Tooltip title="View details">
                              <ToolButton
                                label={`View ${lead.name || 'lead'}`}
                                icon="arrow-right"
                                size={36}
                                onClick={() => navigate(`/admin/lms/lead/${lead.lead_id}`)}
                              />
                            </Tooltip>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card Layout */}
                <ul className={styles.mobileCards}>
                  {recentLeads.map((lead) => (
                    <li key={lead.lead_id}>
                      <Link to={`/admin/lms/lead/${lead.lead_id}`} className={styles.mobileCard}>
                        <span className={styles.mobileCardTop}>
                          <span className={styles.mobileCardName}>{lead.name || '—'}</span>
                          <span className={styles.mobileCardDate}>{timeAgo(lead.submitted_at)}</span>
                        </span>
                        <span className={styles.mobileCardRow}>{lead.service_interest || '—'}</span>
                        <span className={styles.mobileCardBottom}>
                          <StatusTag status={lead.status} />
                          <span className={styles.mobileCardMobile}>{lead.mobile || '—'}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </>
      )}

      {/* Footer Badge */}
      <p className={styles.footerBadge}>
        {siteConfig.legalName} · Admin Panel
      </p>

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

export default Dashboard;
