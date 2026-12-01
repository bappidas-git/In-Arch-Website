import React from 'react';

const DeploymentGuide = ({ styles }) => {
  return (
    <div>
      {/* Section 1: Build */}
      <h2 className={styles.guideTitle}>1. Build the Site</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          Deploying means uploading a <em>build</em>: a compiled copy of the site. The source code
          in <code className={styles.guideInlineCode}>src/</code> is never uploaded. Build on a
          clean checkout of the project:
        </p>
        <pre className={styles.guideCode}>
{`npm ci                          # install exactly what package-lock.json pins
npm test -- --watchAll=false    # the unit tests, once
npm run build                   # empties build/, then writes the site into it`}
        </pre>
        <div className={styles.guideNoteWarning}>
          <strong>Environment values are baked in at build time.</strong> Everything in{' '}
          <code className={styles.guideInlineCode}>.env</code> (the admin username and password,
          the leads API address and the leads admin key) is compiled into the JavaScript when you
          run <code className={styles.guideInlineCode}>npm run build</code>. Changing{' '}
          <code className={styles.guideInlineCode}>.env</code> on its own changes nothing on the
          server: rebuild and upload again. <code className={styles.guideInlineCode}>.env</code> is
          committed to the repository, so treat every value in it as already public; local
          overrides go in a git-ignored{' '}
          <code className={styles.guideInlineCode}>.env.development.local</code>.
        </div>
        <div className={styles.guideNote}>
          <strong>The build checks the login it compiles in.</strong>{' '}
          <code className={styles.guideInlineCode}>npm run build</code> first prints the admin
          username and where each login value comes from (never the password). It stops when either
          is missing or empty — that Admin Panel would refuse every login — or when a{' '}
          <code className={styles.guideInlineCode}>$</code> in one would be read as a variable (write
          a literal <code className={styles.guideInlineCode}>$</code> as{' '}
          <code className={styles.guideInlineCode}>\$</code>), and it warns when the shell,{' '}
          <code className={styles.guideInlineCode}>.env.local</code>,{' '}
          <code className={styles.guideInlineCode}>.env.production</code> or{' '}
          <code className={styles.guideInlineCode}>.env.production.local</code> overrides{' '}
          <code className={styles.guideInlineCode}>.env</code>. It then stamps the build with its
          date and commit, which the Admin Panel login shows under the copyright line.
        </div>
        <div className={styles.guideNote}>
          <strong>Before the first deployment, set the domain.</strong> It is not known yet (owner
          decision D-05). Once it is, run{' '}
          <code className={styles.guideInlineCode}>npm run set-site-url -- https://&lt;domain&gt;</code>{' '}
          before building: it writes the domain into{' '}
          <code className={styles.guideInlineCode}>src/data/siteConfig.js</code>,{' '}
          <code className={styles.guideInlineCode}>public/index.html</code>,{' '}
          <code className={styles.guideInlineCode}>public/sitemap.xml</code> and{' '}
          <code className={styles.guideInlineCode}>public/robots.txt</code> (see the SEO Setup tab).
        </div>
      </div>

      {/* Section 2: what to upload */}
      <h2 className={styles.guideTitle}>2. What to Upload</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          Upload the <strong>contents</strong> of{' '}
          <code className={styles.guideInlineCode}>build/</code>, not the folder itself, into your
          web root (<code className={styles.guideInlineCode}>public_html</code> on most hosts),{' '}
          <strong>dotfiles included</strong>. The web root should then directly contain{' '}
          <code className={styles.guideInlineCode}>index.html</code>,{' '}
          <code className={styles.guideInlineCode}>.htaccess</code>,{' '}
          <code className={styles.guideInlineCode}>static/</code>,{' '}
          <code className={styles.guideInlineCode}>images/</code>,{' '}
          <code className={styles.guideInlineCode}>fonts/</code> and{' '}
          <code className={styles.guideInlineCode}>api/</code>.
        </p>
        <table className={styles.guideTable}>
          <thead className={styles.guideTableHead}>
            <tr>
              <th>What</th>
              <th>Why it matters</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>index.html</code> +{' '}
                <code className={styles.guideInlineCode}>static/</code>
              </td>
              <td className={styles.guideTableCell}>
                The site itself. The bundles in <code className={styles.guideInlineCode}>static/</code>{' '}
                carry a content hash in their names, so a changed bundle always gets a new file
                name.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>images/</code>,{' '}
                <code className={styles.guideInlineCode}>fonts/</code>
              </td>
              <td className={styles.guideTableCell}>
                The photographs (AVIF, WebP and JPEG), logos, icons and illustrations, and the
                self-hosted Fraunces and Manrope fonts.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>api/leads.php</code> (and{' '}
                <code className={styles.guideInlineCode}>config.example.php</code>)
              </td>
              <td className={styles.guideTableCell}>
                The lead store. Without it the enquiry form has nowhere to save and the Admin Panel
                stays empty.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>api/data/</code></td>
              <td className={styles.guideTableCell}>
                <strong>Not in a clean build, and never uploaded.</strong> The folder is created on
                the server the first time the API is used, with its own{' '}
                <code className={styles.guideInlineCode}>.htaccess</code>; the first enquiry adds{' '}
                <code className={styles.guideInlineCode}>leads.json</code>, your live lead data.
                Never overwrite it on a redeploy.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>.htaccess</code></td>
              <td className={styles.guideTableCell}>
                Deep links, the <code className={styles.guideInlineCode}>/api/</code> exclusion,
                caching, compression and security headers (section 3). Many FTP clients and ZIP
                tools hide or skip dotfiles: make sure it arrived.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>robots.txt</code>,{' '}
                <code className={styles.guideInlineCode}>sitemap.xml</code>,{' '}
                <code className={styles.guideInlineCode}>manifest.json</code>,{' '}
                <code className={styles.guideInlineCode}>og-image.png</code>, the favicons
              </td>
              <td className={styles.guideTableCell}>Search engines, share previews and the installed app's icon</td>
            </tr>
          </tbody>
        </table>
        <div className={styles.guideNoteWarning}>
          <strong>Check <code className={styles.guideInlineCode}>build/api/</code> before
          uploading:</strong> it should hold only{' '}
          <code className={styles.guideInlineCode}>leads.php</code> and{' '}
          <code className={styles.guideInlineCode}>config.example.php</code>. The build copies
          everything in <code className={styles.guideInlineCode}>public/</code>, so a local{' '}
          <code className={styles.guideInlineCode}>public/api/data/</code> left by testing ends up
          in it; and if you served the build locally to test it, its test leads are in{' '}
          <code className={styles.guideInlineCode}>build/api/data/</code>. Rebuild on a clean
          checkout rather than upload either.
        </div>
        <div className={styles.guideNote}>
          <strong>Server requirements:</strong> Apache with PHP 7.4 or newer and{' '}
          <code className={styles.guideInlineCode}>mod_rewrite</code>; ideally also{' '}
          <code className={styles.guideInlineCode}>mod_headers</code>,{' '}
          <code className={styles.guideInlineCode}>mod_expires</code> and{' '}
          <code className={styles.guideInlineCode}>mod_deflate</code> (the file degrades without
          them instead of failing). A host with no PHP cannot store enquiries. If the API ever has
          to live on another server, set{' '}
          <code className={styles.guideInlineCode}>REACT_APP_LEADS_API_URL</code> to its full
          address and rebuild; <code className={styles.guideInlineCode}>leads.php</code> accepts
          requests from other sites.
        </div>
      </div>

      {/* Section 3: SPA routing */}
      <h2 className={styles.guideTitle}>3. Rewrites, Caching &amp; Headers (.htaccess)</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          The site is a single-page app: <code className={styles.guideInlineCode}>/about</code>,{' '}
          <code className={styles.guideInlineCode}>/portfolio/prayer-units</code> or{' '}
          <code className={styles.guideInlineCode}>/admin/dashboard</code> are drawn by JavaScript,
          not by files on disk. Without a rewrite rule, opening one of those addresses directly (or
          refreshing it) returns a 404. The fix is to serve{' '}
          <code className={styles.guideInlineCode}>index.html</code> for anything that is not a
          real file, and let the router take it from there.
        </p>
        <div className={styles.guideTip}>
          <strong>Already done for you.</strong> The project ships{' '}
          <code className={styles.guideInlineCode}>public/.htaccess</code>, and{' '}
          <code className={styles.guideInlineCode}>npm run build</code> copies it into{' '}
          <code className={styles.guideInlineCode}>build/</code>, so uploading the build puts these
          rules in the web root. Do not hand-write another one.
        </div>
        <table className={styles.guideTable}>
          <thead className={styles.guideTableHead}>
            <tr>
              <th>Part of the file</th>
              <th>What it does</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.guideTableCell}><strong>1. Hardening</strong></td>
              <td className={styles.guideTableCell}>
                No directory listings, no content negotiation (MultiViews), and any dotfile (
                <code className={styles.guideInlineCode}>/.env</code>,{' '}
                <code className={styles.guideInlineCode}>/.git/</code>) refused, except{' '}
                <code className={styles.guideInlineCode}>/.well-known/</code>, which certificate
                renewal needs
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><strong>2. SPA rewrites</strong></td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>/api/</code> is never rewritten; real
                files and folders are served as they are; every other address gets{' '}
                <code className={styles.guideInlineCode}>index.html</code>, with its query string
                (so <code className={styles.guideInlineCode}>?utm_source=…</code> survives)
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><strong>3. Caching</strong></td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>/static/</code>,{' '}
                <code className={styles.guideInlineCode}>/images/</code> and{' '}
                <code className={styles.guideInlineCode}>/fonts/</code> cached for a year as
                immutable; HTML re-checked with the server on every visit (
                <code className={styles.guideInlineCode}>no-cache</code>); the favicons for a day;
                PHP responses never stored (
                <code className={styles.guideInlineCode}>no-store</code>)
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><strong>4. Compression</strong></td>
              <td className={styles.guideTableCell}>Gzip for HTML, CSS, JavaScript, JSON, XML, text and SVG</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><strong>5. Security headers</strong></td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>nosniff</code>; other sites see only the
                domain a visitor came from, never the path; no framing by other sites; and a
                permissions policy that turns off camera, microphone, location, payment and USB
              </td>
            </tr>
          </tbody>
        </table>
        <p className={styles.guideParagraph}>The heart of part 2, as it stands in the file:</p>
        <pre className={styles.guideCode}>
{`RewriteEngine On
RewriteBase /

# Refuse dotfiles, but keep /.well-known/ reachable
RewriteRule (^|/)\\.(?!well-known/) - [F,L]

# Never rewrite the PHP lead API
RewriteRule ^api/ - [L]

# Serve anything that really exists
RewriteCond %{REQUEST_FILENAME} -f [OR]
RewriteCond %{REQUEST_FILENAME} -d
RewriteRule ^ - [L]

# Everything else is a client-side route
RewriteRule ^ index.html [QSA,L]`}
        </pre>
        <div className={styles.guideNoteWarning}>
          <strong>Never let the rewrite swallow{' '}
          <code className={styles.guideInlineCode}>/api/</code>.</strong> A blanket “send
          everything to index.html” rule would answer{' '}
          <code className={styles.guideInlineCode}>/api/leads.php</code> with the web page, and
          every enquiry would then fail silently while the site looks perfectly fine.
        </div>
        <div className={styles.guideNote}>
          <strong>A host that ignores <code className={styles.guideInlineCode}>.htaccess</code></strong>{' '}
          needs the same rules in its virtual-host configuration: copy the whole file, not the
          excerpt above (it also tags the long-cache paths), into a{' '}
          <code className={styles.guideInlineCode}>{'<Directory>'}</code> block for the web root,
          where the rules work as they do in{' '}
          <code className={styles.guideInlineCode}>.htaccess</code>.
        </div>
        <div className={styles.guideNoteWarning}>
          <strong>Never long-cache <code className={styles.guideInlineCode}>index.html</code>.</strong>{' '}
          It names the hashed bundles, so a cached copy pins visitors to an old deploy. And
          because <code className={styles.guideInlineCode}>/images/</code> is cached for a year,
          a changed photograph must ship under a <strong>new file name</strong> (the image
          pipeline's <code className={styles.guideInlineCode}>rev</code>, see
          CUSTOMIZATION_GUIDE.md §4): a browser that has the old file will not ask again.
        </div>
      </div>

      {/* Section 4: key alignment */}
      <h2 className={styles.guideTitle}>4. Admin Key Alignment (the one that bites)</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          The Admin Panel proves itself to the lead API with a shared key. The build carries{' '}
          <code className={styles.guideInlineCode}>REACT_APP_LEADS_ADMIN_KEY</code>; the server
          takes its key from the first of these that exists:
        </p>
        <ol className={styles.guideStepList}>
          <li className={styles.guideStepItem}>
            <code className={styles.guideInlineCode}>ADMIN_API_KEY</code> defined in{' '}
            <code className={styles.guideInlineCode}>api/config.php</code> on the server:{' '}
            <strong>wins over everything else</strong>
          </li>
          <li className={styles.guideStepItem}>
            a <code className={styles.guideInlineCode}>LEADS_ADMIN_KEY</code> or{' '}
            <code className={styles.guideInlineCode}>ADMIN_API_KEY</code> environment variable set
            in the hosting panel
          </li>
          <li className={styles.guideStepItem}>
            the fallback inside <code className={styles.guideInlineCode}>api/leads.php</code>,
            which matches the committed <code className={styles.guideInlineCode}>.env</code>
          </li>
        </ol>
        <div className={styles.guideNote}>
          <strong>It works out of the box, but the shipped key is public.</strong> Because{' '}
          <code className={styles.guideInlineCode}>.env</code> is committed, rotate the key (with
          the admin username and password) before launch. Do all three steps together:
        </div>
        <ol className={styles.guideStepList}>
          <li className={styles.guideStepItem}>
            On the server, copy <code className={styles.guideInlineCode}>api/config.example.php</code>{' '}
            to <code className={styles.guideInlineCode}>api/config.php</code> and set a long random
            key in it (or set <code className={styles.guideInlineCode}>LEADS_ADMIN_KEY</code> in
            the hosting panel instead).
          </li>
          <li className={styles.guideStepItem}>
            Put the <strong>same value</strong> in <code className={styles.guideInlineCode}>.env</code>{' '}
            as <code className={styles.guideInlineCode}>REACT_APP_LEADS_ADMIN_KEY</code>.
          </li>
          <li className={styles.guideStepItem}>
            <code className={styles.guideInlineCode}>npm run build</code> and upload the build.
          </li>
        </ol>
        <pre className={styles.guideCode}>
{`# On the server: api/config.php (copied from api/config.example.php)
define('ADMIN_API_KEY', '<a long random string you generated>');

# In the project: .env, the same value, then npm run build and upload
REACT_APP_LEADS_ADMIN_KEY="<the same long random string>"`}
        </pre>
        <div className={styles.guideNoteWarning}>
          <strong>Seeing “Refresh failed: Server returned 401”?</strong> The server's key and the
          key compiled into the build do not match, nearly always because an{' '}
          <code className={styles.guideInlineCode}>api/config.php</code> (or a host variable)
          holds a different key than the build. The Admin Panel explains it after the dash: it asks
          the server why the key was refused and names the thing to change.
          <p style={{ marginTop: '8px' }}>
            The tell-tale sign: <strong>the public form keeps saving enquiries</strong> (sending one
            needs no key) while every Admin Panel request fails, on every device. No data is lost:
            the leads are safe in{' '}
            <code className={styles.guideInlineCode}>api/data/leads.json</code> and appear the
            moment the keys match. Fix it by putting the build's key in{' '}
            <code className={styles.guideInlineCode}>api/config.php</code>, by deleting that file
            (the server then uses the next source in the list above), or by rebuilding with the
            server's value.
          </p>
          <p style={{ marginTop: '8px' }}>
            Open <code className={styles.guideInlineCode}>/api/leads.php?action=health</code> on
            your domain: it answers with{' '}
            <code className={styles.guideInlineCode}>keySource</code> (
            <code className={styles.guideInlineCode}>config</code>,{' '}
            <code className={styles.guideInlineCode}>env</code> or{' '}
            <code className={styles.guideInlineCode}>default</code>), an 8-character{' '}
            <code className={styles.guideInlineCode}>keyFingerprint</code>, whether the request
            carried a matching key, and{' '}
            <code className={styles.guideInlineCode}>storeWritable</code>. It exposes no lead data.
          </p>
        </div>
      </div>

      {/* Lead capture fix, 1 December 2026 */}
      <div className={styles.guideSection}>
        <div className={styles.guideNoteWarning}>
          <strong>Enquiries fail and the Admin Panel cannot load them?</strong> When the form says
          “Your enquiry has not been sent” and the Admin Panel “Couldn’t load the enquiries”, the
          request is not reaching a running{' '}
          <code className={styles.guideInlineCode}>leads.php</code>; the key is not the problem.
          The Admin Panel's notice names the cause. The usual one: “The server sent back the code
          of api/leads.php instead of running it” — the server hands the file out instead of
          running it with PHP.
          <p style={{ marginTop: '8px' }}>
            Open <code className={styles.guideInlineCode}>/api/leads.php?action=health</code>. One
            line of JSON: PHP runs (check{' '}
            <code className={styles.guideInlineCode}>"storeWritable": true</code>). PHP code or a
            download: PHP is not running for the domain — on cPanel, choose its PHP version (7.4
            or newer) in MultiPHP Manager. The website's page or a 404:{' '}
            <code className={styles.guideInlineCode}>build/api/</code> or{' '}
            <code className={styles.guideInlineCode}>build/.htaccess</code> was not uploaded. A PHP
            “Parse error”: the PHP version is older than 7.4.
          </p>
          <p style={{ marginTop: '8px' }}>
            <strong>Keep the host's PHP lines.</strong> Uploading{' '}
            <code className={styles.guideInlineCode}>.htaccess</code> replaces the one in the web
            root, and on cPanel that file can hold the block that makes the server run PHP (
            <code className={styles.guideInlineCode}># php -- BEGIN cPanel-generated handler</code>
            ). Copy it to the top of the new file before uploading, or choose the PHP version
            again in MultiPHP Manager afterwards. Static hosts (Netlify, Vercel, GitHub Pages,{' '}
            <code className={styles.guideInlineCode}>serve -s build</code>) cannot run PHP at all.
          </p>
        </div>
      </div>

      {/* Section 5: first deploy */}
      <h2 className={styles.guideTitle}>5. First Deploy — Order of Operations</h2>
      <div className={styles.guideSection}>
        <ol className={styles.guideStepList}>
          <li className={styles.guideStepItem}>
            Set the domain:{' '}
            <code className={styles.guideInlineCode}>npm run set-site-url -- https://&lt;domain&gt;</code>{' '}
            (still to be supplied by the client).
          </li>
          <li className={styles.guideStepItem}>
            Rotate the credentials in <code className={styles.guideInlineCode}>.env</code>: a new{' '}
            <code className={styles.guideInlineCode}>REACT_APP_ADMIN_USERNAME</code> (it is shown in
            the Admin Panel's top bar and menu), a{' '}
            <code className={styles.guideInlineCode}>REACT_APP_ADMIN_PASSWORD</code> of 16 or more
            characters, and a new <code className={styles.guideInlineCode}>REACT_APP_LEADS_ADMIN_KEY</code>{' '}
            matched on the server (section 4).
          </li>
          <li className={styles.guideStepItem}>
            On a clean checkout: <code className={styles.guideInlineCode}>npm ci</code>,{' '}
            <code className={styles.guideInlineCode}>npm test -- --watchAll=false</code>,{' '}
            <code className={styles.guideInlineCode}>npm run build</code>.
          </li>
          <li className={styles.guideStepItem}>
            Upload the contents of <code className={styles.guideInlineCode}>build/</code> to the
            web root, <code className={styles.guideInlineCode}>.htaccess</code> included, and no{' '}
            <code className={styles.guideInlineCode}>api/data/</code>.
          </li>
          <li className={styles.guideStepItem}>
            Enable SSL and redirect <code className={styles.guideInlineCode}>http://</code> and
            the other host name (with or without <code className={styles.guideInlineCode}>www</code>)
            to the one address you gave <code className={styles.guideInlineCode}>set-site-url</code>,
            with one 301, so the canonical tags and the sitemap agree with the address visitors
            land on. Once HTTPS works, add{' '}
            <code className={styles.guideInlineCode}>Strict-Transport-Security: max-age=31536000</code>{' '}
            at the host.
          </li>
          <li className={styles.guideStepItem}>
            Open <code className={styles.guideInlineCode}>/api/leads.php?action=health</code>: it
            must answer JSON with <code className={styles.guideInlineCode}>"storeWritable": true</code>{' '}
            and the <code className={styles.guideInlineCode}>keySource</code> you intended.
          </li>
          <li className={styles.guideStepItem}>
            Send a test enquiry, find it in the Admin Panel within about 15 seconds, then delete
            it, so the first real figures are honest.
          </li>
        </ol>
      </div>

      {/* Section 6: redeploys */}
      <h2 className={styles.guideTitle}>6. Redeploying Later</h2>
      <div className={styles.guideSection}>
        <ol className={styles.guideStepList}>
          <li className={styles.guideStepItem}>
            Build on a clean checkout and upload the contents of{' '}
            <code className={styles.guideInlineCode}>build/</code> over the old files.
          </li>
          <li className={styles.guideStepItem}>
            <strong>Leave <code className={styles.guideInlineCode}>api/data/</code> alone</strong>:
            it holds every lead ever submitted. Export a CSV from the Dashboard (or copy{' '}
            <code className={styles.guideInlineCode}>leads.json</code>) before any risky deploy.
          </li>
          <li className={styles.guideStepItem}>
            Leave a custom <code className={styles.guideInlineCode}>api/config.php</code> alone too,
            and make sure the new build was compiled with the matching key.
          </li>
          <li className={styles.guideStepItem}>
            Old bundle files in <code className={styles.guideInlineCode}>static/</code> can stay; the
            new <code className={styles.guideInlineCode}>index.html</code> no longer names them. An
            Admin Panel tab that was already open keeps running the old code until it is reloaded.
          </li>
          <li className={styles.guideStepItem}>
            <strong>Check what is live.</strong> Open{' '}
            <code className={styles.guideInlineCode}>/admin/login</code>: the line under the
            copyright gives the date and commit of the build the site runs (“Built 30 Nov 2026,
            09:38 pm · 5d57bc0”). An older date, or no such line, means the site still serves
            an older build — and the Admin Panel still expects the login that build was made with.
            Upload <code className={styles.guideInlineCode}>build/</code> again,{' '}
            <code className={styles.guideInlineCode}>index.html</code> included, and reload.
          </li>
        </ol>
      </div>

      {/* Section 7: checklist */}
      <h2 className={styles.guideTitle}>7. Post-Deployment Checklist</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          The local test server reads no <code className={styles.guideInlineCode}>.htaccess</code>,
          so these can only be checked on the real host. Response headers are visible in the
          browser's developer tools (Network tab).
        </p>
        <table className={styles.guideTable}>
          <thead className={styles.guideTableHead}>
            <tr>
              <th>#</th>
              <th>Item</th>
              <th>How to verify</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.guideTableCell}>1</td>
              <td className={styles.guideTableCell}>The site loads over HTTPS</td>
              <td className={styles.guideTableCell}>Visit the domain; look for the padlock</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>2</td>
              <td className={styles.guideTableCell}>Every page renders</td>
              <td className={styles.guideTableCell}>
                Home, Studio (<code className={styles.guideInlineCode}>/about</code>), Expertise,
                Interior Design, Portfolio, a case study, Contact;{' '}
                <code className={styles.guideInlineCode}>/industries</code> forwards to the
                portfolio
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>3</td>
              <td className={styles.guideTableCell}>Deep links and refresh work</td>
              <td className={styles.guideTableCell}>
                Open <code className={styles.guideInlineCode}>/portfolio/prayer-units</code> and{' '}
                <code className={styles.guideInlineCode}>/expertise#e05</code> directly and reload:
                the page loads (the fifth service opens), not a 404
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>4</td>
              <td className={styles.guideTableCell}>The API answers</td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>/api/leads.php?action=health</code>{' '}
                returns one line of JSON. If it returns the web page, the rewrite is swallowing{' '}
                <code className={styles.guideInlineCode}>/api/</code> or{' '}
                <code className={styles.guideInlineCode}>api/leads.php</code> was not uploaded; if
                it shows PHP code (<code className={styles.guideInlineCode}>&lt;?php</code>) or
                downloads as a file, PHP is not running (see “Enquiries fail and the Admin Panel
                cannot load them” above).
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>5</td>
              <td className={styles.guideTableCell}>The lead file is private</td>
              <td className={styles.guideTableCell}>
                After the first enquiry,{' '}
                <code className={styles.guideInlineCode}>/api/data/leads.json</code> answers{' '}
                <strong>403</strong>, never the file
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>6</td>
              <td className={styles.guideTableCell}>Caching and compression are on</td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>Cache-Control: public, max-age=31536000, immutable</code>{' '}
                on <code className={styles.guideInlineCode}>/static/</code>,{' '}
                <code className={styles.guideInlineCode}>/images/</code> and{' '}
                <code className={styles.guideInlineCode}>/fonts/</code>;{' '}
                <code className={styles.guideInlineCode}>no-cache</code> on{' '}
                <code className={styles.guideInlineCode}>index.html</code>; gzip on HTML, CSS,
                JavaScript, JSON and SVG
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>7</td>
              <td className={styles.guideTableCell}>The enquiry form submits</td>
              <td className={styles.guideTableCell}>
                Send a test enquiry from <code className={styles.guideInlineCode}>/contact</code>:
                “Thank you, …” replaces the form
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>8</td>
              <td className={styles.guideTableCell}>Admin login works</td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>/admin</code> leads to the login; sign in
                with the new credentials
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>9</td>
              <td className={styles.guideTableCell}>The test lead arrives everywhere</td>
              <td className={styles.guideTableCell}>
                On the Dashboard's recent enquiries and in{' '}
                <code className={styles.guideInlineCode}>/admin/lms</code>, on a second device too,
                within about 15 seconds. A 401 here means the key mismatch in section 4.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>10</td>
              <td className={styles.guideTableCell}>A status change and a note stick</td>
              <td className={styles.guideTableCell}>Change both, reload: they persist</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>11</td>
              <td className={styles.guideTableCell}>The CSV export opens</td>
              <td className={styles.guideTableCell}>Export from the Leads page, open it in a spreadsheet</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>12</td>
              <td className={styles.guideTableCell}>Share previews are right</td>
              <td className={styles.guideTableCell}>Paste the home page and a case study into WhatsApp</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>13</td>
              <td className={styles.guideTableCell}>Phones work</td>
              <td className={styles.guideTableCell}>Try the lead sheet and the menu on a real phone, not only a narrow window</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>14</td>
              <td className={styles.guideTableCell}>Delete the test lead</td>
              <td className={styles.guideTableCell}>So the first real figures are honest</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 8: go-live checklist */}
      <h2 className={styles.guideTitle}>8. Still Open Before Launch</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          These need the owner or the client. Nothing on the site invents a missing fact: each
          surface stays silent until its value exists.
        </p>
        <table className={styles.guideTable}>
          <thead className={styles.guideTableHead}>
            <tr>
              <th>Item</th>
              <th>Where it goes</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.guideTableCell}>The domain (D-05)</td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>npm run set-site-url -- https://&lt;domain&gt;</code>
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>New admin username, password and leads key</td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>.env</code> and{' '}
                <code className={styles.guideInlineCode}>api/config.php</code> (section 4)
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>The Guidelines password</td>
              <td className={styles.guideTableCell}>
                A constant at the top of{' '}
                <code className={styles.guideInlineCode}>src/admin/pages/Guideline.jsx</code>;
                changing it is an edit to the Admin Panel's code, for the owner to authorise
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>The Apache checks</td>
              <td className={styles.guideTableCell}>Section 7, on the live host</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>The email address (D-03)</td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>studio.email</code> in{' '}
                <code className={styles.guideInlineCode}>src/data/siteConfig.js</code>: the email
                button and links then appear everywhere by themselves
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>The full postal address and PIN code (D-04)</td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>studio.address.line1</code> and{' '}
                <code className={styles.guideInlineCode}>postalCode</code>
              </td>
            </tr>
          </tbody>
        </table>
        <p className={styles.guideParagraph}>
          The complete list of owner actions, from confirming the services and projects to
          checks on real phones and other browsers, is section 10 of{' '}
          <code className={styles.guideInlineCode}>prompts/FINAL_REPORT.md</code>. Its item 2, the
          lead store losing writes under load, has since been fixed.
        </p>
        <div className={styles.guideNoteWarning}>
          <strong>Never paste real credentials into a ticket, pull request or chat.</strong> They
          live in <code className={styles.guideInlineCode}>.env</code> (the build) and in{' '}
          <code className={styles.guideInlineCode}>api/config.php</code> or the host's environment
          (the server). Refer to where a value lives, never to the value itself.
        </div>
      </div>
    </div>
  );
};

export default DeploymentGuide;
