import { Bot, Send, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Artifact, Candidate, Project } from "../types/workflow";

export interface AssistantResponse {
  question: string;
  answer: string;
  userAnswer?: string;
  relatedStageId?: string;
  relatedTaskId?: string;
}

export interface ActiveQuestionPrompt {
  taskId: string;
  internalStepId: string;
  taskTitle: string;
  internalStepTitle: string;
  question: string;
  status: "waiting" | "answered";
  answer?: string;
  scriptedAnswer?: string;
}

interface ChatRouterProps {
  mode: string;
  onModeChange: (mode: string) => void;
  onActivate: () => void;
  onAssistantQuestion: (response: AssistantResponse) => void;
  activeQuestionPrompt?: ActiveQuestionPrompt | null;
  onQuestionAnswer?: (answer: string) => void;
  project: Project;
  candidates: Candidate[];
  artifacts: Artifact[];
  captureMode?: boolean;
  walkthroughMode?: boolean;
  walkthroughInputText?: string;
}

type FloatingResponseKind = "general" | "decisionPrompt" | "decisionApplied";

type FloatingResponseState = {
  response: AssistantResponse;
  kind: FloatingResponseKind;
};

const quickModes = ["AI 추천 바람", "개인 아이디어 있음", "출원 명세서 업로드"];

