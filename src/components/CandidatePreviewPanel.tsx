import type { Candidate } from "../types/workflow";

interface CandidatePreviewPanelProps {
  candidates: Candidate[];
}

const typeLabel: Record<Candidate["type"], string> = {
  core: "핵심 후보",
  complementary: "보완 후보",
  design_around_blocking: "우회 차단 후보",
};

export function CandidatePreviewPanel({ candidates }: CandidatePreviewPanelProps) {
  const filedCount = candidates.filter((candidate) => candidate.filed).length;

  return (
    <section className="rounded-lg border border-white/10 bg-slate-950/70 p-5">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs uppercase text-slate-400">
            Stage 2 UAM 후보 예시
          </p>
          <h2 className="mt-1 text-xl font-semibold text-white">
            현재 추천: 10/137 candidates shown
          </h2>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1.5">
            전체 후보군 137개
          </span>
          <span className="rounded-md border border-emerald-300/25 bg-emerald-300/10 px-2.5 py-1.5 text-emerald-100">
            출원 완료 표시 {filedCount}개
          </span>
          <span className="rounded-md border border-amber-300/25 bg-amber-300/10 px-2.5 py-1.5 text-amber-100">
            잔여 후보 {10 - filedCount}개
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] border-separate border-spacing-0 text-sm">
          <thead className="text-left text-xs text-slate-400">
            <tr>
              {[
                "순위",
                "후보명",
                "출원가치 점수",
                "청구항 충돌 위험",
                "한국 적용 공백",
                "기술거래 가능성",
                "분류",
              ].map((header) => (
                <th key={header} className="border-b border-white/10 px-3 py-2">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {candidates.map((candidate) => (
              <tr key={candidate.id} className="text-slate-200">
                <td className="border-b border-white/5 px-3 py-2">
                  {candidate.rank}
                </td>
                <td className="border-b border-white/5 px-3 py-2">
                  <div className="font-medium text-white">{candidate.name}</div>
                  <div className="text-xs text-slate-500">{candidate.id}</div>
                </td>
                <td className="border-b border-white/5 px-3 py-2">
                  {candidate.filingValueScore}
                </td>
                <td className="border-b border-white/5 px-3 py-2">
                  {candidate.claimCollisionRisk}
                </td>
                <td className="border-b border-white/5 px-3 py-2">
                  {candidate.koreanApplicationGap}
                </td>
                <td className="border-b border-white/5 px-3 py-2">
                  {candidate.technologyTransferPotential}
                </td>
                <td className="border-b border-white/5 px-3 py-2">
                  <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-xs">
                    {typeLabel[candidate.type]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
