import { Download, FileText } from "lucide-react";
import type { Artifact } from "../types/workflow";

interface DownloadArtifactsPanelProps {
  artifacts: Artifact[];
}

export function DownloadArtifactsPanel({ artifacts }: DownloadArtifactsPanelProps) {
  return (
    <section className="rounded-lg border border-white/10 bg-slate-950/70 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="inline-flex items-center gap-2 font-semibold text-white">
          <FileText className="h-5 w-5 text-sky-200" />
          다운로드 산출물
        </h2>
        <span className="rounded-md border border-amber-300/30 bg-amber-300/10 px-2.5 py-1 text-xs text-amber-100">
          주요 문서 DOCX 필수
        </span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {artifacts.map((artifact) => (
          <button
            key={artifact.id}
            type="button"
            disabled
            className="flex min-h-14 items-center justify-between gap-3 rounded-md border border-white/10 bg-white/[0.035] px-3 py-2 text-left text-sm text-slate-200 disabled:cursor-not-allowed disabled:opacity-80"
          >
            <span className="min-w-0">
              <span className="block truncate">{artifact.name}</span>
              <span className="text-xs text-slate-400">
                {artifact.status === "mock_ready"
                  ? "Output ready"
                  : artifact.status === "required"
                    ? "필수 예정"
                    : "생성 예정"}{" "}
                · {artifact.format}
              </span>
            </span>
            <Download className="h-4 w-4 shrink-0 text-slate-400" />
          </button>
        ))}
      </div>
    </section>
  );
}
