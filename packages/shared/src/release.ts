/**
 * Features held back from the current release. The code stays; flipping a switch brings it back.
 * `apps/mobile/app.config.ts` and `apps/mobile/package.json` hold native settings that must
 * change with it; see docs/ARCHITECTURE.md.
 */
import type { EventModule } from "./enums";

/** The venue map, markers, "show on map" links and location use. */
export const MAP_RELEASED: boolean = false;

export const isModuleReleased = (module: EventModule) => module !== "map" || MAP_RELEASED;

/** Fields that only make sense with the map. The dashboard hides them while it is off. */
const MAP_FIELDS = ["mapMediaId", "positionX", "positionY", "latitude", "longitude"];

export const isFieldReleased = (name: string) => MAP_RELEASED || !MAP_FIELDS.includes(name);
