# Google Form Setup Guide — AWS Student Builder Group at RIT

This project does not store Google Forms credentials or expose any form-admin UI on the public website. Run the standalone Apps Script once in your organizer Google account to create an **unpublished draft**.

## 1. Create the unpublished draft

1. Open [script.google.com](https://script.google.com) while signed into the organizer Google account.
2. Click **New project**.
3. Replace the editor contents with `tools/create-recruitment-form.gs`.
4. Save the project and click **Run** on `createRitRecruitmentFormDraft`.
5. Grant the requested Google Forms permission for your own account when prompted.
6. Open **Execution log** and copy the private **edit URL** logged by the script. Do **not** paste the edit URL into `src/config/siteConfig.ts` or any public file.

## 2. Apply the matching visual theme and header banner

Apps Script cannot set the Google Forms visual theme or upload header artwork automatically, so apply it directly in the Form editor:

1. Open your unpublished draft using the edit URL from the log.
2. Click **Customize theme** (palette icon in the top bar).
3. Under **Header**, click **Choose image** -> **Upload** and select `tools/form-header-banner.png` (`1600 × 400`, navy `#161D26` background with `#FF9900` packet path and crop-safe margins).
4. Choose a matching dark navy/orange theme palette (`#161D26` / `#FF9900` or closest theme color) and clean sans-serif header/question fonts.
5. Verify **Settings -> Presentation**:
   - Confirm **View results summary** is **off** so applicants cannot view other respondents' summaries.
   - Confirm **Collect email addresses** is set to **Do not collect** (because Question 2 explicitly asks for `College email` without duplicating the field).

## 3. Link responses to a private Sheet

1. Open the **Responses** tab in the Form editor.
2. Click **Link to Sheets** -> **Create a new spreadsheet** (for example, `AWS Student Builder Group at RIT — Recruitment Responses`).
3. Keep the Google Sheet restricted strictly to the RIT student recruitment team.

## 4. Preview, publish, and wire `/apply`

1. Click **Preview** (eye icon) and verify all 5 questions, email validation, and confirmation message (`Thanks for signing up! We’ll email you with the next steps.`).
2. Confirm responder access settings allow your target RIT students (e.g. anyone with the link, or RIT Google Workspace domain if applicable—verify in an incognito/signed-out window if public).
3. When ready to open recruitment, click **Publish** in Google Forms.
4. Copy the **responder link** (`https://docs.google.com/forms/d/e/.../viewform` or `https://forms.gle/...`).
5. Update `src/config/siteConfig.ts`:
   - Set `formResponderUrl` to the live responder link.
   - Set `registrationStatus` to `'open'`.
   - Optionally set `deadlineIst` and `verifiedContact` if confirmed.
6. Push to `main` so your deployment updates `/apply` to redirect (`302`, `Cache-Control: no-store`) to the live form.
