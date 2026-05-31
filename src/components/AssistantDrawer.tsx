import { useRef, useState } from "react";
import { Bot, ExternalLink, Send, X } from "lucide-react";
import type { WorkflowStage, WorkflowTask } from "../types/workflow";

export interface AssistantMessage {
  role: "user" | "assistant";
  content: string;
  relatedStageId?: string;
  relatedTaskId?: string;
}

interface AssistantDrawerProps {
  messages: AssistantMessage[];
  relatedStage?: WorkflowStage;
  relatedTask?: WorkflowTask;
  drawerOpen: boolean;
  onClose: () => void;
  onAsk: (question: string) => void;
  onFocusStage: (stageId: string) => void;
  onFocusTask: (taskId: string) => void;
}

export function AssistantDrawer({
  messages,
  relatedStage,
  relatedTask,
  drawerOpen,
  onClose,
  onAsk,
  onFocusStage,
  onFocusTask,
}: AssistantDrawerProps) {
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  if (!drawerOpen) {
    return null;
  }

  const resizeInput = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "0px";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
  };

  const submit = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    onAsk(trimmed);
    setInput("");
    window.requestAnimationFrame(resizeInput);
  };

  return (
    <aside
      data-interactive-zone="assistant-drawer"
      className="fixed right-4 top-4 z-50 flex max-h-[calc(100vh-2rem)] w-[min(480px,calc(100vw-2rem))] flex-col rounded-lg border border-teal-200/35 bg-slate-950/94 p-4 shadow-[0_0_0_1px_rgba(45,212,191,0.2),0_0_42px_rgba(45,212,191,0.24)] backdrop-blur-xl"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 text-xs text-teal-100/75">
            <Bot className="h-3.5 w-3.5" />
            Assistant Conversation Popup
          </p>
          <h2 className="mt-1 text-lg font-semibold text-white">플랫폼 AI 안내</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-white/10 bg-white/[0.04] p-1.5 text-slate-300 transition hover:border-teal-200/35 hover:text-teal-50"
          aria-label="Close assistant drawer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-auto pr-1">
        {messages.map((message, index) => (
          <section
            key={`${message.role}-${index}-${message.content.slice(0, 24)}`}
            className={[
              "rounded-md border p-3",
              message.role === "user"
                ? "border-teal-200/15 bg-teal-300/[0.06]"
                : "border-white/10 bg-black/24",
            ].join(" ")}
          >
            <div className="text-xs text-slate-400">
              {message.role === "user" ? "사용자 질문" : "플랫폼 AI"}
            </div>
            <div className="mt-2 space-y-3 text-sm leading-6 text-slate-100">
              {message.content.split("\n").map((paragraph) =>
                paragraph.trim() ? <p key={paragraph}>{paragraph}</p> : null,
              )}
            </div>
          </section>
        ))}
      </div>

      {(relatedStage || relatedTask) && (
        <section className="mt-3 rounded-md border border-cyan-200/15 bg-cyan-300/[0.055] p-3">
          <div className="text-xs text-cyan-100/65">관련 위치</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {relatedStage && (
              <button
                type="button"
                onClick={() => onFocusStage(relatedStage.id)}
                className="inline-flex items-center gap-1.5 rounded-md border border-cyan-200/25 bg-cyan-300/10 px-2.5 py-1.5 text-xs text-cyan-50 transition hover:border-cyan-100/45"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Stage {relatedStage.order} / {relatedStage.title}
              </button>
            )}
            {relatedTask && (
              <button
                type="button"
                onClick={() => onFocusTask(relatedTask.id)}
                className="inline-flex items-center gap-1.5 rounded-md border border-teal-200/25 bg-teal-300/10 px-2.5 py-1.5 text-xs text-teal-50 transition hover:border-teal-100/45"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {relatedTask.name}
              </button>
            )}
          </div>
        </section>
      )}

      <div className="mt-3 grid gap-2 border-t border-white/10 pt-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <textarea
          ref={textareaRef}
          value={input}
          rows={1}
          onChange={(event) => {
            setInput(event.target.value);
            window.requestAnimationFrame(resizeInput);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
          placeholder="추가로 궁금한 내용을 입력하세요."
          className="max-h-28 min-h-10 resize-none overflow-y-auto rounded-md border border-teal-200/25 bg-black/35 px-3 py-2.5 text-sm leading-5 text-teal-50 outline-none placeholder:text-teal-100/45"
        />
        <button
          type="button"
          onClick={submit}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-teal-100/45 bg-teal-300/15 px-3 text-sm text-teal-50"
        >
          <Send className="h-4 w-4" />
          전송
        </button>
      </div>
    </aside>
  );
}
