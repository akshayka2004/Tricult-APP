# Test report

Last updated 2026-11-30. Machine: Windows 11, Node 22.16, PostgreSQL 17.

## Automated

Run in CI on every push to `main`; last passed on commit `90e6665`.

| Check                                         | Result    |
| --------------------------------------------- | --------- |
| Shared model unit tests                       | 12 passed |
| API integration tests against a real database | 27 passed |
| App logic tests                               | 8 passed  |
| Dashboard form tests                          | 4 passed  |
| Typecheck, all four packages                  | Passed    |
| Formatting                                    | Passed    |
| Dashboard production build                    | Passed    |
| App web bundle                                | Passed    |

Run by hand on this computer at commit `d5128ad`, before the Android fixes, and not repeated:

| Check                                              | Result   |
| -------------------------------------------------- | -------- |
| Android and iOS JavaScript bundles (`expo export`) | Passed   |
| `expo-doctor`                                      | 20 of 20 |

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

## Android emulator

Pixel profile, Android 15 (API 35), x86_64, debug build, 2026-11-30.

| Check                                       | Result                                          |
| ------------------------------------------- | ----------------------------------------------- |
| Native debug build and install              | Passed after a Windows path-length fix          |
| Onboarding, Home, venue map, marker details | Worked                                          |
| Finishing onboarding                        | Opened Map instead of Home; fixed and rechecked |
| Status bar over dark headers                | Icons unreadable; fixed and rechecked           |
| Programme, saving sessions, overlap warning | Worked                                          |
| Saved plan after force stop                 | Kept                                            |
| Reminder with notifications declined        | Explanation and settings button shown           |
| Android back button from another tab        | Returned to Home                                |
| Announcement published while app open       | Appeared without restart                        |
| API stopped, app restarted                  | Saved content and map shown with offline notice |

## Not run

- Native builds in CI (the workflow checks code, tests and web bundles only)
- Physical Android phone, release build, any iOS device or build
- Reminder delivery with notifications allowed; location permission; pinch zoom
- Dragging map markers with a pointer; image upload through the dashboard (covered by API tests)
- Most dashboard forms and the users screen in a browser
- Screen reader and large-text pass, performance on a mid-range phone, load test, security review
- Supabase sign-in and storage

The app also has no component or navigation tests.
