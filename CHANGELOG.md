[Français](CHANGELOG.fr.md) · **English**

# Changelog

All notable changes to Universal Learn Academy are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow `X.Y.Z` (single source: `app/package.json`, tag `vX.Y.Z` for each release). Courses are published separately in the catalogue and are not listed here.

## [Unreleased]

## [2.17.0] - 2026-12-21

### Changed

- Theme: a long press on the theme button of the course bar goes back to “Match Windows” (the tooltip says so, like the hidden options of the GitHub button); a click still switches between light and dark.

### Fixed

- Theme: window backgrounds now follow the theme and the Windows mode without restarting; resizing a window no longer shows the previous colour.
- Course bar: a click on the GitHub button while its menu was closing no longer leaves the menu closed again right after it reopens.

## [2.16.0] - 2026-12-20

### Changed

- The tools’ code (course pages, quizzes, TD workshops, home page, “My revisions” portal, local server) is now written in TypeScript. Everything looks and works as before.

## [2.15.0] - 2026-12-19

### Changed

- The application’s code is now written in TypeScript, and its own windows (settings, documentation, guided setup, language choice, synchronisation proposal) are built with React. They look and work as before.

### Fixed

- Settings: with no active profile, the Profile card showed a stray “null”.
- Settings: after scrolling, the current section was no longer highlighted in the side menu.
- Guided setup: a missing shortcut was described as “to repair or replace” instead of “No shortcut”.
- Settings: changing the scale no longer writes a spurious error (“ResizeObserver loop”) to the log.

## [2.14.2] - 2026-12-18

### Changed

- Documentation: pages use the whole width of the window. Each section is a card, and the cards flow into one to three columns depending on the space available; the contents column widens with the window.
- Guided setup: it no longer opens as a separate system window but over the page, inside the course window, like the documentation and the settings. The cross, Esc, “Leave the guide” or a click outside close it; choices already made are kept.

### Fixed

- Documentation: notes (such as the one about languages at the bottom of “Welcome”) were invisible.
- Documentation: in a narrow window, the close button stays at the top right instead of moving under the search field.

## [2.14.1] - 2026-12-13

### Added

- Settings › Updates: check frequency (every 30 minutes to every 24 hours, every hour by default), automatic download, install on quit and “what’s new” after an update can each be turned on or off, and the card shows the last check. The former single box is carried over: unchecked, every automatic option stays off.
- After an update, the first launch shows what’s new in the version (this changelog); “See what’s new” shows it again.
- Settings › Display: scrolling “Off”, “Default” or “Smooth” (eased mouse wheel), in every window, applied at once.
- My curriculum: blocks (L1, L2, L3…) can be reordered by dragging their header or from their “⋯” menu (Show earlier, Show later). Display only, kept in the profile.

### Changed

- Drop-down lists: the open list is drawn by the application, rounded like the rest of the interface and exactly as wide as the closed list; the chosen option is tinted.
- Catalogue: a sample curriculum or pack already in the curriculum shows “In my curriculum” instead of offering to add it again, “Complete my curriculum (n courses)” when part of it is missing, and a check on each of its courses already in the curriculum.

### Fixed

- Settings: the Claude, ChatGPT and Gemini connection buttons no longer touch the message above them; same for the custom window frame.

## [2.14.0] - 2026-12-12

### Added

- Settings › Display: theme choice “Match Windows / Light / Dark” (“Match Windows” by default), applied to every window. The sun or moon button of the course bar now changes this same setting in the app.
- Application log `logs\universal-learn-academy.log` (date, level and version on each line, 1 MB with 3 rotated files, tokens and keys masked), next to `gels.log`. Unexpected errors of the main process, the windows and the local server are recorded in it.
- “Report a problem” (Settings › About, Help menu): opens a prefilled issue on the public repository, with the version, the system and, if wanted, the end of the log. No account is needed in the app.
- Error messages say what happened and what to do, with “Copy details” and “Open log” buttons, without technical traces.
- Layout test (`npm run test:layout`, also in CI): the home page and the settings must fill the window, from 800 to 2560 px, without horizontal scrolling.

### Changed

