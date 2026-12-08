# Running feature record

## Step 1 — Admissions dashboard shell

Status: reviewed by the user and merged into dev.

- Choose multiple study destinations and subjects, plus a degree level and target intake.
- View matching fictional programs and select one to see its admission stages.
- See examples of fixed dates, unpublished dates and deadlines relative to an offer.
- Understand that applicant category is unconfirmed and separate from study destination.
- Use the dashboard with keyboard navigation or on a narrow screen.
- All displayed information is sample data. There is no live collection or API use.

The controls, program cards and admission stages use shared components for consistency.

Skill assessment: this small dashboard shell does not yet justify a dedicated reusable skill. Proposed decision, pending user confirmation: keep its guidance in project documentation. Reconsider reusable discovery and verification skills in later steps.

## Add your own countries and subjects

Status: reviewed by the user and merged into dev.

- Add a country or subject using its New field and Add button, or press Enter.
- A new option is selected immediately; click Find programs to apply the selection.
- Names are trimmed and repeated spaces removed. Blank names and duplicates ignoring letter case are rejected.
- Added options are saved in this browser. If storage is blocked, they remain available for the current session and a message explains that limitation.
- After reloading, added options remain available but selection returns to the default settings.
- Adding options does not discover programs or create sample deadlines. This remains a sample dashboard without APIs.

Skill assessment: the shared add-option component belongs in this project; no separate skill is recommended. Awaiting confirmation of this assessment.

## Step 2 — Institution and program discovery

Status: reviewed and merged into dev.

- Export selected countries, subjects, degree and intake as a local discovery request.
- Run a local browser collector against configured institution directories and program catalogues, with no external APIs.
- Cover initial sources for Canada, the UK, Singapore, Australia, the Netherlands and Germany. Holland is accepted as an alias for the Netherlands.
- Show directory-listed institutions, matching programs, evidence links, last collection time, coverage limits and source failures.
- Keep real discovered programs separate from fictional sample timelines. Real programs have no collected admission dates in this step.
- Keep unconfirmed campus, intake and applicant category explicit.
- Retain timestamped local run reports and remove duplicate records.

Coverage is bounded and varies by country. See DISCOVERY.md for the exact institution types and catalogue limits, and STEP-2-MANUAL-TESTS.md for acceptance checks.

Skill assessment: discovery may become a reusable skill; recommend retaining project documentation until the adapters stabilize, pending user confirmation.

Live Computer Science master's check: 246 directory-listed institutions and 13 program matches (Canada 1, Singapore 6, Australia 3, Netherlands 1, Germany 2). UK collection was blocked with HTTP 403 and is tracked in issue #4. These are bounded collection counts, not national totals. Issues #5 and #6 record the mode-label and Dutch card-parser corrections included in the step 2 PR.

## Country alias correction

Holland and The Netherlands now use the existing Netherlands option. Old saved aliases no longer create extra checkboxes, and adding an alias explains that the destination already exists. Subjects are unaffected. No separate skill is recommended for this small preference correction.

Manual checks: reload a browser with Holland saved; confirm only Netherlands appears. Try adding Holland, The Netherlands and Netherlands; confirm no extra option is created. Add a different country and confirm it still persists.

## Step 3 — Admission-stage evidence collection

Status: reviewed and merged into dev. PDF/OCR extraction still needs a live document check.

- Collect opening, application, document, test, interview, offer, deposit and enrolment date evidence from official program pages and linked admission notices.
- Keep raw date text, intake context, applicant category, source passage and collection time. Transcript and referee records remain distinguishable within Supporting documents.
- Show missing, relative and unpublished source records without inventing dates or years.
- Label all collected records Needs verification. Stage 4 will determine whether a record applies to the requested intake and applicant category.
- Keep previously collected evidence out of a different requested-intake view.
- Support bounded text extraction and OCR for linked admission PDFs when local tools are installed. PDF/OCR evidence requires visual review.
- Keep source failures and historical reports available locally. No external service APIs are used.

See STEP-3-MANUAL-TESTS.md for commands, limits and acceptance checks. New panel and evidence rendering use shared components.

Skill assessment: keep project documentation until verification rules stabilize; no new skill created without confirmation.

Initial live HTML collection checked 13 programs and retained 26 unverified records across eight programs. No records were found in the bounded checked sources for the other five programs; this does not establish that their deadlines are unpublished. Fourteen automated tests passed, including alias deduplication, applicant/intake separation, opening/closing tables, relative rules, webinar exclusion and rejection of month/year intake labels as day dates. Desktop browser checks passed; mobile remains a manual check because the preview viewport override did not apply during this run.

## Step 4 — Verify published source records

Status: implemented on a feature branch; awaiting user review before merging.

