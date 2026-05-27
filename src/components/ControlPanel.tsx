import { useState } from "react";
import { CheckCircle2, Download, FileText, ShieldCheck, X } from "lucide-react";
import type { Artifact, Candidate, WorkflowStage, WorkflowTask } from "../types/workflow";
import { statusClass, statusLabel } from "./statusStyles";

type PanelTab = "detail" | "ai" | "rule" | "downloads";

interface ControlPanelProps {
  stage: WorkflowStage;
  task: WorkflowTask;
  artifacts: Artifact[];
  candidates: Candidate[];
  demoMode: boolean;
  demoCaption: string;
  drawerOpen: boolean;
  onClose: () => void;
  onSelectTask: (taskId: string) => void;
}

const tabs: Array<{ id: PanelTab; label: string }> = [
  { id: "detail", label: "작업 상세" },
  { id: "ai", label: "AI 자기점검" },
  { id: "rule", label: "규칙 기반 검증" },
  { id: "downloads", label: "다운로드" },
];

export function ControlPanel({
  task,
  artifacts,
  demoMode,
  demoCaption,
  drawerOpen,
  onClose,
}: ControlPanelProps) {
  const [activeTab, setActiveTab] = useState<PanelTab>("detail");

  if (!drawerOpen) {
    return null;
  }

  const taskArtifacts = artifacts.filter((artifact) =>
    task.artifactIds.includes(artifact.id),
  );

  return (
    <aside className="fixed right-4 top-4 z-50 max-h-[calc(100vh-2rem)] w-[min(380px,calc(100vw-2rem))] overflow-auto rounded-lg border border-cyan-200/22 bg-slate-950/90 p-4 shadow-[0_0_0_1px_rgba(34,211,238,0.12),0_0_32px_rgba(34,211,238,0.18)] backdrop-blur-xl">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-cyan-200/70">
            {demoMode ? "시연 예시 · mock example" : "작은 작업 상세페이지"}
          </p>
          <h2 className="mt-1 text-lg font-semibold text-white">
            작업 상세 · {task.name}
          </h2>
          {demoMode && (
            <p className="mt-1 text-xs leading-5 text-cyan-100/75">
              {demoCaption}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-white/10 bg-white/[0.04] p-1.5 text-slate-300 transition hover:border-cyan-200/35 hover:text-cyan-50"
          aria-label="Close drawer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mb-3 grid grid-cols-4 gap-1 rounded-md border border-white/10 bg-white/[0.035] p-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={[
              "rounded px-2 py-2 text-xs transition",
              activeTab === tab.id
                ? "bg-cyan-300/15 text-cyan-50"
                : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-100",
            ].join(" ")}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="rounded-md border border-white/10 bg-black/22 p-3 text-sm">
        {activeTab === "detail" && <DetailTab task={task} demoMode={demoMode} />}
        {activeTab === "ai" && (
          <Checklist
            title="AI 자기점검"
            status={task.aiSelfCheck.status === "passed" ? "통과" : "확인 필요"}
            items={task.aiSelfCheck.items.slice(0, 5)}
          />
        )}
        {activeTab === "rule" && (
          <Checklist
            title="규칙 기반 검증"
            status={task.ruleValidation.status === "passed" ? "통과" : "확인 필요"}
            items={task.ruleValidation.items.slice(0, 5)}
          />
        )}
        {activeTab === "downloads" && (
          <DownloadsTab
            artifacts={taskArtifacts.length ? taskArtifacts : artifacts.slice(0, 5)}
          />
        )}
      </div>
    </aside>
  );
}

function DetailTab({
  task,
  demoMode,
}: {
  task: WorkflowTask;
  demoMode: boolean;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <span className="font-medium text-white">{task.name}</span>
        <span
          className={[
            "rounded-md border px-2 py-1 text-xs",
            demoMode
              ? "border-cyan-200/35 bg-cyan-300/12 text-cyan-50"
              : statusClass[task.status],
          ].join(" ")}
        >
          {demoMode ? "시연 중" : statusLabel[task.status]}
        </span>
      </div>
      <Info label="작업명" value={task.name} />
      <Info label="현재 상태" value={demoMode ? "시연 중" : statusLabel[task.status]} />
      <Info label="작업 목적" value={task.purpose} />
      <Info label="처리 요약" value={task.processingSummary} />
      <Info label="다음 작업" value={task.nextAction} />
    </div>
  );
}

function Checklist({
  title,
  status,
  items,
}: {
  title: string;
  status: string;
  items: string[];
}) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="inline-flex items-center gap-2 font-semibold text-white">
          <ShieldCheck className="h-4 w-4 text-emerald-200" />
          {title}
        </h3>
        <span className="rounded-md border border-emerald-300/25 bg-emerald-300/10 px-2 py-1 text-xs text-emerald-100">
          {status}
        </span>
      </div>
      <ul className="grid gap-1.5 text-sm text-slate-200">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-200" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DownloadsTab({ artifacts }: { artifacts: Artifact[] }) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="inline-flex items-center gap-2 font-semibold text-white">
          <FileText className="h-4 w-4 text-sky-200" />
          다운로드 산출물
        </h3>
        <span className="rounded-md border border-amber-300/25 bg-amber-300/10 px-2 py-1 text-xs text-amber-100">
          DOCX 필수
        </span>
      </div>
      <div className="grid gap-2">
        {artifacts.map((artifact) => (
          <button
            key={artifact.id}
            type="button"
            disabled
            className="flex items-center justify-between gap-3 rounded-md border border-white/10 bg-white/[0.035] px-3 py-2 text-left text-xs text-slate-300 disabled:cursor-not-allowed"
          >
            <span className="min-w-0 truncate">
              {artifact.name} · {artifact.format}
            </span>
            <Download className="h-4 w-4 shrink-0 text-slate-400" />
          </button>
        ))}
      </div>
    </section>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 leading-5 text-slate-200">{value}</div>
    </div>
  );
}
