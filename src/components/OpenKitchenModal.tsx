import { ArrowRight, Bot, CheckCircle2, Database, FileStack, Search, X } from "lucide-react";

type OutputTable = { title: string; columns: string[]; rows: Array<Array<string | number>> };
type FormulaBlock = { title: string; expression: string; result: string };
export type OpenKitchenScene = "search" | "calculate" | "draft" | "package";
export type OpenKitchenStep = { id: string; title: string; purpose: string; status: string; detail: string; visibleWork?: string[]; tables?: OutputTable[]; formulas?: FormulaBlock[]; outputSummary?: string };
interface OpenKitchenModalProps { open: boolean; step: OpenKitchenStep | null; answer?: string; waitingForAnswer?: boolean; onClose: () => void }

export function OpenKitchenModal({ open, step, answer, waitingForAnswer = false, onClose }: OpenKitchenModalProps) {
  if (!open || !step) return null;
  const scene = inferOpenKitchenScene(step);
  const hasAnswer = Boolean(answer);
  const title = getOpenKitchenTitle(step, scene);
  return (
    <div className="fixed inset-0 z-[120] pointer-events-auto" data-interactive-zone="open-kitchen">
      <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-[3px]" aria-hidden="true" />
      <section className="absolute inset-x-4 top-[5vh] mx-auto flex max-h-[88vh] max-w-[1280px] flex-col overflow-hidden rounded-[30px] border-2 border-fuchsia-300/85 bg-[#160022] text-cyan-50 shadow-[0_44px_180px_rgba(88,28,135,0.88),0_0_120px_rgba(217,70,239,0.55)]">
        <header className="border-b border-fuchsia-200/25 bg-gradient-to-r from-fuchsia-500/35 via-cyan-400/18 to-blue-600/22 px-5 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-cyan-100/60 bg-cyan-100 text-[#160022] shadow-[0_0_38px_rgba(34,211,238,0.5)]"><Search className="h-7 w-7" /></div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-fuchsia-100/40 bg-fuchsia-200/14 px-3 py-1 text-[11px] font-black uppercase tracking-[0.22em] text-fuchsia-50">OPEN KITCHEN · AI ENGINE ROOM</span>
                  <span className="rounded-full border border-amber-300/50 bg-amber-300/14 px-2.5 py-1 text-xs font-black text-amber-50">작업상세창 일시정지</span>
                  <span className="rounded-full border border-emerald-300/40 bg-emerald-300/12 px-2.5 py-1 text-xs font-bold text-emerald-100">{hasAnswer ? "답변 반영 중" : waitingForAnswer ? "사용자 판단 대기" : "소작업 처리 중"}</span>
                </div>
                <h2 className="mt-2 text-2xl font-black text-white">{title}</h2>
                <p className="mt-1 text-sm leading-6 text-fuchsia-50/78">이 창이 열려 있는 동안 뒤의 작업상세창은 진행하지 않고, 현재 소작업의 검색·정리·연산·사용자 판단만 처리합니다.</p>
              </div>
            </div>
            <button type="button" onClick={onClose} className="rounded-xl border border-fuchsia-100/40 bg-white/10 px-3 py-2 text-xs font-semibold text-fuchsia-50 transition hover:bg-white/18" aria-label="Close Open Kitchen workspace"><X className="h-4 w-4" /></button>
          </div>
        </header>
        <div className="overflow-y-auto p-5">
          <RobotSpeech scene={scene} step={step} waitingForAnswer={waitingForAnswer} hasAnswer={hasAnswer} answer={answer} />
          <div className="mt-4 grid gap-4 lg:grid-cols-[230px_minmax(0,1fr)_280px]">
            <ActivityRail scene={scene} waitingForAnswer={waitingForAnswer} hasAnswer={hasAnswer} />
            <main className="min-w-0 rounded-2xl border border-fuchsia-200/25 bg-slate-950/72 p-4">
              <Summary step={step} scene={scene} waitingForAnswer={waitingForAnswer} hasAnswer={hasAnswer} />
              <div className="mt-4">{scene === "search" ? <SearchScene hasAnswer={hasAnswer} /> : scene === "calculate" ? <CalculateScene hasAnswer={hasAnswer} /> : scene === "draft" ? <DraftScene hasAnswer={hasAnswer} /> : <PackageScene hasAnswer={hasAnswer} />}</div>
            </main>
            <EvidencePanel scene={scene} step={step} hasAnswer={hasAnswer} waitingForAnswer={waitingForAnswer} />
          </div>
          {waitingForAnswer && <div className="mt-4 rounded-2xl border border-amber-300/80 bg-amber-100 px-4 py-3 text-xs text-amber-950"><b>사용자 판단 대기</b><p className="mt-1">하단 입력창에 답변하면 현재 소작업의 처리 기준에 반영됩니다.</p></div>}
          {answer && <Reflection answer={answer} scene={scene} step={step} />}
          <div className="mt-4 rounded-2xl border border-fuchsia-100/20 bg-fuchsia-300/10 px-4 py-3 text-xs text-fuchsia-50"><div className="flex flex-wrap items-center gap-2 font-semibold"><Bot className="h-4 w-4" />AI 작업 <ArrowRight className="h-3.5 w-3.5" /> 사용자 판단 <ArrowRight className="h-3.5 w-3.5" /> 조건 반영 <ArrowRight className="h-3.5 w-3.5" /> 팝업 닫힘 후 다음 소작업</div></div>
        </div>
      </section>
    </div>
  );
}

