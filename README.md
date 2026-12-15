# Blueberry's Tech 2.0

A personal browser-tool and developer-workspace hub built with **vanilla HTML, CSS, and JavaScript**. Designed to run completely statically on **GitHub Pages** with zero build steps, zero servers, and zero external dependencies.

## Features
- **Overview Dashboard:** Workspace status, quick-access cards, and local storage transparency.
- **AI Prompt Composer:** Local prompt structuring and template library, plus documentation on connecting a secure serverless proxy without exposing API keys.
- **Script Studio:** Plain-text JavaScript snippet manager with `localStorage` persistence (strictly non-executing; never calls `eval()`).
- **Bookmarklets Library:** Audited read-only accessibility and CSS debugging helpers with manual installation steps.
- **Web Lab:** Safe public HTTPS `GET` explorer (`credentials: 'omit'`, no custom headers) with response timing and clear CORS diagnostics.
- **Mini-Games:** Playable *Memory Matrix* and *Reflex Target* games with local high-score tracking.
- **Utilities:** Live text/word/character/line counter and Pomodoro focus timer.
- **Settings:** Dark Navy / Crisp Light theme toggle and one-click local storage reset.

## Deploying to GitHub Pages
1. Create a new repository on GitHub (e.g., `blueberry-tech-2`).
2. Upload `index.html`, `styles.css`, `app.js`, and `README.md` to the root of the `main` branch.
3. Open your repository **Settings** → **Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, and click **Save**.
5. Wait ~60 seconds and open your live `https://<username>.github.io/<repo>/` URL.

## Manual Test Checklist
- [ ] **Navigation:** Verify all 8 sidebar views switch cleanly and update the top breadcrumb bar.
- [ ] **Responsive Drawer:** Resize below `768px` (or test on iPad/iPhone) and confirm the hamburger menu opens/closes the sidebar and backdrop.
- [ ] **Theme Persistence:** Toggle between Dark Navy and Crisp Light mode, reload the page, and confirm the theme persists.
- [ ] **Script Studio:** Create a snippet, save it, reload the page, load it from the sidebar, copy code, and delete it. Confirm pasted JS is never executed.
- [ ] **Clipboard Fallback:** Click Copy buttons across Script Studio, Bookmarklets, and Web Lab; verify toast confirmation or fallback dialog.
- [ ] **Web Lab Validation:** Test an `http://` URL (must be blocked), a valid CORS-enabled endpoint like `https://api.github.com/zen` (must return `200`), and a non-CORS URL (must show the CORS explanation banner).
- [ ] **Games & Utilities:** Play a round of *Memory Matrix* and *Reflex Target*, verify reset buttons, test the live word/line counter, and start/pause/reset the Focus Timer.
- [ ] **Data Reset:** Click **Clear All Local Workspace Data** in Settings and confirm snippets and scores reset cleanly.
