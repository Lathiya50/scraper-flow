import { NextResponse } from "next/server";
import { GetWorkflowsForUser } from "@/actions/workflows/getWorkflowsForUser";

export async function GET() {
  try {
    // Reuse the server action to fetch workflows
    const workflows = await GetWorkflowsForUser();

    return NextResponse.json(workflows, { status: 200 });
  } catch (error) {
    console.error("Error fetching workflows:", error);
    return NextResponse.json(
      { error: "Failed to fetch workflows" },
      { status: 500 }
    );
  }
}
