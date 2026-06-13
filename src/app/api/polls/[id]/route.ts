import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { polls, options, votes } from "@/db/schema";
import { eq, asc, sql, and } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";

// GET /api/polls/[id] - 获取投票详情 (登录可选，未登录也可访问)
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

    const pollOptions = await db
      .select()
      .from(options)
      .where(eq(options.pollId, pollId))
      .orderBy(asc(options.sortOrder));

    // Get vote counts per option
    const optionsWithCounts = await Promise.all(
      pollOptions.map(async (opt) => {
        const [countResult] = await db
          .select({ count: sql<number>`count(*)` })
          .from(votes)
          .where(eq(votes.optionId, opt.id));
        return {
          ...opt,
          voteCount: Number(countResult?.count || 0),
        };
      })
    );

    // Total votes
    const [totalVotesResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(votes)
      .where(eq(votes.pollId, pollId));

    // Check if current user/fingerprint has voted
    let currentUserVoted = false;
    if (currentUser) {
      const [existingVote] = await db
        .select({ count: sql<number>`count(*)` })
        .from(votes)
        .where(
          and(eq(votes.pollId, pollId), eq(votes.voterId, currentUser.userId))
        );
      currentUserVoted = Number(existingVote?.count || 0) > 0;
    } else {
      // Check by fingerprint for non-logged-in users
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
        currentUserVoted = Number(existingVote?.count || 0) > 0;
      }
    }

    // Check status
    const now = new Date();
    const isEnded = poll.endTime && poll.endTime < now;
    const isNotStarted = poll.startTime && poll.startTime > now;
    const status = isEnded ? "ended" : isNotStarted ? "upcoming" : "active";

    const isOwner = currentUser ? poll.userId === currentUser.userId : false;

    return NextResponse.json({
      ...poll,
      options: optionsWithCounts,
      totalVotes: Number(totalVotesResult?.count || 0),
      status,
      isOwner,
      hasVoted: currentUserVoted,
    });
  } catch (error) {
    console.error("GET /api/polls/[id] error:", error);
    return NextResponse.json({ error: "获取投票详情失败" }, { status: 500 });
  }
}
