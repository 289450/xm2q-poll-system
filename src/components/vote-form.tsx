"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getFingerprint } from "@/lib/fingerprint";
import { getTypeLabel, formatDate, getTimeRemaining } from "@/lib/utils";
import ShareButton from "@/components/share-button";
import Link from "next/link";

interface PollOption {
  id: number;
  text: string;
  sortOrder: number;
  voteCount: number;
}

interface PollData {
  id: number;
  title: string;
  description: string | null;
  type: string;
  visibility: string;
  startTime: string | null;
  endTime: string | null;
  isActive: boolean | null;
  options: PollOption[];
  totalVotes: number;
  status: string;
  isOwner: boolean;
  hasVoted: boolean;
}

export default function VoteForm({ pollId }: { pollId: string }) {
  const router = useRouter();
  const [poll, setPoll] = useState<PollData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedOptions, setSelectedOptions] = useState<number[]>([]);
  const [openText, setOpenText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [voted, setVoted] = useState(false);
  const [fingerprint, setFingerprint] = useState<string>("");

  useEffect(() => {
    getFingerprint().then((fp) => {
      setFingerprint(fp);
      fetch(`/api/polls/${pollId}?fingerprint=${encodeURIComponent(fp)}`)
        .then((r) => r.json())
        .then((data) => {
          if (data.error) {
            setError(data.error);
          } else {
            setPoll(data);
            if (data.hasVoted) setVoted(true);
          }
        })
        .catch(() => setError("加载投票失败"))
        .finally(() => setLoading(false));
    });
  }, [pollId]);

  const handleSingleSelect = (optionId: number) => {
    setSelectedOptions([optionId]);
  };

  const handleMultiSelect = (optionId: number) => {
    setSelectedOptions((prev) =>
      prev.includes(optionId)
        ? prev.filter((id) => id !== optionId)
        : [...prev, optionId]
    );
  };

  const handleSubmit = async () => {
    setError("");

    if (poll!.type !== "open" && selectedOptions.length === 0) {
      setError("请至少选择一个选项");
      return;
    }
    if (poll!.type === "open" && !openText.trim()) {
      setError("请输入您的回答");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/polls/${pollId}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          optionIds: selectedOptions,
          openText: openText.trim(),
          fingerprint,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "投票失败");
      }
      setVoted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "投票失败");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="rounded-xl border bg-card p-8 animate-pulse">
          <div className="h-7 bg-muted rounded w-2/3 mb-4" />
          <div className="h-4 bg-muted rounded w-full mb-6" />
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 bg-muted rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error && !poll) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-destructive/10 mb-4">
          <svg className="w-8 h-8 text-destructive" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
        </div>
        <h3 className="text-lg font-semibold mb-2">{error}</h3>
        <Link href="/" className="text-primary hover:underline text-sm">返回首页</Link>
      </div>
    );
  }

  if (voted) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-100 dark:bg-green-900/30 mb-6">
          <svg className="w-10 h-10 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold mb-2">投票成功！</h2>
        <p className="text-muted-foreground mb-8">感谢您的参与，查看当前投票结果：</p>
        <div className="flex justify-center gap-3">
          <Link
            href={`/poll/${pollId}/results`}
            className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity"
          >
            查看统计结果
          </Link>
          <Link
            href="/"
            className="rounded-lg border px-5 py-2.5 text-sm font-medium hover:bg-muted transition-colors"
          >
            返回首页
          </Link>
        </div>
      </div>
    );
  }

  if (!poll) return null;

  const endDate = poll.endTime ? new Date(poll.endTime) : null;
  const canVote = poll.status === "active" && poll.isActive;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Poll Info */}
      <div className="rounded-xl border bg-card p-6 md:p-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 px-3 py-0.5 text-xs font-medium">
              {getTypeLabel(poll.type)}
            </span>
            {canVote && endDate && (
              <span className="rounded-full bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 px-3 py-0.5 text-xs font-medium flex items-center gap-1">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                剩余 {getTimeRemaining(endDate)}
              </span>
            )}
            {poll.status === "ended" && (
              <span className="rounded-full bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 px-3 py-0.5 text-xs font-medium">
                已结束
              </span>
            )}
          </div>
          <ShareButton pollId={poll.id} pollTitle={poll.title} />
        </div>

        <h1 className="text-2xl font-bold mb-2">{poll.title}</h1>
        {poll.description && (
          <p className="text-muted-foreground mb-6">{poll.description}</p>
        )}

        {poll.status !== "active" && !poll.isActive ? (
          <div className="text-center py-8 text-muted-foreground">
            <p>此投票已关闭，无法继续投票。</p>
            <Link href={`/poll/${pollId}/results`} className="text-primary hover:underline text-sm mt-2 inline-block">
              查看统计结果
            </Link>
          </div>
        ) : (
          <>
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:border-red-800 dark:text-red-400 mb-4">
                {error}
              </div>
            )}

            {/* Single choice */}
            {poll.type === "single" && (
              <div className="space-y-2">
                {poll.options.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => handleSingleSelect(opt.id)}
                    className={`w-full rounded-lg border p-4 text-left transition-all flex items-center gap-3 ${
                      selectedOptions.includes(opt.id)
                        ? "border-primary ring-2 ring-primary/20 bg-primary/5"
                        : "hover:border-primary/50 hover:bg-muted/50"
                    }`}
                  >
                    <span
                      className={`flex items-center justify-center w-5 h-5 rounded-full border-2 shrink-0 transition-all ${
                        selectedOptions.includes(opt.id)
                          ? "border-primary bg-primary"
                          : "border-muted-foreground/40"
                      }`}
                    >
                      {selectedOptions.includes(opt.id) && (
                        <span className="w-2 h-2 rounded-full bg-white" />
                      )}
                    </span>
                    <span className="text-sm">{opt.text}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Multi choice */}
            {poll.type === "multi" && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground mb-3">可选择多个选项</p>
                {poll.options.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => handleMultiSelect(opt.id)}
                    className={`w-full rounded-lg border p-4 text-left transition-all flex items-center gap-3 ${
                      selectedOptions.includes(opt.id)
                        ? "border-primary ring-2 ring-primary/20 bg-primary/5"
                        : "hover:border-primary/50 hover:bg-muted/50"
                    }`}
                  >
                    <span
                      className={`flex items-center justify-center w-5 h-5 rounded border-2 shrink-0 transition-all ${
                        selectedOptions.includes(opt.id)
                          ? "border-primary bg-primary"
                          : "border-muted-foreground/40"
                      }`}
                    >
                      {selectedOptions.includes(opt.id) && (
                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                        </svg>
                      )}
                    </span>
                    <span className="text-sm">{opt.text}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Open text */}
            {poll.type === "open" && (
              <div className="space-y-2">
                <textarea
                  value={openText}
                  onChange={(e) => setOpenText(e.target.value)}
                  placeholder="请输入您的回答..."
                  rows={4}
                  className="w-full rounded-lg border bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring transition-all placeholder:text-muted-foreground resize-none"
                />
                <p className="text-xs text-muted-foreground">{openText.length} 字</p>
              </div>
            )}

            {/* Submit */}
            <div className="flex justify-end gap-3 pt-6">
              <Link
                href={`/poll/${pollId}/results`}
                className="rounded-lg border px-5 py-2.5 text-sm font-medium hover:bg-muted transition-colors"
              >
                查看结果
              </Link>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    提交中...
                  </span>
                ) : (
                  "提交投票"
                )}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Quick Stats */}
      <div className="rounded-xl border bg-card p-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
          </svg>
          已有 <span className="font-semibold text-foreground">{poll.totalVotes}</span> 人参与投票
        </div>
        {poll.startTime && (
          <span className="text-sm text-muted-foreground">
            开始于 {formatDate(new Date(poll.startTime))}
          </span>
        )}
      </div>
    </div>
  );
}
