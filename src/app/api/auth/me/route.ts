import { NextResponse } from "next/server";
import { getCurrentUserFull } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUserFull();
  if (!user) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }
  return NextResponse.json(user);
}
