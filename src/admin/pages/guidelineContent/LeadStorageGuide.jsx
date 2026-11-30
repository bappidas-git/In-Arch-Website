import React from 'react';

const LeadStorageGuide = ({ styles }) => {
  return (
    <div>
      {/* Section 1: How leads are stored */}
      <h2 className={styles.guideTitle}>How Leads Are Stored &amp; Synced</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          Every enquiry sent from the website is saved in <strong>one shared store on your
          server</strong>. The PHP endpoint{' '}
          <code className={styles.guideInlineCode}>/api/leads.php</code> (
          <code className={styles.guideInlineCode}>public/api/leads.php</code> in the project) keeps
          all leads in a single JSON file,{' '}
          <code className={styles.guideInlineCode}>api/data/leads.json</code>. That file is the{' '}
          <strong>single source of truth</strong>.
        </p>
        <p className={styles.guideParagraph}>
          The Admin Panel reads and writes only that store, so it shows the{' '}
          <strong>same leads on every device and in every browser</strong>: your phone, your
          laptop and a colleague's computer all read from the same place.
        </p>
        <div className={styles.guideNote}>
          <strong>How it works:</strong> the site's one enquiry form (
          <code className={styles.guideInlineCode}>UnifiedLeadForm</code>, inline on{' '}
          <code className={styles.guideInlineCode}>/contact</code> and inside the lead sheet that
          every enquiry button opens) →{' '}
          <code className={styles.guideInlineCode}>src/utils/leadPayload.js</code> →{' '}
          <code className={styles.guideInlineCode}>src/utils/webhookSubmit.js</code> →{' '}
          <code className={styles.guideInlineCode}>POST /api/leads.php?action=create</code> with{' '}
          <code className={styles.guideInlineCode}>{'{ "lead": { … } }'}</code> → the store → the
          Admin Panel reads it back with{' '}
          <code className={styles.guideInlineCode}>?action=list</code>.
        </div>
        <div className={styles.guideNoteWarning}>
          <strong>There is no copy of leads in the browser, and there must never be one.</strong>{' '}
          The Admin Panel keeps leads only in memory (
          <code className={styles.guideInlineCode}>src/admin/utils/leadService.js</code>), filled
          from the server when it opens, every 15 seconds and whenever you press Refresh. The only
          thing a browser keeps is a visitor's unsent draft of the form (in session storage), which
          is deleted as soon as the enquiry is stored.
        </div>
      </div>

      {/* The flow */}
      <h2 className={styles.guideTitle}>The Big Picture</h2>
      <div className={styles.guideSection}>
        <table className={styles.guideTable}>
          <thead className={styles.guideTableHead}>
            <tr>
              <th>Step</th>
              <th>What happens</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.guideTableCell}><strong>1. Visitor submits</strong></td>
              <td className={styles.guideTableCell}>
                Required: a name, a 10-digit mobile number and “What do you need?” (one of the
                seven services, or “Something else”). Optional: email, project location,
                approximate area, indicative budget and a message. The browser adds a lead ID, the
                page address, the browser's user agent and any UTM campaign values, then posts the
                lead to <code className={styles.guideInlineCode}>?action=create</code>.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><strong>2. Server stores it</strong></td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>create</code> is public (no key needed).
                The server checks for a duplicate (the same lead ID, or a mobile number it already
                holds) and otherwise appends the lead to the file. A duplicate is answered{' '}
                <code className={styles.guideInlineCode}>{'{ "success": true, "duplicate": true }'}</code>{' '}
                and <strong>nothing is stored</strong>.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><strong>3. Admin reads it</strong></td>
              <td className={styles.guideTableCell}>
                The Admin Panel asks for the full list (
                <code className={styles.guideInlineCode}>list</code>, with the admin key) when it
                opens, every 15 seconds while the Dashboard, the Leads page or a lead's page is
                visible, and when you press Refresh. A new enquiry appears on every device within
                about 15 seconds, without reloading.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><strong>4. Admin edits sync back</strong></td>
              <td className={styles.guideTableCell}>
                Status changes, notes and deletions go straight to the server (
                <code className={styles.guideInlineCode}>update</code>,{' '}
                <code className={styles.guideInlineCode}>delete</code>). Notes and the activity
                timeline are <em>merged</em>, never replaced, so two devices cannot erase each
                other's entries; for the status, the last change wins. Other admin tabs in the{' '}
                <em>same</em> browser update at once over a BroadcastChannel, without waiting for
                the next refresh. A change the server refuses (or never receives) is reported on
                screen and the lead is read back from the server, so nothing looks saved that is
                not; and while the list is loading, or cannot be read, the Admin Panel says so
                rather than showing an empty inbox.
              </td>
            </tr>
          </tbody>
        </table>
        <div className={styles.guideNote}>
          <strong>A returning client is not stored twice.</strong> Because the mobile number is
          required and is the duplicate key, a second enquiry from a number already in the store is
          not saved (owner decision D-19). The form tells the visitor “We already have an enquiry
          from this number.” and offers to send the whole brief to the studio on WhatsApp, so the
          message still arrives, but not in the Admin Panel.
        </div>
        <div className={styles.guideTip}>
          <strong>Safe when requests overlap.</strong> Every write (an enquiry, a status change, a
          note, a delete, a CSV import) holds one exclusive lock on{' '}
          <code className={styles.guideInlineCode}>api/data/.leads.lock</code> from before it reads
          the file until after it has saved, and reading the list takes a shared lock. Saves are
          atomic (a new file is written and renamed over the old one), and a store that exists but
          cannot be read is never overwritten: the request fails with an error instead. Exporting
          a CSV backup now and then is still good practice.
        </div>
      </div>

      {/* What a lead record holds */}
      <h2 className={styles.guideTitle}>What a Lead Record Holds</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          Every lead carries the same 21 keys. They are a contract between the form, the server,
          the Admin Panel and the CSV export: <strong>labels and options may change; the keys
          never do.</strong> An empty value shows as “—” in the Admin Panel.
        </p>
        <table className={styles.guideTable}>
          <thead className={styles.guideTableHead}>
            <tr>
              <th>Key</th>
              <th>Shown as</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>lead_id</code></td>
              <td className={styles.guideTableCell}>Lead ID</td>
              <td className={styles.guideTableCell}>A random ID made by the visitor's browser</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>name</code></td>
              <td className={styles.guideTableCell}>Full Name</td>
              <td className={styles.guideTableCell}>Required</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>mobile</code></td>
              <td className={styles.guideTableCell}>Mobile</td>
              <td className={styles.guideTableCell}>
                Required: 10 digits starting 6–9 (a typed +91 or leading 0 is removed). The
                server's duplicate key.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>email</code></td>
              <td className={styles.guideTableCell}>Email</td>
              <td className={styles.guideTableCell}>Optional</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>service_interest</code></td>
              <td className={styles.guideTableCell}>Interested In</td>
              <td className={styles.guideTableCell}>
                The <em>visible title</em> of one of the seven services, or “Something else”. If a
                service is renamed, older leads keep the old title; the Leads filter still lists
                it after the current ones.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>message</code></td>
              <td className={styles.guideTableCell}>Message</td>
              <td className={styles.guideTableCell}>
                The visitor's own words, then (if they gave any) “Project details: Location: …;
                Area: …; Budget: …”
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>source</code></td>
              <td className={styles.guideTableCell}>Source</td>
              <td className={styles.guideTableCell}>
                Which button the enquiry came from:{' '}
                <code className={styles.guideInlineCode}>home-hero</code>,{' '}
                <code className={styles.guideInlineCode}>dock-cta</code>,{' '}
                <code className={styles.guideInlineCode}>contact-page</code>,{' '}
                <code className={styles.guideInlineCode}>expertise-e03</code>,{' '}
                <code className={styles.guideInlineCode}>project-&lt;slug&gt;</code>, …
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>page_url</code>,{' '}
                <code className={styles.guideInlineCode}>user_agent</code>,{' '}
                <code className={styles.guideInlineCode}>utm_source</code>,{' '}
                <code className={styles.guideInlineCode}>utm_medium</code>,{' '}
                <code className={styles.guideInlineCode}>utm_campaign</code>,{' '}
                <code className={styles.guideInlineCode}>utm_term</code>,{' '}
                <code className={styles.guideInlineCode}>utm_content</code>
              </td>
              <td className={styles.guideTableCell}>Page URL, User Agent, the UTM values</td>
              <td className={styles.guideTableCell}>Where the visitor was, and which campaign brought them</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>status</code>,{' '}
                <code className={styles.guideInlineCode}>notes</code>,{' '}
                <code className={styles.guideInlineCode}>activity</code>
              </td>
              <td className={styles.guideTableCell}>Status, Notes, Activity timeline</td>
              <td className={styles.guideTableCell}>
                Every lead starts as <code className={styles.guideInlineCode}>new</code>; the Admin
                Panel adds to notes and activity, never replaces them
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>submitted_at</code></td>
              <td className={styles.guideTableCell}>Submitted At</td>
              <td className={styles.guideTableCell}>When the enquiry was sent (stored in UTC, shown in your local time)</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>updated_at</code></td>
              <td className={styles.guideTableCell}>—</td>
              <td className={styles.guideTableCell}>When the Admin Panel last changed the lead</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>organization</code></td>
              <td className={styles.guideTableCell}>Organization</td>
              <td className={styles.guideTableCell}>
                Not asked by today's form, so it is sent empty; an imported CSV row can still fill
                it
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>state</code></td>
              <td className={styles.guideTableCell}>—</td>
              <td className={styles.guideTableCell}>
                Retired: always sent empty and never shown. The key is kept (never reused) so older
                records and CSV files still read correctly.
              </td>
            </tr>
          </tbody>
        </table>
        <p className={styles.guideParagraph}>
          Four extra keys are stored only when there is something in them:{' '}
          <code className={styles.guideInlineCode}>project_location</code>,{' '}
          <code className={styles.guideInlineCode}>project_area</code> and{' '}
          <code className={styles.guideInlineCode}>budget_range</code> (also written into the
          message, which is where the Admin Panel shows them), and{' '}
          <code className={styles.guideInlineCode}>context_label</code>, shown as “Sent From” on the
          lead's page: what the visitor was looking at, e.g. “Portfolio — Graphite Gloss
          Kitchen”.
        </p>
      </div>

      {/* Status pipeline */}
      <h2 className={styles.guideTitle}>The Status Pipeline</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          A lead moves through six statuses: New → Contacted → Proposal Sent → Follow-Up →
          Converted, with <strong>Not Interested</strong> as the other exit. Change one from the
          status menu in the Leads table, for several selected leads at once from the selection
          bar, or on the lead's own page. Every change is stamped into the lead's activity timeline
          with its time. The Dashboard's <strong>Conversion Rate</strong> is the share of all
          enquiries marked Converted.
        </p>
        <table className={styles.guideTable}>
          <thead className={styles.guideTableHead}>
            <tr>
              <th>Label shown</th>
              <th>Key stored with the lead (and in the CSV)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.guideTableCell}>New</td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>new</code></td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>Contacted</td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>contacted</code></td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>Proposal Sent</td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>consultation_booked</code></td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>Follow-Up</td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>procedure_scheduled</code></td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>Converted</td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>completed</code></td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>Not Interested</td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>not_interested</code></td>
            </tr>
          </tbody>
        </table>
        <div className={styles.guideNoteWarning}>
          <strong>Never rename a key.</strong> The keys are written into every stored lead; the
          labels and colours are display only and live in one place,{' '}
          <code className={styles.guideInlineCode}>src/admin/utils/leadStatus.js</code>. A label
          can be reworded there safely.
        </div>
      </div>

      {/* Configuration */}
      <h2 className={styles.guideTitle}>Configuration (Required)</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          Three settings keep the website, the server and the Admin Panel in step:
        </p>
        <table className={styles.guideTable}>
          <thead className={styles.guideTableHead}>
            <tr>
              <th>Setting</th>
              <th>Where</th>
              <th>Purpose</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>REACT_APP_LEADS_API_URL</code>
              </td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>.env</code></td>
              <td className={styles.guideTableCell}>
                The address of the lead endpoint:{' '}
                <code className={styles.guideInlineCode}>/api/leads.php</code> (same site) in
                production, which is also the default.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>REACT_APP_LEADS_ADMIN_KEY</code>
              </td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>.env</code></td>
              <td className={styles.guideTableCell}>
                The key the Admin Panel sends to list, update and delete leads. It must equal the
                key the server uses, and it is compiled into the build, so changing it means
                rebuilding.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>ADMIN_API_KEY</code>
              </td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>api/config.php</code> on the server
              </td>
              <td className={styles.guideTableCell}>
                Optional. The server's own key, overriding the one built into{' '}
                <code className={styles.guideInlineCode}>leads.php</code>. Make it by copying{' '}
                <code className={styles.guideInlineCode}>api/config.example.php</code>. If the file
                exists it wins, so it must hold exactly the key the deployed build was compiled
                with, or every admin request fails with 401 (public enquiries keep saving).
              </td>
            </tr>
          </tbody>
        </table>
        <div className={styles.guideNote}>
          <strong>Where the server's key comes from, first match wins:</strong>{' '}
          <code className={styles.guideInlineCode}>ADMIN_API_KEY</code> in{' '}
          <code className={styles.guideInlineCode}>api/config.php</code> → a{' '}
          <code className={styles.guideInlineCode}>LEADS_ADMIN_KEY</code> or{' '}
          <code className={styles.guideInlineCode}>ADMIN_API_KEY</code> environment variable set at
          the host → the fallback inside{' '}
          <code className={styles.guideInlineCode}>leads.php</code>, which matches the committed{' '}
          <code className={styles.guideInlineCode}>.env</code>. Open{' '}
          <code className={styles.guideInlineCode}>/api/leads.php?action=health</code> to see which
          source is active (<code className={styles.guideInlineCode}>config</code>,{' '}
          <code className={styles.guideInlineCode}>env</code> or{' '}
          <code className={styles.guideInlineCode}>default</code>), a short fingerprint of the key
          and whether the store is writable. It shows no lead data. The Deployment tab explains how
          to change the key safely.
        </div>
        <div className={styles.guideNote}>
          <strong>Hosting note:</strong>{' '}
          <code className={styles.guideInlineCode}>leads.php</code> needs PHP 7.4 or newer. The{' '}
          <code className={styles.guideInlineCode}>api/data/</code> folder is created on the server
          the first time the API is used, with its own{' '}
          <code className={styles.guideInlineCode}>.htaccess</code> that refuses all web access on
          Apache. It holds <code className={styles.guideInlineCode}>leads.json</code> (from the
          first enquiry on) and the lock file: never upload or overwrite it.
        </div>
        <div className={styles.guideNoteWarning}>
          <strong>Know before going live.</strong> Sending an enquiry is public by design: the only
          defences against bots are a hidden honeypot field and a 64 KB size limit per enquiry,
          and there is no rate limiting. If spam appears, limit requests to{' '}
          <code className={styles.guideInlineCode}>/api/leads.php</code> at the host (for example
          with a firewall or CDN rule). The admin key, username and password are compiled into the
          Admin Panel's JavaScript, which anyone can download, and the key also travels in the
          web address of the Admin Panel's requests, so it can appear in server logs. Change all three before
          launch and treat the Admin Panel as protection from casual access, not from a
          determined attacker.
        </div>
      </div>

      {/* CSV */}
      <h2 className={styles.guideTitle}>CSV Export &amp; Import</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          <strong>Export</strong> on the Dashboard downloads every lead; on the Leads page it
          downloads the selected rows, or the current filtered list when none is selected. The file
          (<code className={styles.guideInlineCode}>leads_export_YYYY-MM-DD.csv</code>) has one row
          per lead with Lead ID, Name, Mobile, Email, Organization, Interested In, Source, Status
          (the stored key, as in the table above), Submitted At, Page URL, the five UTM columns,
          the notes joined with “ | ” and, last, the Message. It starts with a UTF-8 byte-order
          mark, so Excel shows a name in any script (and “₹”) correctly. A cell that begins with{' '}
          <code className={styles.guideInlineCode}>=</code>,{' '}
          <code className={styles.guideInlineCode}>+</code>,{' '}
          <code className={styles.guideInlineCode}>-</code> or{' '}
          <code className={styles.guideInlineCode}>@</code> gets a leading apostrophe, so a
          spreadsheet shows it as text instead of running it as a formula; the import removes the
          apostrophe again.
        </p>
        <p className={styles.guideParagraph}>
          <strong>Import</strong> (Leads page) reads that same file back — quoted cells with
          commas, quotes and line breaks included — and older exports with a “Service Interest”
          or “State” column; a file needs at least a Name, Mobile or Email column. A row whose
          lead ID or mobile number (or, when it has none, email) is already in the Admin Panel is
          skipped as a duplicate, and so is one the server answers as a duplicate; every other
          row is sent to the server as a new enquiry, and the result reads “Imported N leads (M
          duplicates skipped)”, plus how many the server did not save, if any. A mobile number is
          stored as its 10 digits, the Status column may hold the key or the label (anything else
          becomes New), and the Notes column becomes notes again. An imported lead's timeline
          starts with “Imported from CSV”.
        </p>
      </div>
    </div>
  );
};

export default LeadStorageGuide;
