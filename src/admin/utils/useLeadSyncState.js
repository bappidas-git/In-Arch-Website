/* ============================================
   useLeadSyncState — has the lead store loaded, and did it fail?
   --------------------------------------------
   const { loaded, error } = useLeadSyncState();

   `loaded` turns true once a list call to the server has succeeded in this
   tab; `error` holds the message of the latest failed one ('' after a
   success). Admin pages use it to show a loader while the store loads — an
   empty cache before then means "not loaded yet", never "no leads" — and
   the error, with "Try again", when the store could not be read
   (src/admin/components/SyncNotice.jsx).
   ============================================ */

import { useEffect, useState } from "react";
import { getLeadSyncState, onLeadSyncState } from "./leadService";

export default function useLeadSyncState() {
  const [state, setState] = useState(getLeadSyncState);

  useEffect(() => {
    const update = () => setState(getLeadSyncState());
    // A sync may have settled between the first render and this effect.
    update();
    return onLeadSyncState(update);
  }, []);

  return state;
}
