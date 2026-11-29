# Store submission checklist

Do not submit without the project owner's approval.

## Owner must supply

- [ ] Legal publisher name; Apple Developer and Google Play accounts
- [ ] Permanent bundle identifier (provisional: `in.tricult.app`; set `APP_IDENTIFIER`)
- [ ] Privacy policy URL (also set it on the event in the dashboard)
- [ ] Support URL and email
- [ ] Approved icon, splash and cultural artwork (current art is generated placeholder)
- [ ] Real event content; no item still marked Sample

## Listing drafts (confirm before use)

- Name: TRICULT
- Short description (80): Explore cultures, plan your day and find your way around TRICULT.
- Full description: TRICULT is the companion app for the TRICULT multi-cultural event. Explore
  culture zones, browse the programme and save sessions to your own plan, with a warning when two
  clash. Find stalls, food, exhibitors and offers, locate them on the venue map, and read
  announcements from the organisers. No account needed. Essential information stays available
  when the network drops.
- Keywords (iOS): culture, festival, event, programme, map, food, exhibitors
- Category: Events (Google Play); Entertainment (App Store)

## Assets

- [x] App icon, adaptive icon, monochrome icon, splash (placeholder art)
- [ ] Android phone screenshots, 7" and 10" tablet screenshots
- [ ] iPhone 6.9" screenshots; iPad 13" screenshots (tablet support is on)
- [ ] Play feature graphic 1024×500

## Privacy declarations (verify against the final build)

| Data                                         | Collected           | Notes                                                                                 |
| -------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------- |
| Usage counts and search text                 | Yes, if allowed     | Not linked to identity; numbers and emails stripped from searches; switch in Settings |
| Feedback message                             | Only if sent        | Anonymous free text                                                                   |
| Location                                     | Used on device only | Optional; never sent to the server                                                    |
| Name, email, contacts, identifiers, payments | No                  |                                                                                       |
| Tracking / advertising                       | No                  |                                                                                       |

- [ ] Server and hosting logs checked: network addresses retained by the host count as collection
- [ ] Usage sharing is on by default with a switch at onboarding: confirm this is lawful for the
      audience, or change the default to off
- [ ] Data safety form, App Privacy answers, age rating questionnaire
- [ ] Permissions reviewed in the built app: notifications, location while in use

## Testing

- [ ] Google Play internal testing, then closed testing if the account requires it
- [ ] TestFlight
- [ ] Devices: small Android, mid-range Android, large Android, small iPhone, large iPhone, iPad
- [ ] Cold start, offline start with saved content, first start offline, poor network
- [ ] Every tab, deep links, back behaviour, rotation on tablets
- [ ] Reminder delivery and update after a schedule change; denied permissions
- [ ] Screen reader pass (TalkBack and VoiceOver), large text
- [ ] No crashes in test reports
