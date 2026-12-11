import { ChevronLeft, ChevronRight } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { compactMoney, currentMonth, money, monthLabel } from "../lib/finance";
import type { AnnualBasis, AnnualMovementsData } from "../lib/annual-movements";
import { Button, Empty, Panel } from "./ui";

export function YearPicker({ year, years, onChange }: {
  year: string; years: string[]; onChange: (year: string) => void;
}) {
  const options = [...new Set([
    ...years, year,
    ...Array.from({ length: 11 }, (_, i) => String(Number(currentMonth().slice(0, 4)) + i - 5)),
  ])].sort();
  return <div className="month-picker annual-year-picker" role="group" aria-label="Ano de referência">
    <Button variant="ghost" className="icon-button" aria-label="Ano anterior" disabled={Number(year) <= 100}
      onClick={() => onChange(String(Number(year) - 1).padStart(4, "0"))}><ChevronLeft size={16} /></Button>
    <select aria-label="Ano das movimentações" value={year} onChange={(event) => onChange(event.target.value)}>
      {options.map((value) => <option key={value} value={value}>{value}</option>)}
    </select>
    <Button variant="ghost" className="icon-button" aria-label="Próximo ano" disabled={Number(year) >= 9999}
      onClick={() => onChange(String(Number(year) + 1))}><ChevronRight size={16} /></Button>
  </div>;
}

