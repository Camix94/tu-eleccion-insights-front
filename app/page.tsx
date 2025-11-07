'use client';
import { useEffect, useMemo, useState } from 'react';
import model from '@/data/model.json';
import modelBienestar from '@/data/model_bienestar.json';
import modelCiberseguridad from '@/data/model_ciberseguridad.json';
import modelSostenibilidad from '@/data/model_sostenibilidad.json';
import { computeMaturity } from '@/lib/maturity';

type AnswerMap = Record<string, number>;
type Question = {
  id: string;
  text: string;
  weight: number;
  help?: string;
};

type QuestionnaireType = 'madurez_digital' | 'bienestar' | 'ciberseguridad' | 'sostenibilidad';

const QUESTIONNAIRE_OPTIONS = {
  madurez_digital: { label: 'Madurez Digital', model: model },
  bienestar: { label: 'Bienestar Laboral', model: modelBienestar },
  ciberseguridad: { label: 'Ciberseguridad', model: modelCiberseguridad },
  sostenibilidad: { label: 'Sostenibilidad', model: modelSostenibilidad },
};

export default function Page() {
  const [questionnaireType, setQuestionnaireType] = useState<QuestionnaireType>('madurez_digital');
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [meta, setMeta] = useState({ company: '', sector: 'Energía', email: '' });
  const [step, setStep] = useState(0); // índice de la dimensión visible
  const [loading, setLoading] = useState(false); // Para desactivar el botón mientras carga
  const [emailTouched, setEmailTouched] = useState(false);
  // Validación de correo electrónico simple
  const isValidEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };
  const emailError = emailTouched && (!meta.email || !isValidEmail(meta.email));

  const currentModel = QUESTIONNAIRE_OPTIONS[questionnaireType].model;

  // Inicializa todas las respuestas en 3 cuando cambia el tipo de cuestionario
  useEffect(() => {
    const init: AnswerMap = {};
    currentModel.dimensions.forEach((dim: any) =>
      dim.questions.forEach((q: Question) => (init[q.id] = 3))
    );
    setAnswers(init);
    setStep(0); // Reiniciar al primer paso
  }, [questionnaireType, currentModel]);

  const setValue = (qid: string, v: number) =>
    setAnswers((prev) => ({ ...prev, [qid]: v }));

  const totalSteps = currentModel.dimensions.length;
  const currentDim = useMemo(() => currentModel.dimensions[step], [currentModel.dimensions, step]);

  const percent = useMemo(
    () => Math.round(((step + 1) / totalSteps) * 100),
    [step, totalSteps]
  );

  const goResultado = async () => {
    if (loading) return; // Evita doble click
    setLoading(true);
    try {
      // Calcular la puntuación antes de navegar
      const result = computeMaturity(currentModel as any, answers);
      // Crear el array de respuestas con preguntas y respuestas
      const answersWithQuestions = currentModel.dimensions.flatMap(dim =>
        dim.questions.map(q => ({
          questionId: q.id,
          questionText: q.text,
          answer: answers[q.id] || 0,
          dimensionName: dim.name
        }))
      );
      // Preparar los datos para enviar al backend
      const resultData = {
        company: meta.company,
        sector: meta.sector,
        email: meta.email,
        questionnaireType: questionnaireType,
        totalScore: result.total,
        dimensionScores: result.dimensions.map(dim => ({
          name: dim.name,
          score: dim.score
        })),
        answers: answersWithQuestions
      };
      // Enviar los datos al endpoint unificado
      const response = await fetch('/api/results', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(resultData),
      });
      if (!response.ok) {
        const errorData = await response.json();
        console.error('Error guardando resultado:', errorData);
        // Continuar navegando aunque falle el guardado
      } else {
        const saveResult = await response.json();
        console.log('Resultado guardado exitosamente:', saveResult);
        // Guardar el ID del resultado para poder actualizarlo con la IA después
        sessionStorage.setItem('hdn_result_id', saveResult.id);
      }
    } catch (error) {
      console.error('Error al procesar resultado:', error);
      // Continuar navegando aunque falle el guardado
    }
    // Guardar en sessionStorage para la página de resultados
    sessionStorage.setItem('hdn_answers', JSON.stringify(answers));
    sessionStorage.setItem('hdn_meta', JSON.stringify(meta));
    sessionStorage.setItem('hdn_questionnaire_type', questionnaireType);
    // No reactivar el botón, la navegación se encarga de limpiar el estado
    window.location.href = '/resultado';
    // setLoading(false); // No reactivar loading aquí
  };

  const next = () => setStep((s) => Math.min(s + 1, totalSteps - 1));
  const prev = () => setStep((s) => Math.max(s - 1, 0));

  // Permite avanzar con Enter y retroceder con Shift+Enter
  useEffect(() => {
    const onKey = async (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        step === totalSteps - 1 ? await goResultado() : next();
      } else if (e.key === 'Enter' && e.shiftKey) {
        e.preventDefault();
        prev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, totalSteps, answers, meta]);

  return (
    <div className="card">
      {/* Selector de tipo de cuestionario */}
      <div className="section">
        <h2>Selecciona el tipo de evaluación</h2>
        <div>
          <label>Tipo de cuestionario</label>
          <select
            value={questionnaireType}
            onChange={(e) => setQuestionnaireType(e.target.value as QuestionnaireType)}
          >
            {Object.entries(QUESTIONNAIRE_OPTIONS).map(([key, option]) => (
              <option key={key} value={key}>
                {option.label}
              </option>
            ))}
          </select>
          <div style={{ marginTop: '8px', fontSize: '14px', color: '#666' }}>
            {currentModel.context}
          </div>
        </div>
      </div>

      {/* Sección meta de compañía/sector */}
      <div className="section">
        <h2>Cuéntanos de tu organización</h2>
        <div className="grid wizard-two-cols">
          <div>
            <label>Empresa</label>
            <input
              value={meta.company}
              onChange={(e) => setMeta({ ...meta, company: e.target.value })}
              placeholder="Ej: Colbún / Metrogas / Aguas Andinas"
            />
          </div>
          <div>
            <label>Sector</label>
            <select
              value={meta.sector}
              onChange={(e) => setMeta({ ...meta, sector: e.target.value })}
            >
              <option>Energía</option>
              <option>Utilities</option>
              <option>Retail</option>
              <option>Finanzas</option>
              <option>Gobierno</option>
              <option>Industria</option>
            </select>
          </div>
        </div>
        <div style={{ marginTop: 12 }}>
          <label>Correo de contacto</label>
          <input
            type="email"
            value={meta.email}
            onChange={(e) => setMeta({ ...meta, email: e.target.value })}
            onBlur={() => setEmailTouched(true)}
            placeholder="Ej: contacto@empresa.com"
            autoComplete="email"
            required
          />
          {emailError && (
            <div style={{ color: 'red', fontSize: 13, marginTop: 4 }}>
              Ingresa un correo válido.
            </div>
          )}
        </div>
      </div>

      {/* Encabezado de progreso */}
      <div className="section">
        <div className="wizard-head">
          <div>
            <h2 style={{ marginBottom: 4 }}>{QUESTIONNAIRE_OPTIONS[questionnaireType].label}</h2>
            <p style={{ margin: 0, color: '#666' }}>
              Paso {step + 1} de {totalSteps} · {currentDim.name}
            </p>
          </div>
          <div className="wizard-progress" aria-label="Progreso">
            <div className="wizard-progress-bar" style={{ width: `${percent}%` }} />
          </div>
        </div>

        {/* Dimensión visible */}
        <div className="dim">
          <h3 style={{ marginBottom: 12 }}>{currentDim.name}</h3>

          {currentDim.questions.map((q: Question) => (
            <div key={q.id} className="q">
              <div>
                <div style={{ fontWeight: 600 }}>{q.text}</div>
                {q.help && (
                  <div className="q-help" role="note">
                    {q.help}
                  </div>
                )}
              </div>
              <select
                value={answers[q.id] ?? 3}
                onChange={(e) => setValue(q.id, Number(e.target.value))}
              >
                <option value={1}>1 - Inexistente</option>
                <option value={2}>2 - Inicial</option>
                <option value={3}>3 - En consolidación</option>
                <option value={4}>4 - Avanzado</option>
                <option value={5}>5 - Optimizado</option>
              </select>
            </div>
          ))}
        </div>

        {/* Navegación */}
        <div className="actions wizard-actions">
          <button className="secondary" onClick={prev} disabled={step === 0}>
            ← Anterior
          </button>

          {step < totalSteps - 1 ? (
            <button className="primary" onClick={next}>
              Siguiente →
            </button>
          ) : (
            <button
              className="primary"
              onClick={goResultado}
              disabled={loading || !meta.email || !isValidEmail(meta.email)}
            >
              {loading ? 'Cargando...' : 'Ver resultado →'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
