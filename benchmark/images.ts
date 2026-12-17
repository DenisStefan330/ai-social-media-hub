// Run only in an isolated server-side evaluation build. Never expose a calibration route.
import { put } from "@vercel/blob";
import { generateImage, connected } from "../lib/cloudflare";
import { cfModels, neurons } from "../lib/vision";
import { Issue } from "../lib/ai";
const prompt =
  "Editorial coffee shop photograph, one teal ceramic cup with white rosetta latte art on a wooden windowsill, a single yellow origami crane to the left of the cup. Rain on the window, warm blurred lights outdoors, late afternoon side light, tactile details, eye level, no lettering.";
async function compare() {
  if (
    !connected() ||
    !process.env.VERCEL ||
    process.env.NEXUS_IMAGE_EVALUATION !== "one-time"
  )
    throw new Error("Missing opt-in or credentials");
  for (const [i, model] of cfModels.entries()) {
    const dims = [512, 512];
    const cost = neurons(model, dims);
    const start = Date.now();
    try {
      const photo = await generateImage(
        model,
        prompt,
        dims,
        "operator-evaluation",
      );
      const ms = Date.now() - start;
      await put(
        "evaluation-images/" + i + ".jpg",
        Buffer.from(photo.split(",")[1], "base64"),
        {
          access: "private",
          contentType: "image/jpeg",
          addRandomSuffix: false,
          allowOverwrite: true,
        },
      );
      console.log("image", model, ms, cost);
    } catch (e) {
      console.log(
        "image",
        model,
        "failed",
        e instanceof Issue ? e.code : "transport",
        cost,
      );
      if (
        e instanceof Issue &&
        ["rate", "visionLimit", "budget", "visionAccess"].includes(e.code)
      )
        break;
    }
  }
}
compare().catch(() => {
  console.error("Image suite interrupted");
  process.exitCode = 1;
});
