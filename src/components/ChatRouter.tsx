import { Send, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import type { Artifact, Candidate, Project } from "../types/workflow";

interface ChatRouterProps {
  mode: string;
  onModeChange: (mode: string) => void;
  onActivate: () => void;
  project: Project;
  candidates: Candidate[];
  artifacts: Artifact[];
}

interface Message {
  role: "user" | "assistant";
  text: string;
}

const quickModes = [
  "AI 추천 바람",
  "개인 아이디어 있음",
  "출원 명세서 업로드",
];

export function ChatRouter({
  mode,
  onModeChange,
  onActivate,
  project,
  candidates,
  artifacts,
}: ChatRouterProps) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const docxArtifacts = useMemo(
    () => artifacts.filter((artifact) => artifact.format === "DOCX"),
    [artifacts],
  );

  const ask = (question: string) => {
    const trimmed = question.trim();
    if (!trimmed) return;

    onActivate();
    setMessages((current) => [
      ...current,
      { role: "user", text: trimmed },
      {
        role: "assistant",
        text: answerPlatformQuestion(trimmed, project, candidates, docxArtifacts),
      },
    ]);
    setInput("");
  };

  return (
    <section
      onPointerDown={onActivate}
      className="rounded-lg border border-cyan-200/35 bg-cyan-950/30 p-4 shadow-[0_0_0_1px_rgba(34,211,238,0.16),0_0_32px_rgba(20,184,166,0.18)] backdrop-blur"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-cyan-100" />
            <h2 className="text-lg font-semibold text-white">IP 작업 시작</h2>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {quickModes.map((quickMode) => (
            <button
              key={quickMode}
              type="button"
              onClick={() => {
                onActivate();
                onModeChange(quickMode);
              }}
              className={[
                "rounded-md border px-3 py-2 text-sm transition",
                mode === quickMode
                  ? "border-cyan-100/55 bg-cyan-300/15 text-cyan-50"
                  : "border-cyan-200/20 bg-cyan-100/[0.07] text-cyan-50 hover:border-cyan-100/50 hover:bg-cyan-200/15",
              ].join(" ")}
            >
              {quickMode}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 grid gap-2 lg:grid-cols-[minmax(0,1fr)_auto]">
        <input
          value={input}
          onChange={(event) => {
            onActivate();
            setInput(event.target.value);
          }}
          onFocus={onActivate}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              ask(input);
            }
          }}
          placeholder="특허화하고 싶은 분야나 아이디어를 입력하세요."
          className="min-w-0 rounded-md border border-cyan-200/25 bg-black/35 px-3 py-2.5 text-sm text-cyan-50 outline-none placeholder:text-cyan-100/45"
          aria-label="Platform command input"
        />
        <button
          type="button"
          onClick={() => ask(input)}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-cyan-100/45 bg-cyan-300/15 px-3 text-sm text-cyan-50 shadow-glow"
          aria-label="Ask platform console"
        >
          <Send className="h-4 w-4" />
          질문
        </button>
      </div>

      {messages.length > 0 && (
        <div className="mt-3 max-h-32 overflow-auto rounded-md border border-white/10 bg-black/25 p-3">
          {messages.slice(-4).map((message, index) => (
            <div
              key={`${message.role}-${index}-${message.text}`}
              className={[
                "mb-2 text-sm leading-6 last:mb-0",
                message.role === "user" ? "text-cyan-100" : "text-slate-200",
              ].join(" ")}
            >
              <span className="mr-2 text-xs uppercase text-slate-500">
                {message.role === "user" ? "you" : "system"}
              </span>
              {message.text}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function answerPlatformQuestion(
  question: string,
  project: Project,
  candidates: Candidate[],
  docxArtifacts: Artifact[],
) {
  const normalized = question.toLowerCase();

  if (includesAny(normalized, ["지난번", "나머지", "출원하지", "남은"]) || includesAny(normalized, ["후보 이력"])) {
    const remaining = candidates.filter((candidate) => !candidate.filed);
    const list = remaining
      .map(
        (candidate) =>
          `${candidate.rank}. ${candidate.name}(${candidate.id}, 출원가치 ${candidate.filingValueScore})`,
      )
      .join(" / ");

    return `기존 프로젝트 snapshot을 조회했습니다: ${project.title}. 출원 완료 표시 후보를 제외한 잔여 후보는 ${remaining.length}개입니다. ${list}. 데이터 기준일: ${project.dataSnapshotDate}, 점수모델: ${project.modelVersion}. 선택: 기존 결과 보기 또는 최신 기준 재분석.`;
  }

  if (includesAny(normalized, ["ipc", "cpc"])) {
    return "IPC/CPC 후보 생성은 발명 분야와 기술수단을 국제 특허분류 후보로 좁히는 작은 작업입니다. 이후 검색식, 선행문헌 조사, 특허밀도 산출의 기준으로 사용됩니다.";
  }

  if (includesAny(normalized, ["rqi", "등록가능성", "품질지수", "지수"])) {
    return "RQI는 Registration Quality Index입니다. 문장 품질 점수가 아니라 등록 가능성을 보는 지수이며, 선행기술 비충돌, 청구항 명확성, 신규성/진보성 방어력, 상세한 설명 뒷받침 등을 합산합니다.";
  }

  if (includesAny(normalized, ["10/137", "137", "추천 후보"])) {
    return "10/137은 전체 후보군 137개 중 현재 우선 검토 대상으로 상위 10개만 보여준다는 뜻입니다. MVP mock에서는 2개가 출원 표시되어 있고 8개가 잔여 후보입니다.";
  }

  if (includesAny(normalized, ["근거원장", "evidence", "ledger"])) {
    return `근거원장은 결과 재현을 위한 기록입니다. 프로젝트 ID, 후보 ID, 단계, 출처, 데이터 기준일(${project.dataSnapshotDate}), 모델 버전(${project.modelVersion}), 프롬프트 버전(${project.promptVersion})을 남깁니다.`;
  }

  if (includesAny(normalized, ["docx", "다운로드", "산출물"])) {
    const names = docxArtifacts.map((artifact) => artifact.name).join(", ");
    return `현재 mock에서 주요 DOCX 산출물은 ${names}입니다. 주요 문서는 DOCX가 필수이고 PDF, JSON, CSV, TXT가 함께 붙을 수 있습니다.`;
  }

  if (includesAny(normalized, ["승인", "approval"])) {
    return "승인은 후보를 명세서 생성으로 넘길 때, RQI 90 미만 조건부 출력, 기술거래 공개자료 생성 전처럼 전략적으로 민감한 전환점에서 필요합니다.";
  }

  if (includesAny(normalized, ["stage", "단계", "흐름"])) {
    return "흐름은 Stage 1 특허 공백 지도 생성 → Stage 2 후보 랭킹 및 출원 포트폴리오 → Stage 3 등록가능성 기반 명세서 생성 → Stage 4 기술거래·매각 자료 생성입니다.";
  }

  const platformKeywords = [
    "특허",
    "후보",
    "명세서",
    "기술거래",
    "다운로드",
    "프로젝트",
    "출원",
    "청구항",
    "검색식",
  ];

  if (includesAny(normalized, platformKeywords)) {
    return "이 MVP 콘솔은 mock 응답 단계입니다. 실제 버전에서는 project snapshot, candidate snapshot, evidence ledger, artifact metadata를 조회해 답합니다.";
  }

  return "이 콘솔은 Kenheelogic IP Platform 내부 작업 전용입니다. 특허 공백 분석, 후보 이력, 명세서 생성, 검증, 산출물, 승인 게이트와 무관한 질문에는 답하지 않습니다.";
}

function includesAny(text: string, keywords: string[]) {
  return keywords.some((keyword) => text.includes(keyword.toLowerCase()));
}
