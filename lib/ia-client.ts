export type PerDim = { id: string; name: string; score: number }

// Tipos para las preguntas de evaluación
export interface EvaluationQuestion {
  id: string;
  text: string;
  weight: number;
  answer: number;
  dimension_id: string;
  dimension_name: string;
}

// Tipos para los estilos por sector
export interface SectorStyle {
  register: string;
  traits: string[];
  jargon: string[];
  frameworks: string[];
  risk_themes: string[];
  action_themes: string[];
  taboos: string[];
  guidelines: string[];
  examples?: string[];
  organizational_drivers?: string[];
  voice_sample?: string;
}

export interface ToneRange {
  min: number;
  max: number;
  description: string;
}

export interface SectorStyles {
  version: string;
  updated_at: string;
  description: string;
  base_style: SectorStyle;
  sectors: {
    finanzas: SectorStyle;
    salud: SectorStyle;
    educacion: SectorStyle;
    industria: SectorStyle;
    otros: SectorStyle;
  };
  tone_mapping: {
    ranges: ToneRange[];
  };
}

// Tipos para las recomendaciones del modelo
export interface ModelRecommendations {
  rule_of_thumb: string;
  by_dimension: Record<string, string[]>;
}

// Tipo principal del contexto de evaluación
export interface EvaluationContext {
  context_for_ia: string;
  questions: EvaluationQuestion[];
  sector_styles: SectorStyles;
  selected_sector: keyof SectorStyles['sectors'];
  model_recommendations?: ModelRecommendations;
}

export async function llamarIAInterpretar(payload: {
  sector: string; 
  company?: string;
  globalScore: number; 
  level: string;
  perDimension: PerDim[];
  evaluationModel: EvaluationContext;
}) {
  const res = await fetch('/api/ia-interpret', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sector: payload.sector,
      company: payload.company,
      score: {
        global_score: payload.globalScore,
        level: payload.level,
        per_dimension: payload.perDimension,
      },
      evaluation_context: payload.evaluationModel,
    }),
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

// Tipos adicionales para la respuesta de la API
export interface ScoreData {
  global_score: number;
  level: string;
  per_dimension: PerDim[];
}

export interface IAInterpretRequest {
  sector: string;
  company?: string;
  score: ScoreData;
  evaluation_context: EvaluationContext;
}

export interface IAInterpretResponse {
  interpretation?: string;
  recommendations?: string[];
  status: 'success' | 'error';
  message?: string;
}

// Tipos específicos para las dimensiones de sostenibilidad
export type SostenibilidadDimension = 
  | 'impacto_ambiental'
  | 'impacto_social' 
  | 'gobernanza_etica'
  | 'innovacion_sostenible'
  | 'gestion_transparencia';

// Función helper para validar el contexto de evaluación
export function isValidEvaluationContext(context: any): context is EvaluationContext {
  return (
    typeof context === 'object' &&
    typeof context.context_for_ia === 'string' &&
    Array.isArray(context.questions) &&
    typeof context.sector_styles === 'object' &&
    typeof context.selected_sector === 'string'
  );
}