- The settings panel uses the whole window on large screens (it was limited to 1500 px), with up to 4 columns of cards.
- Packages renamed after the repository: `universal-learn-academy` (was `studies`), `universal-learn-academy-tools` and `universal-learn-academy-quiz-server`. The app id `fr.wolfgangproxa.studies` is kept, so updates keep working and existing installations stay where they are. New installations go to `%LOCALAPPDATA%\Programs\universal-learn-academy`.
- The development copy built by `lancer-app` is now called “ULA (dev)” (was “Studies”); its window position is carried over and the old copy and shortcuts are removed.

## [2.13.0] - 2026-12-07

### Added

- Workshop, code editor: C POSIX language (`c-posix`, run under Linux or WSL) and `entree` option, a standard input the learner can edit before running. The editor's checks ignore `/* … */` comments.

### Fixed

- Desktop window: pages without the course bar (a lab's Doxygen documentation, a teacher's HTML page, a folder listing, plain text) left no visible way back, the menu bar being hidden. They now get a small bar at the bottom left: Back, Forward, Back to the course (last course page of the window, found in its history) and Home.
- A program killed by a signal now shows exit code 128 + n instead of an empty code.

## [2.12.0] - 2026-12-01

### Added

- Course updates without a new version of the application: a few seconds after start-up, then every 6 hours, the installed courses whose catalogue version has changed are downloaded again in the background (“Updating courses” banner on the home page). The progress kept in the profile’s space is never touched. The “Installed on this computer” tab names the courses updated since the application was opened and offers “Check for updates”.

### Fixed

- Workshop, Ruby code editor: a setter (`def value=(v)`) now counts as an open block, not as an endless method; a modifier after a string (`@a += '.' unless …`) no longer opens a block. “Check” no longer reports an extra or missing `end` in these two cases.

## [2.11.0] - 2026-11-27

### Added

- Catalogue: “My courses” tab with the profile’s personal courses, the status of their submission and a “Submit” (or “Track the submission”) button on each card.
- Pack and curriculum submissions: “Propose as a pack…” and “Propose as a curriculum…” in the ⋯ menu of a My curriculum folder. Only catalogue courses are taken; personal courses are flagged and left out. The check reads the online catalogue.
- Teachers’ courses: “Propose teachers’ courses…” (My courses tab) sends raw files (PDFs, slides, documents, texts, images, code; 50 MB at most) to the administrator, with two required declarations (right to share, personal information removed). The tracking then shows the course generated from them.
- Received submissions (administrator): filter by kind, accepting a pack or curriculum into `explore/packs/` and `explore/cursus/` in repository mode (`node app/scripts/catalogue.mjs importer`), “Link the generated course…” for teachers’ courses; only courses are reviewed by the AI. The submission service (1.1.0) checks each kind and keeps its type (D1 migration `0002_sortes.sql`).
- Top bar: GitHub button, the same as Interactive Music Player’s (the cat’s tail waves and its head tilts on hover; a long press opens a menu Star the project, Share the project, Submit an issue), and a link to the project on GitHub at the bottom of every page. The links open in the system browser.
- Top bar: “Quit” button at the far right, which closes the application completely (it does not stay in the background), as its tooltip says.
- Scrollbar in the app’s style: the page’s one sits over the content, below the top bar, and no longer takes width from the window; faint at rest, it shows up when scrolling and on hover, can be grabbed and dragged (a click on the rail jumps there). Panels that scroll on their own (contents, code, settings) have a thin rounded bar.
- Tooltips in the app’s style (a bubble near the pointer, or under the element with the keyboard) instead of the system ones, in the pages and the application windows. Settings › Interface scale: appearance delay from 0 to 2.5 s in steps of 0.1 s (0 s by default).

- Home page: a profile can be deleted from the profiles panel (“Delete “name”…”). A window on the home page explains what will be erased (curriculum, progress, results, practicals, created courses) and asks to retype the profile name; the “Delete permanently” button only becomes active with the exact name, and the local server checks the name again before erasing.
- Side panels (course table of contents, home page profiles, left column of quizzes): animated opening and closing; the column slides and the panel fades in or out. Nothing moves when a page loads, or when the system asks for reduced motion.

### Changed

