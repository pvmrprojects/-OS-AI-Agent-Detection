import { mitreTechniques }
from "./mitreData.js";
import { atlasTechniques }
from "./atlasData.js";

function uniqueByTechnique(items) {
  const seen = new Set();
  const results = [];

  for (const item of items) {
    const key = `${item.techniqueId}:${item.keyword}`;
    if (!seen.has(key)) {
      seen.add(key);
      results.push(item);
    }
  }

  return results;
}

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

  return uniqueByTechnique(matches).map((item) => ({
    framework: "MITRE ATT&CK",
    ...item,
    mitigation: item.mitigation || "Review MITRE ATT&CK mitigations and apply least privilege, monitoring, hardening, and detection engineering for this technique.",
  }));
}

export function mapAtlas(content) {

  const lower =
    content.toLowerCase();

  const matches = [];

  for (const item of atlasTechniques) {

    if (
      lower.includes(item.keyword)
    ) {

      matches.push(item);
    }
  }

  return uniqueByTechnique(matches).map((item) => ({
    framework: "MITRE ATLAS",
    ...item,
  }));
}
