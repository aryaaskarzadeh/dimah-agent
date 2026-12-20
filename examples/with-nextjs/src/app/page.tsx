import { cookies } from "next/headers";
import { Suspense } from "react";
import { ChatApp } from "@/components/chat";
import { Spinner } from "@/components/ui/spinner";
import { DEMO_SUBJECT_ID, SUBJECT_COOKIE } from "@/lib/session";

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-full w-full max-w-3xl flex-1 items-center justify-center p-4">
          <Spinner />
        </main>
      }
    >
      <SignedInChat />
    </Suspense>
  );
}

async function SignedInChat() {
  const cookieStore = await cookies();
  const signedIn = cookieStore.get(SUBJECT_COOKIE)?.value === DEMO_SUBJECT_ID;
  return <ChatApp initialSignedIn={signedIn} />;
}
