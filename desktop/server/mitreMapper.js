import { mitreTechniques }
from "./mitreData.js";

export function mapMitre(content) {

  const lower =
    content.toLowerCase();

  const matches = [];

  for (const item of mitreTechniques) {

    if (
      lower.includes(item.keyword)
    ) {

      matches.push(item);
    }
  }

  return matches;
}