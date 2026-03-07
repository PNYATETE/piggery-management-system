import React from "react"
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { BarChart3, Users, Calendar, Shield, Globe } from "lucide-react";

// Demo mode configuration
const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === 'true'

// Home page - handles missing Supabase gracefully
export default async function HomePage() {
  // Demo mode bypass - redirect directly to dashboard
  if (DEMO_MODE) {
    redirect("/dashboard");
  }

  // Handle case when Supabase is not configured
  let user = null;
  let signupDisabled = false;

  try {
    const supabase = await createClient();

    if (supabase) {
      const { data } = await supabase.auth.getUser();
      user = data?.user;

      if (user) {
        // Check if user has a profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();

        if (profile) {
          redirect("/dashboard");
        }
      }

      // Check if an admin has already signed up
      const { count: adminCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .in('role', ['admin', 'manager']);

      signupDisabled = !!(adminCount && adminCount > 0);
    }
  } catch (error) {
    console.error('[v0] Home page Supabase error:', error);
    // Continue with default values if Supabase fails
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
              <svg
                className="h-5 w-5 text-primary-foreground"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
            </div>
            <span className="text-xl font-bold text-foreground">PigTrack</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/auth/login">
              <Button variant="ghost">Sign In</Button>
            </Link>
            {!user && !signupDisabled && (
              <Link href="/auth/sign-up">
                <Button>Sign Up</Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="py-16 md:py-24">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6 text-balance">
              Professional Piggery Management System
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8 text-pretty">
              Streamline your pig farm operations with comprehensive tracking of
              breeding cycles, health records, tasks, and analytics.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {!user && !signupDisabled && (
                <>
                  <Link href="/auth/sign-up">
                    <Button size="lg" className="w-full sm:w-auto">
                      Sign Up
                    </Button>
                  </Link>
                  <Link href="/auth/login">
                    <Button size="lg" variant="outline" className="w-full sm:w-auto bg-transparent">
                      Sign In
                    </Button>
                  </Link>
                </>
              )}
              {!user && signupDisabled && (
                <Link href="/auth/login">
                  <Button size="lg" className="w-full sm:w-auto">
                    Sign In
                  </Button>
                </Link>
              )}
              {user && (
                <Link href="/dashboard">
                  <Button size="lg" className="w-full sm:w-auto">
                    Go to Dashboard
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </section>

        <section className="py-16 border-t border-border bg-muted/30">
          <div className="container mx-auto px-4">
            <h2 className="text-2xl md:text-3xl font-bold text-center text-foreground mb-12">
              Everything You Need to Run Your Farm
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <FeatureCard
                icon={Users}
                title="Pig Registry"
                description="Track all pigs with detailed records including breeding history, health status, and lineage."
              />
              <FeatureCard
                icon={Calendar}
                title="Task Management"
                description="Automated task generation for vaccinations, breeding schedules, and daily operations."
              />
              <FeatureCard
                icon={BarChart3}
                title="Analytics"
                description="Real-time insights on farm performance, mortality rates, and financial metrics."
              />
              <FeatureCard
                icon={Shield}
                title="Health Tracking"
                description="Monitor health records, medication withdrawal periods, and vaccination schedules."
              />
            </div>
          </div>
        </section>

        <section className="py-16 border-t border-border">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
              Ready to Optimize Your Farm?
            </h2>
            <p className="text-muted-foreground mb-8">
              Join hundreds of pig farmers already using PigTrack.
            </p>
            {!user && !signupDisabled && (
              <Link href="/auth/sign-up">
                <Button size="lg">Sign Up Today</Button>
              </Link>
            )}
            {!user && signupDisabled && (
              <p className="text-sm text-muted-foreground">
                Contact your farm administrator for access to the system.
              </p>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <div className="container mx-auto px-4 text-center text-muted-foreground">
          <p>PigTrack - Professional Piggery Management System</p>
          <p className="text-xs mt-3 flex items-center justify-center gap-1">
            Powered by{" "}
            <a
              href="https://kemmylabs.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline transition-colors"
            >
              KemmyLabs
              <Globe className="h-3 w-3" />
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <div className="p-6 rounded-lg border border-border bg-card">
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 mb-4">
        <Icon className="h-6 w-6 text-primary" />
      </div>
      <h3 className="text-lg font-semibold text-card-foreground mb-2">{title}</h3>
      <p className="text-muted-foreground text-sm">{description}</p>
    </div>
  );
}
