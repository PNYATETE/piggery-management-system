import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

export async function POST(request: Request) {
  try {
    const { currentUserId } = await request.json();

    if (!currentUserId) {
      return NextResponse.json(
        { error: "Current user ID is required" },
        { status: 400 }
      );
    }

    // Get all users except the current one
    const { data: allProfiles, error: fetchError } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .neq("id", currentUserId);

    if (fetchError) {
      console.error("Error fetching profiles:", fetchError);
      return NextResponse.json(
        { error: "Failed to fetch user list" },
        { status: 500 }
      );
    }

    if (!allProfiles || allProfiles.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No other users to delete",
        deletedCount: 0,
      });
    }

    // Delete all profiles except current user
    const { error: deleteProfileError } = await supabaseAdmin
      .from("profiles")
      .delete()
      .neq("id", currentUserId);

    if (deleteProfileError) {
      console.error("Error deleting profiles:", deleteProfileError);
      return NextResponse.json(
        { error: "Failed to delete profiles" },
        { status: 500 }
      );
    }

    // Delete auth users except current user
    const userIds = allProfiles.map((p) => p.id);
    let deletedAuthCount = 0;

    for (const userId of userIds) {
      try {
        await supabaseAdmin.auth.admin.deleteUser(userId);
        deletedAuthCount++;
      } catch (err) {
        console.error(`Failed to delete auth user ${userId}:`, err);
      }
    }

    return NextResponse.json({
      success: true,
      message: `Successfully deleted ${allProfiles.length} users`,
      deletedCount: allProfiles.length,
      deletedAuthCount,
    });
  } catch (error) {
    console.error("Bulk delete error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred" },
      { status: 500 }
    );
  }
}
