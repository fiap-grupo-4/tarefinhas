import { businessRules } from '../shared';

export const defaultSkills = [
  'SELF_CARE',
  'ORGANIZATION',
  'STUDY',
  'HOUSEHOLD',
  'WELLBEING',
] as const;
export type DefaultSkill = (typeof defaultSkills)[number];

export type SkillLevel = (typeof businessRules.skillLevels)[number]['level'];

export interface SkillProgress {
  experience: number;
  level: SkillLevel;
  nextLevel?: SkillLevel | undefined;
  experienceToNextLevel?: number | undefined;
}

export function skillProgressFor(experience: number): SkillProgress {
  const value = Math.max(0, Math.trunc(experience));
  const levels = businessRules.skillLevels;
  let index = 0;
  levels.forEach((entry, position) => {
    if (value >= entry.threshold) index = position;
  });
  const current = levels[index] ?? levels[0];
  const next = levels[index + 1];
  return {
    experience: value,
    level: current.level,
    nextLevel: next?.level,
    experienceToNextLevel: next ? next.threshold - value : undefined,
  };
}
