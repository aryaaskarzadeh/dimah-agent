"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { MessageSquareIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageHeader,
} from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { Spinner } from "@/components/ui/spinner";
import { DEMO_SUBJECT_ID, MONTHLY_LIMIT, SUBJECT_COOKIE } from "@/lib/session";

interface BudgetSnapshot {
  id: string;
  used: number;
  limit: number;
  remaining: number;
}

function messageText(parts: { type: string; text?: string }[]) {
  return parts
    .filter((part) => part.type === "text")
    .map((part) => part.text ?? "")
    .join("");
}

export function ChatApp({ initialSignedIn }: { initialSignedIn: boolean }) {
  const [signedIn, setSignedIn] = useState(initialSignedIn);
  const [budget, setBudget] = useState<BudgetSnapshot | null>(null);
  const [input, setInput] = useState("");
  const [raceNote, setRaceNote] = useState<string | null>(null);
  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({ api: "/api/agent/support" }),
  });

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    void (async () => {
      const response = await fetch(
        `/api/agent/usage/budget?id=month:${DEMO_SUBJECT_ID}`,
      );
      if (cancelled) return;
      if (!response.ok) {
        setBudget(null);
        return;
      }
      setBudget((await response.json()) as BudgetSnapshot);
    })();
    return () => {
      cancelled = true;
    };
  }, [signedIn, status]);

  async function refreshBudget() {
    const response = await fetch(
      `/api/agent/usage/budget?id=month:${DEMO_SUBJECT_ID}`,
    );
    if (!response.ok) {
      setBudget(null);
      return;
    }
    setBudget((await response.json()) as BudgetSnapshot);
  }

  function signIn() {
    document.cookie = `${SUBJECT_COOKIE}=${DEMO_SUBJECT_ID}; path=/`;
    setSignedIn(true);
  }

  function signOut() {
    document.cookie = `${SUBJECT_COOKIE}=; path=/; max-age=0`;
    setSignedIn(false);
    setBudget(null);
    setRaceNote(null);
  }

  async function sendOverlappingTurns() {
    setRaceNote(null);
    const send = (text: string) =>
      fetch("/api/agent/support", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          trigger: "submit-message",
          messages: [
            {
              id: crypto.randomUUID(),
              role: "user",
              parts: [{ type: "text", text }],
            },
          ],
        }),
      });
    const [first, second] = await Promise.all([
      send("first overlapping turn"),
      send("second overlapping turn"),
    ]);
    const statuses = [first.status, second.status].sort((a, b) => a - b);
    setRaceNote(
      statuses[0] === 200 && statuses[1] === 402
        ? "One turn streamed. The other returned QUOTA_EXCEEDED."
        : `Unexpected statuses: ${first.status} and ${second.status}.`,
    );
    await Promise.all([first.text(), second.text()]);
    await refreshBudget();
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-3xl flex-1 flex-col gap-4 p-4 md:p-8">
      <Card>
        <CardHeader>
          <CardTitle>Support agent</CardTitle>
          <CardDescription>
            The browser sends the agent name. The server owns the model, the
            tool allow-list, and the credit hold.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2">
          {signedIn ? (
            <>
              <Badge>Signed in as {DEMO_SUBJECT_ID}</Badge>
              <Badge variant="secondary">
                {!budget
                  ? "Loading budget"
                  : budget.limit > 0
                    ? `${budget.remaining} of ${budget.limit} credits left`
                    : `${MONTHLY_LIMIT} of ${MONTHLY_LIMIT} credits left`}
              </Badge>
              <Badge variant="outline">Hold 80 · limit 100</Badge>
              <Button variant="outline" onClick={signOut}>
                Sign out
              </Button>
            </>
          ) : (
            <Button onClick={signIn}>Sign in as Arya</Button>
          )}
        </CardContent>
      </Card>

      {!signedIn ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MessageSquareIcon />
            </EmptyMedia>
            <EmptyTitle>Sign in to start a turn</EmptyTitle>
            <EmptyDescription>
              A request with no subject is denied before the model is called.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card className="flex min-h-[28rem] flex-1 flex-col">
          <CardContent className="flex min-h-0 flex-1 flex-col gap-4">
            <MessageScrollerProvider autoScroll>
              <MessageScroller className="min-h-64 flex-1">
                <MessageScrollerViewport>
                  <MessageScrollerContent className="p-1">
                    {messages.length === 0 ? (
                      <MessageScrollerItem messageId="empty">
                        <Empty>
                          <EmptyHeader>
                            <EmptyTitle>No messages yet</EmptyTitle>
                            <EmptyDescription>
                              Send a message, or fire two overlapping turns to
                              see the second hold refused.
                            </EmptyDescription>
                          </EmptyHeader>
                        </Empty>
                      </MessageScrollerItem>
                    ) : (
                      messages.map((message) => (
                        <MessageScrollerItem
                          key={message.id}
                          messageId={message.id}
                          scrollAnchor={message.role === "user"}
                        >
                          <Message
                            align={message.role === "user" ? "end" : "start"}
                          >
                            <MessageAvatar>
                              <Avatar>
                                <AvatarFallback>
                                  {message.role === "user" ? "A" : "S"}
                                </AvatarFallback>
                              </Avatar>
                            </MessageAvatar>
                            <MessageContent>
                              <MessageHeader>
                                {message.role === "user" ? "Arya" : "Support"}
                              </MessageHeader>
                              <Bubble
                                align={
                                  message.role === "user" ? "end" : "start"
                                }
                                variant={
                                  message.role === "user" ? "default" : "muted"
                                }
                              >
                                <BubbleContent>
                                  {messageText(message.parts)}
                                </BubbleContent>
                              </Bubble>
                            </MessageContent>
                          </Message>
                        </MessageScrollerItem>
                      ))
                    )}
                  </MessageScrollerContent>
                </MessageScrollerViewport>
                <MessageScrollerButton />
              </MessageScroller>
            </MessageScrollerProvider>

            {error ? (
              <Alert variant="destructive">
                <AlertTitle>Turn refused</AlertTitle>
                <AlertDescription>{error.message}</AlertDescription>
              </Alert>
            ) : null}
            {raceNote ? (
              <Alert>
                <AlertTitle>Overlapping turns</AlertTitle>
                <AlertDescription>{raceNote}</AlertDescription>
              </Alert>
            ) : null}

            <form
              className="flex flex-col gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (!input.trim() || status !== "ready") return;
                void sendMessage({ text: input });
                setInput("");
              }}
            >
              <div className="flex gap-2">
                <Input
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Ask the support agent"
                  disabled={status !== "ready"}
                />
                <Button type="submit" disabled={status !== "ready"}>
                  {status === "ready" ? (
                    "Send"
                  ) : (
                    <>
                      <Spinner data-icon="inline-start" />
                      Sending
                    </>
                  )}
                </Button>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => void sendOverlappingTurns()}
                disabled={status !== "ready"}
              >
                Send two overlapping turns
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </main>
  );
}
