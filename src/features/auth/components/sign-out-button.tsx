"use client";

import * as React from "react";
import { LogOut, Loader2 } from "lucide-react";
import { createClient } from "@/core/supabase/client";
import { Button } from "@/shared/components/ui/button";
import { isSupabaseConfiguredClient } from "@/core/supabase/client-config";

export function SignOutButton() {
  const [pending, startTransition] = React.useTransition();

  function handleSignOut() {
    if (!isSupabaseConfiguredClient()) return;
    startTransition(async () => {
      try {
        const supabase = createClient();
        await supabase.auth.signOut();
        window.location.href = "/";
      } catch {
        // ignore
      }
    });
  }

  return (
    <Button variant="outline" onClick={handleSignOut} disabled={pending}>
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <LogOut className="h-4 w-4" />
      )}
      退出登录
    </Button>
  );
}
