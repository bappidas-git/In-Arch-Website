/* ============================================
   Admin Guideline Page
   Password-protected with 4-tab navigation
   --------------------------------------------
   The gate is a modal dialog in IN-ARCH: a paper card on a forest veil,
   the kit's password field (with show / hide) and primary button. Focus
   stays inside it; Escape or Cancel goes back to the dashboard. A wrong
   password is announced (the Field's alert).

   Unlocked, the page opens like the other admin screens and shows the four
   guides as real tabs (arrow keys move between them, Home / End jump to the
   ends) above one paper panel set in the IN-ARCH text styles.

   The password, the session flag and the guides' content are unchanged.
   ============================================ */

import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { siteConfig } from "../../data/siteConfig";
import Button from "../../components/ui/Button/Button";
import Eyebrow from "../../components/ui/Eyebrow/Eyebrow";
import Field from "../../components/ui/Field/Field";
import TextInput from "../../components/ui/TextInput/TextInput";
import useFocusTrap from "../../hooks/useFocusTrap";
import PageHeader from "../components/PageHeader";
import AdminIcon from "../components/AdminIcon";
import styles from "./Guideline.module.css";
import LeadStorageGuide from "./guidelineContent/LeadStorageGuide";
import SEOSetupGuide from "./guidelineContent/SEOSetupGuide";
import DeploymentGuide from "./guidelineContent/DeploymentGuide";
import DeveloperGuide from "./guidelineContent/DeveloperGuide";

// Second gate in front of the setup docs (the admin login is the first).
// Rotated for the Dulcey rebuild — the previous value is dead.
const GUIDELINE_PASSWORD = "Dulcey@Guide2026";
const SESSION_KEY = "guideline_unlocked";

const TABS = [
  { id: 0, label: "Lead Storage", icon: "database" },
  { id: 1, label: "SEO Setup", icon: "search" },
  { id: 2, label: "Deployment", icon: "deploy" },
  { id: 3, label: "For Developers", icon: "code" },
];

const tabId = (id) => `guide-tab-${id}`;
const panelId = (id) => `guide-panel-${id}`;

const PasswordGate = ({ onUnlock, onCancel }) => {
  const cardRef = useRef(null);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  useFocusTrap(cardRef, true, { onEscape: onCancel, returnFocus: false });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (password === GUIDELINE_PASSWORD) {
      setError("");
      onUnlock();
    } else {
      setError("Incorrect password. Please try again.");
    }
  };

  return (
    <div className={styles.modalOverlay}>
      <div
        ref={cardRef}
        className={styles.modalCard}
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-gate-title"
        aria-describedby="guide-gate-text"
      >
        <span className={styles.modalMark} aria-hidden="true">
          <AdminIcon name="lock" size={22} />
        </span>
        <div className={styles.modalHeading}>
          <Eyebrow>Guidelines</Eyebrow>
          <h2 id="guide-gate-title" className={styles.modalTitle}>
            Restricted Access
          </h2>
          <p id="guide-gate-text" className={styles.modalSubtitle}>
            Enter the access password to view setup guidelines.
          </p>
        </div>
        <form className={styles.modalForm} onSubmit={handleSubmit} noValidate>
          <Field label="Access password" id="guide-password" error={error}>
            <span className={styles.passwordBox}>
              <TextInput
                type={showPassword ? "text" : "password"}
                placeholder="Enter password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError("");
                }}
                autoComplete="off"
                className={styles.passwordInput}
                autoFocus
              />
              <button
                type="button"
                className={styles.reveal}
                onClick={() => setShowPassword((shown) => !shown)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-controls="guide-password"
              >
                <AdminIcon name={showPassword ? "hide" : "view"} size={20} />
              </button>
            </span>
          </Field>
          <Button type="submit" fullWidth icon="arrow-right">
            Unlock
          </Button>
        </form>
        <button type="button" className={styles.modalCancel} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
};

const Guideline = () => {
  const navigate = useNavigate();
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const tabRefs = useRef([]);
  const panelRef = useRef(null);

  useEffect(() => {
    const unlocked = sessionStorage.getItem(SESSION_KEY);
    if (unlocked === "true") {
      setIsUnlocked(true);
    } else {
      setShowPasswordModal(true);
    }
  }, []);

  // Code blocks and wide tables scroll sideways on narrow screens. Each one
  // that does becomes a keyboard stop, so its hidden part can be reached
  // without a mouse (re-measured when the tab or the window changes).
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return undefined;
    const mark = () =>
      panel.querySelectorAll("pre, table").forEach((el) => {
        if (el.scrollWidth > el.clientWidth + 1) el.setAttribute("tabindex", "0");
        else el.removeAttribute("tabindex");
      });
    mark();
    window.addEventListener("resize", mark);
    return () => window.removeEventListener("resize", mark);
  }, [activeTab, isUnlocked]);

  const handleUnlock = () => {
    sessionStorage.setItem(SESSION_KEY, "true");
    setIsUnlocked(true);
    setShowPasswordModal(false);
  };

  const handleCancel = () => {
    setShowPasswordModal(false);
    navigate("/admin/dashboard");
  };

  // The ARIA tabs pattern: arrows move (and select), Home / End jump.
  const onTabKeyDown = (event, index) => {
    let next = null;
    if (event.key === "ArrowRight") next = (index + 1) % TABS.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = TABS.length - 1;
    if (next === null) return;
    event.preventDefault();
    setActiveTab(next);
    const tab = tabRefs.current[next];
    if (tab) tab.focus();
  };

  /* Password Modal */
  if (showPasswordModal) {
    return <PasswordGate onUnlock={handleUnlock} onCancel={handleCancel} />;
  }

  /* Locked — not yet authenticated and modal dismissed */
  if (!isUnlocked) {
    return null;
  }

  /* Unlocked — show guideline page */
  return (
    <div className={styles.guidelinePage}>
      <PageHeader
        eyebrow="Guidelines"
        title={
          <>
            Setup <span className="ia-accent">Guidelines</span>
          </>
        }
        lede={`How the ${siteConfig.brandName} site stores leads, ranks on Google, deploys, and is put together.`}
      />

      <div className={styles.tabs}>
        {/* Tab Bar */}
        <div className={styles.tabBar} role="tablist" aria-label="Guidelines">
          {TABS.map((tab, index) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                id={tabId(tab.id)}
                aria-selected={selected}
                aria-controls={panelId(tab.id)}
                tabIndex={selected ? 0 : -1}
                className={`${styles.tabButton} ${selected ? styles.tabButtonActive : ""}`}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => onTabKeyDown(e, index)}
              >
                <span className={styles.tabIcon}>
                  <AdminIcon name={tab.icon} size={18} />
                </span>
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div
          ref={panelRef}
          className={styles.tabContent}
          role="tabpanel"
          id={panelId(activeTab)}
          aria-labelledby={tabId(activeTab)}
          tabIndex={0}
        >
          {activeTab === 0 && <LeadStorageGuide styles={styles} />}
          {activeTab === 1 && <SEOSetupGuide styles={styles} />}
          {activeTab === 2 && <DeploymentGuide styles={styles} />}
          {activeTab === 3 && <DeveloperGuide styles={styles} />}
        </div>
      </div>
    </div>
  );
};

export default Guideline;
