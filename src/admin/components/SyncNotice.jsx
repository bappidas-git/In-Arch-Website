/* ============================================
   SyncNotice — the lead store could not be read
   --------------------------------------------
   <SyncNotice error={error} loaded={loaded} onRetry={refresh} retrying={busy} />

   Renders nothing while there is no error. Otherwise the kit's error
   Notice with the reason the lead service gave (it names the fix for a key
   mismatch) and "Try again":

   - nothing loaded yet: "Couldn't load the enquiries." — so a failed load
     is never mistaken for an empty inbox;
   - loaded before: "Couldn't refresh the enquiries." — what is on screen
     is the last copy that loaded.

   The notice clears itself on the next successful sync (a poll or "Try
   again").
   ============================================ */

import React from 'react';
import Notice from '../../components/ui/Notice/Notice';
import Button from '../../components/ui/Button/Button';

const SyncNotice = ({ error, loaded, onRetry, retrying = false, className }) => {
  if (!error) return null;
  return (
    <Notice
      variant="error"
      className={className}
      title={loaded ? 'Couldn’t refresh the enquiries.' : 'Couldn’t load the enquiries.'}
      actions={
        onRetry ? (
          <Button size="md" variant="secondary" icon="arrow-right" onClick={onRetry} loading={retrying} loadingLabel="Trying…">
            Try again
          </Button>
        ) : null
      }
    >
      {loaded ? `Showing what was loaded before. ${error}` : error}
    </Notice>
  );
};

export default SyncNotice;