- Revisit the current official program page and its linked date source, then reproduce the exact stage/date/intake/category evidence.
- Offer exact start-month selections from published evidence. Do not guess what a seasonal intake means.
- Mark a publication Source verified only when its scope, freshness, date and exact intake checks pass.
- Keep applicant eligibility and unspecified rounds or cutoff times unconfirmed.
- Flag changed, blocked, stale, conflicting, invalid, out-of-cycle and incomplete evidence for review.
- Keep other-intake records in a separate disclosure. Separate transcript/referee deadlines and applicant categories during conflict detection.
- Preserve local verification history and keep PDF/OCR evidence pending visual review.

See STEP-4-MANUAL-TESTS.md for setup, acceptance checks and scope limits. No external service APIs are used. Twenty-one automated tests cover collection and verification behavior.

Live source rechecks reproduce 24 published records with exact intake contexts: ten across NUS August 2027 programs, seven for UBC September 2027 and seven for UBC January 2028. Two German records remain in intake review. Desktop browser checks confirm exact-month selection, source evidence, other-intake exclusion and zero source-verified records for ambiguous seasonal selections. Coverage is limited to the collected sources; these are not personal eligibility decisions. PDF visual review and mobile acceptance remain manual.

Skill assessment: retain project documentation for now; no new skill created.

## Remove duplicate Autumn intake

When published start months are available, discovered programs no longer list Autumn 2027 beside those months. The form asks for an explicit published intake instead of guessing a month. Exact-month selections are preserved when switching views. Autumn remains only in the separate fictional sample view. Spring 2028 is unchanged. A request cannot be downloaded without an intake selection.

Manual checks: reload discovered mode and confirm Autumn is absent; choose a published month and confirm verification still works; toggle to samples and back and confirm the exact-month choice is restored. No separate skill is recommended for this small UI correction.
## Standalone Australia research prototype — 4 December 2026

Synced another round of Dot's changes to the standalone explorer, including the country application summary, country selection chips, grouped university/programme rows, application opening and closing information, IBDP scores and ranking references. The summary opens as the initial view, with programme browsing and combinations still available. Research values and verification wording are copied from the supplied prototype, not independently reverified during this commit. Exact-copy and inline JavaScript syntax checks passed. Manual checks: select countries in the summary, check grouped programme rows and source links, switch back to programme and combinations views, test filters, save an inline edit and reload, and check table scrolling on a narrow screen. This continues the agreed artifact-sync workflow without a new skill; no merge or Vercel redeployment is included.

Updated the standalone file with Dot's latest research and interface changes. The explorer now includes country choices for Australia, Canada, Germany, India, the Netherlands and the United Kingdom, and subject choices for Economics, Criminology, Psychology and Behavioural Sciences. All programmes and Economics combinations have separate views, with pathway filters and labels distinguishing supported combinations from routes that need confirmation. Additional programme evidence, links and ranking information are carried over unchanged from Dot's file. This is an exact artifact sync, not a new verification of the research. The dashboard and YAML remain separate. The previously agreed assessment still applies: no new skill is needed for copying this project artifact.

Validation for this sync: exact copy comparison and inline JavaScript syntax check passed. Manual review: change country, subject and pathway filters; switch between All programmes and Economics combinations; try Criminology and Psychology together; open programme details and official links; save an inline correction and reload; check a narrow window. Keep PR #81 unmerged until approved.

Added `study-australia-prototype.html` at the repository root so the existing Australia economics research preview is versioned with the project. Open the file in a browser to browse universities by ranking, expand programmes, review published information and open official programme websites. Inline corrections are stored in that browser's local storage; they do not update YAML or sync to other devices. The page contains its own data, styling and JavaScript. External university previews may be blocked by the university; use the separate-tab link in that case. Existing source dates, caveats and programme details are preserved exactly. This is a standalone prototype and is not wired into the main dashboard. No new skill is needed for this artifact import, as agreed with the user.

Validation: verified an exact byte-for-byte copy of the original, parsed the inline JavaScript, and checked that no external scripts, stylesheets or fetch dependencies are needed. Manual checks: open the HTML; select each university and expand a programme; review its details table; open an official programme link; edit a field, save and reload to confirm browser persistence; check the layout at a narrow window width. Do not merge before user confirmation.
## Next.js admissions explorer — 4 December 2026

Moved the standalone explorer into a separate Next.js App Router app under `apps/admissions`. All 60 programmes across nine countries, source links and existing research caveats are preserved in a separate data snapshot. Country summaries, programme and combination filters, university overview/detail views, collapsible countries, source previews, inline field editing and multiple ranking entries now use React components. Browser-only edits keep the existing storage keys and remain manual/unverified. No shared storage or authentication was added. The earlier dashboard and root HTML remain available. The user agreed to reuse existing React/Next.js guidance without creating another skill.

