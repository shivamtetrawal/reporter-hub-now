

# Plan: Generate Android APK Guide PDF Report

## What We're Building
A detailed, professionally formatted PDF report (10+ pages) explaining step-by-step how to convert the MSS Newz React web app into an Android APK using Capacitor.

## Report Structure (Sections)

1. **Cover Page** — MSS Newz branding, report title, date
2. **Executive Summary** — Overview of the approach (Capacitor wrapping)
3. **Prerequisites** — Node.js, Android Studio, JDK, Git setup
4. **Step 1: Export & Clone** — Export from Lovable to GitHub, clone locally
5. **Step 2: Install Capacitor** — npm packages, `cap init` config with app ID
6. **Step 3: Add Android Platform** — `cap add android`, project structure
7. **Step 4: Build & Sync** — `npm run build`, `cap sync`
8. **Step 5: Open in Android Studio** — `cap open android`, project overview
9. **Step 6: Configure Android App** — App icon, splash screen, permissions, `AndroidManifest.xml`
10. **Step 7: Build APK / AAB** — Debug APK, signed release APK, AAB for Play Store
11. **Step 8: Publish to Google Play** — Developer account, store listing, review process
12. **Troubleshooting** — Common errors and fixes
13. **PWA Alternative** — Simpler installable web app option
14. **Appendix** — Key commands cheat sheet, useful links

## Technical Approach
- Use `reportlab` (Python) to generate a multi-page PDF with styled headings, code blocks, numbered steps, and tables
- Write to `/mnt/documents/MSS_Newz_Android_APK_Guide.pdf`
- Visual QA via `pdftoppm` conversion

## Deliverable
A downloadable PDF: `MSS_Newz_Android_APK_Guide.pdf`