export function ChatRouter({
  mode,
  onModeChange,
  onActivate,
  onAssistantQuestion,
  activeQuestionPrompt = null,
  onQuestionAnswer,
  project,
  candidates,
  artifacts,
  captureMode = false,
  walkthroughMode = false,
  walkthroughInputText,
}: ChatRouterProps) {
  const [input, setInput] = useState("");
  const [floatingResponse, setFloatingResponse] = useState<FloatingResponseState | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const docxArtifacts = useMemo(
    () => artifacts.filter((artifact) => artifact.format === "DOCX"),
    [artifacts],
  );
  const waitingForWorkAnswer = activeQuestionPrompt?.status === "waiting";
  const capturePrompt = "아이디어는 없고, 출원 가능성이 높은 특허 공백을 추천받고 싶습니다.";

  const resizeInput = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "0px";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 132)}px`;
  };

  const ask = (question: string) => {
    const trimmed = question.trim();
    if (!trimmed) return;

    onActivate();
    if (waitingForWorkAnswer && onQuestionAnswer) {
      onQuestionAnswer(trimmed);
      setFloatingResponse({
        kind: "decisionApplied",
        response: {
          question: activeQuestionPrompt?.question ?? "현재 작업 판단 기준 확인",
          userAnswer: trimmed,
          answer: buildAppliedDecisionMessage(trimmed, activeQuestionPrompt),
          relatedTaskId: activeQuestionPrompt?.taskId,
        },
      });
      setInput("");
      window.requestAnimationFrame(resizeInput);
      return;
    }

    const response = buildAssistantResponse(trimmed, project, candidates, docxArtifacts);
    setFloatingResponse({ response, kind: "general" });
    onAssistantQuestion(response);
    setInput("");
    window.requestAnimationFrame(resizeInput);
  };

  useEffect(() => {
    if (!waitingForWorkAnswer) return;
    if (walkthroughMode) return;

    textareaRef.current?.focus({ preventScroll: true });
    window.requestAnimationFrame(resizeInput);
  }, [waitingForWorkAnswer, walkthroughMode, activeQuestionPrompt?.internalStepId]);

  useEffect(() => {
    if (!activeQuestionPrompt) {
      setFloatingResponse((current) => current && current.kind !== "general" ? null : current);
      return;
    }

    if (activeQuestionPrompt.status === "waiting") {
      setFloatingResponse({
        kind: "decisionPrompt",
        response: {
          question: activeQuestionPrompt.question,
          answer: buildDecisionPromptMessage(activeQuestionPrompt),
          relatedTaskId: activeQuestionPrompt.taskId,
        },
      });
      return;
    }

    if (activeQuestionPrompt.status === "answered" && activeQuestionPrompt.answer) {
      setFloatingResponse({
        kind: "decisionApplied",
        response: {
          question: activeQuestionPrompt.question,
          userAnswer: activeQuestionPrompt.answer,
          answer: buildAppliedDecisionMessage(activeQuestionPrompt.answer, activeQuestionPrompt),
          relatedTaskId: activeQuestionPrompt.taskId,
        },
      });
    }
  }, [
    activeQuestionPrompt?.taskId,
    activeQuestionPrompt?.internalStepId,
    activeQuestionPrompt?.status,
    activeQuestionPrompt?.answer,
  ]);

  useEffect(() => {
    if (floatingResponse?.kind !== "decisionApplied") return;
    const timer = window.setTimeout(() => setFloatingResponse(null), 3200);
    return () => window.clearTimeout(timer);
  }, [floatingResponse?.kind, floatingResponse?.response.answer]);

  const displayedValue =
    input ||
    (walkthroughMode
      ? walkthroughInputText ?? activeQuestionPrompt?.scriptedAnswer ?? capturePrompt
      : "");
  const placeholder = waitingForWorkAnswer
    ? "AI 질문에 답변하세요. 예: 국내 적용 가능성과 등록가능성을 우선해 좁혀줘."
    : "특허화하고 싶은 분야나 아이디어를 입력하세요.";

  return (
    <>
      <section
        data-interactive-zone="chat-router"
        onPointerDown={onActivate}
        className={[
          "rounded-lg border bg-cyan-900/45 p-4 backdrop-blur",
          waitingForWorkAnswer
            ? "border-amber-200/80 shadow-[0_0_0_1px_rgba(251,191,36,0.38),0_0_56px_rgba(251,191,36,0.35)]"
            : "border-cyan-100/60 shadow-[0_0_0_1px_rgba(103,232,249,0.22),0_0_46px_rgba(20,184,166,0.28)]",
        ].join(" ")}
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
                onClick={() => onModeChange(quickMode)}
                className={[
                  "rounded-md border px-3 py-2 text-sm transition",
                  mode === quickMode
                    ? "border-cyan-100/55 bg-cyan-300/15 text-cyan-50 shadow-glow"
                    : "border-cyan-200/20 bg-cyan-100/[0.07] text-cyan-50 hover:border-cyan-100/50 hover:bg-cyan-200/15",
                ].join(" ")}
              >
                {quickMode}
              </button>
            ))}
          </div>
        </div>

        {waitingForWorkAnswer && (
          <div className="mt-3 rounded-md border border-amber-200/60 bg-amber-100/15 px-3 py-2 text-xs font-semibold text-amber-50">
            AI 질문 답변 대기 · 전체 작업 흐름은 이 판단이 끝날 때까지 현재 소작업에 고정됩니다.
          </div>
        )}

        <div className="mt-3 grid gap-2 lg:grid-cols-[minmax(0,1fr)_auto]">
          <textarea
            ref={textareaRef}
            value={displayedValue}
            rows={1}
            onChange={(event) => {
              onActivate();
              setInput(event.target.value);
              window.requestAnimationFrame(resizeInput);
            }}
            onFocus={onActivate}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                ask(displayedValue);
              }
            }}
            placeholder={placeholder}
            className={[
              "max-h-32 min-h-10 min-w-0 resize-none overflow-y-auto rounded-md border bg-cyan-50/95 px-3 py-2.5 text-sm leading-5 text-slate-950 outline-none placeholder:text-slate-500 shadow-[inset_0_0_0_1px_rgba(8,145,178,0.12)]",
              waitingForWorkAnswer
                ? "border-amber-300 ring-2 ring-amber-200/60"
                : "border-cyan-100/55",
            ].join(" ")}
            aria-label="Platform command input"
            data-current-placeholder={placeholder}
          />
          <button
            type="button"
            onClick={() => ask(displayedValue)}
            className={[
              "inline-flex h-10 items-center justify-center gap-2 rounded-md border px-3 text-sm font-semibold text-slate-950 shadow-glow transition",
              waitingForWorkAnswer
                ? "border-amber-100/80 bg-amber-200 hover:bg-amber-100"
                : "border-cyan-100/70 bg-cyan-200 hover:bg-cyan-100",
            ].join(" ")}
            aria-label="Ask platform console"
          >
            <Send className="h-4 w-4" />
            질문
          </button>
        </div>
      </section>

      {floatingResponse && (
        <FloatingAIAnswer
          response={floatingResponse.response}
          kind={floatingResponse.kind}
          onClose={() => setFloatingResponse(null)}
        />
      )}
    </>
  );
}

function FloatingAIAnswer({
  response,
  kind,
  onClose,
}: {
  response: AssistantResponse;
  kind: FloatingResponseKind;
  onClose: () => void;
}) {
  const isDecisionPrompt = kind === "decisionPrompt";
  const isDecisionApplied = kind === "decisionApplied";

  return (
    <div data-interactive-zone="ai-answer-bubble" className="fixed bottom-6 left-6 z-[180] w-[min(640px,calc(100vw-2rem))]">
      <div className="rounded-[30px] border-2 border-fuchsia-300 bg-gradient-to-br from-white via-fuchsia-50 to-cyan-50 p-4 text-slate-950 shadow-[0_28px_90px_rgba(88,28,135,0.65),0_0_58px_rgba(34,211,238,0.36)]">
        <div className="flex items-start gap-3">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-cyan-100 shadow-[0_0_32px_rgba(34,211,238,0.55)]">
            <Bot className="h-8 w-8" />
            <span className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full bg-fuchsia-400 shadow-[0_0_16px_rgba(217,70,239,0.9)]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-black uppercase tracking-[0.18em] text-fuchsia-800">
                  {isDecisionPrompt ? "AI DECISION REQUEST" : isDecisionApplied ? "AI DECISION APPLIED" : "AI RESPONSE"}
                </div>
                <div className="mt-1 text-sm font-black text-slate-950">
                  {isDecisionPrompt ? "작업 정지 · 사용자 판단 대기" : isDecisionApplied ? "사용자 답변 반영 · 작업 재정렬" : "질문에 대한 플랫폼 응답"}
                </div>
              </div>
              <button type="button" onClick={onClose} className="rounded-full border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100" aria-label="Close AI response">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {(isDecisionPrompt || isDecisionApplied) && (
              <div className="mt-3 rounded-2xl border border-fuchsia-200 bg-fuchsia-50 px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-black text-fuchsia-800">AI 질문</div>
                  <span className="rounded-full bg-fuchsia-200 px-2 py-0.5 text-[10px] font-black text-fuchsia-900">AI</span>
                </div>
                <p className="mt-1 text-sm font-semibold leading-5 text-slate-900">{response.question}</p>
              </div>
            )}

            {isDecisionApplied && response.userAnswer && (
              <div className="ml-8 mt-2 rounded-2xl border border-amber-300 bg-amber-100 px-3 py-2 shadow-[0_0_20px_rgba(251,191,36,0.2)]">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-black text-amber-900">사용자 답변</div>
                  <span className="rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-black text-amber-950">USER</span>
                </div>
                <p className="mt-1 text-sm font-semibold leading-5 text-slate-950">{response.userAnswer}</p>
              </div>
            )}

            <div className={["mt-2 rounded-2xl border px-3 py-2", isDecisionApplied ? "border-emerald-300 bg-emerald-50" : "border-cyan-200 bg-cyan-50"].join(" ")}>
              <div className="flex items-center justify-between gap-2">
                <div className={["text-xs font-black", isDecisionApplied ? "text-emerald-800" : "text-cyan-800"].join(" ")}>{isDecisionApplied ? "AI 반영 작업" : isDecisionPrompt ? "AI 판단 설명" : "AI 설명"}</div>
                {(isDecisionPrompt || isDecisionApplied) && (
                  <span className={["rounded-full px-2 py-0.5 text-[10px] font-black", isDecisionApplied ? "bg-emerald-200 text-emerald-900" : "bg-cyan-200 text-cyan-900"].join(" ")}>{isDecisionApplied ? "REORDERING" : "PAUSED"}</span>
                )}
              </div>
              <p className="mt-1 max-h-44 overflow-y-auto whitespace-pre-line text-sm leading-6 text-slate-800">{response.answer}</p>
            </div>

            {(isDecisionPrompt || isDecisionApplied) && (
              <div className="mt-3 grid grid-cols-3 gap-1.5 text-[11px] font-semibold">
                <StatusPill active label="작업 정지" />
                <StatusPill active={isDecisionApplied} label="답변 반영" />
                <StatusPill active={isDecisionApplied} label="다음 소작업 준비" />
              </div>
            )}

            {isDecisionApplied && (
              <div className="mt-2 text-[11px] font-semibold text-fuchsia-700">
                협의창이 닫히기 전까지 작업상세창과 작업실은 현재 소작업에 고정됩니다.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusPill({ label, active }: { label: string; active: boolean }) {
  return (
    <span className={["rounded-full border px-2 py-1 text-center", active ? "border-emerald-300 bg-emerald-100 text-emerald-900" : "border-slate-200 bg-white text-slate-500"].join(" ")}>{label}</span>
  );
}

function buildDecisionPromptMessage(prompt: ActiveQuestionPrompt) {
  return `현재 소작업: ${prompt.taskTitle}
