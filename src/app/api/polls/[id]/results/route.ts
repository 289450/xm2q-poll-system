import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { polls, options, votes } from "@/db/schema";
import { eq, asc, sql, and } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";

// GET /api/polls/[id]/results - 获取投票统计结果 (登录可选)
// 权限: 私密投票只有创建者可见; 公开投票对已投票用户(含指纹)和创建者可见
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUser(); // may be null

    const { id } = await params;
    const pollId = parseInt(id);

    if (isNaN(pollId)) {
      return NextResponse.json({ error: "无效的投票ID" }, { status: 400 });
    }

    const [poll] = await db
      .select()
      .from(polls)
      .where(eq(polls.id, pollId))
      .limit(1);

    if (!poll) {
      return NextResponse.json({ error: "投票不存在" }, { status: 404 });
    }

    const isOwner = currentUser ? poll.userId === currentUser.userId : false;

    // Permission check
    if (poll.visibility === "private" && !isOwner) {
      if (!currentUser) {
        return NextResponse.json({ error: "请先登录" }, { status: 401 });
      }
      return NextResponse.json(
        { error: "该投票为私密投票，仅创建者可查看统计结果" },
        { status: 403 }
      );
    }

    // For public polls, check if user has voted or is the owner
    if (poll.visibility === "public" && !isOwner) {
      let hasVoted = false;

      if (currentUser) {
        // Check by voterId
        const [existingVote] = await db
          .select({ count: sql<number>`count(*)` })
          .from(votes)
          .where(
            and(eq(votes.pollId, pollId), eq(votes.voterId, currentUser.userId))
          );
        hasVoted = Number(existingVote?.count || 0) > 0;
      } else {
        // Check by fingerprint
        const fingerprint = request.nextUrl.searchParams.get("fingerprint");
        if (fingerprint) {
          const [existingVote] = await db
            .select({ count: sql<number>`count(*)` })
            .from(votes)
            .where(
              and(
                eq(votes.pollId, pollId),
                eq(votes.voterFingerprint, fingerprint)
              )
            );
          hasVoted = Number(existingVote?.count || 0) > 0;
        }
      }

      if (!hasVoted) {
        return NextResponse.json(
          { error: "公开投票需要先参与投票才能查看统计结果" },
          { status: 403 }
        );
      }
    }

    // Total votes
    const [totalResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(votes)
      .where(eq(votes.pollId, pollId));
    const totalVotes = Number(totalResult?.count || 0);

    // For open type, return text responses
    if (poll.type === "open") {
      const openVotes = await db
        .select({
          text: votes.openText,
          votedAt: votes.votedAt,
        })
        .from(votes)
        .where(eq(votes.pollId, pollId));

      const timeSeries = await getTimeSeries(pollId);

      return NextResponse.json({
        poll: { ...poll, totalVotes, type: "open" },
        responses: openVotes.map((v) => ({
          text: v.text,
          votedAt: v.votedAt,
        })),
        timeSeries,
        isOwner,
      });
    }

    // For single/multi, return option counts
    const pollOptions = await db
      .select()
      .from(options)
      .where(eq(options.pollId, pollId))
      .orderBy(asc(options.sortOrder));

    const optionsWithCounts = await Promise.all(
      pollOptions.map(async (opt) => {
        const [countResult] = await db
          .select({ count: sql<number>`count(*)` })
          .from(votes)
          .where(eq(votes.optionId, opt.id));
        const count = Number(countResult?.count || 0);
        return {
          id: opt.id,
          text: opt.text,
          count,
          percentage:
            totalVotes > 0
              ? Math.round((count / totalVotes) * 10000) / 100
              : 0,
        };
      })
    );

    const timeSeries = await getTimeSeries(pollId);

    return NextResponse.json({
      poll: { ...poll, totalVotes },
      options: optionsWithCounts,
      timeSeries,
      isOwner,
    });
  } catch (error) {
    console.error("GET /api/polls/[id]/results error:", error);
    return NextResponse.json(
      { error: "获取统计结果失败" },
      { status: 500 }
    );
  }
}

async function getTimeSeries(pollId: number) {
  const allVotes = await db
    .select({ votedAt: votes.votedAt })
    .from(votes)
    .where(eq(votes.pollId, pollId));

  if (allVotes.length === 0) return [];

  const hourMap = new Map<string, number>();
  for (const v of allVotes) {
    if (!v.votedAt) continue;
    const d = new Date(v.votedAt);
    const hourKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:00`;
    hourMap.set(hourKey, (hourMap.get(hourKey) || 0) + 1);
  }

  const sorted = Array.from(hourMap.entries()).sort((a, b) =>
    a[0].localeCompare(b[0])
  );

  let cumulative = 0;
  return sorted.map(([time, count]) => {
    cumulative += count;
    return { time, count, cumulative };
  });
}
