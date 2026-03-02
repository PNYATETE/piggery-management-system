import React from "react"
import { redirect, headers } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";

// Demo mode configuration
const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === 'true'
const DEMO_USER_ID = 'demo-user-12345'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const headerList = await headers();

  // Check for demo session cookie from "Try Demo" button
  const cookieHeader = headerList.get('cookie') || '';
  const demoSession = cookieHeader.includes('x-demo-session=true');

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Demo mode bypass - check env var OR session cookie
  let profile = null;
  if (DEMO_MODE || demoSession) {
    profile = {
      id: DEMO_USER_ID,
      email: 'demo@pigtrack.farm',
      full_name: 'Demo Owner',
      role: 'owner',
      is_active: true,
      phone: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  } else if (!user) {
    redirect("/auth/login");
  } else {
    const { data: userProfile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();
    
    // If profile doesn't exist or is not active, redirect to login
    if (!userProfile || !userProfile.is_active) {
      console.log("[v0] User profile missing or inactive:", { userId: user.id, profile: userProfile });
      redirect("/auth/login");
    }
    
    profile = userProfile;
  }

  const showDemoBanner = DEMO_MODE || demoSession;

  return (
    <SidebarProvider>
      <DashboardSidebar profile={profile} />
      <SidebarInset>
        <DashboardHeader profile={profile} />
        <main className="flex-1 overflow-auto p-4 md:p-6">
          {showDemoBanner && (
            <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
              <strong>Demo Mode Active:</strong> You are using a demo account. Changes are not saved to a real database.
            </div>
          )}
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
