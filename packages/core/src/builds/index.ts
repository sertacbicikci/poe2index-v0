import buildsData from "../data/builds.json";
export interface BuildItem { id: string; name: string; }
export interface BuildDefinition {
  id: string;
  name: string;
  class: string;
  ascendancy: string;
  playstyle: string;
  favorites: string;
  stage: string;
  sourceUrl: string;
  summary: string;
  gameplay: string;
  mainSkills: string[];
  gearPriorities: string[];
  strengths: string[];
  coreRequiredItems: BuildItem[];
  optionalUpgrades: BuildItem[];
  weaknesses?: string[];
  variants?: { name: string; description: string }[];
  questRewards?: string[];
  faq?: { question: string; answer: string }[];
  changelog?: string[];
  updatedAt?: string;
}
export const builds = buildsData as BuildDefinition[];