Preview: http://127.0.0.1:4180/. Four model tests and the production build passed. Browser checks covered Canada summaries/filtering, programme search and detail sections, cancelling edits, ranking save/reload/removal, and responsive summary scrolling at 390px. See `apps/admissions/README.md` for manual checks, project structure and persistence limits. Migration PR #82 is stacked on unmerged prototype PR #81 and must not be merged before user review. The live Vercel HTML deployment is unchanged.

## Existing YAML catalogue in Next.js

The explorer validates the existing university, programme, intake, and admission-details YAML at build time. The build prepares 108 programme listings, including all 60 original prototype entries. The original snapshot preserves comparison labels, source links, summary information, and existing browser edit keys. Imported structured stages start unverified. No dates were inferred from free text.

Manual review at http://127.0.0.1:4180/ then compare an original Australian or Canadian listing, open a Singapore or Netherlands programme and review its intake and route wording, and check that unverified dates remain labelled. Update an imported programme's YAML name and rebuild to confirm the display follows the YAML. Restore the test edit afterward.

## Shared programme editing preview

- Open **All programmes** and choose a university. In **Overview** or **Further details**, click a value to edit it in place. Other values stay in reading mode until selected. The university and programme names are fixed.
- A single preview server allows only one editor per university YAML file. Other editors see a lock message, including when selecting another programme in the same file. Saving, cancelling or leaving releases the lock. An abandoned lock expires within five minutes.
- Saved entries are stored as editorial overrides in the existing programme YAML record. Reload the preview in another browser to see them.
- The crossed-out eye beside the programme name opens **Hide programme** in both tabs and requires a reason. The programme is excluded from summaries and lists, and its YAML record is retained with the reason.
- The no-login editor is available on the loopback preview only. To run it, set `ADMISSIONS_YAML_EDITOR=1` before starting the Next app. Use `ADMISSIONS_YAML_ROOT` to point to a separate copy of the data for testing. The hosted app reads the YAML included in its build.

- When several admission stages share the same missing-date placeholder, Further details shows one expandable message per intake and applicant route. Open it to view or edit the stages.

- An inline change saves when you leave the field. Press Escape to discard the open edit, or use **Revert last change** to restore the previous saved value while the programme card stays open.

## Programme admissions overview

- The Overview groups key dates, prerequisites and application steps by applicant curriculum and intake. The intake chips use the university label when it is recorded.
- Dates sit above the timeline and event labels below. Clicking a date opens the calendar in the editor. Dates entered by an editor display as dates without an unverified label.
- Use **+** to add a curriculum, intake, milestone, prerequisite or application step. Click displayed text to edit it. Drag the grips to reorder dates or steps.
- Overview changes use the existing YAML edit lock and can be reverted. For Adelaide's Advanced Analysis programme, the Indian citizen route includes the official authorised-agent directory.
- The hosted site displays the Overview from its build data. Editing uses the writable local preview.

- The local editing preview has a collapsed **View hidden universities and programmes** section under the university list. A university is marked fully hidden once every listed programme is hidden. Hidden entries stay out of standard browse and summary views.
- Country badges count visible universities, university badges count visible programmes, and the page totals use the same filtered results.

- Select a hidden programme to review its Overview or Further details. The saved reason for hiding appears above both tabs. Use the eye beside its name to return it to the main catalogue with its saved edits.
- Hidden countries and universities start collapsed. **Collapse all hidden programmes** closes the hidden groups and the selected programme's details.

- In **All programmes** and **Economics combinations**, Overview starts with the programme cards collapsed. Select a programme name to open that card, or use **Expand all programmes** to open the displayed cards together. **Collapse all programmes** returns them to titles.

- Each expanded programme card has its own **Overview** and **Further details** tabs. Switching tabs affects only that card, including when viewing a hidden programme.

- The Sydney Bachelor of Economics Overview now follows an international applicant completing the IBDP in India. The two 2027 intakes show Sydney's standard deadlines and start dates, sourced IB score and assumed mathematics, and separate guidance on predicted grades and final results.
- **Entrance exams** appears under Prerequisites for each route and intake. It uses programme evidence where available and otherwise displays **Not verified**. Editors can update the field inline.

### 2027 application dates verified against official sources

- Added published dates to the Summary where they were missing and to the structured Overview, using UCAS for its routes, otherwise the university or teaching partner. UK rows distinguish starting the form, submitting it and equal consideration, with a separate earlier Oxford/Cambridge deadline.
- Verified stages carry their source and check date. Post-entry minor registration, application rounds, and international versus local deadlines remain separate. Unconfirmed dates were not filled with aggregator figures.
- Manual preview: compare Warwick EPP, Oxford Economics and Management, Utrecht with a minor, and SIM Buffalo May versus August. Verify the source opens, the deadline belongs to the same route in both views, and an unresolved route such as Luxembourg is still marked unverified.
