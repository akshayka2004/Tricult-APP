# Release notes

## 1.0.0 (in development, not released)

- The venue map is switched off in this release (code kept).
- Usage counts are off until the attendee switches them on; the app has a Privacy screen.
- A self-contained Android test build with demonstration content can be produced.
- Attendee app: Home, Discover, culture zones, programme with filters, My Plan with overlap
  warnings and reminders, vendor, exhibitor and food directories, announcements,
  event information, FAQs, facilities, feedback, saved content for offline use.
- Organiser dashboard: editions, all content types, media library, people and roles,
  preview, analytics, audit log.
- API: published content, administration, role permissions, anonymous analytics.

### Known gaps

- Never run on a physical phone or on iOS, or as a store build. See the
  [test report](TEST_REPORT.md).
- Reminder delivery not yet seen working.
- No component or navigation tests for the app.
- No lint step; typecheck, tests and formatting only.
- Usage counts still queued are lost when the browser build is reloaded.
- Supabase sign-in and storage are written but never run against a real project.
- Multi-factor enrolment has no dashboard screen; a user cannot yet add an authenticator here.
  With `REQUIRE_ADMIN_MFA=true`, enrol factors before relying on it.
- No crash reporting service.
- No remote push notifications.
- Icons, splash and cultural artwork are generated placeholders.
- No database retention job.
