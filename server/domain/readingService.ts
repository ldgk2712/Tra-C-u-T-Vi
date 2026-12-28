import { generateChart } from '../../src/core/chart';
import { resolveReading, type ReadingRequest } from '../../src/core/readings';
import type { BirthInput, Chart } from '../../src/core/types';
import { anonymize } from '../anonymize';
import { readingPrompt, type AiPrompt } from '../prompts';

export function buildReading(birth: BirthInput, request: ReadingRequest): { chart: Chart; title: string; prompt: AiPrompt } | null {
  const chart = generateChart(birth);
  const reading = resolveReading(request, chart.info.viewYear, (id) => chart.palaces.find((p) => p.id === id)!.name);
  return reading && { chart, title: reading.title, prompt: anonymize(readingPrompt(chart, request.kind, reading)) };
}
