import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, Printer, Shield, ShieldAlert, ShieldCheck } from "lucide-react";

/**
 * Premium, print-ready monthly legal journal as a mini web-app with live preview.
 *
 * Fix for prior SyntaxError:
 * - Removed backslash-escaped quotes inside JSX attributes.
 * - Use plain strings / JSX expressions instead of sequences like \" that can break TSX parsing
 *   in some bundlers/transpilers.
 */

type RiskTone = "green" | "yellow" | "red";

type DirectionRow = {
  key: string;
  name: string;
  status: RiskTone;
  comment: string;
};

type FoundRiskRow = {
  area: string;
  desc: string;
  org: string;
  status: string;
};

const brand = {
  name: "Budunov Consulting",
  accent: "#B08D57", // gold
  paper: "#F8FAFC", // slate-50
} as const;

const riskMeta: Record<RiskTone, { label: string; desc: string; icon: any }> = {
  green: { label: "ЗЕЛЁНЫЙ", desc: "Соответствие требованиям", icon: ShieldCheck },
  yellow: { label: "ЖЁЛТЫЙ", desc: "Умеренные риски", icon: ShieldAlert },
  red: { label: "КРАСНЫЙ", desc: "Высокий риск", icon: ShieldAlert },
};

const directionsSeed: DirectionRow[] = [
  { key: "lic", name: "Лицензирование", status: "green", comment: "" },
  { key: "san", name: "СанПиН / Роспотребнадзор", status: "green", comment: "" },
  { key: "pat", name: "Права пациентов", status: "green", comment: "" },
  { key: "pdn", name: "Персональные данные", status: "yellow", comment: "" },
  { key: "lab", name: "Трудовое право", status: "green", comment: "" },
  { key: "fire", name: "Пожарная безопасность", status: "green", comment: "" },
  { key: "tax", name: "Налоги и ККТ", status: "green", comment: "" },
];

function assert(condition: any, message: string) {
  if (!condition) throw new Error(message);
}

// Lightweight self-tests (runs once on mount in dev)
function runSelfTests() {
  assert(riskMeta.green.label && riskMeta.yellow.label && riskMeta.red.label, "riskMeta labels missing");
  assert(directionsSeed.length === 7, "directionsSeed must have 7 rows");
  assert(directionsSeed.every((d) => d.key && d.name), "directionsSeed contains empty key/name");
}

function Dot({ tone }: { tone: RiskTone }) {
  const cls =
    tone === "green"
      ? "bg-emerald-500"
      : tone === "yellow"
      ? "bg-amber-500"
      : "bg-rose-500";
  return <span className={`inline-block h-2.5 w-2.5 rounded-full ${cls} ring-2 ring-white/80 shadow-sm`} />;
}

