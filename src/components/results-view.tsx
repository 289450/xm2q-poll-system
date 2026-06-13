"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import ShareButton from "@/components/share-button";
import { getFingerprint } from "@/lib/fingerprint";
import { getTypeLabel, formatDate } from "@/lib/utils";
import PollBarChart from "@/components/charts/bar-chart";
import PollPieChart from "@/components/charts/pie-chart";
import PollLineChart from "@/components/charts/line-chart";

interface TimeSeriesData {
  time: string;
  count: number;
  cumulative: number;
}

interface OptionData {
  id: number;
  text: string;
  count: number;
  percentage: number;
}

interface ResultsData {
  poll: {
    id: number;
    title: string;
    description: string | null;
    type: string;
    startTime: string | null;
    endTime: string | null;
    totalVotes: number;
  };
  options?: OptionData[];
  responses?: { text: string; votedAt: string | null }[];
  timeSeries: TimeSeriesData[];
}

export default function ResultsPage({ pollId }: { pollId: string }) {
  const [data, setData] = useState<ResultsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [fingerprint, setFingerprint] = useState<string>("");

  useEffect(() => {
    getFingerprint().then(setFingerprint);
  }, []);

  const fetchResults = useCallback(async () => {
    try {
      const fpParam = fingerprint ? `?fingerprint=${encodeURIComponent(fingerprint)}` : "";
      const res = await fetch(`/api/polls/${pollId}/results${fpParam}`);
      const json = await res.json();
      if (json.error) {
        setError(json.error);
      } else {
        setData(json);
      }
    } catch {
      setError("加载统计结果失败");
    } finally {
      setLoading(false);
    }
  }, [pollId, fingerprint]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(fetchResults, 5000);
    return () => clearInterval(interval);
  }, [autoRefresh, fetchResults]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
        <div className="h-8 bg-muted rounded w-1/3" />
        <div className="h-4 bg-muted rounded w-2/3" />
        <div className="grid md:grid-cols-2 gap-6">
          <div className="h-80 bg-muted rounded-xl" />
          <div className="h-80 bg-muted rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-4xl mx-auto text-center py-20">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-destructive/10 mb-4">
          <svg className="w-8 h-8 text-destructive" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
        </div>
        <h3 className="text-lg font-semibold mb-2">{error || "加载失败"}</h3>
        <Link href="/" className="text-primary hover:underline text-sm">返回首页</Link>
      </div>
    );
  }

  const chartData = data.options
    ? data.options.map((opt) => ({
        name: opt.text,
        value: opt.count,
        percentage: opt.percentage,
      }))
    : [];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Link
              href={`/poll/${pollId}`}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
              </svg>
            </Link>
            <span className="rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 px-3 py-0.5 text-xs font-medium">
              {getTypeLabel(data.poll.type)}
            </span>
          </div>
          <h1 className="text-2xl font-bold">{data.poll.title}</h1>
          {data.poll.description && (
            <p className="text-muted-foreground mt-1">{data.poll.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <ShareButton pollId={data.poll.id} pollTitle={data.poll.title} />
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`rounded-lg border px-4 py-2 text-sm font-medium transition-all flex items-center gap-2 ${
              autoRefresh
                ? "border-primary bg-primary/5 text-primary"
                : "hover:bg-muted"
            }`}
          >
          <svg
            className={`w-4 h-4 ${autoRefresh ? "animate-spin" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182"
            />
          </svg>
          {autoRefresh ? "自动刷新中" : "开启实时刷新"}
        </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl border bg-card p-4">
          <div className="text-2xl font-bold text-primary">{data.poll.totalVotes}</div>
          <div className="text-xs text-muted-foreground mt-1">总票数</div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="text-2xl font-bold">
            {data.options ? data.options.length : data.responses?.length || 0}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {data.poll.type === "open" ? "回答数" : "选项数"}
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="text-2xl font-bold">
            {data.poll.startTime ? formatDate(new Date(data.poll.startTime)) : "不限"}
          </div>
          <div className="text-xs text-muted-foreground mt-1">开始时间</div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="text-2xl font-bold">
            {data.poll.endTime ? formatDate(new Date(data.poll.endTime)) : "不限"}
          </div>
          <div className="text-xs text-muted-foreground mt-1">结束时间</div>
        </div>
      </div>

      {/* Charts for single/multi */}
      {data.poll.type !== "open" && data.options && (
        <>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="rounded-xl border bg-card p-6">
              <PollBarChart data={chartData} />
            </div>
            <div className="rounded-xl border bg-card p-6">
              <PollPieChart data={chartData} />
            </div>
          </div>

          {/* Option details table */}
          <div className="rounded-xl border bg-card overflow-hidden">
            <div className="p-4 border-b">
              <h3 className="text-sm font-semibold">选项详情</h3>
            </div>
            <div className="divide-y">
              {data.options
                .sort((a, b) => b.count - a.count)
                .map((opt, idx) => (
                  <div key={opt.id} className="p-4 flex items-center gap-4">
                    <span className="flex items-center justify-center w-7 h-7 rounded-full bg-muted text-sm font-bold shrink-0">
                      {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-medium text-sm truncate">{opt.text}</span>
                        <span className="text-sm font-semibold text-primary ml-2 shrink-0">
                          {opt.percentage}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-500"
                          style={{ width: `${opt.percentage}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-sm text-muted-foreground shrink-0 w-12 text-right">
                      {opt.count} 票
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </>
      )}

      {/* Open responses */}
      {data.poll.type === "open" && data.responses && (
        <div className="rounded-xl border bg-card overflow-hidden">
          <div className="p-4 border-b flex items-center justify-between">
            <h3 className="text-sm font-semibold">投票回答 ({data.responses.length})</h3>
          </div>
          {data.responses.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">
              暂无回答
            </div>
          ) : (
            <div className="divide-y max-h-96 overflow-y-auto">
              {data.responses.map((r, idx) => (
                <div key={idx} className="p-4">
                  <p className="text-sm">{r.text}</p>
                  {r.votedAt && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDate(new Date(r.votedAt))}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Line Chart */}
      <div className="rounded-xl border bg-card p-6">
        <PollLineChart data={data.timeSeries} />
      </div>

      {/* Actions */}
      <div className="flex justify-center gap-3 pb-4">
        <Link
          href={`/poll/${pollId}`}
          className="rounded-lg border px-5 py-2.5 text-sm font-medium hover:bg-muted transition-colors"
        >
          参与投票
        </Link>
        <Link
          href="/"
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity"
        >
          返回首页
        </Link>
      </div>
    </div>
  );
}
