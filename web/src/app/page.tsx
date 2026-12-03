"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Root has no page of its own in the app router; send visitors to the login
// flow, which decides between /setup, /login, and the authenticated area.
export default function RootPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/login");
  }, [router]);

  return null;
}