function RobotSpeech({ scene, step, waitingForAnswer, hasAnswer, answer }: { scene: OpenKitchenScene; step: OpenKitchenStep; waitingForAnswer: boolean; hasAnswer: boolean; answer?: string }) {
  const body = waitingForAnswer ? "이 소작업의 결과를 확정하기 전에 사용자 기준을 확인해야 합니다. 하단 입력창에 답하면 그 기준으로 표와 근거원장을 다시 정렬합니다." : hasAnswer ? `답변: ${answer}\n이 기준을 적용해 검색 결과, 계산표, 근거원장, 다음 산출물의 우선순위를 갱신합니다.` : `현재 ${sceneLabel(scene)} 단계에서 ${step.title} 소작업을 처리하고 있습니다. 지금은 작업상세창이 아니라 이 엔진실이 주도권을 갖습니다.`;
  return <section className="rounded-[24px] border border-fuchsia-200/45 bg-gradient-to-r from-white via-fuchsia-50 to-cyan-50 p-4 text-slate-950 shadow-[0_0_42px_rgba(217,70,239,0.32)]"><div className="flex gap-4"><div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[22px] border-2 border-fuchsia-300 bg-slate-950 text-cyan-100"><Bot className="h-8 w-8" /></div><div><div className="inline-flex rounded-full bg-slate-950 px-3 py-1 text-[11px] font-black tracking-[0.18em] text-cyan-100">AI CO-PILOT SPEAKS</div><div className="mt-3 rounded-2xl border border-slate-200 bg-white/90 px-4 py-3"><b>{waitingForAnswer ? "사용자 판단이 필요한 지점입니다." : hasAnswer ? "답변을 반영했습니다." : "AI가 현재 소작업을 처리 중입니다."}</b><p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-800">{body}</p></div></div></div></section>;
}
function Summary({ step, scene, waitingForAnswer, hasAnswer }: { step: OpenKitchenStep; scene: OpenKitchenScene; waitingForAnswer: boolean; hasAnswer: boolean }) { return <section className="grid gap-2 rounded-2xl border border-cyan-200/20 bg-white/[0.07] p-3 text-xs md:grid-cols-4"><Tile label="현재 소작업" value={step.title} /><Tile label="현재 상태" value={hasAnswer ? "답변 반영 중" : waitingForAnswer ? "판단 대기" : sceneLabel(scene)} /><Tile label="주도권" value="Open Kitchen" /><Tile label="닫힌 후 이동" value={nextAfter(scene)} /></section>; }
function Tile({ label, value }: { label: string; value: string }) { return <div className="rounded-xl border border-cyan-200/20 bg-cyan-300/10 px-3 py-2"><div className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-70">{label}</div><div className="mt-1 font-black leading-5">{value}</div></div>; }
function ActivityRail({ scene, waitingForAnswer, hasAnswer }: { scene: OpenKitchenScene; waitingForAnswer: boolean; hasAnswer: boolean }) { return <aside className="rounded-2xl border border-fuchsia-100/20 bg-black/34 p-3 text-xs"><div className="mb-3 font-black text-fuchsia-100">Open Kitchen 내부 로그</div>{logs(scene, waitingForAnswer, hasAnswer).map((x) => <div key={x} className="mb-2 rounded-xl border border-amber-300/25 bg-amber-300/10 px-2 py-2 text-amber-50"><b>{x}</b></div>)}</aside>; }
function SearchScene({ hasAnswer }: { hasAnswer: boolean }) { return <div className="grid gap-3"><div className="rounded-2xl border border-cyan-200/18 bg-slate-950 p-3"><div className="mb-2 flex gap-1.5 text-[11px] font-bold">{["KIPRIS", "Google Patents", "USPTO", "Espacenet", "J-PlatPat"].map((t) => <span key={t} className="rounded-t-md border border-cyan-200/25 bg-cyan-300/10 px-2 py-1 text-cyan-50">{t}</span>)}</div><div className="rounded-xl border border-cyan-100/20 bg-cyan-50 px-3 py-2 font-mono text-xs leading-5 text-slate-950">{hasAnswer ? '("도심항공교통" OR "UAM") AND ("착륙 순서" OR "슬롯 배정") -game -toy' : '("urban air mobility" OR "UAM" OR "vertiport") AND ("landing sequence" OR "slot allocation")'}</div></div><Table title="문헌 후보 표" columns={["문헌번호", "출원인", "국가", "관련도", "처리 방향"]} rows={hasAnswer ? [["KR20230098765A", "한국항공기술원", "KR", 94, "우선 검토"], ["US20240123456A1", "Aero Mobility Inc.", "US", 86, "보조 근거"]] : [["US20240123456A1", "Aero Mobility Inc.", "US", 91, "대표 후보"], ["KR20230098765A", "한국항공기술원", "KR", 88, "대표 후보"]]} /></div>; }
function CalculateScene({ hasAnswer }: { hasAnswer: boolean }) { return <Table title="항목별 점수표" columns={["항목", "값", "가중치", "반영 점수"]} rows={[["정책 신호", hasAnswer ? 90 : 88, "0.25", hasAnswer ? 23 : 22], ["청구항 비충돌", hasAnswer ? 72 : 68, "0.25", hasAnswer ? 18 : 17], ["최종 출원가치", hasAnswer ? 86 : 83, "1.00", hasAnswer ? 86 : 83]]} />; }
function DraftScene({ hasAnswer }: { hasAnswer: boolean }) { return <Table title="명세서 구조화 초안" columns={["필드", "내용", "상태"]} rows={[["기술문제", "착륙 순서·슬롯 배정 책임 기록 불안정", "작성"], ["독립항", hasAnswer ? "넓은 시스템 권리범위 유지" : "시스템 청구항 초안", hasAnswer ? "반영" : "초안"]]} />; }
function PackageScene({ hasAnswer }: { hasAnswer: boolean }) { return <Table title="기술거래 패키지" columns={["산출물", "형식", "상태"]} rows={[["비기밀 1페이지 제안서", "DOCX", hasAnswer ? "구조 갱신" : "준비"], ["근거원장 요약", "JSON", hasAnswer ? "판단 기준 저장" : "대기"]]} />; }
function EvidencePanel({ scene, step, hasAnswer, waitingForAnswer }: { scene: OpenKitchenScene; step: OpenKitchenStep; hasAnswer: boolean; waitingForAnswer: boolean }) { return <aside className="rounded-2xl border border-fuchsia-100/20 bg-black/34 p-3 text-xs"><div className="mb-3 flex items-center gap-2 font-black text-fuchsia-100"><Database className="h-4 w-4" />근거·산출 패널</div><Info label="근거원장" value={`ledger-${step.id}`} /><Info label="작업 상태" value={hasAnswer ? "사용자 기준 저장" : waitingForAnswer ? "판단 대기" : sceneLabel(scene)} /><Info label="주요 산출물" value="표·DOCX·JSON" /></aside>; }
function Info({ label, value }: { label: string; value: string }) { return <div className="mb-2 rounded-xl border border-fuchsia-100/14 bg-white/[0.05] px-2 py-2"><div className="text-[10px] font-bold text-fuchsia-100/55">{label}</div><div className="mt-1 font-semibold text-fuchsia-50">{value}</div></div>; }
function Reflection({ answer, scene }: { answer: string; scene: OpenKitchenScene; step: OpenKitchenStep }) { return <div className="mt-4 rounded-2xl border border-emerald-300/80 bg-emerald-100 px-4 py-3 text-xs text-emerald-950"><b>사용자 의도 반영 완료</b><p className="mt-2">{answer}</p><ul className="mt-2 grid gap-1"><li>조건 반영</li><li>표와 근거원장 갱신</li><li>{nextAfter(scene)}</li></ul></div>; }
function Table({ title, columns, rows }: OutputTable) { return <div className="overflow-hidden rounded-2xl border border-cyan-200/16 bg-white/[0.05] text-xs"><div className="border-b border-cyan-200/12 px-3 py-2 font-black text-white">{title}</div><table className="min-w-full"><thead><tr className="bg-cyan-300/8 text-cyan-100/70">{columns.map((c) => <th key={c} className="px-3 py-2 text-left">{c}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i} className="border-t border-cyan-200/10">{r.map((c, j) => <td key={j} className="px-3 py-2 text-cyan-50/86">{c}</td>)}</tr>)}</tbody></table></div>; }
function logs(scene: OpenKitchenScene, waiting: boolean, answered: boolean) { if (answered) return ["사용자 판단 수신", "조건 재정렬", "결과 갱신", "다음 소작업 준비"]; if (waiting) return ["자료 정리 완료", "사용자 판단 확인", "답변 대기"]; return scene === "search" ? ["검색식 생성", "자료 소스 연결", "문헌 후보 수집"] : ["입력값 정리", "중간 결과 생성", "검증 포인트 확인"]; }
function sceneLabel(scene: OpenKitchenScene) { return { search: "문헌 검색", calculate: "점수 계산", draft: "초안 구성", package: "거래자료 구성" }[scene]; }
function nextAfter(scene: OpenKitchenScene) { return { search: "다음 문헌 정렬 소작업", calculate: "후보 랭킹 갱신", draft: "RQI 검증", package: "외부 전달 전 검증" }[scene]; }
function getOpenKitchenTitle(step: OpenKitchenStep, scene: OpenKitchenScene) { return `${step.title} · ${sceneLabel(scene)} 작업실`; }
function inferOpenKitchenScene(step: OpenKitchenStep): OpenKitchenScene { const text = `${step.id} ${step.title} ${step.purpose} ${step.detail}`.toLowerCase(); if (["ko-query", "en-query", "ipc-cpc", "kipris", "google-patents", "uspto", "espacenet", "jplatpat", "literature-candidates", "search-intent-check", "family-normalize", "representative-claim", "evidence-ledger"].includes(step.id)) return "search"; if (["점수", "산출", "계산", "랭킹", "score", "rqi"].some((k) => text.includes(k))) return "calculate"; if (["청구항", "명세서", "기술문제", "해결수단", "초안", "claim", "draft"].some((k) => text.includes(k))) return "draft"; if (["제안서", "기술거래", "매각", "패키지", "다운로드", "비기밀"].some((k) => text.includes(k))) return "package"; return "search"; }
