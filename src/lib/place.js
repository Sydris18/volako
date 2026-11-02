// Lieu d'une opération : le bouton "Ma position" lit le GPS du téléphone (avec son autorisation),
// puis demande le nom du lieu au service gratuit d'OpenStreetMap (Nominatim).
// Seule la position est envoyée à ce service, jamais les montants ni le reste des données.

const round = (n) => Math.round(n * 100000) / 100000; // ~1 m de précision, suffisant

const position = () => new Promise((resolve, reject) => {
  if (!navigator.geolocation) return reject({ code: "absent" });
  navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
});

// "Analakely, Antananarivo" à partir de la réponse de Nominatim
const placeName = (data) => {
  const a = data.address || {};
  const main = data.name || a.shop || a.amenity || a.road || a.neighbourhood || a.suburb;
  const area = a.suburb || a.city_district || a.town || a.city || a.village;
  return [main, area !== main ? area : null].filter(Boolean).join(", ");
};

// { coords: { lat, lng }, name } ou { error }
export const locateMe = async () => {
  let pos;
  try {
    pos = await position();
  } catch (e) {
    return {
      error: e.code === 1
        ? "Autorise la localisation pour Volako dans les réglages du navigateur, puis réessaie."
        : e.code === "absent"
          ? "Ce téléphone ne permet pas de trouver ta position."
          : "Position introuvable pour le moment. Vérifie que la localisation est activée.",
    };
  }
  const coords = { lat: round(pos.coords.latitude), lng: round(pos.coords.longitude) };
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&accept-language=fr&lat=${coords.lat}&lon=${coords.lng}`;
    const data = await (await fetch(url)).json();
    return { coords, name: placeName(data) };
  } catch {
    return { coords, name: "" }; // hors ligne : la position est gardée, le nom pourra être écrit à la main
  }
};

export const mapLink = ({ lat, lng }) => `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;
