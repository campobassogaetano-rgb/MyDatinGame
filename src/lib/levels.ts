import data from './levels-data.json';

export type Level = {
  level: number;
  title_m: string;
  title_f: string;
  badgeUrl: string;
  badgeHint: string;
};

export type LevelInfo = {
  level: number;
  title: string;
  badgeUrl: string;
  badgeHint: string;
};

export const levels: Level[] = data.levels;

export function getLevelData(level: number, gender: string = 'uomo'): LevelInfo {
  // Find the level data. If the level is higher than the max defined, use the max level data.
  const levelData = levels.find(l => l.level === level) || levels[levels.length - 1];
  
  const title = gender === 'donna' ? levelData.title_f : levelData.title_m;

  return {
    ...levelData,
    title: title
  };
}
