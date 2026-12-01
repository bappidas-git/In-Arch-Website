import React from 'react';

const DeveloperGuide = ({ styles }) => {
  return (
    <div>
      {/* Section 1: Tech Stack */}
      <h2 className={styles.guideTitle}>1. Tech Stack</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          Versions are the ones <code className={styles.guideInlineCode}>package-lock.json</code>{' '}
          pins; install them with <code className={styles.guideInlineCode}>npm ci</code>.
        </p>
        <table className={styles.guideTable}>
          <thead className={styles.guideTableHead}>
            <tr>
              <th>Technology</th>
              <th>Version</th>
              <th>Purpose</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.guideTableCell}>React on Create React App (react-scripts)</td>
              <td className={styles.guideTableCell}>18.2 / 5.0.1</td>
              <td className={styles.guideTableCell}>
                UI and build tooling, plain JavaScript. Imports are relative (CRA ignores the{' '}
                <code className={styles.guideInlineCode}>paths</code> in{' '}
                <code className={styles.guideInlineCode}>jsconfig.json</code>).
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>React Router</td>
              <td className={styles.guideTableCell}>7.18</td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>BrowserRouter</code>. Home loads eagerly;
                every other route is a lazy chunk behind an error boundary and a loading state.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>CSS Modules + the IN-ARCH design system</td>
              <td className={styles.guideTableCell}>—</td>
              <td className={styles.guideTableCell}>
                One <code className={styles.guideInlineCode}>.module.css</code> per component, on
                the <code className={styles.guideInlineCode}>--ia-*</code> tokens of{' '}
                <code className={styles.guideInlineCode}>src/styles/inarch/</code> (section 4)
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>GSAP with ScrollTrigger and SplitText (+ @gsap/react)</td>
              <td className={styles.guideTableCell}>3.15 (2.1)</td>
              <td className={styles.guideTableCell}>
                All motion, driven through <code className={styles.guideInlineCode}>src/motion/</code>{' '}
                (section 5)
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>lottie-web</td>
              <td className={styles.guideTableCell}>5.13</td>
              <td className={styles.guideTableCell}>
                The animated line icons; loaded only when one comes into view
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>Fraunces and Manrope</td>
              <td className={styles.guideTableCell}>—</td>
              <td className={styles.guideTableCell}>
                Display and text faces: three self-hosted WOFF2 files in{' '}
                <code className={styles.guideInlineCode}>public/fonts/</code> with their SIL OFL
                licences. No font or icon is fetched from a third party.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>Material UI + Emotion</td>
              <td className={styles.guideTableCell}>5.18 / 11</td>
              <td className={styles.guideTableCell}>
                The Admin Panel's tables, selects, menus, dialogs and snackbars, themed in IN-ARCH
                by <code className={styles.guideInlineCode}>src/theme/muiTheme.js</code>. Loaded on{' '}
                <code className={styles.guideInlineCode}>/admin</code> only; the public site never
                loads MUI.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>PHP</td>
              <td className={styles.guideTableCell}>7.4+</td>
              <td className={styles.guideTableCell}>
                The lead store, <code className={styles.guideInlineCode}>public/api/leads.php</code>:
                one JSON file, no database
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>Jest + Testing Library; Playwright</td>
              <td className={styles.guideTableCell}>—</td>
              <td className={styles.guideTableCell}>
                Unit tests through CRA; the QA scripts in{' '}
                <code className={styles.guideInlineCode}>scripts/qa/</code> use the Playwright
                installed on the machine (deliberately not a project dependency)
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 2: Structure */}
      <h2 className={styles.guideTitle}>2. Project Structure</h2>
      <div className={styles.guideSection}>
        <pre className={styles.guideCode}>
{`├── details of in-arch.pdf     # The client's content document: the source of every fact
├── in-arch images/            # The client's photographs (source only, never served)
├── stock images/              # Five licensed editorial photographs (source only)
├── logos/                     # The client's logo files (source only)
├── prompts/                   # The build record: plan, BUILD_LOG.md, FINAL_REPORT.md
├── public/
│   ├── api/                   # leads.php (the lead store) + config.example.php
│   ├── fonts/                 # Fraunces and Manrope WOFF2 + licences
│   ├── images/brand/          # Logo cuts
│   ├── images/inarch/         # Photographs, icons/, lottie/, illustrations/
│   ├── index.html             # Boot document: surface script, splash, static SEO for /
│   ├── .htaccess              # Apache: rewrites, /api/ exclusion, caching, headers
│   └── manifest.json · robots.txt · sitemap.xml · og-image.png · favicons
├── scripts/                   # Image, brand, icon, OG and set-site-url scripts;
│   ├── build.js               #   npm run build: checks the admin login, stamps the build
│   ├── dev-router.php         #   the PHP test-server router (never deployed)
│   └── qa/                    #   the QA scripts and their README
└── src/
    ├── App.jsx                # Route table, lazy routes, the two surfaces
    ├── index.js               # Entry: IN-ARCH styles, first render
    ├── admin/                 # === ADMIN PANEL ===
    │   ├── components/        # AdminLayout, AdminTopbar, AdminLogin, ProtectedRoute,
    │   │                      # PageHeader, StatusTag, ToolButton, TrendChart,
    │   │                      # AdminIcon, AdminLoader
    │   ├── context/           # AdminAuthContext (login state)
    │   ├── pages/             # Dashboard, LeadManagement, LeadDetail, Guideline
    │   │   └── guidelineContent/  # These four tabs
    │   ├── styles/admin.css   # The admin's global layer
    │   └── utils/             # adminAuth, leadService, leadStatus
    ├── components/
    │   ├── common/            # LeadModal, UnifiedLeadForm, SEO/SEOHead
    │   ├── layout/            # PublicLayout (the public shell)
    │   ├── shell/             # Masthead, Dock, IndexOverlay, Footer, Curtain, …
    │   └── ui/                # The component kit (Button, Field, Picture, …)
    ├── config/seo.js          # Every page's title, description and schema inputs
    ├── context/               # ModalContext (the lead sheet)
    ├── data/                  # === CONTENT: edit here, not in JSX === (section 3)
    ├── hooks/                 # useFocusTrap, useScrollLock, useMediaQuery
    ├── lab/                   # The Design Lab (development only, /__lab)
    ├── motion/                # GSAP setup, useMotionScope, motion tokens
    ├── pages/                 # Home, Studio, Expertise, Interiors, Portfolio,
    │                          # Project, Contact (each with sections/), NotFound
    ├── styles/inarch/         # The design system (section 4)
    ├── surfaces/              # SurfaceManager, AdminSurface
    ├── theme/muiTheme.js      # MUI dressed in IN-ARCH (admin only)
    └── utils/                 # webhookSubmit, leadPayload, validators, seo,
                               # hashScroll, track, lazyWithPreload`}
        </pre>
        <div className={styles.guideNote}>
          <strong>Read the docs first.</strong>{' '}
          <code className={styles.guideInlineCode}>README.md</code> (stack, running it, lead
          storage), <code className={styles.guideInlineCode}>CUSTOMIZATION_GUIDE.md</code> (where
          everything lives and the recipe for each change, the Admin Panel in §9) and{' '}
          <code className={styles.guideInlineCode}>SEO_GUIDE.md</code>. For why the code is shaped
          the way it is:{' '}
          <code className={styles.guideInlineCode}>prompts/00_INDEX.md</code> (the plan, the design
          direction and the owner decisions D-01 to D-24),{' '}
          <code className={styles.guideInlineCode}>prompts/BUILD_LOG.md</code> and{' '}
          <code className={styles.guideInlineCode}>prompts/FINAL_REPORT.md</code>.
        </div>
      </div>

      {/* Section 3: Data layer */}
      <h2 className={styles.guideTitle}>3. The Data Layer</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          Content lives in <code className={styles.guideInlineCode}>src/data/</code>, never
          hard-coded in a component. One edit there updates the pages, the enquiry form's options,
          the structured data and, where noted, the Admin Panel. Nothing on the site may state a
          fact the client has not supplied: an empty value makes every place that would show it
          render nothing.
        </p>
        <table className={styles.guideTable}>
          <thead className={styles.guideTableHead}>
            <tr>
              <th>File</th>
              <th>Feeds</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>siteConfig.js</code></td>
              <td className={styles.guideTableCell}>
                <strong>The single source of business truth.</strong>{' '}
                <code className={styles.guideInlineCode}>studio</code> holds the name, principal,
                phone, WhatsApp, address, hours, map, logos and{' '}
                <code className={styles.guideInlineCode}>siteUrl</code> (with helpers such as{' '}
                <code className={styles.guideInlineCode}>studioTelHref</code> and{' '}
                <code className={styles.guideInlineCode}>studioWhatsAppHref</code>);{' '}
                <code className={styles.guideInlineCode}>siteConfig.brandName</code> and{' '}
                <code className={styles.guideInlineCode}>legalName</code> are what the Admin Panel
                prints
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>services.js</code></td>
              <td className={styles.guideTableCell}>
                The seven services: the Home ledger, the Expertise page and its{' '}
                <code className={styles.guideInlineCode}>#e01</code>–
                <code className={styles.guideInlineCode}>#e07</code> anchors, the footer, the
                form's options, the <code className={styles.guideInlineCode}>Service</code>{' '}
                structured data and, through{' '}
                <code className={styles.guideInlineCode}>expertiseData.js</code>, the Admin Panel's
                “Interested In” filter. A title is stored in every lead, so renaming one is a data
                change.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>enquiry.js</code></td>
              <td className={styles.guideTableCell}>The form's lists: services plus “Something else”, budget ranges, WhatsApp greetings</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>projects.js</code></td>
              <td className={styles.guideTableCell}>The seven projects and their categories: the portfolio, the case studies, the sitemap</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>faqs.js</code>,{' '}
                <code className={styles.guideInlineCode}>process.js</code>,{' '}
                <code className={styles.guideInlineCode}>studioContent.js</code>,{' '}
                <code className={styles.guideInlineCode}>interiors.js</code>
              </td>
              <td className={styles.guideTableCell}>The FAQs, the seven-step process and the pages' wording</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>navigation.js</code></td>
              <td className={styles.guideTableCell}>The links of the dock, the index overlay and the footer</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>images.js</code>,{' '}
                <code className={styles.guideInlineCode}>imageManifest.json</code>
              </td>
              <td className={styles.guideTableCell}>
                Photograph alt text, and the image manifest written by{' '}
                <code className={styles.guideInlineCode}>npm run build:images</code>
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>credits.js</code></td>
              <td className={styles.guideTableCell}>The licence and credit of everything that ships: photographs, logos, icons, illustrations, fonts</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 4: Design tokens */}
      <h2 className={styles.guideTitle}>4. Design Tokens</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          The design system is <code className={styles.guideInlineCode}>src/styles/inarch/</code>:{' '}
          <code className={styles.guideInlineCode}>tokens.css</code> (every value, as{' '}
          <code className={styles.guideInlineCode}>--ia-*</code> custom properties on{' '}
          <code className={styles.guideInlineCode}>:root</code>),{' '}
          <code className={styles.guideInlineCode}>fonts.css</code>,{' '}
          <code className={styles.guideInlineCode}>base.css</code>,{' '}
          <code className={styles.guideInlineCode}>type.css</code> (the{' '}
          <code className={styles.guideInlineCode}>.ia-t-*</code> text styles),{' '}
          <code className={styles.guideInlineCode}>layout.css</code> and{' '}
          <code className={styles.guideInlineCode}>document.css</code>. Its rules match only inside
          an element with the class <code className={styles.guideInlineCode}>ia</code>. The type
          is <strong>Fraunces</strong> for display and headings (
          <code className={styles.guideInlineCode}>--ia-font-serif</code>) and{' '}
          <strong>Manrope</strong> for text and controls (
          <code className={styles.guideInlineCode}>--ia-font-sans</code>).
        </p>
        <table className={styles.guideTable}>
          <thead className={styles.guideTableHead}>
            <tr>
              <th>Token</th>
              <th>Value</th>
              <th>Use</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>--ia-ivory</code></td>
              <td className={styles.guideTableCell}>#F4EFE7</td>
              <td className={styles.guideTableCell}>The page canvas: the logo's ivory</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>--ia-paper</code> / <code className={styles.guideInlineCode}>--ia-sand</code></td>
              <td className={styles.guideTableCell}>#FAF7F2 / #E9E3D8</td>
              <td className={styles.guideTableCell}>Raised surfaces and fields (the Admin Panel's cards) / the alternate band</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>--ia-forest</code></td>
              <td className={styles.guideTableCell}>#161E19</td>
              <td className={styles.guideTableCell}>Dark surfaces: dark sections, the Admin Panel's top bar, the code blocks here</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>--ia-espresso</code></td>
              <td className={styles.guideTableCell}>#231B15</td>
              <td className={styles.guideTableCell}>Text on light: the logo's ink</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>--ia-ink-2</code> / <code className={styles.guideInlineCode}>--ia-ink-3</code></td>
              <td className={styles.guideTableCell}>#4F453D / #6B6058</td>
              <td className={styles.guideTableCell}>Secondary and tertiary text on light</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>--ia-terracotta-700</code></td>
              <td className={styles.guideTableCell}>#8F4A2B</td>
              <td className={styles.guideTableCell}>The accent on light: small text, links, the primary button's fill</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>--ia-terracotta-500</code> / <code className={styles.guideInlineCode}>--ia-terracotta-300</code></td>
              <td className={styles.guideTableCell}>#B5653F / #DDA27F</td>
              <td className={styles.guideTableCell}>
                Display text of 24 px or more and decoration on light / every accent on dark. The
                accent is never a section background.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>--ia-hairline</code> / <code className={styles.guideInlineCode}>--ia-border</code></td>
              <td className={styles.guideTableCell}>#D8D0C3 / #8A7F74</td>
              <td className={styles.guideTableCell}>1 px lines / control borders (at least 3:1)</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>--ia-success</code> / <code className={styles.guideInlineCode}>--ia-error</code></td>
              <td className={styles.guideTableCell}>#3F6B4F / #A4372A</td>
              <td className={styles.guideTableCell}>Feedback on light</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>--ia-space-1</code> …{' '}
                <code className={styles.guideInlineCode}>--ia-space-48</code>,{' '}
                <code className={styles.guideInlineCode}>--ia-radius</code>
              </td>
              <td className={styles.guideTableCell}>4 px – 192 px; 2px</td>
              <td className={styles.guideTableCell}>Spacing on a 4 px base; the radius of buttons, fields and the dock (imagery and sections stay square)</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>--ia-dur-1</code> …{' '}
                <code className={styles.guideInlineCode}>--ia-dur-5</code>,{' '}
                <code className={styles.guideInlineCode}>--ia-ease-*</code>
              </td>
              <td className={styles.guideTableCell}>150 – 1000 ms</td>
              <td className={styles.guideTableCell}>Press, colour, UI, reveals, headlines; the out, in-out and expo curves</td>
            </tr>
          </tbody>
        </table>
        <div className={styles.guideNote}>
          <strong>Components never use a raw colour.</strong> They read the tone variables (
          <code className={styles.guideInlineCode}>--ia-bg</code>,{' '}
          <code className={styles.guideInlineCode}>--ia-fg</code>,{' '}
          <code className={styles.guideInlineCode}>--ia-fg-2</code>,{' '}
          <code className={styles.guideInlineCode}>--ia-fg-3</code>,{' '}
          <code className={styles.guideInlineCode}>--ia-accent</code>,{' '}
          <code className={styles.guideInlineCode}>--ia-accent-display</code>,{' '}
          <code className={styles.guideInlineCode}>--ia-line</code>,{' '}
          <code className={styles.guideInlineCode}>--ia-line-strong</code>,{' '}
          <code className={styles.guideInlineCode}>--ia-focus</code>), which flip with{' '}
          <code className={styles.guideInlineCode}>data-tone="light | sand | paper | dark"</code>{' '}
          on a section.{' '}
          <code className={styles.guideInlineCode}>src/styles/inarch/__tests__/tokens.test.js</code>{' '}
          holds the design contract and fails if a token drifts from it: change the test and the
          token together, deliberately.
        </div>
        <h3 className={styles.guideSubtitle}>The Admin Panel's layer</h3>
        <p className={styles.guideParagraph}>
          The Admin Panel stands on the same system. Its root is{' '}
          <code className={styles.guideInlineCode}>div.ia.ia-admin</code> on the light tone, so
          every kit component works inside it.{' '}
          <code className={styles.guideInlineCode}>src/admin/styles/admin.css</code> holds only what
          every admin screen shares: the ivory document ground and the layout tokens{' '}
          <code className={styles.guideInlineCode}>--adm-gutter</code> (16 px on phones, 40 px
          from 1280 px), <code className={styles.guideInlineCode}>--adm-max</code> (the 1440 px
          content column), <code className={styles.guideInlineCode}>--adm-bar</code> (the top bar:
          64 px, 72 px from 1024 px) and{' '}
          <code className={styles.guideInlineCode}>--adm-card-pad</code>. Each screen keeps its own
          CSS Module; these four tabs are styled by the classes{' '}
          <code className={styles.guideInlineCode}>Guideline.module.css</code> passes them as{' '}
          <code className={styles.guideInlineCode}>styles</code>.
        </p>
        <ul className={styles.guideList}>
          <li className={styles.guideListItem}>
            <strong>MUI</strong> takes its look from{' '}
            <code className={styles.guideInlineCode}>src/theme/muiTheme.js</code>; style an MUI
            component there rather than with <code className={styles.guideInlineCode}>sx</code>.
            MUI needs real colours for its colour maths, so the file repeats the token hexes (its{' '}
            <code className={styles.guideInlineCode}>IA</code> object): change a colour token there
            too.
          </li>
          <li className={styles.guideListItem}>
            <strong>Status colours</strong> live in{' '}
            <code className={styles.guideInlineCode}>src/admin/utils/leadStatus.js</code>: the four
            pipeline stages are one terracotta ramp (New darkest), Converted is green and Not
            Interested a warm grey. A label always sits beside the colour.{' '}
            <code className={styles.guideInlineCode}>src/admin/__tests__/adminRedesign.test.jsx</code>{' '}
            guards their order and lightness steps.
          </li>
          <li className={styles.guideListItem}>
            <strong>Icons</strong> are the admin's own line glyphs (
            <code className={styles.guideInlineCode}>AdminIcon</code>), drawn like the kit's: no
            icon is fetched.
          </li>
        </ul>
      </div>

      {/* Section 5: Animations */}
      <h2 className={styles.guideTitle}>5. Motion</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          Every public section animates through one hook,{' '}
          <code className={styles.guideInlineCode}>useMotionScope</code>, imported from the{' '}
          <code className={styles.guideInlineCode}>src/motion/</code> barrel (
          <code className={styles.guideInlineCode}>{"import { useMotionScope } from '../motion';"}</code>,
          with the path relative to your file). Give the section its ref and mark the elements
          with <code className={styles.guideInlineCode}>data-m</code> attributes rather than
          writing GSAP timelines by hand. GSAP and its plugins are registered once (
          <code className={styles.guideInlineCode}>src/motion/gsapSetup.js</code>); never create a
          tween or ScrollTrigger outside a <code className={styles.guideInlineCode}>useGSAP</code>{' '}
          scope.
        </p>
        <table className={styles.guideTable}>
          <thead className={styles.guideTableHead}>
            <tr>
              <th>Attribute</th>
              <th>Does</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>data-m="rise"</code></td>
              <td className={styles.guideTableCell}>Fades up into place, batched and staggered with its neighbours</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>data-m="lines"</code></td>
              <td className={styles.guideTableCell}>A heading's lines slide up out of masks (headings only)</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>data-m="shutter"</code></td>
              <td className={styles.guideTableCell}>A cover lifts off an image, which settles from 1.12 to 1</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>data-m="rule"</code></td>
              <td className={styles.guideTableCell}>A line draws itself from one end</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>data-m="fade"</code>,{' '}
                <code className={styles.guideInlineCode}>"settle"</code>,{' '}
                <code className={styles.guideInlineCode}>"words"</code>
              </td>
              <td className={styles.guideTableCell}>A plain fade; the Home hero image's slow settle; words that brighten as a heading scrolls through</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>data-m-parallax</code>,{' '}
                <code className={styles.guideInlineCode}>data-m-delay</code>,{' '}
                <code className={styles.guideInlineCode}>data-m-now</code>
              </td>
              <td className={styles.guideTableCell}>
                An image drifting inside its frame; an extra delay in seconds; play on mount (heroes)
                instead of on scroll
              </td>
            </tr>
          </tbody>
        </table>
        <div className={styles.guideNote}>
          Every hidden starting state is set by GSAP, never by CSS, so if JavaScript fails the
          content is simply visible. Only transform and opacity move. Under{' '}
          <strong>“reduce motion”</strong> (
          <code className={styles.guideInlineCode}>prefers-reduced-motion: reduce</code>) the hook
          does nothing at all and everything is shown at once. Keep that behaviour in anything new;
          the full attribute table is at the top of{' '}
          <code className={styles.guideInlineCode}>src/motion/useMotionScope.js</code>.
        </div>
      </div>

      {/* Section 6: Enquiry flow */}
      <h2 className={styles.guideTitle}>6. The Enquiry Flow</h2>
      <div className={styles.guideSection}>
        <pre className={styles.guideCode}>
{`UnifiedLeadForm   (inline on /contact, and in LeadModal, the sheet every CTA opens)
  ↓  checks          name, a 10-digit mobile and "What do you need?" required;
  ↓                  email optional but checked when filled
  ↓                  (validators.js; the service list from enquiry.js)
  ↓  leadPayload.js  the lead's keys; project details also written into message
  ↓  webhookSubmit.js  adds lead_id, status "new", timestamps, page URL,
  ↓                    user agent, UTM values, notes and activity
  ↓  POST /api/leads.php?action=create   { "lead": { … } }   ← single source of truth
  ↓  duplicate → a notice above the untouched form, with a WhatsApp brief
  ↓  failure   → a notice with the phone and WhatsApp; values kept; "Try again"
  ↓  success   → the thank-you state replaces the form (no navigation, no pop-up)`}
        </pre>
        <p className={styles.guideParagraph}>
          There is <strong>one</strong> form component. Every enquiry button calls{' '}
          <code className={styles.guideInlineCode}>{"openLeadModal(source, { service_interest, context })"}</code>{' '}
          from <code className={styles.guideInlineCode}>useModal()</code>; the{' '}
          <code className={styles.guideInlineCode}>source</code> string (
          <code className={styles.guideInlineCode}>'&lt;page&gt;-&lt;place&gt;'</code>) is what the
          Admin Panel shows as the lead's source, and{' '}
          <code className={styles.guideInlineCode}>context.label</code> is stored as{' '}
          <code className={styles.guideInlineCode}>context_label</code>. Never fork the form. A
          hidden honeypot field (<code className={styles.guideInlineCode}>company_website</code>)
          catches bots, and the form keeps a draft in session storage until the enquiry is stored.
        </p>
      </div>

      {/* Section 7: Admin architecture */}
      <h2 className={styles.guideTitle}>7. Admin Panel Architecture</h2>
      <div className={styles.guideSection}>
        <table className={styles.guideTable}>
          <thead className={styles.guideTableHead}>
            <tr>
              <th>Piece</th>
              <th>How it works</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.guideTableCell}><strong>Surface</strong></td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>/admin</code> addresses are a separate
                surface of the same document (
                <code className={styles.guideInlineCode}>{'<html data-surface="admin">'}</code>).{' '}
                <code className={styles.guideInlineCode}>src/surfaces/AdminSurface.jsx</code> loads
                the admin's stylesheet and MUI only there, and{' '}
                <code className={styles.guideInlineCode}>SurfaceManager</code> reloads the page
                rather than let one surface render the other.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><strong>Auth</strong></td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>AdminAuthContext</code> +{' '}
                <code className={styles.guideInlineCode}>ProtectedRoute</code>; the username and
                password come from <code className={styles.guideInlineCode}>.env</code>; a session
                lasts 24 hours in local storage, or 30 days with “remember me”. It ends when it
                expires even while the panel is open, and signing out in one tab signs out the
                others. The Guidelines page has a second password of its own.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><strong>Routing</strong></td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>/admin/login</code>, then lazy pages under{' '}
                <code className={styles.guideInlineCode}>AdminLayout</code>:{' '}
                <code className={styles.guideInlineCode}>dashboard</code>,{' '}
                <code className={styles.guideInlineCode}>lms</code>,{' '}
                <code className={styles.guideInlineCode}>lms/lead/:leadId</code>,{' '}
                <code className={styles.guideInlineCode}>guideline</code>. The layout fills the lead
                cache as soon as it mounts.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><strong>Data</strong></td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>src/admin/utils/leadService.js</code>: an
                in-memory cache filled from the server; changes are applied locally at once and
                sent to the API, with the key in the{' '}
                <code className={styles.guideInlineCode}>X-Admin-Key</code> header and, for proxies
                that strip headers, in the address and body too.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><strong>Sync</strong></td>
              <td className={styles.guideTableCell}>
                A 15-second poll while the page is visible (Dashboard, Leads, lead detail), a
                BroadcastChannel that updates other tabs of the same browser, and an in-tab event
                so every view re-reads the cache when it changes.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><strong>Statuses</strong></td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>leadStatus.js</code> is the only place
                labels and colours live; the timeline re-maps older entries to the current labels.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><strong>Shared pieces</strong></td>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>PageHeader</code>,{' '}
                <code className={styles.guideInlineCode}>StatusTag</code>,{' '}
                <code className={styles.guideInlineCode}>ToolButton</code>,{' '}
                <code className={styles.guideInlineCode}>TrendChart</code>,{' '}
                <code className={styles.guideInlineCode}>AdminIcon</code>,{' '}
                <code className={styles.guideInlineCode}>AdminLoader</code>, plus the public kit
                from <code className={styles.guideInlineCode}>src/components/ui/</code> (Button,
                Field, TextInput, Notice, Logo, …).
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 8: env */}
      <h2 className={styles.guideTitle}>8. Environment Variables</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          The complete list. Studio and contact facts are <em>not</em> here: they live in{' '}
          <code className={styles.guideInlineCode}>studio</code> in{' '}
          <code className={styles.guideInlineCode}>src/data/siteConfig.js</code>.
        </p>
        <table className={styles.guideTable}>
          <thead className={styles.guideTableHead}>
            <tr>
              <th>Variable</th>
              <th>Required</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>REACT_APP_ADMIN_USERNAME</code></td>
              <td className={styles.guideTableCell}>Yes</td>
              <td className={styles.guideTableCell}>Admin login username, also shown in the top bar and menu</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>REACT_APP_ADMIN_PASSWORD</code></td>
              <td className={styles.guideTableCell}>Yes</td>
              <td className={styles.guideTableCell}>Admin login password: 16 or more characters, never written into docs</td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>REACT_APP_LEADS_API_URL</code></td>
              <td className={styles.guideTableCell}>Yes</td>
              <td className={styles.guideTableCell}>
                The lead endpoint: <code className={styles.guideInlineCode}>/api/leads.php</code> in
                production (also the default)
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}><code className={styles.guideInlineCode}>REACT_APP_LEADS_ADMIN_KEY</code></td>
              <td className={styles.guideTableCell}>Yes</td>
              <td className={styles.guideTableCell}>
                The key for list / update / delete. Must equal the key the server resolves; see
                the Deployment tab.
              </td>
            </tr>
            <tr>
              <td className={styles.guideTableCell}>
                <code className={styles.guideInlineCode}>REACT_APP_BUILD_TIME</code>{' '}
                <code className={styles.guideInlineCode}>REACT_APP_BUILD_COMMIT</code>
              </td>
              <td className={styles.guideTableCell}>No</td>
              <td className={styles.guideTableCell}>
                Set by <code className={styles.guideInlineCode}>npm run build</code>, never in{' '}
                <code className={styles.guideInlineCode}>.env</code>: the build's date and commit,
                shown under the Admin Panel login (<code className={styles.guideInlineCode}>src/admin/utils/buildInfo.js</code>)
              </td>
            </tr>
          </tbody>
        </table>
        <div className={styles.guideNoteWarning}>
          <code className={styles.guideInlineCode}>.env</code> is committed (the agency's
          workflow), and CRA compiles these values into the Admin Panel's JavaScript, which anyone
          can download. The key gates casual access to the lead API; it is not a server-grade
          secret. Treat every value in <code className={styles.guideInlineCode}>.env</code> as
          published, rotate them before launch, and put local overrides in a git-ignored{' '}
          <code className={styles.guideInlineCode}>.env.development.local</code>, never in the
          committed file.
        </div>
      </div>

      {/* Section 9: DO NOT MODIFY */}
      <h2 className={styles.guideTitle}>9. Do Not Modify</h2>
      <div className={styles.guideSection}>
        <p className={styles.guideParagraph}>
          These are contracts. Changing one side without the other silently breaks the enquiry
          form, the Admin Panel, the sync between them, or the checks that prove they work.
        </p>
        <ul className={styles.guideList}>
          <li className={styles.guideListItem}>
            <strong>The lead API</strong>,{' '}
            <code className={styles.guideInlineCode}>public/api/leads.php</code>: its actions (
            <code className={styles.guideInlineCode}>create</code>,{' '}
            <code className={styles.guideInlineCode}>list</code>,{' '}
            <code className={styles.guideInlineCode}>update</code>,{' '}
            <code className={styles.guideInlineCode}>delete</code>,{' '}
            <code className={styles.guideInlineCode}>health</code>), its JSON request and response
            shapes, the admin-key gate and the duplicate rule
          </li>
          <li className={styles.guideListItem}>
            <strong>The 21 lead keys</strong>:{' '}
            <code className={styles.guideInlineCode}>lead_id</code>,{' '}
            <code className={styles.guideInlineCode}>name</code>,{' '}
            <code className={styles.guideInlineCode}>mobile</code>,{' '}
            <code className={styles.guideInlineCode}>email</code>,{' '}
            <code className={styles.guideInlineCode}>organization</code>,{' '}
            <code className={styles.guideInlineCode}>service_interest</code>,{' '}
            <code className={styles.guideInlineCode}>state</code>,{' '}
            <code className={styles.guideInlineCode}>message</code>,{' '}
            <code className={styles.guideInlineCode}>source</code>,{' '}
            <code className={styles.guideInlineCode}>status</code>,{' '}
            <code className={styles.guideInlineCode}>submitted_at</code>,{' '}
            <code className={styles.guideInlineCode}>updated_at</code>,{' '}
            <code className={styles.guideInlineCode}>page_url</code>,{' '}
            <code className={styles.guideInlineCode}>user_agent</code>, the five{' '}
            <code className={styles.guideInlineCode}>utm_*</code>,{' '}
            <code className={styles.guideInlineCode}>notes</code>,{' '}
            <code className={styles.guideInlineCode}>activity</code>. Labels and options may
            change; the keys never do (new keys may be added).
          </li>
          <li className={styles.guideListItem}>
            <strong>The status keys</strong> in{' '}
            <code className={styles.guideInlineCode}>leadStatus.js</code> (
            <code className={styles.guideInlineCode}>new</code>,{' '}
            <code className={styles.guideInlineCode}>contacted</code>,{' '}
            <code className={styles.guideInlineCode}>consultation_booked</code>,{' '}
            <code className={styles.guideInlineCode}>procedure_scheduled</code>,{' '}
            <code className={styles.guideInlineCode}>completed</code>,{' '}
            <code className={styles.guideInlineCode}>not_interested</code>): written into every
            stored lead. The labels are display only.
          </li>
          <li className={styles.guideListItem}>
            <strong>The sync pattern</strong>: in-memory cache, 15-second poll, BroadcastChannel.
            Never introduce a local-storage copy of lead data.
          </li>
          <li className={styles.guideListItem}>
            <strong>What the QA scripts hold on to</strong>: the login's{' '}
            <code className={styles.guideInlineCode}>#username</code>,{' '}
            <code className={styles.guideInlineCode}>#password</code> and{' '}
            <code className={styles.guideInlineCode}>#remember</code>, the CSS Module class names
            and accessible names <code className={styles.guideInlineCode}>admin-walk.js</code>{' '}
            queries, and the Guidelines password constant at the top of{' '}
            <code className={styles.guideInlineCode}>src/admin/pages/Guideline.jsx</code>, which the
            scripts read from there (changing it is an owner action). The walk also needs each of
            these four tabs to keep more than 200 characters of its own text.
          </li>
          <li className={styles.guideListItem}>
            <strong>The single form</strong> (no forked copies of{' '}
            <code className={styles.guideInlineCode}>UnifiedLeadForm</code>), the design contract
            in <code className={styles.guideInlineCode}>src/styles/inarch/__tests__/tokens.test.js</code>,
            and the reduced-motion behaviour of{' '}
            <code className={styles.guideInlineCode}>src/motion/</code>.
          </li>
        </ul>
      </div>

      {/* Section 10: commands */}
      <h2 className={styles.guideTitle}>10. Commands</h2>
      <div className={styles.guideSection}>
        <pre className={styles.guideCode}>
{`npm ci                                   # install exactly what the lockfile pins
npm start                                # dev server on :3000 (Design Lab at /__lab; answers /api/leads.php itself)
npm test -- --watchAll=false             # unit tests, once
npm run build                            # production build → build/ (checks the admin login first)

# The build with the API and the Admin Panel on one origin, as in production
php -S 127.0.0.1:8080 -t build scripts/dev-router.php

npm run set-site-url -- https://<domain> # the domain, into the four files that carry it
npm run build:images                     # re-cut the photographs + imageManifest.json
npm run fetch:stock                      # re-fetch the five licensed photographs (network)
npm run build:brand                      # logo cuts → public/images/brand/
npm run build:icons                      # the line icons and their animated versions
npm run generate:icons                   # favicons and PWA icons from the "IA" monogram
npm run generate:og                      # the 1200 × 630 share image
npm run qa:final                         # every QA script in order, against the served build`}
        </pre>
        <div className={styles.guideNote}>
          <strong>Leads under <code className={styles.guideInlineCode}>npm start</code>:</strong>{' '}
          the development server answers{' '}
          <code className={styles.guideInlineCode}>/api/leads.php</code> itself (
          <code className={styles.guideInlineCode}>src/setupProxy.js</code> →{' '}
          <code className={styles.guideInlineCode}>scripts/dev-leads-api.js</code>, the same requests
          and answers as <code className={styles.guideInlineCode}>leads.php</code>), so the form and
          the Admin Panel work without PHP. Development leads go to{' '}
          <code className={styles.guideInlineCode}>dev-data/leads.json</code> (git-ignored, never
          built). A change to <code className={styles.guideInlineCode}>leads.php</code>'s requests
          or answers belongs in <code className={styles.guideInlineCode}>dev-leads-api.js</code> too.
        </div>
        <div className={styles.guideNote}>
          <strong>Hot reload against the real PHP endpoint:</strong> run{' '}
          <code className={styles.guideInlineCode}>php -S 127.0.0.1:8080 -t public</code>, create a
          git-ignored <code className={styles.guideInlineCode}>.env.development.local</code>{' '}
          containing{' '}
          <code className={styles.guideInlineCode}>REACT_APP_LEADS_API_URL=http://127.0.0.1:8080/api/leads.php</code>,
          then <code className={styles.guideInlineCode}>npm start</code> and open{' '}
          <code className={styles.guideInlineCode}>http://localhost:3000/admin</code> with the{' '}
          <code className={styles.guideInlineCode}>.env</code> credentials. Leads then go to{' '}
          <code className={styles.guideInlineCode}>public/api/data/leads.json</code> (git-ignored):
          delete that folder before building for upload.
        </div>
        <div className={styles.guideTip}>
          <strong>Checking a change to the Admin Panel:</strong>{' '}
          <code className={styles.guideInlineCode}>npm test -- --watchAll=false</code>, then{' '}
          <code className={styles.guideInlineCode}>node scripts/qa/admin-walk.js</code> against the
          PHP-served build. The QA scripts are described in{' '}
          <code className={styles.guideInlineCode}>scripts/qa/README.md</code>. These tabs restate
          facts from <code className={styles.guideInlineCode}>README.md</code>,{' '}
          <code className={styles.guideInlineCode}>CUSTOMIZATION_GUIDE.md</code> and{' '}
          <code className={styles.guideInlineCode}>SEO_GUIDE.md</code>: when one of those changes,
          change the tab too.
        </div>
      </div>
    </div>
  );
};

export default DeveloperGuide;