function StatusPill({ tone }: { tone: RiskTone }) {
  const cls =
    tone === "green"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : tone === "yellow"
      ? "border-amber-200 bg-amber-50 text-amber-900"
      : "border-rose-200 bg-rose-50 text-rose-900";
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${cls}`}>
      <Dot tone={tone} />
      {riskMeta[tone].label}
    </span>
  );
}

function PrintStyles() {
  return (
    <style>{`
      @media print {
        html, body { background: #ffffff !important; }
        .no-print { display: none !important; }
        .print-page {
          width: 210mm;
          min-height: 297mm;
          margin: 0;
          padding: 0;
        }
        .print-clean { box-shadow: none !important; border: 0 !important; }
      }
    `}</style>
  );
}

function A4Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[980px]">
      <div className="rounded-2xl border bg-white shadow-sm print:rounded-none print:border-0 print:shadow-none">
        <div className="p-6 sm:p-10 print:p-0">
          <div className="mx-auto w-full bg-white">{children}</div>
        </div>
      </div>
    </div>
  );
}

function HeaderBar({ clinicName, month, year }: { clinicName: string; month: string; year: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-b from-slate-950 to-slate-900 text-white print:rounded-none print:border-0">
      <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/5 blur-2xl" />
      <div className="absolute -left-24 -bottom-24 h-72 w-72 rounded-full bg-white/5 blur-2xl" />
      <div className="relative p-7 sm:p-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: brand.accent }} />
              {brand.name}
            </div>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">Юридический журнал клиники</h1>
            <p className="mt-2 max-w-2xl text-sm text-white/75">Премиальный ежемесячный мониторинг правовых рисков и комплаенс-статуса.</p>
          </div>

          <div className="min-w-[260px] rounded-xl border border-white/12 bg-white/5 p-4">
            <div className="text-xs text-white/70">Клиника</div>
            <div className="mt-1 truncate text-sm font-semibold">{clinicName || "____________________________"}</div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <div className="text-xs text-white/70">Месяц</div>
                <div className="mt-1 text-sm font-semibold">{month || "________"}</div>
              </div>
              <div>
                <div className="text-xs text-white/70">Год</div>
                <div className="mt-1 text-sm font-semibold">{year || "________"}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="h-1" style={{ backgroundColor: brand.accent }} />
    </div>
  );
}

export default function PremiumLegalJournalPreview() {
  useEffect(() => {
    // Run simple tests once; won't affect UI, but helps catch regressions.
    try {
      runSelfTests();
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error(e);
    }
  }, []);

  const [clinicName, setClinicName] = useState<string>("");
  const [month, setMonth] = useState<string>("");
  const [year, setYear] = useState<string>(new Date().getFullYear().toString());

  const [overallRisk, setOverallRisk] = useState<RiskTone>("green");
  const [overallComment, setOverallComment] = useState<string>("");

  const [directions, setDirections] = useState<DirectionRow[]>(directionsSeed);
  const [foundRisks, setFoundRisks] = useState<FoundRiskRow[]>([
    { area: "", desc: "", org: "", status: "в работе" },
    { area: "", desc: "", org: "", status: "на контроле" },
    { area: "", desc: "", org: "", status: "устранён" },
    { area: "", desc: "", org: "", status: "" },
  ]);

  const [fixedList, setFixedList] = useState<string[]>(["", "", ""]);
  const [nextPlan, setNextPlan] = useState<string[]>(["", "", ""]);
  const [lawyer, setLawyer] = useState<string>("");
  const [date, setDate] = useState<string>("");

  const OverallIcon = useMemo(() => riskMeta[overallRisk].icon, [overallRisk]);

  const exportJson = () => {
    const payload = {
      clinicName,
      month,
      year,
      overallRisk,
      overallComment,
      directions,
      foundRisks,
      fixedList,
      nextPlan,
      lawyer,
      date,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `budunov_legal_journal_${month || "month"}_${year || "year"}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen" style={{ background: brand.paper }}>
      <PrintStyles />

      {/* Top bar */}
      <div className="no-print fixed top-0 left-0 right-0 z-[999] border-b bg-white/90 backdrop-blur pointer-events-auto">
        <div className="mx-auto flex max-w-[980px] flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl border bg-gradient-to-b from-slate-50 to-white p-2 shadow-sm">
              <Shield className="h-5 w-5 text-slate-700" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900">Премиум-журнал (предпросмотр)</div>
              <div className="text-xs text-slate-600">Заполняй поля — справа сразу готовый PDF через печать</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="gap-2" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Print / Save to PDF
            </Button>
            <Button className="gap-2" onClick={exportJson}>
              <Download className="h-4 w-4" />
              Export JSON
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[980px] px-4 pb-6 pt-24 sm:pb-10 sm:pt-28">
        <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
          {/* Editor */}
          <div className="no-print">
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-base">Поля для заполнения</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid gap-3">
                  <label className="text-xs font-medium text-slate-700">Клиника</label>
                  {/* IMPORTANT: no backslash-escaped quotes here */}
                  <Input
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    placeholder={'ООО "____" / ИП ____'}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-2">
                    <label className="text-xs font-medium text-slate-700">Месяц</label>
                    <Input value={month} onChange={(e) => setMonth(e.target.value)} placeholder="Январь" />
                  </div>
                  <div className="grid gap-2">
                    <label className="text-xs font-medium text-slate-700">Год</label>
                    <Input value={year} onChange={(e) => setYear(e.target.value)} placeholder="2026" />
                  </div>
                </div>

                <Separator />

                <div className="grid gap-3">
                  <label className="text-xs font-medium text-slate-700">Общий риск</label>
                  <div className="flex flex-wrap gap-2">
                    {(["green", "yellow", "red"] as const).map((tone) => (
                      <button
                        key={tone}
                        type="button"
                        onClick={() => setOverallRisk(tone)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                          overallRisk === tone
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Dot tone={tone} /> {riskMeta[tone].label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-2">
                  <label className="text-xs font-medium text-slate-700">Комментарий юриста (1–2 строки)</label>
                  <Textarea
                    value={overallComment}
                    onChange={(e) => setOverallComment(e.target.value)}
                    placeholder="Ключевой вывод по риску и приоритеты на месяц"
                    className="min-h-[84px]"
                  />
                </div>

                <Separator />

                <Tabs defaultValue="map" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="map">Карта</TabsTrigger>
                    <TabsTrigger value="risks">Риски</TabsTrigger>
                    <TabsTrigger value="plan">План</TabsTrigger>
                  </TabsList>

                  <TabsContent value="map" className="mt-4 space-y-4">
                    <div className="text-xs text-slate-600">Статус по направлениям (цвет + комментарий)</div>
                    <div className="space-y-3">
                      {directions.map((d, idx) => (
                        <div key={d.key} className="rounded-xl border bg-white p-3">
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-slate-900">{d.name}</div>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {(["green", "yellow", "red"] as const).map((tone) => (
                                <button
                                  key={tone}
                                  type="button"
                                  onClick={() => {
                                    const next = [...directions];
                                    next[idx] = { ...next[idx], status: tone };
                                    setDirections(next);
                                  }}
                                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                                    d.status === tone
                                      ? "border-slate-900 bg-slate-900 text-white"
                                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                                  }`}
                                >
                                  <span className="inline-flex items-center gap-2">
                                    <Dot tone={tone} /> {riskMeta[tone].label}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="mt-3">
                            <Input
                              value={d.comment}
                              onChange={(e) => {
                                const next = [...directions];
                                next[idx] = { ...next[idx], comment: e.target.value };
                                setDirections(next);
                              }}
                              placeholder="Короткий комментарий (например: документы в норме / устранить пробелы)"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </TabsContent>

                  <TabsContent value="risks" className="mt-4 space-y-4">
                    <div className="text-xs text-slate-600">Журнал выявленных рисков за месяц</div>
                    <div className="space-y-3">
                      {foundRisks.map((r, idx) => (
                        <div key={idx} className="grid gap-2 rounded-xl border bg-white p-3">
                          <div className="grid grid-cols-2 gap-2">
                            <Input
                              value={r.area}
                              onChange={(e) => {
                                const next = [...foundRisks];
                                next[idx] = { ...next[idx], area: e.target.value };
                                setFoundRisks(next);
                              }}
                              placeholder="Сфера (СанПиН / ПДн / Труд ...)"
                            />
                            <Input
                              value={r.org}
                              onChange={(e) => {
                                const next = [...foundRisks];
                                next[idx] = { ...next[idx], org: e.target.value };
                                setFoundRisks(next);
                              }}
                              placeholder="Орган (РПН / РКН / ГИТ ...)"
                            />
                          </div>
                          <Input
                            value={r.desc}
                            onChange={(e) => {
                              const next = [...foundRisks];
                              next[idx] = { ...next[idx], desc: e.target.value };
                              setFoundRisks(next);
                            }}
                            placeholder="Описание риска (коротко, без воды)"
                          />
                          <div className="flex flex-wrap gap-2">
                            {["устранён", "в работе", "на контроле"].map((s) => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => {
                                  const next = [...foundRisks];
                                  next[idx] = { ...next[idx], status: s };
                                  setFoundRisks(next);
                                }}
                                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                                  r.status === s
                                    ? "border-slate-900 bg-slate-900 text-white"
                                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                                }`}
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    <Separator />

                    <div className="grid gap-2">
                      <div className="text-xs font-medium text-slate-700">Устранено за месяц (что даёт ценность)</div>
                      {fixedList.map((v, idx) => (
                        <Input
                          key={idx}
                          value={v}
                          onChange={(e) => {
                            const next = [...fixedList];
                            next[idx] = e.target.value;
                            setFixedList(next);
                          }}
                          placeholder={`${idx + 1}. ________________________________`}
                        />
                      ))}
                    </div>
                  </TabsContent>

                  <TabsContent value="plan" className="mt-4 space-y-4">
                    <div className="text-xs text-slate-600">План работ и финальная фиксация</div>
                    <div className="grid gap-2">
                      {nextPlan.map((v, idx) => (
                        <Input
                          key={idx}
                          value={v}
                          onChange={(e) => {
                            const next = [...nextPlan];
                            next[idx] = e.target.value;
                            setNextPlan(next);
                          }}
                          placeholder={`${idx + 1}. ________________________________`}
                        />
                      ))}
                    </div>
                    <Separator />
                    <div className="grid grid-cols-2 gap-3">
                      <div className="grid gap-2">
                        <label className="text-xs font-medium text-slate-700">Юрист сопровождения</label>
                        <Input value={lawyer} onChange={(e) => setLawyer(e.target.value)} placeholder="ФИО" />
                      </div>
                      <div className="grid gap-2">
                        <label className="text-xs font-medium text-slate-700">Дата</label>
                        <Input value={date} onChange={(e) => setDate(e.target.value)} placeholder="___.___.20__" />
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>

            <div className="mt-4 rounded-2xl border bg-white p-4 text-xs text-slate-600">
              <div className="font-semibold text-slate-800">Совет для идеального PDF</div>
              <ul className="mt-2 list-disc space-y-1 pl-4">
                <li>Нажми <b>Print / Save to PDF</b></li>
                <li>Формат: <b>A4</b>, поля: <b>по умолчанию</b></li>
                <li>Отключи колонтитулы браузера (headers/footers)</li>
              </ul>
            </div>
          </div>

          {/* Preview */}
          <div className="print-clean">
            <A4Frame>
              <div className="print-page space-y-6">
                <HeaderBar clinicName={clinicName} month={month} year={year} />

                <div className="grid gap-6">
                  <Card className="rounded-2xl border-slate-200 print:rounded-none">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm tracking-wide text-slate-900">ОБЩИЙ УРОВЕНЬ ПРАВОВОГО РИСКА</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-xl border bg-gradient-to-b from-slate-50 to-white p-2 shadow-sm">
                            <OverallIcon className="h-5 w-5 text-slate-700" />
                          </div>
                          <div>
                            <div className="text-xs text-slate-600">Текущий статус</div>
                            <div className="mt-1">
                              <StatusPill tone={overallRisk} />
                            </div>
                          </div>
                        </div>
                        <Badge variant="outline" className="rounded-full border-slate-200 bg-white text-slate-700">
                          Цель: держать показатели в зелёной зоне
                        </Badge>
                      </div>

                      <div className="rounded-xl border bg-slate-50 p-4">
                        <div className="text-xs font-semibold text-slate-700">Комментарий юриста</div>
                        <div className="mt-2 whitespace-pre-wrap text-sm text-slate-900">
                          {overallComment.trim() || "______________________________________________\n______________________________________________"}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        {(["green", "yellow", "red"] as const).map((tone) => (
                          <div key={tone} className="rounded-xl border bg-white p-4">
                            <div className="flex items-center justify-between">
                              <div className="text-xs font-semibold text-slate-900">{riskMeta[tone].label}</div>
                              <Dot tone={tone} />
                            </div>
                            <div className="mt-2 text-xs text-slate-600">{riskMeta[tone].desc}</div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-2xl border-slate-200 print:rounded-none">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm tracking-wide text-slate-900">КАРТА ЮРИДИЧЕСКИХ РИСКОВ</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="overflow-hidden rounded-xl border">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-slate-50 text-xs text-slate-700">
                            <tr>
                              <th className="px-4 py-3 font-semibold">Направление</th>
                              <th className="px-4 py-3 font-semibold">Статус</th>
                              <th className="px-4 py-3 font-semibold">Комментарий</th>
                            </tr>
                          </thead>
                          <tbody>
                            {directions.map((d) => (
                              <tr key={d.key} className="border-t">
                                <td className="px-4 py-3 font-semibold text-slate-900">{d.name}</td>
                                <td className="px-4 py-3">
                                  <StatusPill tone={d.status} />
                                </td>
                                <td className="px-4 py-3 text-slate-700">{d.comment.trim() || "____________________________"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-2xl border-slate-200 print:rounded-none">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm tracking-wide text-slate-900">ВЫЯВЛЕННЫЕ РИСКИ ЗА МЕСЯЦ</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="overflow-hidden rounded-xl border">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-slate-50 text-xs text-slate-700">
                            <tr>
                              <th className="px-4 py-3 font-semibold">Сфера</th>
                              <th className="px-4 py-3 font-semibold">Описание риска</th>
                              <th className="px-4 py-3 font-semibold">Орган</th>
                              <th className="px-4 py-3 font-semibold">Статус</th>
                            </tr>
                          </thead>
                          <tbody>
                            {foundRisks.map((r, i) => (
                              <tr key={i} className="border-t">
                                <td className="px-4 py-3 font-semibold text-slate-900">{r.area || "_____"}</td>
                                <td className="px-4 py-3 text-slate-700">{r.desc || "________________________"}</td>
                                <td className="px-4 py-3 text-slate-700">{r.org || "_____"}</td>
                                <td className="px-4 py-3">
                                  <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
                                    {r.status || "______"}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="rounded-xl border bg-slate-50 p-4">
                        <div className="text-xs font-semibold text-slate-700">Устранено за месяц</div>
                        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-900">
                          {(fixedList.some((x) => x.trim()) ? fixedList : ["", "", ""]).map((x, i) => (
                            <li key={i} className="whitespace-pre-wrap">{x.trim() || "______________________________________________"}</li>
                          ))}
                        </ol>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-2xl border-slate-200 print:rounded-none">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm tracking-wide text-slate-900">ПЛАН РАБОТ НА СЛЕДУЮЩИЙ МЕСЯЦ</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-5">
                      <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-900">
                        {(nextPlan.some((x) => x.trim()) ? nextPlan : ["", "", ""]).map((x, i) => (
                          <li key={i} className="whitespace-pre-wrap">{x.trim() || "______________________________________________"}</li>
                        ))}
                      </ol>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="rounded-xl border bg-white p-4">
                          <div className="text-xs text-slate-600">Юрист сопровождения</div>
                          <div className="mt-2 text-sm font-semibold text-slate-900">{lawyer.trim() || "____________________________"}</div>
                        </div>
                        <div className="rounded-xl border bg-white p-4">
                          <div className="text-xs text-slate-600">Дата</div>
                          <div className="mt-2 text-sm font-semibold text-slate-900">{date.trim() || "___.___.20__"}</div>
                        </div>
                      </div>

                      <div className="rounded-2xl border bg-slate-950 px-5 py-4 text-white">
                        <div className="flex items-center justify-between gap-4">
                          <div className="text-xs text-white/70">Стандарт сопровождения</div>
                          <div className="h-0.5 flex-1 bg-white/10" />
                          <div className="text-xs font-semibold" style={{ color: brand.accent }}>
                            Premium Compliance
                          </div>
                        </div>
                        <div className="mt-2 text-sm text-white/80">
                          Цель — удерживать клинику в зоне минимальных рисков за счёт регулярного мониторинга, корректирующих мероприятий и готовности к проверкам.
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </A4Frame>
          </div>
        </div>
      </div>
    </div>
  );
}
