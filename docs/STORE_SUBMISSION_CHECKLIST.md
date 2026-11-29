# Store submission checklist

Do not submit without the project owner's approval.

**Current state: not ready to submit.** The code side is mostly prepared; the items under "Owner
must supply" and "Blockers" are open. Rules below were checked on 2026-11-30, partly from
secondary sources; confirm them on Google's and Apple's own pages before submitting.

## Owner must supply

- [ ] Legal publisher name; Apple Developer and Google Play accounts
- [ ] Permanent bundle identifier (provisional: `in.tricult.app`; set `APP_IDENTIFIER`)
- [ ] Completed [privacy policy](PRIVACY_POLICY_DRAFT.md) at a public address, also set on the
      event in the dashboard
- [ ] Support web page and email
- [ ] Approved icon, splash and cultural artwork (current art is generated placeholder)
- [ ] Real event content, including emergency contacts

## Blockers

| Blocker                                  | Why it blocks                                                       |
| ---------------------------------------- | ------------------------------------------------------------------- |
| Sample content                           | Apple guideline 2.1 rejects unfinished apps and placeholder content |
| No privacy policy or support address     | Both stores require them                                            |
| No hosted HTTPS API, database or storage | The app has nothing to load                                         |
| iOS never built or run                   | Needs an EAS build and TestFlight                                   |
| No release build on a real server        | Only the self-contained test build has been made                    |

Run `API_URL=https://… pnpm release:check` against the production API. It fails while content is
marked as a sample, or the privacy link, support email, dates, venue or emergency contact are
missing.

## Platform requirements

| Requirement                                                                             | State                                                            |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Google Play: target Android 16 (API 36) since 31 August 2026                            | See the [test report](TEST_REPORT.md) for the built value        |
| Google Play: 16 KB memory page support                                                  | See the test report                                              |
| Google Play: new personal developer accounts need a closed test, 12 testers for 14 days | Owner; organisation accounts are exempt. Plan at least two weeks |
| Apple: build with Xcode 26 and the iOS 26 SDK (since 28 April 2026)                     | Use a current EAS build image; verify in the build log           |
| Apple: updated age rating questions                                                     | Owner, in App Store Connect                                      |
| Privacy policy link inside the app                                                      | Privacy screen shows it once the event has the link              |
| Apple privacy manifest                                                                  | Declared in `app.config.ts`                                      |
| Account deletion                                                                        | Not applicable: no accounts                                      |
| Android developer verification for apps installed outside Play                          | Rolling out by region; India expected from 2027 (unconfirmed)    |

## Listing drafts (confirm before use)

- Name: TRICULT
- Short description (80): Explore cultures, plan your day and find your way around TRICULT.
- Full description: TRICULT is the companion app for the TRICULT multi-cultural event. Explore
  culture zones, browse the programme and save sessions to your own plan, with a warning when two
  clash. Find stalls, food, exhibitors and offers with their booth numbers, check facilities, and
  read announcements from the organisers. No account needed. Essential information stays
  available when the network drops.
- Keywords (iOS): culture, festival, event, programme, food, exhibitors
- Category: Events (Google Play); Entertainment (App Store)

The venue map is switched off in this release: do not mention or show it.

## Assets

- [x] App icon, adaptive icon, monochrome icon, splash (placeholder art)
- [ ] Android phone screenshots, 7" and 10" tablet screenshots
- [ ] iPhone 6.9" screenshots; iPad 13" screenshots (tablet support is on)
- [ ] Play feature graphic 1024×500

## Privacy declarations (verify against the final build)

| Data                                         | Collected                            | Notes                                                             |
| -------------------------------------------- | ------------------------------------ | ----------------------------------------------------------------- |
| Usage counts and search text                 | Only if switched on (off by default) | Not linked to identity; numbers and emails stripped from searches |
| Feedback message                             | Only if sent                         | Anonymous free text                                               |
| Location                                     | No                                   | The map is off and the location module is left out of the build   |
| Name, email, contacts, identifiers, payments | No                                   |                                                                   |
| Tracking / advertising                       | No                                   |                                                                   |

- [ ] Hosting logs checked: network addresses retained by the host count as collection
- [ ] Data safety form, App Privacy answers, age rating questionnaire
- [ ] Permissions reviewed in the store build

## Testing

- [ ] Google Play internal testing, then closed testing if the account requires it
- [ ] TestFlight
- [ ] Devices: small Android, mid-range Android, large Android, small iPhone, large iPhone, iPad
- [ ] Cold start, offline start with saved content, first start offline, poor network
- [ ] Every tab, deep links, back behaviour, rotation on tablets
- [ ] Reminder delivery and update after a schedule change; denied permissions
- [ ] Screen reader pass (TalkBack and VoiceOver), large text
- [ ] No crashes in test reports
