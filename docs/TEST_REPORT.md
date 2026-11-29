# Test report

Last updated 2026-11-30. Machine: Windows 11, Node 22.16, PostgreSQL 17.

## Automated

| Check                                         | Result    |
| --------------------------------------------- | --------- |
| Shared model unit tests                       | 12 passed |
| API integration tests against a real database | 28 passed |
| App logic tests                               | 9 passed  |
| Dashboard form tests                          | 4 passed  |
| Typecheck, formatting, dashboard build        | Passed    |

Run on this computer on 2026-11-30 after the map was switched off. CI passed on commit
`f6d83af`, which contains these changes. `expo-doctor` and an iOS bundle export were last run at
`d5128ad`.

## Release test APK, 2026-11-30

`TRICULT-test-1.0.0.apk`: release mode, demonstration content, 80 MB.

| Check                                                   | Result                                           |
| ------------------------------------------------------- | ------------------------------------------------ |
| Target / minimum Android                                | API 36 / API 24                                  |
| 16 KB memory pages (zip alignment, 56 64-bit libraries) | Passed                                           |
| Permissions                                             | Network, vibrate, notifications, boot, wake lock |
| Location, storage, push, badge permissions              | None                                             |
| Local passwords or secrets in the app code              | None found                                       |
| Signature                                               | Public Android debug key (testing only)          |
| Emulator in aeroplane mode: onboarding, Home, Discover  | Worked; four tabs, no map                        |
| Facilities, a stall page, Privacy screen                | Worked; locations shown as text                  |
| Saved stall after force stop                            | Kept                                             |
| Old map link (`tricult://map`)                          | Opened Home                                      |
| Crashes in the device log                               | None                                             |

The sample event is dated 13 to 14 December 2026; after that the app shows it as ended.

## By hand, in a browser (before the map was switched off)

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

## Android emulator, debug build (before the map was switched off)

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
- Physical Android phone, store-signed release build, release build against a real server,
  any iOS device or build
- Reminder delivery with notifications allowed
- Dragging map markers with a pointer; image upload through the dashboard (covered by API tests)
- Most dashboard forms and the users screen in a browser
- Screen reader and large-text pass, performance on a mid-range phone, load test, security review
- Supabase sign-in and storage

The app also has no component or navigation tests.
