"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import model from "@/data/model.json";
import modelBienestar from "@/data/model_bienestar.json";
import modelCiberseguridad from "@/data/model_ciberseguridad.json";
import modelSostenibilidad from "@/data/model_sostenibilidad.json";
import sectorStyles from "@/data/sector_styles.json";
import sectorStylesBienestar from "@/data/sector_styles_bienestar.json";
import sectorStylesCiberseguridad from "@/data/sector_styles_ciberseguridad.json";
import sectorStylesSostenibilidad from "@/data/sector_styles_sostenibilidad.json";
import { computeMaturity, type ComputeResult } from "@/lib/maturity";

type QuestionnaireType = 'madurez_digital' | 'bienestar' | 'ciberseguridad' | 'sostenibilidad';

const QUESTIONNAIRE_CONFIG = {
  madurez_digital: {
    model: model,
    sectorStyles: sectorStyles,
    title: 'Evaluación de Madurez Digital'
  },
  bienestar: {
    model: modelBienestar,
    sectorStyles: sectorStylesBienestar,
    title: 'Evaluación de Bienestar Laboral'
  },
  ciberseguridad: {
    model: modelCiberseguridad,
    sectorStyles: sectorStylesCiberseguridad,
    title: 'Evaluación de Ciberseguridad'
  },
  sostenibilidad: {
    model: modelSostenibilidad,
    sectorStyles: sectorStylesSostenibilidad,
    title: 'Evaluación de Sostenibilidad'
  },
};
import { Radar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  ChartOptions,
} from "chart.js";

ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

export default function ResultPage() {
  const [result, setResult] = useState<ComputeResult | null>(null);
  const [meta, setMeta] = useState<any>(null);
  const [questionnaireType, setQuestionnaireType] = useState<QuestionnaireType>('madurez_digital');

  useEffect(() => {
    const answers = JSON.parse(sessionStorage.getItem("hdn_answers") || "{}");
    const metaLocal = JSON.parse(sessionStorage.getItem("hdn_meta") || "{}");
    const savedQuestionnaireType = sessionStorage.getItem("hdn_questionnaire_type") as QuestionnaireType || 'madurez_digital';

    setMeta(metaLocal);
    setQuestionnaireType(savedQuestionnaireType);

    const config = QUESTIONNAIRE_CONFIG[savedQuestionnaireType];
    const r = computeMaturity(config.model as any, answers);
    setResult(r);
  }, []);

  const radarData = useMemo(() => {
    if (!result) return null;
    return {
      labels: result.dimensions.map((d) => d.name),
      datasets: [
        {
          label: "Madurez por dimensión (0–100)",
          data: result.dimensions.map((d) => d.score),
          fill: true,
          borderWidth: 2,
          borderColor: "#00B37E", // verde corporativo
          backgroundColor: "rgba(0, 179, 126, 0.25)", // relleno translúcido verde
          pointRadius: 4,
          pointBackgroundColor: "#00B37E",
          pointBorderColor: "#ffffff",
          pointHoverBackgroundColor: "#ffffff",
          pointHoverBorderColor: "#00B37E",
        },
      ],
    };
  }, [result]);


  const radarOpts: ChartOptions<"radar"> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { enabled: true },
      },
      scales: {
        r: {
          type: "radialLinear",
          beginAtZero: true,
          min: 0,
          max: 100,
          ticks: {
            stepSize: 20,
            backdropColor: "transparent",
            color: "#666",
            showLabelBackdrop: false,
          },
          grid: { color: "rgba(0,0,0,0.06)", circular: true },
          angleLines: { color: "rgba(0,0,0,0.08)" },
          pointLabels: { color: "#0c2340", font: { weight: 600 } },
        },
      },
    }),
    []
  );

  if (!result)
    return (
      <div className="card">
        <div className="section">Calculando…</div>
      </div>
    );

  const weakest = result.weakestDimensions ?? [];

  return (
    <div className="card">
      <div className="section">
        <h2>Resultado de {QUESTIONNAIRE_CONFIG[questionnaireType].title}</h2>
        <p style={{ marginTop: 4 }}>
          <b>Empresa:</b> {meta?.company || "—"} · <b>Sector:</b>{" "}
          {meta?.sector || "—"}
        </p>

        <div className="result-grid">
          {/* KPIs */}
          <div className="kpi-grid">
            <div className="kpi">
              <div className="kpi-label">Total</div>
              <div className="kpi-value">{result.total}</div>
            </div>
            <div className="kpi">
              <div className="kpi-label">Nivel</div>
              <div className="kpi-value">{result.level.label}</div>
            </div>
            {weakest[0] && (
              <div className="kpi">
                <div className="kpi-label">Débil #1</div>
                <div className="kpi-sub">
                  {weakest[0].name} ({weakest[0].score})
                </div>
              </div>
            )}
            {weakest[1] && (
              <div className="kpi">
                <div className="kpi-label">Débil #2</div>
                <div className="kpi-sub">
                  {weakest[1].name} ({weakest[1].score})
                </div>
              </div>
            )}
          </div>

          {/* Radar */}
          <div className="chart-card">
            {radarData && (
              <div className="chart-wrap">
                <Radar data={radarData} options={radarOpts} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interpretación con IA */}
      <div className="section" style={{ marginTop: 16 }}>
        <h3>Interpretación con IA (laboratorio)</h3>
        <IASection meta={meta} result={result} questionnaireType={questionnaireType} />
      </div>

      {/* Navegación */}
        <div className="actions wizard-actions">
          
          <Link href="/">
            <button className="primary">
              ← Nueva evaluación
            </button>
          </Link>
          
        </div>
    </div>
  );
}


