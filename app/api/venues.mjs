// The first two IDs belong to the previous pilot. Keep historical game references stable.
export const fields = [
  ["Ginga Sport", "Rue Socrate, Casablanca"],
  ["City Foot 5", "Route de l’Oasis, Casablanca"],
  ["Terrains de proximité", "Hay Al Matar", "https://www.nadorcity.com/دوري-كرة-القدم-لتجار-سوق-أولاد-ميمون-تألق-رياضي-وروح-تنافسية_a130435.html", "حي المطار ملاعب القرب"],
  ["Terrain Mini-Foot", "534F+7VJ", "https://www.fastbase.com/countryindex/Morocco/P/Playground", "ميني فوت"],
  ["Club MiniFoot", "Nador", "https://mysport.ma/villes/nador/football", "نادي كرة القدم المصغرة"],
  ["Poplaw stad F.C", "Nador", "https://mysport.ma/villes/nador/football", "بوبلاو"],
];
export const firstNador = 2;
export const venueIds = fields.map((_, id) => id).slice(firstNador);
export const isNadorVenue = id => venueIds.includes(id);
export function mapQuery(id) {
  const [name, address] = fields[id];
  const location = id === 3 ? address : name + ", " + address;
  return encodeURIComponent(location + (isNadorVenue(id) && address !== "Nador" ? ", Nador" : "") + ", Morocco");
}
