/**
 * Placeholder artwork for demonstration content, drawn in code so there are no rights questions.
 * It is deliberately abstract: no cultural imagery is invented. Organisers upload approved art.
 */
const P = {
  orange: "#FF5A14",
  purple: "#5B1FBF",
  pink: "#FF2E86",
  acid: "#E6FF3A",
  cobalt: "#1D43D8",
  ink: "#140C18",
  cream: "#F4EAD6",
  lime: "#86DB2C",
};

export const PALETTE = P;

type Motif = "rings" | "waves" | "tiles" | "rays" | "arches" | "dots";

const svg = (width: number, height: number, body: string) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`,
  );

export function poster(motif: Motif, background: string, first: string, second: string) {
  const w = 1200;
  const h = 800;
  const shapes: string[] = [`<rect width="${w}" height="${h}" fill="${background}"/>`];
  for (let i = 0; i < 12; i++) {
    const colour = i % 2 ? first : second;
    if (motif === "rings") {
      shapes.push(
        `<circle cx="860" cy="400" r="${620 - i * 52}" fill="${i % 2 ? first : background}"/>`,
      );
    } else if (motif === "waves") {
      const y = 70 * i - 20;
      shapes.push(
        `<path d="M0 ${y} Q150 ${y - 90} 300 ${y} T600 ${y} T900 ${y} T1200 ${y}" fill="none" stroke="${colour}" stroke-width="26"/>`,
      );
    } else if (motif === "tiles") {
      for (let j = 0; j < 8; j++) {
        if ((i * 7 + j * 5) % 3 === 0) continue;
        shapes.push(
          `<rect x="${i * 100}" y="${j * 100}" width="88" height="88" fill="${(i + j) % 2 ? first : second}"/>`,
        );
      }
    } else if (motif === "rays") {
      const a = (i / 12) * Math.PI;
      const b = a + Math.PI / 26;
      shapes.push(
        `<path d="M600 800 L${600 - Math.cos(a) * 1500} ${800 - Math.sin(a) * 1500} L${600 - Math.cos(b) * 1500} ${800 - Math.sin(b) * 1500} Z" fill="${colour}"/>`,
      );
    } else if (motif === "arches") {
      const r = 640 - i * 52;
      shapes.push(
        `<path d="M${600 - r} 800 A${r} ${r} 0 0 1 ${600 + r} 800 Z" fill="${i % 2 ? first : i % 4 ? second : background}"/>`,
      );
    } else {
      for (let j = 0; j < 8; j++) {
        shapes.push(
          `<circle cx="${i * 104 + (j % 2) * 52}" cy="${j * 108}" r="${14 + ((i + j) % 5) * 9}" fill="${(i + j) % 2 ? first : second}"/>`,
        );
      }
    }
  }
  return svg(w, h, shapes.join(""));
}

/** A schematic ground plan. Marker positions in the seed refer to its zones. */
export function venueMap() {
  const w = 1600;
  const h = 1200;
  const zone = (x: number, y: number, zw: number, zh: number, fill: string, name: string) =>
    `<rect x="${x}" y="${y}" width="${zw}" height="${zh}" rx="28" fill="${fill}" stroke="${P.ink}" stroke-width="5"/>` +
    `<text x="${x + 24}" y="${y + 48}" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="${P.ink}">${name}</text>`;
  return svg(
    w,
    h,
    `<rect width="${w}" height="${h}" fill="${P.cream}"/>
     <path d="M800 1200 V600 M80 600 H1520" stroke="#DCCDAE" stroke-width="90" fill="none"/>
     ${zone(80, 90, 640, 440, "#FFD3BF", "Culture zones")}
     ${zone(880, 90, 640, 280, "#DCCBFA", "Stage lawn")}
     ${zone(880, 400, 640, 130, "#E4F7C8", "Games")}
     ${zone(80, 670, 440, 320, "#FFC6DE", "Market")}
     ${zone(560, 670, 180, 320, "#F2FFA8", "Help")}
     ${zone(880, 670, 300, 320, "#C9D3FA", "Exhibitors")}
     ${zone(1220, 670, 300, 320, "#FFE2A8", "Food court")}
     ${zone(80, 1040, 440, 110, "#E8E2D6", "Parking")}
     <text x="800" y="1170" text-anchor="middle" font-family="Arial, sans-serif" font-size="34" font-weight="700" fill="${P.ink}">Entrance</text>
     <text x="1520" y="1150" text-anchor="end" font-family="Arial, sans-serif" font-size="30" fill="${P.ink}">Demonstration plan, not a real venue</text>`,
  );
}