- Settings: the “Received submissions” card is always shown (without a token, it offers to save one); the hidden five-click action on the version, in About, is removed.
- Full width: the home page, courses, quizzes and portals use the whole width of the window, with fluid margins, instead of a centred column (46rem for courses, 80 or 84rem elsewhere). The top bar follows the same margins.

### Fixed

- “Complément” boxes: the dashed border has the same thickness and dashes on all four edges (it was 1 px, very tight, on the top, right and bottom).
- Home page: pressing Enter in a field of a window (rename, new folder…) confirms instead of cancelling.

## [2.10.0] - 2026-11-27

### Added

- Received submissions: automatic check of the service every 30 min (or every 1 h, 2 h, 6 h, 12 h or 24 h, Settings › Received submissions), even with the app minimised to the notification area; a system notification announces each new submission and opens the home page section. The settings card and the home page section show the time of the last check, and “No submission received yet” when there is none; “Check now” checks right away.
- Home page: side panel for profiles (switch, create, rename, open the folder), folded with the top bar button; it replaces the “Profile” section.
- Quizzes: the left column (title, course, date) folds with the top bar button, like the course contents; the state is remembered.

### Changed

- Home page: “Explore” and “Online catalogue” become a single “Catalogue” section with two tabs: “Installed on this computer” (by domain) and “All courses” (sample curricula, packs, courses to download, loaded without a “Show” button). An installed course opens and is added to the curriculum from both tabs.

### Fixed

