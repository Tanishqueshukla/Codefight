import { db } from "@/db";
import { snippets } from "@/db/schema";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const allSnippets = await db.select().from(snippets);
    return NextResponse.json({ snippets: allSnippets });
  } catch (error) {
    console.error("Snippets error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
