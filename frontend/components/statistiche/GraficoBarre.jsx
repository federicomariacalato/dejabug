"use client";

import Link from "next/link";
import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

const CONFIGURAZIONE = { ripetizioni: { label: "Ripetizioni", color: "var(--chart-3)" } };
const ALTEZZA_RIGA = 40;
const LARGHEZZA_CARATTERE = 7.5;
const CARATTERI_ETICHETTA = 44;

function accorcia(testo) {
  return testo.length > CARATTERI_ETICHETTA ? `${testo.slice(0, CARATTERI_ETICHETTA - 1)}…` : testo;
}

function Etichetta({ x, y, payload, righe }) {
  const riga = righe.find(({ id }) => id === payload.value);
  const testo = (
    <text x={x} y={y} dy="0.35em" textAnchor="end" className="fill-foreground">
      {accorcia(riga.nome)}
    </text>
  );
  return riga.indirizzo ? (
    <Link href={riga.indirizzo} aria-label={riga.nome} className="hover:underline focus-visible:underline">
      {testo}
    </Link>
  ) : (
    testo
  );
}

export function GraficoBarre({ righe }) {
  const caratteri = Math.max(...righe.map(({ nome }) => accorcia(nome).length));

  return (
    <div className="overflow-x-auto">
      <ChartContainer
        config={CONFIGURAZIONE}
        className="aspect-auto w-full min-w-xl"
        style={{ height: righe.length * ALTEZZA_RIGA }}
      >
        <BarChart data={righe} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }}>
          <XAxis type="number" domain={[0, "dataMax"]} hide />
          <YAxis
            type="category"
            dataKey="id"
            width={caratteri * LARGHEZZA_CARATTERE + 10}
            interval={0}
            axisLine={false}
            tickLine={false}
            tick={<Etichetta righe={righe} />}
          />
          <ChartTooltip
            content={<ChartTooltipContent labelFormatter={(_, [barra]) => barra.payload.nome} />}
          />
          <Bar
            dataKey="ripetizioni"
            fill="var(--color-ripetizioni)"
            barSize={20}
            radius={[0, 4, 4, 0]}
            isAnimationActive={false}
          >
            <LabelList dataKey="ripetizioni" position="right" className="fill-foreground font-medium" />
          </Bar>
        </BarChart>
      </ChartContainer>
    </div>
  );
}
