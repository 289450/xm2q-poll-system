import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { polls, options, votes, users } from "@/db/schema";
import { desc, eq, and, or, sql } from "drizzle-orm";
import { requireAuth } from "@/lib/auth";

// GET /api/polls - 获取投票列表
// 返回: 我创建的投票 + 公开的可投票投票
export async function GET(request: NextRequest) {
  try {
    const currentUser = await requireAuth();
    const { searchParams } = new URL(request.url);
    const tab = searchParams.get("tab") || "my"; // "my" | "public"
    const status = searchParams.get("status") || "all";
    const search = searchParams.get("search") || "";

    const now = new Date();

    const allPolls = await db
      .select()
      .from(polls)
      .orderBy(desc(polls.createdAt));

    // Get vote counts and enrich with creator info
    const pollsWithData = await Promise.all(
      allPolls.map(async (poll) => {
        const [voteCountResult] = await db
          .select({ count: sql<number>`count(*)` })
          .from(votes)
          .where(eq(votes.pollId, poll.id));
        const voteCount = Number(voteCountResult?.count || 0);

        // Get creator username
        const [creator] = await db
          .select({ username: users.username })
          .from(users)
          .where(eq(users.id, poll.userId))
          .limit(1);

        const isEnded = poll.endTime && poll.endTime < now;
        const isNotStarted = poll.startTime && poll.startTime > now;
        const currentStatus = isEnded
          ? "ended"
          : isNotStarted
          ? "upcoming"
          : "active";

        return {
          ...poll,
          voteCount,
          status: currentStatus,
          isOwner: poll.userId === currentUser.userId,
          creatorName: creator?.username || "未知",
        };
      })
    );

    // Filter by tab
    let filtered = pollsWithData;
    if (tab === "my") {
      filtered = filtered.filter((p) => p.isOwner);
    } else if (tab === "public") {
      filtered = filtered.filter((p) => p.visibility === "public");
    }

    // Filter by status
    if (status === "active") {
      filtered = filtered.filter((p) => p.status === "active" && p.isActive);
    } else if (status === "ended") {
      filtered = filtered.filter(
        (p) => p.status === "ended" || !p.isActive
      );
    }

    // Filter by search
    if (search) {
      filtered = filtered.filter(
        (p) =>
          p.title.toLowerCase().includes(search.toLowerCase()) ||
          (p.description || "").toLowerCase().includes(search.toLowerCase())
      );
    }

    return NextResponse.json(filtered);
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }
    console.error("GET /api/polls error:", error);
    return NextResponse.json({ error: "获取投票列表失败" }, { status: 500 });
  }
}

// POST /api/polls - 创建投票 (需要登录)
export async function POST(request: NextRequest) {
  try {
    const currentUser = await requireAuth();
    const body = await request.json();
    const {
      title,
      description,
      type,
      visibility = "public",
      startTime,
      endTime,
      options: pollOptions,
    } = body;

    if (!title || !type) {
      return NextResponse.json(
        { error: "标题和类型为必填项" },
        { status: 400 }
      );
    }

    if (type !== "open" && (!pollOptions || pollOptions.length < 2)) {
      return NextResponse.json(
        { error: "单选/多选题至少需要2个选项" },
        { status: 400 }
      );
    }

    const [newPoll] = await db
      .insert(polls)
      .values({
        userId: currentUser.userId,
        title,
        description: description || "",
        type,
        visibility: visibility === "private" ? "private" : "public",
        startTime: startTime ? new Date(startTime) : null,
        endTime: endTime ? new Date(endTime) : null,
      })
      .returning();

    if (type !== "open" && pollOptions) {
      await db.insert(options).values(
        pollOptions.map((opt: string, idx: number) => ({
          pollId: newPoll.id,
          text: opt,
          sortOrder: idx,
        }))
      );
    }

    return NextResponse.json(newPoll, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }
    console.error("POST /api/polls error:", error);
    return NextResponse.json({ error: "创建投票失败" }, { status: 500 });
  }
}
