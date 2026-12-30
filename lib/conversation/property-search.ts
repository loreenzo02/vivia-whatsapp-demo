import type { Property } from "@/app/generated/prisma";
import type { Coordinates, OutboundMessage } from "@/lib/channels/types";
import { normalize } from "@/lib/text";
import { clearSearchSession, getSearchSession, listProperties, setSearchStep } from "./store";

const ASK_HOW_TO_SEARCH: OutboundMessage = {
  text:
    "¡Hola! 👋 Soy Vivia. Para ayudarte a encontrar vivienda: ¿busco las más cercanas a tu ubicación " +
    "o prefieres decirme una zona?",
  buttons: [
    { id: "location", title: "Compartir ubicación" },
    { id: "area", title: "Buscar por zona" },
  ],
};

const ASK_LOCATION: OutboundMessage = {
  text: "📍 Pulsa el clip (o el botón +) y elige *Ubicación*. En cuanto la reciba te paso las viviendas más cercanas.",
};

const ASK_AREA: OutboundMessage = {
  text: '✍️ ¿En qué barrio o ciudad te gustaría buscar? (p. ej. "Madrid", "Chamberí" o "Barcelona")',
};

/** Distancia en km entre dos puntos (fórmula del haversine). */
export function distanceKm(a: Coordinates, b: Coordinates): number {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** El título de cada fila es el código: al pulsarla, el candidato lo envía como texto. */
function propertyList(intro: string, properties: Property[], from?: Coordinates): OutboundMessage {
  return {
    text: `${intro}\n\nElige una vivienda de la lista o escríbeme su código.`,
    list: {
      buttonLabel: "Ver viviendas",
      rows: properties.slice(0, 10).map((property) => {
        const distance = from ? ` · ${distanceKm(from, property).toFixed(1)} km` : "";
        return {
          id: property.code,
          title: property.code,
          description: `${property.neighborhood} · ${property.bedrooms} hab · ${property.rentPrice} €/mes${distance}`,
        };
      }),
    },
  };
}

async function searchByLocation(from: Coordinates): Promise<OutboundMessage> {
  const properties = await listProperties();
  properties.sort((a, b) => distanceKm(from, a) - distanceKm(from, b));
  return propertyList("📍 Estas son las viviendas más cercanas a ti:", properties, from);
}

async function searchByArea(query: string): Promise<OutboundMessage> {
  const area = query.trim();
  const properties = await listProperties();
  const matches = properties.filter((property) =>
    normalize(`${property.neighborhood} ${property.title}`).includes(normalize(area))
  );
  return matches.length
    ? propertyList(`🔎 Viviendas en "${area}":`, matches)
    : propertyList(`No he encontrado viviendas en "${area}". Estas son todas las disponibles:`, properties);
}

export function isCatalogRequest(text: string): boolean {
  return /\bcatalogo\b|\b(ver|lista de|que) (pisos|viviendas)\b|\b(pisos|viviendas) disponibles\b/.test(normalize(text));
}

export async function fullCatalog(): Promise<OutboundMessage> {
  return propertyList("📋 Estas son las viviendas disponibles ahora mismo:", await listProperties());
}

export async function askHowToSearch(phone: string): Promise<OutboundMessage> {
  await setSearchStep(phone, "consent");
  return ASK_HOW_TO_SEARCH;
}

/**
 * Conversación previa a elegir vivienda. Nunca deja al candidato atascado: una
 * ubicación siempre se resuelve, y cualquier otro texto se busca como zona.
 */
export async function advanceSearch(phone: string, text: string, location?: Coordinates): Promise<OutboundMessage> {
  if (location) {
    await clearSearchSession(phone);
    return searchByLocation(location);
  }

  const session = await getSearchSession(phone);
  if (!session || !text.trim()) return askHowToSearch(phone);

  if (session.awaiting === "consent") {
    const choice = normalize(text);
    if (/^(si|ubicacion|compartir ubicacion)\b/.test(choice)) {
      await setSearchStep(phone, "query");
      return ASK_LOCATION;
    }
    if (/^(no|zona|buscar por zona)$/.test(choice)) {
      await setSearchStep(phone, "query");
      return ASK_AREA;
    }
  }

  await clearSearchSession(phone);
  return searchByArea(text);
}
