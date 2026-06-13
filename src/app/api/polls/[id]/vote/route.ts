import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { polls, votes } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";

// POST /api/polls/[id]/vote - 提交投票 (登录可选，未登录用指纹防重复)
export async function POST(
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

    // Get poll info
    const [poll] = await db
      .select()
      .from(polls)
      .where(eq(polls.id, pollId))
      .limit(1);

    if (!poll) {
      return NextResponse.json({ error: "投票不存在" }, { status: 404 });
    }

    // Check if poll is active
    const now = new Date();
    if (poll.endTime && poll.endTime < now) {
      return NextResponse.json({ error: "投票已结束" }, { status: 403 });
    }
    if (poll.startTime && poll.startTime > now) {
      return NextResponse.json({ error: "投票尚未开始" }, { status: 403 });
    }
    if (!poll.isActive) {
      return NextResponse.json({ error: "投票已关闭" }, { status: 403 });
    }

    const body = await request.json();
    const { optionIds, openText, fingerprint } = body;

    // Check duplicate: by voterId (logged in) or fingerprint (not logged in)
    let hasVoted = false;
    if (currentUser) {
      const [existingVote] = await db
        .select({ count: sql<number>`count(*)` })
        .from(votes)
        .where(
          and(eq(votes.pollId, pollId), eq(votes.voterId, currentUser.userId))
        );
      hasVoted = Number(existingVote?.count || 0) > 0;
    } else if (fingerprint) {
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

    if (hasVoted) {
      return NextResponse.json(
        { error: "您已经参与过此投票" },
        { status: 409 }
      );
    }

    // Get client IP
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";

    // Insert votes
    if (poll.type === "open") {
      if (!openText || openText.trim().length === 0) {
        return NextResponse.json(
          { error: "请输入您的回答" },
          { status: 400 }
        );
      }
      await db.insert(votes).values({
        pollId,
        openText: openText.trim(),
        voterId: currentUser?.userId ?? null,
        voterFingerprint: fingerprint || null,
        voterIp: ip !== "unknown" ? ip : null,
      });
    } else {
      if (!optionIds || (Array.isArray(optionIds) && optionIds.length === 0)) {
        return NextResponse.json(
          { error: "请至少选择一个选项" },
          { status: 400 }
        );
      }

      const idsToInsert = Array.isArray(optionIds) ? optionIds : [optionIds];

      if (poll.type === "single" && idsToInsert.length > 1) {
        return NextResponse.json(
          { error: "单选题只能选择一个选项" },
          { status: 400 }
        );
      }

      for (const optId of idsToInsert) {
        await db.insert(votes).values({
          pollId,
          optionId: optId,
          voterId: currentUser?.userId ?? null,
          voterFingerprint: fingerprint || null,
          voterIp: ip !== "unknown" ? ip : null,
        });
      }
    }

    return NextResponse.json({ success: true, message: "投票成功！" });
  } catch (error) {
    console.error("POST /api/polls/[id]/vote error:", error);
    return NextResponse.json({ error: "投票失败" }, { status: 500 });
  }
}
