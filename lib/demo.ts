import { Brief, Posts, sample, initial, soda, sodaPost } from "./model";
const copy = {
  Română: [
    "Ce ai încerca prima dată?",
    "Începe cu un pas mic.",
    "Ce presupunere merită pusă la îndoială?",
    "Cum poți testa ideea?",
    "Alege un detaliu care contează pentru tine. Încearcă-l în rutina de mâine.",
    "Ce ai păstra după prima încercare?",
  ],
  English: [
    "What would you try first?",
    "Start with one small step.",
    "Which assumption deserves a second look?",
    "How could you test this?",
    "Pick one detail that matters to you. Try it in your routine tomorrow.",
    "What would you keep after the first try?",
  ],
  Français: [
    "Que testerais-tu en premier ?",
    "Commence par un petit pas.",
    "Quelle idée reçue mérite un autre regard ?",
    "Comment tester cette idée ?",
    "Choisis un détail qui compte pour toi et teste-le demain.",
    "Que garderais-tu après ce premier essai ?",
  ],
  Deutsch: [
    "Was würdest du zuerst ausprobieren?",
    "Fang mit einem kleinen Schritt an.",
    "Welche Annahme lohnt es sich zu hinterfragen?",
    "Wie kannst du die Idee testen?",
    "Wähle ein Detail aus, das dir wichtig ist. Teste es morgen im Alltag.",
    "Was würdest du nach dem ersten Versuch beibehalten?",
  ],
  Español: [
    "¿Qué probarías primero?",
    "Empieza con un pequeño paso.",
    "¿Qué suposición merece otra mirada?",
    "¿Cómo probar esta idea?",
    "Elige un detalle que te importe. Pruébalo mañana en tu rutina.",
    "¿Qué mantendrías después del primer intento?",
  ],
};
export function demo(b: Brief) {
  const sola = b.topic === soda.topic,
    coffee = b.topic === initial.topic;
  const lines = copy[b.language];
  const lead =
    lines[{ casual: 0, professional: 1, bold: 2, educational: 3 }[b.tone]];
  const topic = [...b.topic].slice(0, 225).join("");
  const tag = b.topic.match(/[\p{L}]{5,}/u)?.[0];
  const data =
    (sola || coffee) && b.language === "Română" && b.tone === "casual"
      ? (sola ? sodaPost : sample).posts
      : {
          facebook: topic + "\n\n" + lines[4] + " " + lead,
          tiktok: lead + "\n" + topic,
          instagram:
            b.topic.slice(0, 500) + "\n\n" + lead + (tag ? "\n\n#" + tag : ""),
          linkedin:
            lead + "\n\n" + b.topic + "\n\n" + lines[4] + "\n\n" + lines[5],
          x: [topic, lead + " " + lines[4], lines[5]].join("\n\n"),
          prompt:
            "Editorial still life inspired by " +
            topic +
            ", warm side light, tactile details, balanced composition.",
        };
  const posts: Posts = { prompt: b.image ? data.prompt : "" };
  for (const p of b.platforms) posts[p] = data[p];
  return {
    posts,
    photo: b.image
      ? sola
        ? sodaPost.photo
        : coffee
          ? sample.photo
          : undefined
      : undefined,
  };
}
