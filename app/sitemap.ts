import { root, details } from "./site";
export default function sitemap() {
  return ["", ...Object.keys(details)].map((path) => ({
    url: root + "/" + path,
  }));
}
