# Screenshots

Captured with Playwright (Chromium) from production builds served with the PHP lead API: **before** = the untouched build of `f23c2b2`, **after** = the final build of this audit.

| Folder | Contents |
|---|---|
| `before/first-screen/`, `after/first-screen/` | The first screen of each of the 15 routes at the 10 audit viewports: 320 × 568, 375 × 667, 390 × 844, 430 × 932, 768 × 1024, 1024 × 768, 1280 × 800, 1440 × 900, 1920 × 1080, 2560 × 1440 (JPEG, at most 1440 px wide) |
| `before/full-page/`, `after/full-page/` | Whole pages at 390 × 844 (phone) and 1440 × 900 (desktop), scaled to 50 % |
| `comparisons/` | Before and after side by side for each visible change: the Home hero (390, 1440, 2560), Home's practice image, the Studio band (1440, 2560) and philosophy panel, the Contact panel, the masthead at 1920, the dock at 320, the experience rows at 320 |

File names: `<route>-<width>x<height>.jpg`; `home` is `/`, `about` is the Studio page, `portfolio_<slug>` a case study, `__qa-not-found` the 404. Full-page captures show the fixed dock once, where it sat in the viewport when the capture began.