세부 작업: ${prompt.internalStepTitle}

이 판단이 끝날 때까지 작업상세창과 작업실은 현재 소작업에 고정됩니다.
AI가 임의로 다음 단계로 넘어가지 않고, 사용자의 기준을 받은 뒤 검색식·후보 표·근거원장·다음 산출물을 재정렬합니다.

하단 입력창에 답변하면 이 소작업의 처리 기준으로 반영합니다.`;
}

function buildAppliedDecisionMessage(answer: string, prompt?: ActiveQuestionPrompt | null) {
  const stepTitle = prompt?.internalStepTitle ?? "현재 세부 작업";
  return `사용자 기준을 ${stepTitle}에 반영합니다.

1. 입력 기준 수신
- ${answer}

2. 작업 재정렬
- 검색식 또는 계산 조건을 사용자 기준에 맞게 다시 좁힙니다.
- 후보 표의 우선순위를 다시 정리합니다.
- 근거원장에 사용자 판단 기준을 남깁니다.

3. 다음 이동 조건
- 이 반영 작업이 끝난 뒤 현재 작업실을 닫고 작업상세창의 다음 내부 소작업으로 이동합니다.`;
}

export function buildAssistantResponse(
  question: string,
  project: Project,
  candidates: Candidate[],
  docxArtifacts: Artifact[],
): AssistantResponse {
  const normalized = question.toLowerCase();

  if (includesAny(normalized, ["왜 있는", "뭐 하는", "뭐하는", "기능", "설명", "플랫폼", "너는", "무엇"])) {
    return {
      question,
      answer:
        "저는 캔히로직 IP 플랫폼의 작업 안내 AI입니다. 이 플랫폼은 특허망 분석, 특허 공백 후보 선별, 등록가능성 기반 명세서 생성, 기술거래·매각 자료 생성을 하나의 흐름으로 연결합니다. 아이디어가 없으면 AI 추천 바람에서 시작하고, 아이디어가 있으면 개인 아이디어 있음에서 시작하며, 이미 명세서가 있으면 출원 명세서 업로드에서 시작할 수 있습니다.",
    };
  }

  if (includesAny(normalized, ["처음", "시작", "아이디어가 없", "아이디어 없"])) {
    return {
      question,
      relatedStageId: "stage-1",
      relatedTaskId: "stage-1-task-4",
      answer:
        "처음 사용자는 가진 자료 수준에 따라 시작하면 됩니다. 아이디어가 없으면 AI 추천 바람에서 Stage 1 특허 공백 후보 선별부터 시작합니다. 구체적인 아이디어가 있으면 개인 아이디어 있음으로 Stage 3 명세서 생성 흐름으로 이동합니다.",
    };
  }

  if (includesAny(normalized, ["stage 1", "스테이지 1", "1단계"])) {
    return { question, relatedStageId: "stage-1", relatedTaskId: "stage-1-task-6", answer: "Stage 1은 특허 공백 지도 생성 단계입니다. 정책문서, 공공발주, 기업출원 동향, 국내외 특허문헌을 비교해서 정책 수요는 강하지만 특허밀도가 낮은 영역을 찾습니다." };
  }
  if (includesAny(normalized, ["stage 2", "스테이지 2", "2단계"])) {
    return { question, relatedStageId: "stage-2", relatedTaskId: "stage-2-task-12", answer: "Stage 2는 후보 랭킹·출원 포트폴리오 단계입니다. 후보 데이터 객체, 청구항 충돌도, 한국 적용 공백 벡터, 우선순위 점수를 기준으로 후보를 정렬합니다." };
  }
  if (includesAny(normalized, ["stage 3", "스테이지 3", "3단계", "명세서"])) {
    return { question, relatedStageId: "stage-3", relatedTaskId: "stage-3-task-23", answer: "Stage 3은 등록가능성 기반 명세서 생성 단계입니다. 선택 후보나 사용자의 아이디어를 청구항 트리, 기술문제, 해결수단, 구성요소로 구조화하고 DOCX 명세서 패키지로 연결합니다." };
  }
  if (includesAny(normalized, ["stage 4", "스테이지 4", "4단계", "기술거래", "매각"])) {
    return { question, relatedStageId: "stage-4", relatedTaskId: "stage-4-task-18", answer: "Stage 4는 기술거래·매각 자료 생성 단계입니다. 출원 자료를 기반으로 공개 가능 정보와 보호 정보를 나누고, 비기밀 제안서, 기술거래 요약자료, 타깃 기업 리스트를 만듭니다." };
  }
  if (includesAny(normalized, ["rqi", "등록가능성", "품질지수"])) {
    return { question, relatedStageId: "stage-3", relatedTaskId: "stage-3-task-23", answer: "RQI는 Registration Quality Index입니다. 청구항 명확성, 상세한 설명 뒷받침도, 선행기술 비침해도, 신규성·진보성 방어력을 합산해 등록가능성을 0-100으로 표시합니다." };
  }
  if (includesAny(normalized, ["근거원장", "evidence", "ledger"])) {
    return { question, answer: `근거원장은 결과 재현을 위한 기록입니다. 프로젝트 ID, 후보 ID, 단계, 출처, 데이터 기준일(${project.dataSnapshotDate}), 모델 버전(${project.modelVersion}), 프롬프트 버전을 함께 보관합니다.` };
  }
  if (includesAny(normalized, ["10/137", "137", "후보"])) {
    return { question, relatedStageId: "stage-2", relatedTaskId: "stage-2-task-12", answer: "10/137은 전체 후보군 137개 중 현재 우선 검토 대상으로 상위 10개만 보여준다는 뜻입니다. 후보 snapshot 기준으로 나머지 후보도 다시 조회할 수 있습니다." };
  }
  if (includesAny(normalized, ["docx", "다운로드", "산출물"])) {
    const names = docxArtifacts.map((artifact) => artifact.name).join(", ");
    return { question, answer: `현재 다운로드 가능한 주요 DOCX는 ${names}입니다. 주요 문서는 DOCX를 필수로 두고 PDF, JSON, CSV, TXT가 보조 산출물로 붙습니다.` };
  }
  if (includesAny(normalized, ["지난번", "나머지", "출원하지", "후보 이력"])) {
    const remaining = candidates.filter((candidate) => !candidate.filed);
    return { question, relatedStageId: "stage-2", answer: `기존 project snapshot을 조회했습니다. 출원 완료 표시 후보를 제외한 남은 후보는 ${remaining.length}개입니다. 데이터 기준일: ${project.dataSnapshotDate}.` };
  }
  if (includesAny(normalized, ["ipc", "cpc"])) {
    return { question, relatedStageId: "stage-1", relatedTaskId: "stage-1-task-5", answer: "IPC/CPC 후보 생성은 발명 분야와 기술수단을 국제 특허분류 후보로 좁히는 작업입니다. 이후 검색식, 선행문헌 조사, 특허밀도 산출의 기준으로 사용합니다." };
  }
  if (includesAny(normalized, ["특허", "명세", "출원", "청구항", "검색식", "승인", "stage"])) {
    return { question, answer: "이 콘솔은 현재 프로젝트의 snapshot, candidate snapshot, evidence ledger, artifact metadata를 기준으로 플랫폼 내부 작업을 안내합니다." };
  }
  return { question, answer: "이 콘솔은 캔히로직 IP 플랫폼 내부 작업 전용입니다. 특허망 분석, 후보 선별, 명세서 생성, 기술거래 자료 생성과 관련된 질문만 처리합니다." };
}

function includesAny(text: string, keywords: string[]) {
  return keywords.some((keyword) => text.includes(keyword.toLowerCase()));
}
