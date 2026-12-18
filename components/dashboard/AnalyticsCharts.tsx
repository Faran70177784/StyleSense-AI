"use client";

export interface DashboardStatsPayload {
  totals: {
    analyses: number;
    savedStyles: number;
    barberCards: number;
    tryOns: number;
  };
  activitySeries: Array<{ date: string; label: string; count: number }>;
  faceShapeBreakdown: Array<{ shape: string; count: number }>;
  feedbackAccuracy: {
    total: number;
    accurate: number;
    needsAdjustment: number;
    accuracyRatePct: number | null;
  };
}

export function AnalyticsCharts({ stats }: { stats: DashboardStatsPayload | null }) {
  if (!stats) return null;

  const maxActivity = Math.max(1, ...stats.activitySeries.map((d) => d.count));
  const maxShape = Math.max(1, ...stats.faceShapeBreakdown.map((s) => s.count));

  return (
    <section aria-label="StyleSense analytics insights" className="grid gap-5 lg:grid-cols-3">
      {/* 7-Day Activity Bar Chart */}
      <div className="rounded-2xl border border-[#E7E3DA] bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5F5E57]">
              7-Day Session Trend
            </p>
            <h3 className="font-display text-lg font-semibold text-[#20211F]">
              Consultation Activity
            </h3>
          </div>
          <span className="rounded-full bg-[#F7F5F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#20211F]">
            {stats.totals.analyses} total
          </span>
        </div>

        <svg
          viewBox="0 0 280 112"
          role="img"
          aria-label="Bar chart of style analysis sessions over the past 7 days"
          className="mt-4 w-full"
        >
          {stats.activitySeries.map((pt, idx) => {
            const barW = 24;
            const gap = 14;
            const x = 14 + idx * (barW + gap);
            const h = pt.count > 0 ? Math.max(10, Math.round((pt.count / maxActivity) * 68)) : 4;
            const y = 82 - h;
            return (
              <g key={pt.date}>
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={h}
                  rx={6}
                  fill={pt.count > 0 ? "#242521" : "#E7E3DA"}
                />
                {pt.count > 0 && (
                  <text
                    x={x + barW / 2}
                    y={y - 4}
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="600"
                    fill="#20211F"
                  >
                    {pt.count}
                  </text>
                )}
                <text
                  x={x + barW / 2}
                  y={100}
                  textAnchor="middle"
                  fontSize="9"
                  fill="#5F5E57"
                >
                  {pt.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Face Shape Proportion Breakdown */}
      <div className="rounded-2xl border border-[#E7E3DA] bg-white p-5 shadow-xs">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5F5E57]">
          Facial Structure Distribution
        </p>
        <h3 className="font-display text-lg font-semibold text-[#20211F]">
          Confirmed Face Shapes
        </h3>

        {stats.faceShapeBreakdown.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[#E7E3DA] bg-[#FCFBF8] p-5 text-center text-xs text-[#5F5E57]">
            Confirm a session face profile to see distribution insights.
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {stats.faceShapeBreakdown.slice(0, 4).map((row) => {
              const pct = Math.round((row.count / maxShape) * 100);
              return (
                <div key={row.shape} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold capitalize text-[#20211F]">{row.shape}</span>
                    <span className="text-[#5F5E57]">
                      {row.count} {row.count === 1 ? "session" : "sessions"}
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#F7F5F0]">
                    <div
                      className="h-full rounded-full bg-[#B69A70]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Persisted Accuracy Feedback Loop */}
      <div className="rounded-2xl border border-[#E7E3DA] bg-white p-5 shadow-xs">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5F5E57]">
          Real User Evaluation
        </p>
        <h3 className="font-display text-lg font-semibold text-[#20211F]">
          Feedback Accuracy Rate
        </h3>

        {stats.feedbackAccuracy.total === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[#E7E3DA] bg-[#FCFBF8] p-5 text-center text-xs text-[#5F5E57]">
            Rate a recommendation or face analysis (&ldquo;Was this accurate?&rdquo;) to track accuracy.
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-5">
            <svg
              viewBox="0 0 88 88"
              role="img"
              aria-label={`Feedback accuracy ${stats.feedbackAccuracy.accuracyRatePct ?? 0}%`}
              className="h-22 w-22 shrink-0"
            >
              <circle cx="44" cy="44" r="34" fill="none" stroke="#E7E3DA" strokeWidth="9" />
              <circle
                cx="44"
                cy="44"
                r="34"
                fill="none"
                stroke="#737A66"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={`${Math.round(((stats.feedbackAccuracy.accuracyRatePct ?? 0) / 100) * 213.6)} 213.6`}
                transform="rotate(-90 44 44)"
              />
              <text
                x="44"
                y="48"
                textAnchor="middle"
                fontSize="15"
                fontWeight="700"
                fill="#20211F"
              >
                {stats.feedbackAccuracy.accuracyRatePct}%
              </text>
            </svg>
            <div className="space-y-1 text-xs">
              <p className="font-semibold text-[#20211F]">
                {stats.feedbackAccuracy.accurate} / {stats.feedbackAccuracy.total} marked helpful
              </p>
              <p className="text-[#5F5E57]">
                {stats.feedbackAccuracy.needsAdjustment} marked for adjustment
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
