import type { Artifact, WorkflowTask } from "../types/workflow";
import { statusClass, statusLabel } from "./statusStyles";

interface TaskDetailPanelProps {
  task: WorkflowTask;
  artifacts: Artifact[];
}

export function TaskDetailPanel({ task, artifacts }: TaskDetailPanelProps) {
  return (
    <section className="rounded-lg border border-white/10 bg-slate-950/70 p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase text-slate-400">작업 상세 패널</p>
          <h2 className="mt-1 text-xl font-semibold text-white">{task.name}</h2>
        </div>
        <span
          className={[
            "rounded-md border px-2.5 py-1 text-xs",
            statusClass[task.status],
          ].join(" ")}
        >
          {statusLabel[task.status]}
        </span>
      </div>

      <div className="grid gap-3 text-sm">
        <Detail label="작업명" value={task.name} />
        <Detail label="단계" value={task.stageId.replace("stage-", "Stage ")} />
        <Detail label="작업 목적" value={task.purpose} />
        <Detail label="입력 데이터" value={task.inputData} />
        <Detail label="처리 요약" value={task.processingSummary} />
        <Detail
          label="AI 자기점검 결과"
          value={task.aiSelfCheck.status === "passed" ? "통과" : "확인 필요"}
        />
        <Detail
          label="규칙 기반 검증 결과"
          value={task.ruleValidation.status === "passed" ? "통과" : "확인 필요"}
        />
        <Detail label="근거원장 연결 상태" value={task.evidenceLedgerStatus} />
        <Detail
          label="다운로드 가능한 산출물"
          value={
            artifacts.length
              ? artifacts.map((artifact) => artifact.name).join(", ")
              : "현재 작업에서는 생성 예정 산출물 없음"
          }
        />
        <Detail label="다음 작업" value={task.nextAction} />
      </div>
    </section>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-white/10 bg-white/[0.035] p-3">
      <div className="text-xs text-slate-400">{label}</div>
      <div className="mt-1 leading-6 text-slate-100">{value}</div>
    </div>
  );
}
