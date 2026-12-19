import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatNumber } from '../../lib/format.js';
import { ChartFigure, Legend } from './ChartFigure.jsx';
import styles from './Charts.module.css';
import { formatDay } from './figures.js';

// Ink + signal only, flat, no gradients. Ink is the normal case; signal is what needs attention.
const INK = 'var(--chart-ink)';
const SIGNAL = 'var(--chart-signal)';
const HEIGHT = 220;

// Recessive frame: hairline axes and grid, mono tabular tick labels in graphite.
const AXIS_PROPS = {
  stroke: 'var(--hairline)',
  tickLine: false,
  tick: { fill: 'var(--graphite)', fontSize: 11, fontFamily: 'var(--font-mono)' },
};

const DAY_COLUMN = { key: 'date', header: 'Day', mono: true, render: (row) => formatDay(row.date) };

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className={styles.tooltip}>
      <p className={styles.tooltipDay}>{formatDay(label)}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className={styles.tooltipRow}>
          <span className={styles.swatch} style={{ background: entry.color }} aria-hidden="true" />
          {entry.name}
          <span className={styles.legendValue}>{formatNumber(entry.value)}</span>
        </p>
      ))}
    </div>
  );
}

const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);

/** Answered vs. "I don't know" per day: side-by-side bars, 2px apart, square-topped at 2px radius. */
export function QuestionsChart({ daily }) {
  const answered = sum(daily, 'answered');
  const unanswered = sum(daily, 'unanswered');

  return (
    <ChartFigure
      title="Questions per day"
      summary={`Over ${daily.length} days: ${answered} answered, ${unanswered} not answered.`}
      legend={
        <Legend
          items={[
            { label: 'Answered', color: INK, value: formatNumber(answered) },
            { label: "Didn't know", color: SIGNAL, value: formatNumber(unanswered) },
          ]}
        />
      }
      columns={[
        DAY_COLUMN,
        { key: 'answered', header: 'Answered', align: 'right', mono: true },
        { key: 'unanswered', header: "Didn't know", align: 'right', mono: true },
      ]}
      rows={daily}
    >
      <ResponsiveContainer width="100%" height={HEIGHT}>
        <BarChart data={daily} barGap={2} barCategoryGap="28%" margin={{ left: -16, right: 8 }}>
          <CartesianGrid vertical={false} stroke="var(--hairline)" />
          <XAxis dataKey="date" tickFormatter={formatDay} minTickGap={16} {...AXIS_PROPS} />
          <YAxis allowDecimals={false} axisLine={false} width={40} {...AXIS_PROPS} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--paper)' }} />
          <Bar
            dataKey="answered"
            name="Answered"
            fill={INK}
            radius={[2, 2, 0, 0]}
            maxBarSize={16}
            isAnimationActive={false}
          />
          <Bar
            dataKey="unanswered"
            name="Didn't know"
            fill={SIGNAL}
            radius={[2, 2, 0, 0]}
            maxBarSize={16}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartFigure>
  );
}

/** One series, so no legend: the title names it. 2px line, 8px marker on hover only. */
export function ConversationsChart({ daily }) {
  const total = sum(daily, 'conversations');
  const busiest = daily.reduce((best, row) =>
    row.conversations > best.conversations ? row : best,
  );

  return (
    <ChartFigure
      title="Conversations started"
      summary={`${total} conversations over ${daily.length} days; busiest day ${formatDay(busiest.date)} with ${busiest.conversations}.`}
      columns={[
        DAY_COLUMN,
        { key: 'conversations', header: 'Conversations', align: 'right', mono: true },
      ]}
      rows={daily}
    >
      <ResponsiveContainer width="100%" height={HEIGHT}>
        <LineChart data={daily} margin={{ left: -16, right: 8, top: 8 }}>
          <CartesianGrid vertical={false} stroke="var(--hairline)" />
          <XAxis dataKey="date" tickFormatter={formatDay} minTickGap={16} {...AXIS_PROPS} />
          <YAxis allowDecimals={false} axisLine={false} width={40} {...AXIS_PROPS} />
          <Tooltip
            content={<ChartTooltip />}
            cursor={{ stroke: 'var(--graphite)', strokeWidth: 1, strokeDasharray: '2 3' }}
          />
          <Line
            type="linear"
            dataKey="conversations"
            name="Conversations"
            stroke={INK}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, fill: INK, stroke: 'var(--card)', strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartFigure>
  );
}
