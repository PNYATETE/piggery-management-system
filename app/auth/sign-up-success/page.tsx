import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CheckCircle2, Globe } from "lucide-react";

export default function SignUpSuccessPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <CheckCircle2 className="h-8 w-8 text-primary" />
            </div>
            <CardTitle>Account Created Successfully!</CardTitle>
            <CardDescription>
              Your account is ready to use immediately
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-muted-foreground">
              No email confirmation needed. You can sign in now to start managing your farm.
            </p>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button asChild className="w-full">
              <Link href="/auth/login">Sign In Now</Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
      <footer className="absolute bottom-0 left-0 right-0 py-4 text-center text-xs text-muted-foreground">
        <a
          href="https://kemmylabs.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-primary hover:underline transition-colors"
        >
          Powered by KemmyLabs
          <Globe className="h-3 w-3" />
        </a>
      </footer>
    </div>
  );
}
