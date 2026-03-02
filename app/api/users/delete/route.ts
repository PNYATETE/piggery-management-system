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

export async function DELETE(request: Request) {
  try {
    const { userId, requestingUserId } = await request.json();

    if (!userId || !requestingUserId) {
      return NextResponse.json(
        { error: "User ID and requesting user ID are required" },
        { status: 400 }
      );
    }

    // Prevent users from deleting themselves
    if (userId === requestingUserId) {
      return NextResponse.json(
        { error: "You cannot delete your own account" },
        { status: 403 }
      );
    }

    // Verify requesting user has permission (owner or manager)
    const { data: requestingUserProfile } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", requestingUserId)
      .single();

    if (
      !requestingUserProfile ||
      (requestingUserProfile.role !== "owner" && requestingUserProfile.role !== "manager")
    ) {
      return NextResponse.json(
        { error: "Only owners and managers can delete users" },
        { status: 403 }
      );
    }

    // Prevent deleting other owners if you're just a manager
    if (requestingUserProfile.role === "manager") {
      const { data: targetUserProfile } = await supabaseAdmin
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .single();

      if (targetUserProfile?.role === "owner") {
        return NextResponse.json(
          { error: "Managers cannot delete owners" },
          { status: 403 }
        );
      }
    }

    // Delete user from auth
    const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(userId);

    if (authError) {
      console.error("[v0] Auth deletion error:", authError);
      return NextResponse.json(
        { error: "Failed to delete user from auth" },
        { status: 500 }
      );
    }

    // Delete user profile (cascade should handle this, but being explicit)
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .delete()
      .eq("id", userId);

    if (profileError) {
      console.error("[v0] Profile deletion error:", profileError);
      // Auth user was already deleted, so we continue
    }

    return NextResponse.json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    console.error("[v0] User deletion error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred" },
      { status: 500 }
    );
  }
}
