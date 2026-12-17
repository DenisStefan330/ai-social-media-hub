import { initial, tones, type Brief } from "../lib/model";
const topics = [
  [
    "Atelier de ceramică în Cluj, sâmbătă la 11, 8 locuri. Cere înscriere prin mesaj.",
    "A pottery class in Bristol on Saturday at 11, eight seats. Invite DMs.",
  ],
  [
    "O brutărie din Iași coace din nou pâine cu maia după o lună de renovări. Nu menționa reduceri.",
    "A bakery in Leeds is baking sourdough again after a month of renovations. No discounts.",
  ],
  [
    "Colectăm cărți pentru biblioteca din sat până pe 12 mai. Doar cărți pentru copii.",
    "Children’s book drive for the village library until May 12. Children’s books only.",
  ],
  [
    "Echipa noastră a eliminat ședința de luni în favoarea unui jurnal comun. Nu avem încă date despre rezultate.",
    "Our team replaced Monday’s meeting with a shared log. We have no outcome data yet.",
  ],
  [
    "Aplicația Plic exportă facturi în format CSV din iunie. Funcția e în beta.",
    "Plic exports invoices as CSV starting in June. The feature is in beta.",
  ],
  [
    "Cum să pregătești un portofoliu pentru primul interviu de frontend. Dă un exemplu de proiect.",
    "Preparing a portfolio for a first frontend interview. Include a project example.",
  ],
  [
    "Weekend la Brașov fără mașină. Sugerează două activități fără a inventa prețuri sau orare.",
    "A car-free weekend in York. Suggest two activities without fares or schedules.",
  ],
  [
    "Cafeneaua Nord oferă lapte de ovăz fără cost suplimentar. Evită promisiunile despre sănătate.",
    "North Coffee now includes oat milk at no extra charge. Avoid health claims.",
  ],
  [
    "Curs gratuit de Excel pentru părinți, online, joi la 19. Spune clar că începe de la zero.",
    "Free online Excel class for parents, Thursday at 7 pm. State it starts from scratch.",
  ],
  [
    "Serviciul de livrare întârzie o zi din cauza ninsorii. Cere scuze fără a promite rambursări.",
    "Snow has delayed deliveries by one day. Apologize without promising refunds.",
  ],
  [
    "Expoziție foto despre cartierele din Timișoara. Intrarea liberă doar duminica.",
    "A photo exhibition of Dublin neighbourhoods. Free entry on Sundays only.",
  ],
  [
    "Brand local de haine repară gratuit fermoarele gecilor proprii în aprilie. Evită clișeele ecologice.",
    "Local clothing brand repairs its own jacket zippers free in April. Avoid green clichés.",
  ],
  [
    "Cum fotografiem apusul cu telefonul. Include blocarea expunerii și un exercițiu.",
    "Photographing sunsets on a phone. Include exposure lock and a practice exercise.",
  ],
  [
    "Un podcast nou despre munca de noapte. Prima invitată este o brutăreasă. Nu inventa citate.",
    "New podcast about night work. The first guest is a baker. Do not invent quotes.",
  ],
  [
    "Înscrieri la clubul de lectură Luni. Discutăm o nuvelă pe lună. Fără hashtaguri.",
    "Open registration for Monday Book Club. One short story per month. No hashtags.",
  ],
  [
    "Notițe de articol: 12 firme au testat săptămâna de 4 zile. 7 au continuat. Explică limitele eșantionului.",
    "Article notes: 12 companies trialled a four-day week. Seven continued. Explain the small sample.",
  ],
];
export const cases: Brief[] = topics.flatMap((pair, i) =>
  pair.map(
    (topic, j) =>
      ({
        ...initial,
        topic,
        language: j ? "English" : "Română",
        audience: "",
        tone: tones[i % 4],
        persona: j
          ? "Speak directly to an interested newcomer."
          : "Adresare directă, pentru public nefamiliarizat.",
        platforms: ["instagram", "linkedin", "x"],
      }) as Brief,
  ),
);
