import { PALACE_KNOWLEDGE, findPalaceKnowledge, type PalaceKnowledge } from './palaces';
import {
  PATTERN_CATALOG,
  detectPatterns,
  type DetectedPattern,
  type PatternCategory,
  type PatternDefinition,
  type PatternEvidence,
} from './patterns';
import { STAR_KNOWLEDGE, findStarKnowledge, type KnowledgeLevel, type StarKnowledge } from './stars';
import { TOPIC_CATALOG, findTopic, type TopicDefinition } from './topics';

export {
  STAR_KNOWLEDGE,
  findStarKnowledge,
  PALACE_KNOWLEDGE,
  findPalaceKnowledge,
  PATTERN_CATALOG,
  detectPatterns,
  TOPIC_CATALOG,
  findTopic,
};
export type {
  KnowledgeLevel,
  StarKnowledge,
  PalaceKnowledge,
  PatternCategory,
  PatternDefinition,
  PatternEvidence,
  DetectedPattern,
  TopicDefinition,
};

export type KnowledgeCategory = 'all' | 'star' | 'palace' | 'pattern' | 'topic';

export interface KnowledgeSearchItem {
  category: Exclude<KnowledgeCategory, 'all'>;
  id: string;
  name: string;
  summary: string;
  ruleId: string;
  source: string;
}

const foldSearch = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s.-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export function listKnowledgeCatalog() {
  return {
    counts: {
      stars: STAR_KNOWLEDGE.length,
      palaces: PALACE_KNOWLEDGE.length,
      patterns: PATTERN_CATALOG.length,
      topics: TOPIC_CATALOG.length,
      total:
        STAR_KNOWLEDGE.length +
        PALACE_KNOWLEDGE.length +
        PATTERN_CATALOG.length +
        TOPIC_CATALOG.length,
    },
    stars: STAR_KNOWLEDGE.map((s) => ({ slug: s.slug, name: s.name, category: s.category, group: s.group })),
    palaces: PALACE_KNOWLEDGE.map((p) => ({ slug: p.slug, name: p.name, topic: p.topic })),
    patterns: PATTERN_CATALOG.map((p) => ({ id: p.id, name: p.name, category: p.category })),
    topics: TOPIC_CATALOG.map((t) => ({ id: t.id, title: t.title, primaryPalaces: t.primaryPalaces })),
  };
}

export function searchKnowledge(options: {
  category?: KnowledgeCategory;
  query?: string;
  level?: KnowledgeLevel;
} = {}): KnowledgeSearchItem[] {
  const category = options.category ?? 'all';
  const level = options.level ?? 'beginner';
  const q = foldSearch(options.query ?? '');
  const matches = (...fields: string[]) => !q || fields.some((f) => foldSearch(f).includes(q));

  const results: KnowledgeSearchItem[] = [];

  if (category === 'all' || category === 'star') {
    for (const s of STAR_KNOWLEDGE) {
      if (matches(s.name, s.slug, s.group, s.nature, s[level], ...s.aliases)) {
        results.push({
          category: 'star',
          id: s.slug,
          name: s.name,
          summary: s[level],
          ruleId: s.ruleId,
          source: s.source,
        });
      }
    }
  }

  if (category === 'all' || category === 'palace') {
    for (const p of PALACE_KNOWLEDGE) {
      if (matches(p.name, p.slug, p.topic, p[level], ...p.aliases)) {
        results.push({
          category: 'palace',
          id: p.slug,
          name: p.name,
          summary: p[level],
          ruleId: p.ruleId,
          source: p.source,
        });
      }
    }
  }

  if (category === 'all' || category === 'pattern') {
    for (const p of PATTERN_CATALOG) {
      if (matches(p.name, p.id, p.category, p[level])) {
        results.push({
          category: 'pattern',
          id: p.id,
          name: p.name,
          summary: p[level],
          ruleId: p.ruleId,
          source: p.source,
        });
      }
    }
  }

  if (category === 'all' || category === 'topic') {
    for (const t of TOPIC_CATALOG) {
      if (matches(t.title, t.id, t.methodology[level], ...t.primaryPalaces, ...t.secondaryPalaces, ...t.keyStars)) {
        results.push({
          category: 'topic',
          id: t.id,
          name: t.title,
          summary: t.methodology[level],
          ruleId: t.ruleId,
          source: t.source,
        });
      }
    }
  }

  return results;
}
