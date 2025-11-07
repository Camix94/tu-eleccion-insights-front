
export type AnswerValue = 1 | 2 | 3 | 4 | 5;

export interface Scale { label: string; anchors: Record<string,string>; normalize_to_100: string; }
export interface Question { id: string; text: string; weight: number; help?: string; }
export interface Dimension { id: string; name: string; weight: number; questions: Question[]; }
export interface LevelBand { min: number; max: number; label: string; }
export interface Model {
  version: string; updated_at: string; scale: Scale; dimensions: Dimension[];
  scoring: { dimension_score_formula: string; global_score_formula: string; levels: LevelBand[]; };
  recommendations?: { rule_of_thumb?: string; by_dimension?: Record<string,string[]>; }
}
export interface ComputeOptions { clampAnswers?: boolean; validateWeights?: boolean; }
export interface DimensionResult {
  id: string; name: string; score: number;
  details: { questionId: string; value: number; normalized: number; weight: number; contribution: number; }[];
}
export interface ComputeResult {
  total: number; level: LevelBand; dimensions: DimensionResult[];
  weakestDimensions: { id: string; name: string; score: number }[]; recommendations?: string[];
}

const clamp = (v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const round2 = (v:number)=>Math.round(v*100)/100;
const approxEq1 = (v:number)=>Math.abs(v-1.0)<=0.02;

export const normalizeLikertTo100 = (v:number)=> round2(((v-1)/4)*100);

export const validateModelWeights = (model: Model) => {
  const dimSum = model.dimensions.reduce((acc,d)=>acc+d.weight,0);
  if(!approxEq1(dimSum)) throw new Error(`Dimension weights should sum ~1.0, got ${dimSum}`);
  model.dimensions.forEach(d=>{
    const qSum = d.questions.reduce((acc,q)=>acc+q.weight,0);
    if(!approxEq1(qSum)) throw new Error(`Question weights for dimension '${d.id}' should sum ~1.0, got ${qSum}`);
  });
};

export function computeMaturity(model: Model, answers: Record<string, number>, opts: ComputeOptions = {}): ComputeResult {
  const { clampAnswers = true, validateWeights = true } = opts;
  if(validateWeights) validateModelWeights(model);
  const dimResults: DimensionResult[] = model.dimensions.map(dim=>{
    let dimScore = 0;
    const details = dim.questions.map(q=>{
      const raw = answers[q.id];
      const value = clampAnswers ? clamp(Number(raw ?? 1),1,5) : Number(raw ?? 1);
      const normalized = normalizeLikertTo100(value);
      const contribution = round2(normalized * q.weight);
      dimScore += contribution;
      return { questionId:q.id, value, normalized, weight:q.weight, contribution };
    });
    return { id:dim.id, name:dim.name, score:round2(dimScore), details };
  });
  const total = round2(dimResults.reduce((acc,d)=>{
    const weight = model.dimensions.find(x=>x.id===d.id)!.weight;
    return acc + d.score * weight;
  },0));
  const level = resolveLevel(model.scoring.levels, total);
  const weakestDimensions = [...dimResults].sort((a,b)=>a.score-b.score).slice(0,2).map(d=>({id:d.id,name:d.name,score:d.score}));
  let recs: string[] | undefined;
  if(model.recommendations?.by_dimension){
    recs = [];
    weakestDimensions.forEach(w=>{
      const items = model.recommendations!.by_dimension![w.id];
      if(items && items.length) recs!.push(...items.slice(0,2));
    });
  }
  return { total, level, dimensions: dimResults, weakestDimensions, recommendations: recs };
}

export function resolveLevel(levels: LevelBand[], total:number): LevelBand {
  const clamped = clamp(total,0,100);
  const match = levels.find(l=> clamped>=l.min && clamped<=l.max);
  if(match) return match;
  const sorted = [...levels].sort((a,b)=>a.min-b.min);
  return clamped < sorted[0].min ? sorted[0] : sorted[sorted.length-1];
}
