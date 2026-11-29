/**
 * Demonstration content. Everything is flagged `isDemo` and says so in its text. Safe to run
 * again: it does nothing when an event already exists, and never deletes anything.
 */
import { EVENT_MODULES, zonedInputToIso, dayKey } from "@tricult/shared";
import { randomUUID } from "node:crypto";
import { hashPassword } from "../auth/password";
import { loadConfig } from "../config";
import { optimiseImage } from "../modules/media.module";
import { Storage } from "../modules/storage";
import { PALETTE as P, poster, venueMap } from "./demo-art";
import { createPrisma, type PrismaClient } from "./prisma";

const TIME_ZONE = "Asia/Kolkata";
const DEMO = "Demonstration content.";

export async function seed(db: PrismaClient, storage: Storage, startInDays = 14) {
  if (await db.event.count()) return false;

  const image = async (source: Buffer, altText: string) => {
    // Rasterise the SVG first so it passes through the same optimiser as uploads.
    const { default: sharp } = await import("sharp");
    const { data, width, height } = await optimiseImage(await sharp(source).png().toBuffer());
    const storagePath = `${randomUUID()}.webp`;
    await storage.put(storagePath, data, "image/webp");
    const asset = await db.mediaAsset.create({
      data: {
        storagePath,
        mimeType: "image/webp",
        sizeBytes: data.length,
        width,
        height,
        altText,
        rightsOwner: "Generated demonstration artwork",
        isDemo: true,
      },
    });
    return asset.id;
  };

  const published = { status: "PUBLISHED" as const, isDemo: true };
  const day = (offset: number) =>
    dayKey(Date.now() + (startInDays + offset) * 86_400_000, TIME_ZONE);
  const at = (offset: number, time: string) =>
    new Date(zonedInputToIso(`${day(offset)}T${time}`, TIME_ZONE));

  const mapMediaId = await image(
    venueMap(),
    "Demonstration venue plan: culture zones top left, stage and games top right, market lower left, exhibitors and food lower right, entrance at the bottom.",
  );
  const heroMediaId = await image(
    poster("arches", P.purple, P.orange, P.pink),
    "Abstract arches in purple, orange and pink",
  );

  const event = await db.event.create({
    data: {
      ...published,
      isCurrent: true,
      name: "TRICULT",
      edition: "Demo edition",
      tagline: "One bag. Many cultures. One celebration.",
      description: `${DEMO} Replace these details with the confirmed event information in the organiser dashboard.`,
      startAt: at(0, "10:00"),
      endAt: at(1, "21:00"),
      timezone: TIME_ZONE,
      venueName: "Sample venue (to be confirmed)",
      venueAddress: null,
      mapMediaId,
      heroMediaId,
      enabledModules: [...EVENT_MODULES],
    },
  });
  const eventId = event.id;

  const point = async (
    name: string,
    category: any,
    positionX: number,
    positionY: number,
    extra: Record<string, unknown> = {},
  ) =>
    (
      await db.mapPoint.create({
        data: { ...published, eventId, name, category, positionX, positionY, ...extra },
      })
    ).id;

  const zones = [
    await point("Professionals zone", "CULTURE_ZONE", 11, 17),
    await point("Free spirits zone", "CULTURE_ZONE", 25, 17),
    await point("Musicians zone", "CULTURE_ZONE", 39, 17),
    await point("Gamers zone", "CULTURE_ZONE", 11, 34),
    await point("Performers zone", "CULTURE_ZONE", 25, 34),
    await point("Kerala zone", "CULTURE_ZONE", 39, 34),
  ];
  const mainStage = await point("Main stage (sample)", "STAGE", 66, 18, { isStepFree: true });
  const workshop = await point("Workshop tent (sample)", "STAGE", 86, 24);
  const arena = await point("Games arena (sample)", "GAMING", 74, 39);
  const stallA = await point("Market stall A1", "VENDOR", 12, 66, { boothNumber: "A1" });
  const stallB = await point("Market stall A2", "VENDOR", 26, 74, { boothNumber: "A2" });
  const boothA = await point("Exhibitor booth E1", "EXHIBITOR", 62, 68, { boothNumber: "E1" });
  const boothB = await point("Exhibitor booth E2", "EXHIBITOR", 70, 77, { boothNumber: "E2" });
  const foodA = await point("Food counter F1", "FOOD", 82, 66, { boothNumber: "F1" });
  const foodB = await point("Food counter F2", "FOOD", 90, 77, { boothNumber: "F2" });
  await point("Help desk", "HELP_DESK", 41, 64, { description: `${DEMO} Ask here for help.` });
  await point("Lost and found", "LOST_AND_FOUND", 41, 70);
  await point("First aid", "FIRST_AID", 41, 77, { description: `${DEMO} Sample location.` });
  await point("Restrooms", "RESTROOM", 54, 44, {
    isStepFree: true,
    accessibilityNotes: `${DEMO} Confirm accessibility details before publishing.`,
  });
  await point("Drinking water", "DRINKING_WATER", 46, 55);
  await point("Quiet space", "QUIET_SPACE", 92, 54);
  await point("Parking", "PARKING", 18, 91);
  await point("Main entrance", "ENTRY", 50, 91);

  const cultureData = [
    ["Professionals", "tiles", P.cobalt, P.cream, P.orange, "work"],
    ["Free Spirits", "rings", P.orange, P.pink, P.acid, "art"],
    ["Musicians", "waves", P.cream, P.pink, P.cobalt, "music"],
    ["Gamers", "dots", P.ink, P.lime, P.pink, "games"],
    ["Performers", "rays", P.purple, P.acid, P.pink, "stage"],
    ["Kerala", "arches", "#8E1B12", "#E3A21A", "#1F6B45", "regional"],
  ] as const;
  const cultures: string[] = [];
  for (const [index, [name, motif, bg, a, b, tag]] of cultureData.entries()) {
    const coverMediaId = await image(
      poster(motif, bg, a, b),
      `Abstract ${motif} artwork for the ${name} zone`,
    );
    const culture = await db.culture.create({
      data: {
        ...published,
        eventId,
        name,
        shortDescription: `${DEMO} A short introduction to the ${name} zone goes here.`,
        background: `${DEMO}\n\nThe organiser adds the approved background for this zone, written or checked by people who know the culture.`,
        coverMediaId,
        highlights: ["Sample highlight one", "Sample highlight two", "Sample highlight three"],
        foodNotes: `${DEMO} Food notes for this zone.`,
        craftNotes: `${DEMO} Craft and merchandise notes for this zone.`,
        tags: [tag, "sample"],
        accentColor: bg === P.cream ? P.pink : bg,
        mapPointId: zones[index],
        operatingSchedule: "Sample hours: 10 am to 9 pm",
        featured: index < 4,
        sortOrder: index,
      },
    });
    cultures.push(culture.id);
  }

  const activities: Array<[string, any, number, string, string, string, number | null, boolean]> = [
    ["Opening performance", "PERFORMANCE", 0, "11:00", "11:45", mainStage, 4, true],
    ["Craft demonstration", "DEMONSTRATION", 0, "11:30", "12:30", zones[5]!, 5, false],
    ["Percussion workshop", "WORKSHOP", 0, "13:00", "14:00", workshop, 2, true],
    ["Retro game challenge", "GAMING", 0, "13:30", "15:30", arena, 3, true],
    ["Makers talk", "TALK", 0, "15:00", "15:45", workshop, 0, false],
    ["Street theatre", "PERFORMANCE", 0, "17:00", "17:45", mainStage, 4, true],
    ["Evening live set", "PERFORMANCE", 0, "19:00", "20:30", mainStage, 2, true],
    ["Poster exhibition", "EXHIBITION", 1, "10:30", "18:00", zones[1]!, 1, false],
    ["Block printing workshop", "WORKSHOP", 1, "12:00", "13:30", workshop, 1, false],
    ["Quiz competition", "COMPETITION", 1, "14:00", "15:00", arena, 0, false],
    ["Community mural", "INTERACTIVE", 1, "15:00", "18:00", zones[1]!, 1, false],
    ["Closing celebration", "PERFORMANCE", 1, "19:00", "20:45", mainStage, 4, true],
  ];
  const activityIds: string[] = [];
  for (const [title, category, offset, from, to, mapPointId, culture, featured] of activities) {
    const activity = await db.activity.create({
      data: {
        ...published,
        eventId,
        title: `${title} (sample)`,
        description: `${DEMO} Describe what happens in this session and what visitors should bring.`,
        category,
        startAt: at(offset, from),
        endAt: at(offset, to),
        mapPointId,
        cultureId: culture === null ? null : cultures[culture],
        host: "Sample host",
        featured,
        registrationStatus: category === "WORKSHOP" ? "OPEN" : "NOT_REQUIRED",
        capacity: category === "WORKSHOP" ? 30 : null,
      },
    });
    activityIds.push(activity.id);
  }

  const businesses: Array<[any, string, string, string, string, string | null, boolean, any]> = [
    ["VENDOR", "Sample Print Studio", "Art and prints", stallA, "A1", null, true, "NONE"],
    ["VENDOR", "Sample Craft Collective", "Handmade goods", stallB, "A2", null, true, "NONE"],
    ["EXHIBITOR", "Sample Learning Hub", "Education", boothA, "E1", null, true, "GOLD"],
    ["EXHIBITOR", "Sample Tech Works", "Technology", boothB, "E2", null, false, "PARTNER"],
    ["FOOD", "Sample Kitchen", "Meals", foodA, "F1", "Regional (sample)", true, "NONE"],
    ["FOOD", "Sample Coolers", "Drinks", foodB, "F2", "Beverages", false, "NONE"],
  ];
  for (const [index, row] of businesses.entries()) {
    const [type, name, category, mapPointId, boothNumber, cuisine, featured, sponsorTier] = row;
    const motif = (["dots", "tiles", "waves", "rings", "rays", "arches"] as const)[index]!;
    const coverMediaId = await image(
      poster(motif, [P.pink, P.orange, P.cobalt, P.purple, P.acid, P.lime][index]!, P.cream, P.ink),
      `Abstract artwork for ${name}`,
    );
    const business = await db.business.create({
      data: {
        ...published,
        eventId,
        type,
        name,
        category,
        cuisine,
        description: `${DEMO} A short introduction from the business goes here.`,
        coverMediaId,
        mapPointId,
        boothNumber,
        featured,
        sponsorTier,
        sortOrder: index,
        operatingHours: "Sample hours: 10 am to 9 pm",
      },
    });
    await db.product.create({
      data: {
        ...published,
        businessId: business.id,
        name: type === "FOOD" ? "Sample menu item" : "Sample product or service",
        description: `${DEMO}`,
        priceText: "Sample price",
        category: type === "FOOD" ? "Menu" : "Catalogue",
      },
    });
    if (index % 2 === 0) {
      await db.offer.create({
        data: {
          ...published,
          businessId: business.id,
          title: "Sample offer",
          description: `${DEMO} Not a real offer.`,
          validUntil: at(1, "21:00"),
        },
      });
    }
  }

  const announce = (data: Record<string, unknown> & { title: string; body: string }) =>
    db.announcement.create({ data: { ...published, eventId, publishedAt: new Date(), ...data } });
  await announce({
    title: "This is demonstration content",
    body: "Names, times and places in this app are samples until the organiser publishes the real programme.",
    priority: "IMPORTANT",
    pinned: true,
  });
  await announce({
    title: "Sample: programme preview is open",
    body: `${DEMO} Save the sessions you like to My Plan.`,
    category: "SCHEDULE",
    activityId: activityIds[0],
  });

  const faqs = [
    [
      "Do I need an account?",
      "No. Everything in the app is open, and saved items stay on your phone.",
    ],
    ["Is the programme final?", `${DEMO} The organiser publishes confirmed times here.`],
    ["Where do I get help at the venue?", `${DEMO} Visit the help desk marked on the map.`],
  ] as const;
  for (const [sortOrder, [question, answer]] of faqs.entries()) {
    await db.faq.create({ data: { ...published, eventId, question, answer, sortOrder } });
  }

  const pages = [
    ["ABOUT", "About TRICULT", "A multi-cultural event bringing different cultures together."],
    ["VENUE", "Venue", "The venue will be announced by the organiser."],
    ["ENTRY", "Entry information", "Entry details will be announced by the organiser."],
    ["TRANSPORT", "Getting here", "Transport details will be announced by the organiser."],
    ["PARKING", "Parking", "Parking details will be announced by the organiser."],
    ["ACCESSIBILITY", "Accessibility", "Confirmed accessibility information will appear here."],
    [
      "EMERGENCY",
      "Emergency information",
      "Official emergency contacts have not been supplied yet. In an emergency, tell the nearest member of staff and contact local emergency services.",
    ],
    ["CONTACT", "Contact", "Organiser contact details will be announced."],
  ] as const;
  for (const [sortOrder, [kind, title, body]] of pages.entries()) {
    await db.infoPage.create({
      data: { ...published, eventId, kind, title, body: `${DEMO}\n\n${body}`, sortOrder },
    });
  }
  return true;
}

export async function seedAdmin(db: PrismaClient, email: string, password: string) {
  if (await db.adminUser.count()) return false;
  await db.adminUser.create({
    data: {
      email: email.toLowerCase(),
      name: "Local Super Admin",
      roles: ["SUPER_ADMIN"],
      passwordHash: await hashPassword(password),
    },
  });
  return true;
}

async function main() {
  const config = loadConfig();
  if (config.APP_ENV === "production") {
    throw new Error("The demonstration seed does not run against production.");
  }
  const db = createPrisma(config.DATABASE_URL);
  try {
    const startIn = Number(process.env.SEED_START_IN_DAYS ?? 14);
    const created = await seed(db, new Storage(config), startIn);
    console.log(created ? "Demonstration event created." : "An event exists; content unchanged.");
    const { SEED_ADMIN_EMAIL: email, SEED_ADMIN_PASSWORD: password } = process.env;
    if (config.AUTH_MODE === "local" && email && password) {
      const added = await seedAdmin(db, email, password);
      console.log(
        added
          ? `Super Admin created: ${email} (password: SEED_ADMIN_PASSWORD in .env)`
          : "Administrators exist; none added.",
      );
    }
  } finally {
    await db.$disconnect();
  }
}

if (require.main === module) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
