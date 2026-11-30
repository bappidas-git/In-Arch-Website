import React from 'react';
import { siteConfig } from '../../../data/siteConfig';

const SEOSetupGuide = ({ styles }) => {
  return (
    <div>
      {/* Section 1: What is SEO? */}
      <h2 className={styles.guideTitle}>1. What SEO Means Here</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          SEO decides whether someone searching for an architect or an interior designer in Patna
          finds {siteConfig.brandName} without you paying for the click. Three things carry most
          of that weight: an accurate title and description on every page, structured data
          (JSON-LD) that tells Google what the studio is and does, and a sitemap Google can read.
        </p>
        <p className={styles.guideParagraph}>
          The site is a single-page React app with six pages and seven case studies. Each one
          reports its own title, description and canonical address; the 404 page and the Admin
          Panel ask not to be indexed.
        </p>
        <div className={styles.guideNoteWarning}>
          <strong>The live domain is not set yet</strong> (owner decision D-05). Until{' '}
          <code className={styles.guideInlineCode}>npm run set-site-url -- https://&lt;domain&gt;</code>{' '}
          is run, the tags written in the browser use whatever address the site is served from,
          and the static files carry the placeholder{' '}
          <code className={styles.guideInlineCode}>https://SITE-URL-NOT-SET.invalid</code>, a
          reserved name that can never resolve. Setting the domain is the first go-live step
          (section 6).
        </div>
      </div>

      {/* Section 2: The two layers */}
      <h2 className={styles.guideTitle}>2. The Two SEO Layers</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          Search engines and link-preview scrapers do not all run JavaScript, so the home page
          ships its SEO twice. In the browser, the run-time layer replaces the static one in place,
          by element id, so nothing is ever duplicated.
        </p>
        <table className={styles.guideTable}>
          <thead className={styles.guideTableHead}>
            <tr>
              <th>Layer</th>
              <th>Where</th>
              <th>What it does</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.guideTableCell}><strong>Config</strong></td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>src/config/seo.js</code>
              </td>
              <td className={styles.guideTableCell}>
                Every page's title, description, keywords, canonical path, robots rule and list of
                structured-data blocks, built from the data files so the metadata cannot drift from
                the page
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><strong>Generators</strong></td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>src/utils/seo.js</code>
              </td>
              <td className={styles.guideTableCell}>Turn that config into the JSON-LD blocks and write them into the page</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><strong>Run time</strong></td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>src/components/common/SEO/SEOHead.jsx</code>
              </td>
              <td className={styles.guideTableCell}>
                On every route change, rewrites the title, description, robots, canonical, Open
                Graph and Twitter tags and the JSON-LD blocks for the page now shown (an unknown
                address gets the 404 entry)
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><strong>Static</strong></td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>public/index.html</code>
              </td>
              <td className={styles.guideTableCell}>
                The home page's tags and its five JSON-LD blocks: what a crawler that runs no
                JavaScript sees
              </td>
            </tr>
          </tbody>
        </table>
        <div className={styles.guideNote}>
          <strong>Rule: edit the data, never the generated output.</strong> Business facts come
          from <code className={styles.guideInlineCode}>studio</code> in{' '}
          <code className={styles.guideInlineCode}>src/data/siteConfig.js</code>; the services,
          FAQs, projects and navigation from their own files in{' '}
          <code className={styles.guideInlineCode}>src/data/</code>. A change there updates every
          page's metadata at the next build. When it affects the <strong>home page</strong>, update
          the static copy in <code className={styles.guideInlineCode}>public/index.html</code> to
          match: the unit test{' '}
          <code className={styles.guideInlineCode}>src/surfaces/__tests__/staticSeo.test.js</code>{' '}
          compares the two and prints any difference.
        </div>
      </div>

      {/* Section 3: Per-route metadata */}
      <h2 className={styles.guideTitle}>3. Per-Route Titles &amp; Descriptions</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          Each route has its own entry in{' '}
          <code className={styles.guideInlineCode}>src/config/seo.js</code>. The home page's title
          and description are the client document's own; every other description is 144–158
          characters, written from the page's copy, and a case study's description is its summary,
          cut to at most 155 characters.
        </p>
        <table className={styles.guideTable}>
          <thead className={styles.guideTableHead}>
            <tr>
              <th>Route</th>
              <th>Title</th>
              <th>Structured data</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>/</code></td>
              <td className={styles.guideTableCell}>In-Arch Architects &amp; Interior Designer | Architects in Patna, Bihar</td>
              <td className={styles.guideTableCell}>organization, website, webpage, breadcrumb, services</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>/about</code></td>
              <td className={styles.guideTableCell}>About In-Arch Architects, Patna</td>
              <td className={styles.guideTableCell}>organization, website, webpage, breadcrumb</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>/expertise</code></td>
              <td className={styles.guideTableCell}>Architectural Design Services in Patna — IN-ARCH</td>
              <td className={styles.guideTableCell}>organization, website, webpage, breadcrumb, services, FAQ (all eight questions)</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>/interior-design</code></td>
              <td className={styles.guideTableCell}>Interior Designers in Patna, Bihar — IN-ARCH</td>
              <td className={styles.guideTableCell}>organization, website, webpage, breadcrumb, FAQ (its five questions)</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>/portfolio</code> (every{' '}
                <code className={styles.guideInlineCode}>?category=</code> too)
              </td>
              <td className={styles.guideTableCell}>Architecture &amp; Interior Design Portfolio — IN-ARCH</td>
              <td className={styles.guideTableCell}>organization, website, webpage, breadcrumb</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>/portfolio/&lt;slug&gt;</code> (seven)
              </td>
              <td className={styles.guideTableCell}>{'{project title}'} — Interior project by IN-ARCH, Patna</td>
              <td className={styles.guideTableCell}>organization, website, webpage, breadcrumb (three levels), project</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>/contact</code></td>
              <td className={styles.guideTableCell}>Contact In-Arch Architects, Patna</td>
              <td className={styles.guideTableCell}>organization, website, webpage, breadcrumb</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>404, unknown project</td>
              <td className={styles.guideTableCell}>Page Not Found | IN-ARCH</td>
              <td className={styles.guideTableCell}>None; <code className={styles.guideInlineCode}>noindex</code>, no canonical</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>/admin/*</code></td>
              <td className={styles.guideTableCell}>Admin Panel — IN-ARCH</td>
              <td className={styles.guideTableCell}>None; <code className={styles.guideInlineCode}>noindex</code>, no canonical</td>
            </tr>
          </tbody>
        </table>
        <ul className={styles.guideList}>
          <li className={styles.guideListItem}>
            The canonical address is the page's own path, without query or hash: every filtered
            portfolio address points to <code className={styles.guideInlineCode}>/portfolio</code>.
          </li>
          <li className={styles.guideListItem}>
            <code className={styles.guideInlineCode}>/industries</code> has no entry: it forwards
            to <code className={styles.guideInlineCode}>/portfolio</code> (keeping the query and
            hash) before anything renders.
          </li>
          <li className={styles.guideListItem}>
            The page language is <code className={styles.guideInlineCode}>en-IN</code>.
          </li>
        </ul>
        <div className={styles.guideNote}>
          <strong>Not indexed:</strong> <code className={styles.guideInlineCode}>/admin</code> and
          everything under it are marked <code className={styles.guideInlineCode}>noindex</code>{' '}
          and disallowed in <code className={styles.guideInlineCode}>robots.txt</code>. Leave that
          alone: the Admin Panel must never appear in search results.
        </div>
      </div>

      {/* Section 4: Structured data */}
      <h2 className={styles.guideTitle}>4. Structured Data (JSON-LD)</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          Structured data is how Google understands that this is an architecture and interior
          design practice in Patna. Each page carries one graph of these blocks, linked by{' '}
          <code className={styles.guideInlineCode}>@id</code>:
        </p>
        <table className={styles.guideTable}>
          <thead className={styles.guideTableHead}>
            <tr>
              <th>Block (element id)</th>
              <th>Type</th>
              <th>Holds</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>schema-organization</code></td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>ProfessionalService</code></td>
              <td className={styles.guideTableCell}>
                Name, logo, description, tagline, telephone, the address (Boring Road, Patna,
                Bihar; a postal code only once the client supplies one), area served, the founder
                and principal architect, the seven services, and profile links only when{' '}
                <code className={styles.guideInlineCode}>studio.social</code> holds some (none yet)
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>schema-website</code></td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>WebSite</code></td>
              <td className={styles.guideTableCell}>Name, URL, publisher</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>schema-webpage</code></td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>WebPage</code></td>
              <td className={styles.guideTableCell}>The page's name and description, its website and breadcrumb</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>schema-breadcrumb</code></td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>BreadcrumbList</code></td>
              <td className={styles.guideTableCell}>Home → page (→ project)</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>schema-services</code></td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>ItemList</code> of <code className={styles.guideInlineCode}>Service</code></td>
              <td className={styles.guideTableCell}>
                The seven services, each linking to its{' '}
                <code className={styles.guideInlineCode}>/expertise#e01</code>–
                <code className={styles.guideInlineCode}>#e07</code> anchor
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>schema-faq</code></td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>FAQPage</code></td>
              <td className={styles.guideTableCell}>Exactly the questions the page shows</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>schema-project</code></td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>CreativeWork</code></td>
              <td className={styles.guideTableCell}>A case study's title, summary and cover</td>
            </tr>
          </tbody>
        </table>
        <div className={styles.guideNoteWarning}>
          <strong>Only claim what the page shows and the client has confirmed.</strong> The site
          deliberately publishes no ratings or reviews, no opening-hours schedule (only “from 10:00
          AM” is known), no map coordinates, no price range, no awards, no email address (none
          supplied yet) and no founding date. A test (
          <code className={styles.guideInlineCode}>staticSeo.test.js</code>) checks they stay out.
          When the client supplies a postal code, social profiles or a Google Business Profile,
          add them to <code className={styles.guideInlineCode}>studio</code> and they reach the
          structured data by themselves.
        </div>
        <p className={styles.guideParagraph}>
          Validate any change with Google's Rich Results Test at{' '}
          <strong>https://search.google.com/test/rich-results</strong> before shipping, and fix
          what it reports in <code className={styles.guideInlineCode}>src/config/seo.js</code> or
          the data, not in the output.
        </p>
      </div>

      {/* Section 5: OG image */}
      <h2 className={styles.guideTitle}>5. The Share Image &amp; Icons</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          The share image is what appears when the site is shared on WhatsApp, LinkedIn or
          elsewhere. It is generated by committed scripts, not designed by hand:
        </p>
        <pre className={styles.guideCode}>
{`npm run generate:og      # public/og-image.png, 1200 × 630: the Home hero's
                         # photograph under the forest overlay, with the ivory lockup
npm run generate:icons   # favicons, Apple touch icon and PWA icons: the ivory
                         # "IA" monogram on an espresso tile`}
        </pre>
        <p className={styles.guideParagraph}>
          Every page shares <code className={styles.guideInlineCode}>og-image.png</code>, except
          the case studies, which share their own 1080 × 720 cover with its alt text. Re-run{' '}
          <code className={styles.guideInlineCode}>generate:og</code> after changing the Home
          hero's photograph or the logo, and{' '}
          <code className={styles.guideInlineCode}>generate:icons</code> after changing the
          monogram, then build and deploy. Social platforms cache previews: re-scrape the address
          in the platform's own debugging tool to see a new image.
        </p>
      </div>

      {/* Section 6: Search Console */}
      <h2 className={styles.guideTitle}>6. Sitemap, Robots &amp; Google Search Console</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          <code className={styles.guideInlineCode}>public/sitemap.xml</code> lists exactly the
          indexable addresses: the six pages and the seven case studies, 13 in all (never{' '}
          <code className={styles.guideInlineCode}>/industries</code>,{' '}
          <code className={styles.guideInlineCode}>/admin</code> or{' '}
          <code className={styles.guideInlineCode}>/api</code>). The test{' '}
          <code className={styles.guideInlineCode}>sitemap.test.js</code> derives that list from
          the routes and the projects and fails if the file drifts, so a new page or project needs
          its <code className={styles.guideInlineCode}>&lt;loc&gt;</code> added.{' '}
          <code className={styles.guideInlineCode}>public/robots.txt</code> allows everything except{' '}
          <code className={styles.guideInlineCode}>/admin</code> and names the sitemap. Both carry
          the placeholder domain until the domain is set.
        </p>
        <ol className={styles.guideStepList}>
          <li className={styles.guideStepItem}>
            Before deploying: <code className={styles.guideInlineCode}>npm run set-site-url -- https://&lt;domain&gt;</code>.
            It writes the domain into <code className={styles.guideInlineCode}>studio.siteUrl</code>,{' '}
            <code className={styles.guideInlineCode}>public/index.html</code>,{' '}
            <code className={styles.guideInlineCode}>sitemap.xml</code> and{' '}
            <code className={styles.guideInlineCode}>robots.txt</code> in one step and accepts only
            a bare <code className={styles.guideInlineCode}>https://</code> origin. Then{' '}
            <code className={styles.guideInlineCode}>npm test -- --watchAll=false</code> (the four
            files must agree) and <code className={styles.guideInlineCode}>npm run build</code>.
          </li>
          <li className={styles.guideStepItem}>
            After deploying, view the source of the live home page and check that the canonical,{' '}
            <code className={styles.guideInlineCode}>og:url</code> and the JSON-LD show the domain.
          </li>
          <li className={styles.guideStepItem}>
            Go to <strong>https://search.google.com/search-console</strong>, add and verify the
            domain property, and submit{' '}
            <code className={styles.guideInlineCode}>https://&lt;domain&gt;/sitemap.xml</code>.
          </li>
          <li className={styles.guideStepItem}>
            Use <strong>URL Inspection</strong> to request indexing for{' '}
            <code className={styles.guideInlineCode}>/</code>,{' '}
            <code className={styles.guideInlineCode}>/expertise</code>,{' '}
            <code className={styles.guideInlineCode}>/interior-design</code>,{' '}
            <code className={styles.guideInlineCode}>/portfolio</code> and{' '}
            <code className={styles.guideInlineCode}>/contact</code>.
          </li>
          <li className={styles.guideStepItem}>
            Run the Rich Results Test on <code className={styles.guideInlineCode}>/</code>,{' '}
            <code className={styles.guideInlineCode}>/expertise</code>,{' '}
            <code className={styles.guideInlineCode}>/interior-design</code> and one case study.
          </li>
          <li className={styles.guideStepItem}>
            Share <code className={styles.guideInlineCode}>/</code> and one case study on WhatsApp
            and LinkedIn: the preview shows the title, description and image.
          </li>
          <li className={styles.guideStepItem}>
            Bing Webmaster Tools: import the site from Search Console.
          </li>
          <li className={styles.guideStepItem}>
            Google Business Profile: make sure its website link, phone and address match{' '}
            <code className={styles.guideInlineCode}>studio</code>. Once its link is in{' '}
            <code className={styles.guideInlineCode}>studio.social.googleBusiness</code>, a “Read
            our reviews on Google” link appears on the site (never a rating).
          </li>
        </ol>
        <div className={styles.guideNote}>
          <strong>Be patient:</strong> indexing a new domain takes days to weeks. After a week,
          Search Console's Pages report should show 13 indexed addresses, with{' '}
          <code className={styles.guideInlineCode}>/admin</code> and the 404 excluded by{' '}
          <code className={styles.guideInlineCode}>noindex</code>. Check there rather than
          searching for yourself: personalised results mislead.
        </div>
      </div>

      {/* Section 7: already handled */}
      <h2 className={styles.guideTitle}>7. Performance (Already Handled)</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          Page speed is a ranking factor. Measured on a throttled phone (
          <code className={styles.guideInlineCode}>scripts/qa/perf-check.js</code>), every page's
          largest paint is under 2.5 seconds and its layout shift under 0.1. Already in place:
        </p>
        <ul className={styles.guideList}>
          <li className={styles.guideListItem}>Every page except Home loads as its own small chunk, on demand</li>
          <li className={styles.guideListItem}>
            Photographs in AVIF, WebP and JPEG at several widths, with explicit sizes so nothing
            jumps while loading
          </li>
          <li className={styles.guideListItem}>
            Each page's first photograph and the fonts it needs are preloaded before the JavaScript
            runs
          </li>
          <li className={styles.guideListItem}>Self-hosted fonts (Fraunces and Manrope)</li>
          <li className={styles.guideListItem}>
            No third-party request until a visitor presses “Show map” on the Contact page
          </li>
          <li className={styles.guideListItem}>Motion that switches off under the “reduce motion” system setting</li>
        </ul>
        <div className={styles.guideNote}>
          <strong>Note:</strong> the known misses (blocking time on four pages, the size of the
          main bundle, a third preloaded font on Home and the case studies) are listed in{' '}
          <code className={styles.guideInlineCode}>prompts/FINAL_REPORT.md</code>. After
          deploying, run Lighthouse (Chrome DevTools → Lighthouse) on the live address, not on a
          local copy.
        </div>
      </div>

      {/* Section 8: measurement */}
      <h2 className={styles.guideTitle}>8. Measuring Enquiries</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          No analytics is installed (owner decision D-18).{' '}
          <code className={styles.guideInlineCode}>src/utils/track.js</code> already pushes five
          events onto <code className={styles.guideInlineCode}>window.dataLayer</code> whenever a
          tag manager has created it, and otherwise does nothing:{' '}
          <code className={styles.guideInlineCode}>lead_modal_open</code>,{' '}
          <code className={styles.guideInlineCode}>lead_submit_success</code>,{' '}
          <code className={styles.guideInlineCode}>lead_submit_duplicate</code>,{' '}
          <code className={styles.guideInlineCode}>lead_submit_error</code> and{' '}
          <code className={styles.guideInlineCode}>contact_click</code>. Adding a tag manager to{' '}
          <code className={styles.guideInlineCode}>public/index.html</code> is enough to receive
          them; one that sets cookies or loads third-party scripts brings consent obligations.
        </p>
      </div>

      {/* Section 9: checklist */}
      <h2 className={styles.guideTitle}>9. Launch Checklist</h2>
      <div className={styles.guideSection}>
        <table className={styles.guideTable}>
          <thead className={styles.guideTableHead}>
            <tr>
              <th>Item</th>
              <th>Where</th>
              <th>Done</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.guideTableCell}>The domain is set and the four files agree</td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>npm run set-site-url</code>, then{' '}
                <code className={styles.guideInlineCode}>npm test</code>
              </td>
              <td className={styles.guideTableCell}>☐</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>Static home-page tags match the run-time ones</td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>public/index.html</code> (checked by <code className={styles.guideInlineCode}>staticSeo.test.js</code>)</td>
              <td className={styles.guideTableCell}>☐</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>Structured data claims nothing the page doesn't show</td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>src/config/seo.js</code>, <code className={styles.guideInlineCode}>studio</code></td>
              <td className={styles.guideTableCell}>☐</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>Share image and icons regenerated after a hero or logo change</td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>npm run generate:og</code> / <code className={styles.guideInlineCode}>generate:icons</code></td>
              <td className={styles.guideTableCell}>☐</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>Canonical, <code className={styles.guideInlineCode}>og:url</code> and JSON-LD show the live domain</td>
              <td className={styles.guideTableCell}>View source of the live home page</td>
              <td className={styles.guideTableCell}>☐</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>/admin</code> still noindex and disallowed</td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>robots.txt</code>, <code className={styles.guideInlineCode}>SEOHead</code></td>
              <td className={styles.guideTableCell}>☐</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>Rich Results Test passes</td>
              <td className={styles.guideTableCell}>search.google.com/test/rich-results</td>
              <td className={styles.guideTableCell}>☐</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>Sitemap submitted to Search Console</td>
              <td className={styles.guideTableCell}>Online</td>
              <td className={styles.guideTableCell}>☐</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>Google Business Profile matches the site</td>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>studio.social.googleBusiness</code></td>
              <td className={styles.guideTableCell}>☐</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>Lighthouse run on the live address</td>
              <td className={styles.guideTableCell}>Chrome DevTools</td>
              <td className={styles.guideTableCell}>☐</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SEOSetupGuide;