- Home page: a single line under the header (the first section's title added a second one).

## [2.9.0] - 2026-11-27

### Added

- Settings › Preferred AIs: when at least two AIs are connected (Claude, ChatGPT, Gemini), their blocks can be put in order of preference by dragging them (or with ↑ and ↓). The card stays hidden with a single connected AI.
- Automatic fallback: on every request, the app checks the AIs in order of preference (tool found, account connected) and calls the first available one; if it fails before answering (tool missing, account signed out, quota, network, 90 s without a response), the next one takes over and a message says so. In a conversation, the AI taking over receives the earlier exchanges. Every request starts again from the preferred AI. A generation that has already written a file does not switch.
- Automated tests for the AI order and the fallback.
- “Submit this course” replaces “Propose this course”: full form (course card, AI, model, effort, time spent and resources used outside the application, optional pseudonym, agreement to the CC BY-NC-ND 4.0 licence), then a step-by-step local check (files, generation details, guidelines, quizzes, workshops, archive).
- Generation log (`ula-generation.json` in the course folder): each quiz generated by the AI records the AI, the model actually used, the effort, the duration, the cost when the tool reports it, the request, the resources read and the AI fallbacks, with no local path or profile name. The submission includes it.
- Progress box at the bottom right: it slides in from the bottom, shows each check step with a progress bar, stays in place across pages, minimises to a badge and respects “reduce motion”.
- Suspended submissions: a check that fails or cannot run (Python missing) suspends the submission and nothing is sent; the user chooses to have their AI fix it (then an automatic recheck), to fix it themselves and check again, or to cancel.
- Home › My submissions: for each submission, its status, the details of each check, the details sent (measured or declared) and the full dated history.
- Automated tests for the check, the suspensions and what is sent.
- Sending to the submission service (`ula.romainpiau.dev`, Cloudflare) as soon as the local check passes: the archive and the manifest are sent with an anonymous installation key, the server runs its own checks (a refusal suspends the submission like a local check) and returns a number and a tracking token. Without a network, the submission stays ready and can be sent again with one click.
- Tracking on the administrator's side: My submissions and the box at the bottom right show the remote status (received, under review, accepted, refused), the administrator's message and the service history; the status is read again every 10 minutes or on request.
- `cloudflare/` folder: the submission service Worker (R2 for archives, D1 for statuses, limits per key and per address, blocking an installation, admin routes protected by a token), with its tests.
- Received submissions (catalogue administrator): the service administration token is kept encrypted (Settings › Received submissions, card visible in repository mode or after five clicks on the version), then a home page section with the list (to handle, accepted, refused), each submission's details, reviews by the chosen AI (Claude, ChatGPT or Gemini, no fallback) for one submission, a selection or all those to review, after the checks are run again on the computer; verdict (accept, needs fixes, decline), summary, specific points and score sent to the service. Accepting adds the course to `explore/` in repository mode (`accepter-proposition` accepts submission archives); refusing asks for a message for the author; blocking refuses future submissions from an installation. Nothing is accepted without a decision.
- Automated tests for the submissions administration.

## [2.8.0] - 2026-11-27

### Added

- Settings › Data folder: "Move…" takes the data to another folder. At the next start, before the local server, the folder is copied, the copy is checked (same files and folders, same sizes) and only then is the old folder removed; if anything fails, nothing is deleted and the app stays on the old folder. A chosen folder that is not empty gets a `ULA` subfolder.
- Automated tests of the data folder move and of the migration rules.

### Changed

- The data folder (downloaded catalogue and profile spaces) leaves Documents: it is now `%LOCALAPPDATA%\Universal Learn Academy\donnees` by default (`~/.local/share/Universal Learn Academy/donnees` on Linux), next to the local copy of the tools. Settings stay in `%APPDATA%`.
- At the first launch of 2.8, an existing `Documents\ULA` is moved there the same way (copy, check, then removal), unless a data folder was chosen in the settings. If the move fails, nothing is deleted, the app keeps using `Documents\ULA`, says so, and tries again at the next launch. A `Documents\ULA` that is a Git repository (repository mode or Git sync) is not moved: its path is recorded as the chosen data folder.
- "Open the folder" is now labelled "Open the data folder".

## [2.7.0] - 2026-11-27

### Added

- License: CC BY-NC-ND 4.0 (`LICENSE`), declared in `app/package.json` and copied to the public repository; original course materials remain their authors' property.
- README in English with a French translation (`README.fr.md`), for the working repository, the public repository and the app's technical documentation.
- This changelog, in English and French, copied to the public repository.
- First automated tests (`npm test`, Node's built-in test runner): personal data rules and catalogue pack and curriculum manifests.
- Prettier and ESLint (`npm run format`, `npm run lint`), run first by `npm run check`; the code of the app (`app/`) and of the tools (`_outils/`) is formatted.
- Continuous integration on every push and pull request (`npm ci`, `npm run check`, `npm test`), in the working repository and in the public repository.
- Quizzes can use ChatGPT or Gemini instead of Claude. Settings › AI assistant chooses the assistant; "Connection to ChatGPT" (Codex CLI) and "Connection to Gemini" (Gemini CLI) cards work like Claude's: account sign-in in the official tool (the app never sees credentials) or an API key encrypted by the system, plus the model and the tool's path. Without the app, the quiz settings dialog offers the same choice.
- The assistant's name is a button everywhere it appears (top bar of quizzes, conversation panel, TD workshops): a small menu switches between Claude, ChatGPT and Gemini, or opens the settings of each one. Quiz and TD labels follow the chosen assistant ("Ask ChatGPT", "Gemini is thinking…").
- Collapsible left panel everywhere: course and quiz pages (contents), documentation and settings. The choice is remembered.
- The whole interface follows the language chosen in the app (French or English): home page, search, menus, error pages from the local server, course toolbar (contents, copy buttons), "My revisions" portal, quiz screens (home, questions, corrections, results, Claude panel, generation and follow-up dialogs) and TD workshops (editors, drawing tools, checks, comparison with the solution, Claude help and marking). Claude answers in English when the app is in English. Course, quiz and TD content stays in its original language for now.

### Changed

- The documentation opens like the settings, over the page in the course window (overlay and centred panel; Esc, the cross or a click outside close it), instead of a separate window. A settings link opens the settings on top of it.
- `.gitignore` ignores local environment files (`.env`).
- TD workshop messages no longer use the informal French “tu” form.
- Quizzes: free navigation between questions in both modes. In practice mode too, the numbered dots and the ‹ › arrows lead to any question, "Skip" leaves a question to come back to later (the answer in progress is kept), a corrected question takes the colour of its result, and "Finish" marks the rest after confirmation.
- Quizzes: every question stands on its own. Catalogue quizzes no longer refer to another question ("previous question", "same urn", "with the same code"…): the data is restated in each question. The quiz generator requires it, and `verifier_quiz.py` reports any such reference.

### Fixed

- Style guide checker (`verifier.py`): it no longer recognised any subject since `cours.css` switched to single quotes, and so reported an error on every page.

## [2.6.2] - 2026-11-21

### Changed

- Settings open inside the course window, over the page, like Modding Manager's: dark overlay and centred panel in the app's style (only its content scrolls), closed with the cross, Esc or a click outside. No more system window (the `fenetreParametres` setting is removed).

### Removed

- The "Mon suivi" (TODO) tool is no longer shipped in the installed app, the catalogue or the public repository: it is kept in the working repository, and its links (home page, Go menu) only appear where the page exists.

## [2.6.1] - 2026-11-16

### Fixed

- Documentation header adapts to the window width and to the scale: the search field stretches, the "Guided setup" button is never cut off and moves under the title when space runs out; shorter search placeholder ("Search… (Ctrl+F)").

## [2.6.0] - 2026-11-16

### Added

- App in French and English: language chosen at first launch in a small window in the app's style (system language suggested), changeable in Settings › Language; menus, settings, notifications, page top bar, home page, documentation and guide are translated, and a change applies immediately to all windows. Courses, quizzes and TD stay in French.
- Built-in documentation (F1, "?" button, Help menu, tray icon menu, Help card): user guide and technical documentation as Markdown pages per language, with table of contents, search and links to the settings and the guide.
- Guided setup: the settings one by one with a short explanation (language, profile and example curriculum, Claude, scale, window, closing, updates, shortcuts, data folder, synchronisation), then a summary.
- `npm run check` verifies the dictionaries (same keys and variables in both languages, no missing key) and the documentation (pages in each language, valid links).

### Changed

- Home page and settings use an impersonal tone; the home page reloads when a profile is created, chosen or renamed from the settings or the guide.

## [2.5.0] - 2026-11-16

### Added

- Automatic synchronisation of the data folder when it is a tracked Git repository: offered once in a window in the app's style, then run at launch, every 30 minutes, when the PC wakes up and when quitting (10 s at most). Cloud button with a status dot in the page bar, tray icon menu entry, Synchronisation card in the settings.
- In the ula repository, only the progress written by the app (quiz attempts, TD work, curriculum links, profiles) is committed automatically; TD workshops are merged one by one, the most recent quiz attempt is kept, other conflicts are left to be resolved by hand. Never `--force`, never a credentials prompt.
- The home page reloads after a `git pull` made by hand.

### Fixed

- Synchronisation check (`npm run check`) compares files with normalised line endings, as Git for Windows (`core.autocrlf=true`) rewrites them in CRLF after a merge.

## [2.4.2] - 2026-11-15

### Fixed

- Profile card of the settings in the style of the other cards (input fields, curriculum list, download switch), fields side by side that stack in a narrow card.
- Windows notification area icon taken from the packaged `build/icon.ico` instead of being extracted from the executable (it did not show among hidden icons).

## [2.4.1] - 2026-11-14

### Added

- "Buy me a coffee" button in the app's top bar (Buy Me a Coffee), opened in the system browser; animated cup that stays still when the system reduces animations, cup only in a narrow window. Absent in a browser.

## [2.4.0] - 2026-11-13

### Added

- Background mode like Modding Manager: closing the window keeps the app in the notification area (single instance, Quit with a warning if quiz generations are running), with a setting to turn it off.
- Update check every 6 hours, on wake-up and after the window is hidden, with a notification and a "Restart and install" entry in the tray icon menu.
- Freeze log (`gels.log`) in the app's log folder.

### Changed

- Settings window proportional to the screen and remembered, side navigation and cards in 2 or 3 columns without gaps; interface scale also applied to the settings.
- Home page blocks without gaps: each curriculum folder and pack spans as many columns as it has courses, the last block of a row stretches to the edge; folders without courses no longer take a block.

### Fixed

- Scrolling no longer freezes: Chromium's occluded-window calculation is turned off on Windows, no more blocking calls in the main process, the search bar is removed when it closes.
- The "⋯" menu of the courses on the home page is correctly placed.

## [2.3.0] - 2026-11-13

### Added

- "Interface scale" setting (Automatic or 50 to 200 %), applied to all windows; Ctrl+0 returns to the chosen scale.

### Changed

- Full-width home pages from 48rem, fluid base font size from 15 to 16 px between 768 and 1,440 px.
- Curricula and packs shown as blocks with courses as buttons (subject dot, missing course downloaded on click, actions in a "⋯" menu).

## [2.2.0] - 2026-11-12

### Added

- Example curricula ("Informatique": Licence 1, 2 and 3 packs in L1, L2, L3), offered when a profile is created, with a "Download the courses now" option; background downloads with progress and resume, "to download" and "Download all" in the curriculum.
- Developer tool for packs and curricula (`npm run catalogue -- pack-ajouter | pack-ajouter-cours | cursus-ajouter | cursus-ajouter-pack | verifier`), which validates ids and duplicates, also run by `npm run check` and when publishing. The app only reads them.

## [2.1.0] - 2026-11-12

### Added

- Level packs (Licence 1, 2 and 3 informatique, all the subjects of each year), published in `catalogue.json`; "Packs" section at the top of the home page catalogue (download of all the courses with progress and resume, sorted into a curriculum folder without overwriting anything).
- `npm run accepter-proposition -- --pack`.
- All the subjects of the curriculum have their course in the catalogue, even those not yet formatted; new "Communication and project" domain.

## [2.0.0] - 2026-11-12

### Added

- Profiles and curricula: user name asked at first launch (session name suggested), several profiles per computer, courses sorted freely as links, progress always written in the active profile's space, never in the catalogue.
- Online catalogue: courses downloaded on demand from the `catalogue` release, checksum verified; "Propose this course" for one's own courses, accepted with `npm run accepter-proposition`.
- Data folder (`Documents/ULA` or a git repository of ula), chosen in the settings.
- Checks of trapped packages, catalogue archives and proposals, profile spaces and the tools copy in `npm run check`.

### Changed

- Renamed from Studies to Universal Learn Academy. Same app id: the update from 1.0.x is automatic, settings and shortcuts are carried over.
- The installer only contains the app and its tools (about 100 MB instead of 640); a local copy of the tools is updated from a manifest.

## [1.0.3] - 2026-11-12

### Changed

- App settings gathered under a single gear in the installed app: the quizzes' Claude settings (models per use, Claude Code path, code execution) move to the app settings. Unchanged in a browser.

## [1.0.2] - 2026-11-12

### Added

- "App settings" button in the bar of every page, in the installed app only.

## [1.0.1] - 2026-11-12

### Added

- Public repository `universal-learn-academy`: export of the publishable content (`npm run public`); releases and updates are read from it.

### Changed

- Lab files shipped without personal work, according to a whitelist (`app/tp-fournis.json`) giving each provided file's original version; the package check refuses any lab file missing from the list or modified.

## [1.0.0] - 2026-11-12

### Added

- First installable app, named Studies (Electron, electron-builder, electron-updater): automatic update at startup, configurable window at launch, Desktop, Start menu or chosen-folder shortcuts, connection to Claude through Claude Code or an encrypted API key. NSIS installer and AppImage with their `.blockmap` files, published with the GitHub CLI.
- Personal data excluded from the executables, with a check that makes the build fail.

[Unreleased]: https://github.com/WolfGang-PRoxa/universal-learn-academy/compare/v2.17.0...HEAD
[2.17.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.17.0
[2.16.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.16.0
[2.15.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.15.0
[2.14.2]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.14.2
[2.14.1]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.14.1
[2.14.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.14.0
[2.13.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.13.0
[2.12.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.12.0
[2.11.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.11.0
[2.10.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.10.0
[2.9.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.9.0
[2.8.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.8.0
[2.7.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.7.0
[2.6.2]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.6.2
[2.6.1]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.6.1
[2.6.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.6.0
[2.5.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.5.0
[2.4.2]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.4.2
[2.4.1]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.4.1
[2.4.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.4.0
[2.3.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.3.0
[2.2.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.2.0
[2.1.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.1.0
[2.0.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.0.0
[1.0.3]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v1.0.3
[1.0.2]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v1.0.2
[1.0.1]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v1.0.1