function IASection({ meta, result, questionnaireType }: { meta: any; result: ComputeResult; questionnaireType: QuestionnaireType }) {
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiData, setAiData] = useState<any>(null);

  const currentConfig = QUESTIONNAIRE_CONFIG[questionnaireType];


  function stripDiacritics(s: string) {
    return s.normalize("NFD").replace(/\p{Diacritic}/gu, "");
  }

  async function onInterpretarIA() {
    try {
      setAiLoading(true);
      setAiError(null);
      setAiData(null);

      const perDimension = result.dimensions.map((d: any) => ({
        id: d.id ?? slugify(d.name),
        name: d.name,
        score: Number(d.score),
      }));

      // Normalización
      const raw = (meta?.sector || "otros").toString().toLowerCase().trim();
      const rawNorm = stripDiacritics(raw);

      const map: Record<string, string> = {
        finanzas: "finanzas",
        gobierno: "gobierno",
        utilities: "utilities",
        retail: "retail",
        salud: "salud",
        educacion: "educacion",
        tecnologia: "tecnologia",
        manufactura: "manufactura",
        industria: "industria",
        energia: "energia",
        telecom: "telecom",
        seguros: "seguros",
        otros: "otros",
      };

      const sector = map[rawNorm] ?? "otros";

      // Obtener las respuestas desde sessionStorage
      const answers = JSON.parse(sessionStorage.getItem("hdn_answers") || "{}");

      // Preparar las preguntas con respuestas para evaluation_questions
      const evaluationQuestions = currentConfig.model.dimensions.flatMap(dim =>
        dim.questions.map(q => ({
          id: q.id,
          text: q.text,
          weight: q.weight,
          answer: answers[q.id] || 0, // Agregar la respuesta desde hdn_answers
          dimension_id: dim.id,
          dimension_name: dim.name
        }))
      );

      // Crear el modelo de evaluación basado en model.json y sector_styles.json
      const evaluationModel = {
        context_for_ia: currentConfig.model.context,
        questions: evaluationQuestions,
        sector_styles: currentConfig.sectorStyles,
        selected_sector: sector,
        model_recommendations: currentConfig.model.recommendations
      };

      console.log({
        sector,
        company: meta?.company || "—",
        score: {
          global_score: Number(result.total),
          level: result.level?.label ?? "N/D",
          per_dimension: perDimension,
        },
        evaluation_context: evaluationModel,
      })

      const res = await fetch("/api/ia-interpret", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sector,
          company: meta?.company || "—",
          score: {
            global_score: Number(result.total),
            level: result.level?.label ?? "N/D",
            per_dimension: perDimension,
          },
          evaluation_context: evaluationModel,
        }),
      });

      if (!res.ok) {
        const err = await res.text().catch(() => "");
        throw new Error(`IA ${res.status}: ${err}`);
      }
      const aiResponse = await res.json();
      setAiData(aiResponse);

      // Guardar la interpretación de IA en la base de datos si tenemos el ID del resultado
      const resultId = sessionStorage.getItem('hdn_result_id');
      if (resultId) {
        try {
          const updateResponse = await fetch("/api/results", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              resultId: resultId,
              aiInterpretation: aiResponse,
            }),
          });

          if (updateResponse.ok) {
            console.log('Interpretación de IA guardada exitosamente');
          } else {
            console.error('Error guardando interpretación de IA');
          }
        } catch (updateError) {
          console.error('Error al actualizar resultado con IA:', updateError);
        }
      }
    } catch (e: any) {
      setAiError(e?.message ?? "Error al interpretar");
    } finally {
      setAiLoading(false);
    }
  }

  console.log(aiData)

  return (
    <>
      <div className="actions" style={{ marginBottom: 12 }}>
        <button
          className="secondary"
          onClick={onInterpretarIA}
          disabled={aiLoading}
        >
          {aiLoading ? "Interpretando…" : "Interpretar con IA"}
        </button>
      </div>

      {aiError && <pre className="text-error">{aiError}</pre>}

      {aiData && (
        <>
          {/* Recomendaciones internas */}
          <div className="recs" style={{ marginBottom: "16px" }}>
            <h3>📅 Recomendación de Full Conectados para los próximos 90 días</h3>
            {aiData.recommendations_90_days?.length ? (
              <ul>
                {aiData.recommendations_90_days.map((r: string, i: number) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            ) : (
              <p>
                No hay recomendaciones disponibles.
              </p>
            )}
          </div>
          <div className="ia-grid">
            <div className="ia-block">
              <h4>Resumen ejecutivo</h4>
              <p>{aiData.executive_summary}</p>
            </div>

            <div className="ia-block">
              <h4>Acciones rápidas</h4>
              {aiData.quick_wins?.length ? (
                <ul className="list-disc">
                  {aiData.quick_wins.map((q: string, i: number) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              ) : (
                <p>—</p>
              )}
            </div>

            <div className="ia-block">
              <h4>Acciones priorizadas</h4>
              {aiData.prioritized_actions?.length ? (
                <ul className="list-disc">
                  {aiData.prioritized_actions.map((a: any, i: number) => (
                    <li key={i}>
                      <strong>{a.title}</strong> — {a.why} ({a.effort})
                    </li>
                  ))}
                </ul>
              ) : (
                <p>—</p>
              )}
            </div>

            <div className="ia-block">
              <h4>Riesgos</h4>
              {aiData.risks?.length ? (
                <ul className="list-disc">
                  {aiData.risks.map((r: string, i: number) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              ) : (
                <p>—</p>
              )}
            </div>
          </div>

          <div className="recs" style={{ marginTop: 12 }}>
            <h3>🚀 Potencia tus resultados con Full Conectados</h3>
            {aiData.fullconectados_support ? (
              <p style={{lineHeight: '1.6' }}>
                {aiData.fullconectados_support}
              </p>
            ) : (
              <p>—</p>
            )}
          </div>
        </>
      )}
    </>
  );
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}
