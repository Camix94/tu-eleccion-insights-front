import "./globals.css"
import Image from "next/image"
import Link from "next/link"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Tu Elección Insights – Plataforma Modular de Autoevaluación",
  description:
    "Tu Elección Insights es una plataforma SaaS modular que permite diagnosticar, medir y analizar cualquier ámbito medible por indicadores ponderados.",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es">
      <body>
        <header>
          <Link href="/">
            <Image
              src="/logo-tueleccion.png"
              alt="Tu Elección Insights"
              width={42}
              height={42}
              priority
            />
          </Link>
          <div style={{ display: "flex", alignItems: "baseline", gap: "12px" }}>
            <h1>Tu Elección Insights</h1>
            <p>Plataforma modular de autoevaluación y diagnóstico</p>
          </div>
        </header>

        <main>{children}</main>

        <footer>
          © {new Date().getFullYear()} Tu Elección Insights — Plataforma SaaS
          desarrollada por <strong style={{ color: "var(--te-primary)" }}>Full Conectados</strong>
        </footer>
      </body>
    </html>
  )
}
