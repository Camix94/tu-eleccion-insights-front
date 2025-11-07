-- CreateTable
CREATE TABLE "CompanyResult" (
    "id" SERIAL NOT NULL,
    "company" TEXT NOT NULL,
    "sector" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "questionnaireType" TEXT NOT NULL,
    "totalScore" INTEGER NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "dimensionScores" JSONB NOT NULL,
    "answers" JSONB NOT NULL,
    "aiInterpretation" JSONB,

    CONSTRAINT "CompanyResult_pkey" PRIMARY KEY ("id")
);
