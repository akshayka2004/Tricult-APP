# Test report

Last updated 2026-11-30. Machine: Windows 11, Node 22.16, PostgreSQL 17.

## Automated

| Check                                                | Result    |
| ---------------------------------------------------- | --------- |
| Shared model unit tests                              | 12 passed |
| API integration tests against a real database        | 27 passed |
| App logic tests                                      | 8 passed  |
| Dashboard form tests                                 | 4 passed  |
| Typecheck, all four packages                         | Passed    |
| Formatting                                           | Passed    |
| Dashboard production build                           | Passed    |
| App bundles for Android, iOS and web (`expo export`) | Passed    |
| `expo-doctor`                                        | 20 of 20  |
| CI on GitHub (first run, commit `d5128ad`)           | Passed    |

## By hand, in a browser

| Check                                                             | Result                                           |
| ----------------------------------------------------------------- | ------------------------------------------------ |
| App at phone size: onboarding, Home, map marker details           | Worked                                           |
| Save two sessions, reload: saved items kept, overlap warned       | Worked                                           |
| Dashboard sign-in and overview                                    | Worked                                           |
| Publish an urgent announcement in the dashboard, app already open | Appeared on Home without reload                  |
| API stopped, app reloaded                                         | Saved content shown with offline notice and time |
| Move a marker in the map editor (keyboard)                        | Public API returned the new position             |
| Dashboard programme list, analytics, media library, preview       | Rendered; location overlaps flagged              |
| Dashboard at phone width                                          | No horizontal scroll on the editions page        |
| App at tablet width                                               | Discover rendered correctly                      |

## Not run

- Native builds in CI (the workflow checks code, tests and web bundles only)
- Android or iOS device, emulator or native build; reminders; location permission
- Dragging map markers with a pointer; image upload through the dashboard (covered by API tests)
- Most dashboard forms and the users screen in a browser
- Screen reader and large-text pass, performance on a mid-range phone, load test, security review
- Supabase sign-in and storage

The app also has no component or navigation tests.
