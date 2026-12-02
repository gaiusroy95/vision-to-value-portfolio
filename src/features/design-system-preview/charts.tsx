"use client";

import { BarList } from "@/components/charts/BarList";
import { ChartFrame, LegendKey } from "@/components/charts/ChartFrame";
import { ColumnChart } from "@/components/charts/ColumnChart";
import { LineChart } from "@/components/charts/LineChart";
import { Meter } from "@/components/charts/Meter";

const BARS = [
  { id: "a", label: "Lead", value: 1200, display: "1,200", detail: "8 deals" },
  {
    id: "b",
    label: "Proposal",
    value: 640,
    display: "640",
    marker: 800,
    markerLabel: "budget 800",
  },
  { id: "c", label: "Won", value: 410, display: "410" },
];
const COLUMNS = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((label, i) => ({
  id: label,
  label,
  value: [12, 30, 22, 41, 36, 18][i]! * 1000,
  display: `€${[12, 30, 22, 41, 36, 18][i]}K`,
}));
const DAYS = Array.from({ length: 14 }, (_, i) => `${i + 1} Nov`);

/** Every chart component, in its states, for /dev/design-system (ADR 0009). */
export function ChartSpecimens({ product }: { product?: "maison" | "orbit" | "finora" }) {
  return (
    <div data-product={product} className="flex flex-col gap-10 p-4">
      <ChartFrame
        title="BarList · selectable, with a marker"
        description="Hover or focus a bar for its tooltip; the toggle shows the table view."
        rows={BARS}
        rowKey={(r) => r.id}
        columns={[
          { header: "Label", cell: (r) => r.label },
          { header: "Value", cell: (r) => r.display, numeric: true },
        ]}
      >
        <BarList data={BARS} selectedId="b" onSelect={() => {}} />
      </ChartFrame>
      <ChartFrame
        title="ColumnChart · last column labelled"
        rows={COLUMNS}
        rowKey={(r) => r.id}
        columns={[
          { header: "Month", cell: (r) => r.label },
          { header: "Value", cell: (r) => r.display, numeric: true },
        ]}
        className="pb-8"
      >
        <ColumnChart data={COLUMNS} unit="€" />
      </ChartFrame>
      <ChartFrame
        title="LineChart · series + reference, arrow keys move the crosshair"
        legend={
          <>
            <LegendKey label="Actual" swatch="chart-1" />
            <LegendKey label="Reference" swatch="chart-2" />
          </>
        }
        rows={DAYS.map((d, i) => ({ d, v: (i + 1) * 90 }))}
        rowKey={(r) => r.d}
        columns={[
          { header: "Day", cell: (r) => r.d },
          { header: "Value", cell: (r) => r.v, numeric: true },
        ]}
      >
        <LineChart
          series={[
            {
              id: "ref",
              label: "Reference",
              swatch: "chart-2",
              values: DAYS.map((_, i) => (i + 1) * 100),
              reference: true,
            },
            {
              id: "act",
              label: "Actual",
              swatch: "chart-1",
              values: DAYS.slice(0, 10).map((_, i) => 120 + i * 95),
            },
          ]}
          xLabels={DAYS}
          format={(v) => String(Math.round(v))}
          summary="Specimen line chart."
        />
      </ChartFrame>
      <div className="flex flex-col gap-3">
        {[0.4, 0.9, 1.2].map((ratio) => (
          <div key={ratio} className="flex items-center gap-4">
            <span className="w-28 text-body-s text-fg-muted">Meter {Math.round(ratio * 100)}%</span>
            <Meter ratio={ratio} label={`Specimen meter at ${Math.round(ratio * 100)}%`} />
          </div>
        ))}
      </div>
    </div>
  );
}
