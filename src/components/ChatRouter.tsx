import { Send, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Artifact, Candidate, Project } from "../types/workflow";

export interface AssistantResponse {
  question: string;
  answer: string;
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
      setInput("");
      window.requestAnimationFrame(resizeInput);
      return;
    }

    onAssistantQuestion(
      buildAssistantResponse(trimmed, project, candidates, docxArtifacts),
    );
    setInput("");
    window.requestAnimationFrame(resizeInput);
  };

  useEffect(() => {
    if (!waitingForWorkAnswer) return;
    if (walkthroughMode) return;

    textareaRef.current?.focus({ preventScroll: true });
    window.requestAnimationFrame(resizeInput);
  }, [waitingForWorkAnswer, walkthroughMode, activeQuestionPrompt?.internalStepId]);

  const displayedValue =
    input ||
    (walkthroughMode
      ? walkthroughInputText ?? activeQuestionPrompt?.scriptedAnswer ?? capturePrompt
      : "");
  const placeholder = waitingForWorkAnswer
    ? "\u0041\u0049 \uc9c8\ubb38\uc5d0 \ub2f5\ubcc0\ud558\uc138\uc694. \uc608: \uad6d\ub0b4 \uc801\uc6a9 \uac00\ub2a5\uc131\uacfc \ub4f1\ub85d\uac00\ub2a5\uc131\uc744 \uc6b0\uc120\ud574 \uc881\ud600\uc918."
    : "\ud2b9\ud5c8\ud654\ud558\uace0 \uc2f6\uc740 \ubd84\uc57c\ub098 \uc544\uc774\ub514\uc5b4\ub97c \uc785\ub825\ud558\uc138\uc694.";

  return (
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
          AI 질문 답변 대기 · 아래 입력창 답변이 현재 작업에 반영됩니다.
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
  );
}

