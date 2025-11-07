import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface CompanyResult {
  id: number;
  company: string;
  sector: string;
  email?: string;
  questionnaireType: string;
  totalScore: number;
  dimensionScores: Array<{
    name: string;
    score: number;
  }>;
  timestamp: string;
  answers: Array<{
    questionId: string;
    questionText: string;
    answer: number;
    dimensionName: string;
  }>;
  aiInterpretation?: {
    executive_summary?: string;
    quick_wins?: string[];
    prioritized_actions?: Array<{
      title: string;
      why: string;
      effort: string;
    }>;
    risks?: string[];
    recommendations_90_days?: string[];
    fullconectados_support?: string;
  };
}

// GET - Obtener todos los resultados
export async function GET() {
  try {
    const results = await prisma.companyResult.findMany({
      orderBy: {
        timestamp: 'desc'
      }
    });

    // Los datos ya están en el formato correcto, solo necesitamos convertir timestamp
    const transformedResults = results.map(result => ({
      ...result,
      timestamp: result.timestamp.toISOString()
    }));

    return NextResponse.json(transformedResults);
  } catch (error: any) {
    console.error('Error leyendo resultados:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor', detail: error?.message },
      { status: 500 }
    );
  }
}

// POST - Crear nuevo resultado
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { company, sector, email, questionnaireType, totalScore, dimensionScores, answers, aiInterpretation } = body;

    // Validar que se proporcionen todos los campos requeridos
    if (!company || !sector || !email || !questionnaireType || totalScore === undefined || !dimensionScores || !answers) {
      return NextResponse.json(
        { error: 'Faltan campos requeridos' },
        { status: 400 }
      );
    }

    // Crear el resultado en la base de datos (ID se genera automáticamente)
    const result = await prisma.companyResult.create({
      data: {
        company,
        sector,
  email,
        questionnaireType,
        totalScore,
        timestamp: new Date(),
        dimensionScores: dimensionScores, // JSON directo
        answers: answers, // JSON directo
        aiInterpretation: aiInterpretation || null // JSON directo
      }
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Resultado guardado exitosamente',
      id: result.id 
    });

  } catch (error: any) {
    console.error('Error guardando resultado:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor', detail: error?.message },
      { status: 500 }
    );
  }
}

// PUT - Actualizar resultado existente
export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { resultId, aiInterpretation } = body;

    // Validar que se proporcionen los campos requeridos
    if (!resultId || !aiInterpretation) {
      return NextResponse.json(
        { error: 'Faltan campos requeridos: resultId y aiInterpretation' },
        { status: 400 }
      );
    }

    // Convertir resultId a número si es un string
    const numericResultId = typeof resultId === 'string' ? parseInt(resultId, 10) : resultId;
    
    // Validar que el ID sea un número válido
    if (isNaN(numericResultId)) {
      return NextResponse.json(
        { error: 'El ID del resultado debe ser un número válido' },
        { status: 400 }
      );
    }

    // Verificar si el resultado existe y actualizarlo
    const updatedResult = await prisma.companyResult.update({
      where: { id: numericResultId },
      data: {
        aiInterpretation: aiInterpretation // JSON directo
      }
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Resultado actualizado exitosamente con interpretación de IA',
      id: updatedResult.id
    });

  } catch (error: any) {
    console.error('Error actualizando resultado:', error);
    
    // Si el error es porque no se encontró el registro
    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'No se encontró el resultado con el ID proporcionado' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: 'Error interno del servidor', detail: error?.message },
      { status: 500 }
    );
  }
}