export function AnnualMovements({ data, year, basis, onBasis, onMonth, onNew }: {
  data: AnnualMovementsData; year: string; basis: AnnualBasis;
  onBasis: (basis: AnnualBasis) => void; onMonth: (month: string) => void; onNew: () => void;
}) {
  const peakLabel = (peak: AnnualMovementsData["peakIncome"]) => peak.months.length
    ? peak.months.map((row) => row.name).join(" · ") : "Nenhum valor registrado";
  return <>
    <Panel className="annual-movements" title={`Receitas e despesas em ${year}`}
      description="Compare janeiro a dezembro pelo mês de vencimento."
      action={<div className="segmented annual-basis" role="group" aria-label="Valores do ano">
        <Button variant="ghost" className={basis === "forecast" ? "active" : ""} aria-pressed={basis === "forecast"}
          tooltip="Recebidos, pagos e pendentes" onClick={() => onBasis("forecast")}>Previstos</Button>
        <Button variant="ghost" className={basis === "confirmed" ? "active" : ""} aria-pressed={basis === "confirmed"}
          tooltip="Somente receitas recebidas e despesas pagas" onClick={() => onBasis("confirmed")}>Confirmados</Button>
      </div>}>
      <p className="annual-basis-note">{basis === "forecast"
        ? "Inclui receitas a receber e despesas a pagar. Os valores podem mudar até a confirmação."
        : "Somente receitas recebidas e despesas pagas, agrupadas pelo vencimento do lançamento."}</p>
      {data.count ? <>
        <div className="annual-legend" aria-label="Legenda do gráfico">
          <span><i />Receitas</span><span><i className="annual-expense-line" />Despesas</span>
          <span className="annual-axis-unit">Valores em R$</span>
        </div>
        <div className="annual-chart-scroll" role="region" aria-label="Gráfico anual; valores também disponíveis na tabela abaixo">
          <div className="annual-chart sensitive">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart accessibilityLayer data={data.chart} margin={{ top: 16, right: 20, left: 4, bottom: 12 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 5" />
                <XAxis dataKey="name" interval="preserveStartEnd" minTickGap={12} axisLine={false} tickLine={false} dy={10}
                  tick={{ fontSize: 12, fill: "var(--muted)" }} />
                <YAxis domain={[0, "auto"]} tickFormatter={compactMoney} width={58} axisLine={false} tickLine={false}
                  tick={{ fontSize: 12, fill: "var(--muted)" }} />
                <Tooltip formatter={(value) => money(Number(value))}
                  labelFormatter={(_, payload) => payload[0]?.payload?.month ? monthLabel(payload[0].payload.month) : ""}
                  contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--text)", fontSize: 13 }} />
                <Line type="monotone" dataKey="income" name="Receitas" stroke="var(--income)" strokeWidth={3}
                  dot={{ r: 4, strokeWidth: 2, fill: "var(--surface)" }} activeDot={{ r: 6 }} connectNulls={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="expense" name="Despesas" stroke="var(--expense)" strokeWidth={3} strokeDasharray="6 4"
                  dot={{ r: 4, strokeWidth: 2, fill: "var(--surface)" }} activeDot={{ r: 6 }} connectNulls={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <dl className="annual-highlights">
          <div><dt>Maior receita {basis === "forecast" ? "prevista" : "recebida"}</dt>
            <dd><strong className="text-green sensitive">{money(data.peakIncome.value)}</strong><span>{peakLabel(data.peakIncome)}</span></dd></div>
          <div><dt>Maior despesa {basis === "forecast" ? "prevista" : "paga"}</dt>
            <dd><strong className="text-red sensitive">{money(data.peakExpense.value)}</strong><span>{peakLabel(data.peakExpense)}</span></dd></div>
        </dl>
      </> : <Empty title={`Nenhuma movimentação em ${year}`} description="Adicione receitas e despesas para comparar os meses deste ano."
        action={<Button onClick={onNew}>Novo lançamento</Button>} />}
    </Panel>
    <Panel title="Mês a mês" description="Abra um mês para conferir os lançamentos que compõem os valores.">
      <div className="table-scroll annual-months" tabIndex={0} role="region" aria-label="Tabela de receitas e despesas do ano">
        <table className="mobile-stacked-table" role="table" aria-label="Receitas e despesas mês a mês">
          <thead><tr><th>Mês</th><th className="align-right">{basis === "forecast" ? "Receitas previstas" : "Receitas recebidas"}</th>
            <th className="align-right">{basis === "forecast" ? "Despesas previstas" : "Despesas pagas"}</th>
            <th className="align-right">Resultado {basis === "forecast" ? "previsto" : "confirmado"}</th><th><span className="sr-only">Lançamentos</span></th></tr></thead>
          <tbody>{data.months.map((row) => <tr key={row.month}>
            <th scope="row" className="capitalize">{monthLabel(row.month)}</th>
            <td className="align-right text-green">
              <span className="mobile-cell-label" aria-hidden="true">{basis === "forecast" ? "Receitas previstas" : "Receitas recebidas"}</span>
              <span className="mobile-cell-content sensitive">{row.transactionCount ? money(row.income) : "—"}</span>
            </td>
            <td className="align-right text-red">
              <span className="mobile-cell-label" aria-hidden="true">{basis === "forecast" ? "Despesas previstas" : "Despesas pagas"}</span>
              <span className="mobile-cell-content sensitive">{row.transactionCount ? money(row.expense) : "—"}</span>
            </td>
            <td className={`align-right ${row.result > 0 ? "text-green" : row.result < 0 ? "text-red" : ""}`}>
              <span className="mobile-cell-label" aria-hidden="true">Resultado {basis === "forecast" ? "previsto" : "confirmado"}</span>
              <span className="mobile-cell-content sensitive">{row.transactionCount ? money(row.result) : "—"}</span>
            </td>
            <td><Button variant="ghost" className="annual-month-link" onClick={() => onMonth(row.month)}
              aria-label={`Ver lançamentos de ${monthLabel(row.month)}`}>{row.transactionCount ? `${row.transactionCount} lançamento${row.transactionCount === 1 ? "" : "s"}` : "Ver mês"}</Button></td>
          </tr>)}</tbody>
        </table>
      </div>
      <p className="annual-footnote">Meses sem lançamentos aparecem sem valores; isso não indica equilíbrio financeiro. Cada lançamento é contado uma única vez no seu mês de vencimento, mesmo quando uma pendência anterior também aparece na lista do mês atual. A visão anual ignora os filtros da lista. O resultado não representa saldo disponível.</p>
    </Panel>
  </>;
}