export function buildAssistantResponse(
  question: string,
  project: Project,
  candidates: Candidate[],
  docxArtifacts: Artifact[],
): AssistantResponse {
  const normalized = question.toLowerCase();

  if (
    includesAny(normalized, [
      "왜 있는",
      "뭐 하는",
      "뭐하는",
      "기능",
      "설명",
      "플랫폼",
      "너는",
      "무엇",
    ])
  ) {
    return {
      question,
      answer:
        "저는 캔히로직 IP 플랫폼의 작업 안내 AI입니다. 이 플랫폼은 특허망 분석, 특허 공백 후보 선별, 등록가능성 기반 명세서 생성, 기술거래·매각 자료 생성을 하나의 흐름으로 연결합니다. 아이디어가 없으면 AI 추천 바람에서 시작하고, 아이디어가 있으면 개인 아이디어 있음에서 시작하며, 이미 명세서가 있으면 출원 명세서 업로드에서 시작할 수 있습니다.\n\n이 플랫폼은 4단계로 작동합니다. Stage 1은 정책·공공발주·기업출원 신호와 특허밀도를 비교해 특허 공백 지도를 생성합니다. Stage 2는 후보 데이터 객체를 만들고 청구항 충돌도, 한국 적용 공백 벡터, 우선순위 점수를 기준으로 후보를 정렬합니다. Stage 3은 선택 후보를 등록가능성 중심의 명세서 구조로 변환합니다. Stage 4는 비기밀 제안서, 기술거래 요약자료, 라이선싱·매각 검토자료를 생성합니다.",
    };
  }

  if (includesAny(normalized, ["처음", "시작", "아이디어가 없", "아이디어 없"])) {
    return {
      question,
      relatedStageId: "stage-1",
      relatedTaskId: "stage-1-task-4",
      answer:
        "처음 사용자는 현재 가진 자료의 수준에 따라 시작하면 됩니다. 아이디어가 없으면 AI 추천 바람을 눌러 Stage 1 특허 공백 후보 선별부터 시작합니다. 이미 구체적인 아이디어가 있으면 개인 아이디어 있음을 눌러 Stage 3 명세서 생성 흐름으로 이동합니다. 이미 명세서나 출원 초안이 있으면 출원 명세서 업로드를 눌러 Stage 4 기술거래·매각 자료 생성으로 이어갈 수 있습니다.",
    };
  }

  if (includesAny(normalized, ["stage 1", "스테이지 1", "1단계"])) {
    return {
      question,
      relatedStageId: "stage-1",
      relatedTaskId: "stage-1-task-6",
      answer:
        "Stage 1은 특허 공백 지도 생성 단계입니다. 정책문서, 공공발주, 실증사업, 기업출원 동향, 국내외 특허문헌을 비교해서 정책 수요는 강하지만 특허밀도가 낮은 영역을 찾습니다. 이 단계에서 검색식, IPC/CPC 후보, 정책 신호, 특허밀도, 근거 리포트가 만들어집니다.",
    };
  }

  if (includesAny(normalized, ["stage 2", "스테이지 2", "2단계"])) {
    return {
      question,
      relatedStageId: "stage-2",
      relatedTaskId: "stage-2-task-12",
      answer:
        "Stage 2는 후보 랭킹·출원 포트폴리오 단계입니다. Stage 1에서 나온 공백 영역을 후보 데이터 객체로 만들고, 청구항 충돌도, 한국 적용 공백 벡터, 정책 신호, 특허밀도 위험, 기술거래 가능성을 합산해 우선순위를 정합니다. 여기서 10/137 같은 후보 선별 결과가 표시됩니다.",
    };
  }

  if (includesAny(normalized, ["stage 3", "스테이지 3", "3단계", "명세서"])) {
    return {
      question,
      relatedStageId: "stage-3",
      relatedTaskId: "stage-3-task-23",
      answer:
        "Stage 3은 등록가능성 기반 명세서 생성 단계입니다. 선택된 후보나 사용자의 아이디어를 청구항 트리, 전역 심볼 테이블, 기술문제, 해결수단, 구성요소로 구조화하고 RQI와 보정위험을 점검해 DOCX 명세서 패키지로 연결합니다.",
    };
  }

  if (includesAny(normalized, ["stage 4", "스테이지 4", "4단계", "기술거래", "매각"])) {
    return {
      question,
      relatedStageId: "stage-4",
      relatedTaskId: "stage-4-task-18",
      answer:
        "Stage 4는 기술거래·매각 자료 생성 단계입니다. 명세서나 출원 자료를 기반으로 공개 가능한 정보와 NDA가 필요한 정보를 나누고, 비기밀 1페이지 제안서, 기술거래 요약자료, 타깃 기업 리스트, 라이선싱·양도 검토자료를 만듭니다.",
    };
  }

  if (includesAny(normalized, ["rqi", "등록가능성", "품질지수"])) {
    return {
      question,
      relatedStageId: "stage-3",
      relatedTaskId: "stage-3-task-23",
      answer:
        "RQI는 Registration Quality Index입니다. 청구항 명확성, 상세한 설명 뒷받침도, 선행기술 비침해도, 신규성·진보성 방어력을 합산해 등록가능성을 0-100으로 표시합니다. 이 플랫폼에서는 Stage 3의 등록가능성 품질지수 산출 작업에서 RQI와 보정위험을 함께 보여줍니다.",
    };
  }

  if (includesAny(normalized, ["근거원장", "evidence", "ledger"])) {
    return {
      question,
      answer: `근거원장은 결과 재현을 위한 기록입니다. 프로젝트 ID, 후보 ID, 단계, 출처, 데이터 기준일(${project.dataSnapshotDate}), 모델 버전(${project.modelVersion}), 프롬프트 버전(${project.promptVersion})을 함께 보관합니다. 나중에 실제 API가 붙으면 LLM 기억이 아니라 evidence ledger와 snapshot을 조회해 답합니다.`,
    };
  }

  if (includesAny(normalized, ["10/137", "137", "후보"])) {
    return {
      question,
      relatedStageId: "stage-2",
      relatedTaskId: "stage-2-task-12",
      answer:
        "10/137은 전체 후보군 137개 중 현재 우선 검토 대상으로 상위 10개만 보여준다는 뜻입니다. Stage 2는 후보 데이터 객체, 청구항 충돌도, 한국 적용 공백 벡터, 우선순위 점수를 기준으로 후보를 정렬합니다. 일부 후보가 이미 출원 표시되어 있고, 나머지 후보는 candidate snapshot 기준으로 다시 조회할 수 있습니다.",
    };
  }

  if (includesAny(normalized, ["특허출원", "특허 출원", "특허망", "특허가", "반영"])) {
    return {
      question,
      answer:
        "이 플랫폼은 특허망 분석 특허와 명세서 자동화 특허의 처리 흐름을 제품 화면으로 구현하는 작업 플랫폼입니다. 현재 화면은 준비된 데이터 계약을 사용하며, 최종 플랫폼에서는 정책문서, 공공발주 정보, 규제문서, 기업출원 동향, 국내외 특허문헌, 청구항 구성요소, 한국 적용 공백 벡터, 근거원장, 점수모델 버전을 실제 데이터로 처리하는 구조로 확장됩니다.",
    };
  }

  if (includesAny(normalized, ["docx", "다운로드", "산출물"])) {
    const names = docxArtifacts.map((artifact) => artifact.name).join(", ");
    return {
      question,
      answer: `현재 다운로드 가능한 주요 DOCX는 ${names}입니다. 주요 문서는 DOCX를 필수로 두고 PDF, JSON, CSV, TXT가 보조 산출물로 붙습니다.`,
    };
  }

  if (includesAny(normalized, ["지난번", "나머지", "출원하지", "후보 이력"])) {
    const remaining = candidates.filter((candidate) => !candidate.filed);
    const list = remaining
      .map(
        (candidate) =>
          `${candidate.rank}. ${candidate.name}(${candidate.id}, 출원가치 ${candidate.filingValueScore})`,
      )
      .join("\n");

    return {
      question,
      relatedStageId: "stage-2",
      answer: `기존 project snapshot을 조회했습니다: ${project.title}.\n출원 완료 표시 후보를 제외한 남은 후보는 ${remaining.length}개입니다.\n\n${list}\n\n데이터 기준일: ${project.dataSnapshotDate}\n점수모델: ${project.modelVersion}\n선택지: 기존 결과 보기 또는 최신 기준 재분석.`,
    };
  }

  if (includesAny(normalized, ["ipc", "cpc"])) {
    return {
      question,
      relatedStageId: "stage-1",
      relatedTaskId: "stage-1-task-5",
      answer:
        "IPC/CPC 후보 생성은 발명 분야와 기술수단을 국제 특허분류 후보로 좁히는 작업입니다. 이후 검색식, 선행문헌 조사, 특허밀도 산출의 기준으로 사용합니다.",
    };
  }

  if (
    includesAny(normalized, [
      "특허",
      "명세",
      "출원",
      "청구항",
      "검색식",
      "승인",
      "stage",
    ])
  ) {
    return {
      question,
      answer:
        "이 콘솔은 현재 프로젝트의 snapshot, candidate snapshot, evidence ledger, artifact metadata를 기준으로 플랫폼 내부 작업을 안내합니다.",
    };
  }

  return {
    question,
    answer:
      "이 콘솔은 캔히로직 IP 플랫폼 내부 작업 전용입니다. 특허망 분석, 후보 선별, 명세서 생성, 기술거래 자료 생성과 관련된 질문만 처리합니다.",
  };
}

function includesAny(text: string, keywords: string[]) {
  return keywords.some((keyword) => text.includes(keyword.toLowerCase()));
}

