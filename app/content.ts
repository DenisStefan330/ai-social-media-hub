import { Translate } from "./ui";
export function messages(t: Translate): Record<string, string> {
  return {
    numbers: t(
      "Verifică cifrele înainte de publicare. Unele nu apar în materialele furnizate.",
      "Check the numbers before publishing. Some do not appear in the supplied material.",
    ),
    visionUser: t(
      "Ai folosit cele trei imagini disponibile azi.",
      "All three daily images have been used.",
    ),
    visionLimit: t(
      "Bugetul zilnic de imagini este insuficient. Încearcă mâine.",
      "Daily image budget insufficient. Try again tomorrow.",
    ),
    visionAccess: t(
      "Modelul nu este disponibil pentru acest cont.",
      "This model is unavailable for this account.",
    ),
    global: t(
      "Bugetul comun de azi s-a epuizat. Încearcă demo.",
      "Today's shared budget is exhausted. Try demo mode.",
    ),
    budget: t(
      "Limita nu poate fi verificată momentan. Încearcă din nou.",
      "Could not verify the shared budget. Please retry.",
    ),
    input: t(
      "Adaugă un subiect și selectează cel puțin o platformă.",
      "Enter a topic and select at least one platform.",
    ),
    missing: t(
      "Groq nu este configurat. Adaugă cheia în Setări sau încearcă modul demo.",
      "Add your Groq key in Settings or use demo mode.",
    ),
    provider: t(
      "Groq nu este disponibil acum. Reîncearcă sau folosește modul demo.",
      "Groq is unavailable. Try again or use demo mode.",
    ),
    key: t(
      "Groq a refuzat cheia. Verifică accesul în Setări.",
      "Groq rejected the key. Check access in Settings.",
    ),
    rate: t("Limită temporară. Reîncearcă în", "Rate limited. Try again in"),
    quota: t(
      "Ai folosit cele 3 generări de azi. Încearcă modul demo sau cheia personală.",
      "Daily quota reached. Try demo mode or your own key.",
    ),
    article: t(
      "Nu am putut citi articolul. Introdu textul sau verifică linkul.",
      "Could not read the article. Paste its text or check the link.",
    ),
    url: t(
      "Introdu un URL public HTTP sau HTTPS.",
      "Use a public HTTP or HTTPS URL.",
    ),
    search: t(
      "Căutarea nu a returnat rezultate. Am folosit doar subiectul.",
      "Search unavailable. Used your brief alone.",
    ),
    photo: t(
      "Generarea imaginii a eșuat. Poți încărca o fotografie.",
      "Image generation failed. You can upload a photo.",
    ),
    disabled: t(
      "Serviciul de imagini este oprit. Promptul vizual a fost salvat.",
      "Image generation is disabled. Your image prompt was saved.",
    ),
    format: t(
      "Răspuns incomplet sau fir X invalid. Reîncearcă.",
      "Incomplete answer or invalid X thread. Try again.",
    ),
    storage: t(
      "Nu pot salva în acest browser. Descarcă rezultatul.",
      "Storage unavailable. Download your result.",
    ),
    upload: t(
      "Încarcă o imagine JPG, PNG sau WebP de cel mult 8 MB.",
      "Upload a JPG, PNG or WebP up to 8 MB.",
    ),
    demo: t(
      "Text demonstrativ creat local, fără AI sau acces web.",
      "Local sample text, without AI or web access.",
    ),
  };
}
