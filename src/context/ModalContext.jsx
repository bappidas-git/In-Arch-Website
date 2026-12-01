/* ============================================
   Modal Context — enquiry modal state
   --------------------------------------------
   Drives the global enquiry modal (`LeadModal`): whether it is open,
   which CTA opened it (stored on the lead as `source`), and any prefill
   — e.g. an expertise `service_interest` passed by the accordion's
   "Discuss this area" button.

   The context contract every CTA follows (prompt 05):
     openLeadModal(source, { service_interest, context, fallbackFocus })
   - source: kebab-case `<page>-<place>` ('dock-cta', 'footer-cta',
     'home-hero', 'expertise-e03', 'project-<slug>', …);
   - service_interest: one of the service titles or 'Something else'
     (anything else is ignored by the form's prefill);
   - context: { label, ref } — `label` is what the visitor was looking at,
     in words ("Portfolio — Graphite Gloss Kitchen"); it is shown in the
     sheet and stored on the lead as `context_label`;
   - fallbackFocus: where focus goes when the sheet closes if the CTA that
     opened it can no longer take it — a function returning an element (or
     a ref), resolved at that moment. Never stored on the lead. Only the
     index overlay passes one: its "Start a project" closes the overlay as
     the sheet opens, so it hands over the dock's Menu button.

   The modal's heading copy is fixed, so this context carries no per-CTA
   titles; it is pure state. Scroll lock and focus handling belong to
   `LeadModal` itself.
   ============================================ */

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from 'react';
import { useLocation } from 'react-router-dom';

const ModalContext = createContext(null);

export const ModalProvider = ({ children }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalConfig, setModalConfig] = useState({ source: 'general' });
  const location = useLocation();

  /**
   * Open the enquiry modal.
   * @param {string} sourceKey - CTA identifier, stored as the lead's `source`
   *   (e.g. 'header-cta', 'expertise-e03').
   * @param {Object} [extraData] - Optional extras: `{ service_interest, context: { label, ref }, fallbackFocus }`.
   */
  const openLeadModal = useCallback((sourceKey = 'general', extraData = {}) => {
    setModalConfig({ source: sourceKey, ...extraData });
    setIsModalOpen(true);
  }, []);

  const closeLeadModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  // A navigation always dismisses the modal. Nothing that opens it also
  // navigates (every CTA is a plain button), so this only ever fires for a
  // route change the visitor made *around* an open modal — a back/forward
  // gesture, or a link reached behind the overlay.
  //
  // Left open, it outlives the page it was opened from and takes its scroll
  // lock with it: the body stays `position: fixed` at the old page's offset,
  // which makes the document unscrollable, so ScrollManager's reset onto the
  // new route silently does nothing. Keyed on `location.key` so a click
  // through to the route already on screen counts too.
  useEffect(() => {
    closeLeadModal();
  }, [location.key, closeLeadModal]);

  const value = {
    isModalOpen,
    modalConfig,
    openLeadModal,
    closeLeadModal,
  };

  return (
    <ModalContext.Provider value={value}>{children}</ModalContext.Provider>
  );
};

export const useModal = () => {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error('useModal must be used within a ModalProvider');
  }
  return context;
};

export default ModalContext;
