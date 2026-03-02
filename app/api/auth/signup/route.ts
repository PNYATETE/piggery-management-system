import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

// Create admin client that can bypass email confirmation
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
    const { email, password, fullName, role, adminUserId } = await request.json();

    if (!email || !password || !fullName) {
      return NextResponse.json(
        { error: "Email, password, and full name are required" },
        { status: 400 }
      );
    }

    // Check if creating a non-attendant role
    const requestedRole = role || "attendant";
    if (requestedRole !== "attendant") {
      // This requires admin authorization
      if (!adminUserId) {
        return NextResponse.json(
          { error: "Only admins can create users with this role" },
          { status: 403 }
        );
      }

      // Verify the admin user has proper permissions
      try {
        const { data: adminProfile } = await supabaseAdmin
          .from("profiles")
          .select("role")
          .eq("id", adminUserId)
          .single();

        if (!adminProfile || (adminProfile.role !== "owner" && adminProfile.role !== "manager")) {
          return NextResponse.json(
            { error: "Only owners and managers can create users with this role" },
            { status: 403 }
          );
        }
      } catch (err) {
        return NextResponse.json(
          { error: "Failed to verify admin permissions" },
          { status: 403 }
        );
      }
    }

    // Create user with admin client - email_confirm: true skips email verification
    const { data: authData, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true, // Auto-confirm the email - no verification needed
        user_metadata: {
          full_name: fullName,
          role: requestedRole,
        },
      });

    if (authError) {
      console.error("Auth error:", authError);
      return NextResponse.json({ error: authError.message }, { status: 400 });
    }

    if (!authData.user) {
      return NextResponse.json(
        { error: "Failed to create user" },
        { status: 500 }
      );
    }

    // Upsert profile - update if exists, create if doesn't
    // This handles the case where a profile might be auto-created by a database trigger
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .upsert(
        {
          id: authData.user.id,
          email: email,
          full_name: fullName,
          role: requestedRole,
          is_active: true, // Immediately active - no email confirmation required
        },
        {
          onConflict: "id",
        }
      );

    if (profileError) {
      console.error("Profile creation error:", profileError);
      // Profile creation failed but user was created - this is a partial failure
      return NextResponse.json({
        success: true,
        message: "Account created. You can now sign in.",
        userId: authData.user.id,
        warning: "Profile creation had an issue but account is ready to use."
      });
    }

    return NextResponse.json({
      success: true,
      message: "Account created successfully. You can now sign in immediately.",
      userId: authData.user.id,
    });
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred" },
      { status: 500 }
    );
  }
}
