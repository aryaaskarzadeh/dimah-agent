"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import {
  ArrowUpIcon,
  CheckIcon,
  CircleAlertIcon,
  CopyIcon,
  MessageCircleDashedIcon,
  MessageSquareIcon,
  RefreshCcwIcon,
  SquareIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { Marker, MarkerContent, MarkerIcon } from "@/components/ui/marker";
import {
  Message,
  MessageContent,
  MessageFooter,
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { DEMO_SUBJECT_ID, MONTHLY_LIMIT, SUBJECT_COOKIE } from "@/lib/session";

interface BudgetSnapshot {
  id: string;
  used: number;
  limit: number;
  remaining: number;
}

const suggestions = [
  "What does this agent do?",
  "How does the credit hold work?",
];

function turnError(error: Error) {
  try {
    const body = JSON.parse(error.message) as { message?: string };
    if (typeof body.message === "string" && body.message.length > 0) {
      return body.message;
    }
  } catch {
    // The SDK reports the response body as the error message.
  }
  return error.message;
}

function messageText(parts: { type: string; text?: string }[]) {
  return parts
    .filter((part) => part.type === "text")
    .map((part) => part.text ?? "")
    .join("");
}

function MessageAction({
  label,
  children,
  ...props
}: ComponentProps<typeof Button> & { label: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            {...props}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>
        <p>{label}</p>
      </TooltipContent>
    </Tooltip>
  );
}

export function ChatApp({ initialSignedIn }: { initialSignedIn: boolean }) {
  const [signedIn, setSignedIn] = useState(initialSignedIn);
  const [budget, setBudget] = useState<BudgetSnapshot | null>(null);
  const [input, setInput] = useState("");
  const [raceNote, setRaceNote] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const { messages, sendMessage, regenerate, stop, status, error } = useChat({
    transport: new DefaultChatTransport({ api: "/api/agent/support" }),
  });
  const busy = status === "submitted" || status === "streaming";
  const canSend = input.trim().length > 0 && !busy;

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

  useEffect(() => {
    if (!copiedId) return;
    const timeout = setTimeout(() => setCopiedId(null), 2000);
    return () => clearTimeout(timeout);
  }, [copiedId]);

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

  function send(text: string) {
    const next = text.trim();
    if (!next || busy) return;
    void sendMessage({ text: next });
    setInput("");
  }

  async function sendOverlappingTurns() {
    setRaceNote(null);
    const sendTurn = (text: string) =>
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
      sendTurn("first overlapping turn"),
      sendTurn("second overlapping turn"),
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
    <main className="mx-auto flex h-svh w-full max-w-3xl flex-col gap-4 p-4 md:p-8">
      {!signedIn ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Support agent</CardTitle>
              <CardDescription>
                The browser sends the agent name. The server owns the model, the
                tool allow-list, and the credit hold.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={signIn}>Sign in as Arya</Button>
            </CardContent>
          </Card>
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
        </>
      ) : (
        <MessageScrollerProvider autoScroll>
          <Card className="flex min-h-0 flex-1 flex-col gap-0 py-0">
            <CardHeader className="border-b py-(--card-spacing)">
              <CardTitle>Support agent</CardTitle>
              <CardDescription>
                The browser sends the agent name. The server owns the model, the
                tool allow-list, and the credit hold.
              </CardDescription>
              <CardAction>
                <Button variant="outline" onClick={signOut}>
                  Sign out
                </Button>
              </CardAction>
              <div className="col-span-full flex flex-wrap items-center gap-2 pt-2">
                <Badge>Signed in as {DEMO_SUBJECT_ID}</Badge>
                <Badge variant="secondary">
                  {!budget
                    ? "Loading budget"
                    : budget.limit > 0
                      ? `${budget.remaining} of ${budget.limit} credits left`
                      : `${MONTHLY_LIMIT} of ${MONTHLY_LIMIT} credits left`}
                </Badge>
                <Badge variant="outline">Hold 80 · limit 100</Badge>
              </div>
            </CardHeader>
            <CardContent className="flex min-h-0 flex-1 flex-col overflow-hidden p-0">
              {messages.length === 0 ? (
                <Empty className="h-full">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <MessageCircleDashedIcon />
                    </EmptyMedia>
                    <EmptyTitle>No messages yet</EmptyTitle>
                    <EmptyDescription>
                      Send a message, or fire two overlapping turns to see the
                      second hold refused.
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <div className="flex flex-wrap justify-center gap-2">
                      {suggestions.map((suggestion) => (
                        <Button
                          key={suggestion}
                          variant="outline"
                          size="sm"
                          onClick={() => send(suggestion)}
                        >
                          {suggestion}
                        </Button>
                      ))}
                    </div>
                  </EmptyContent>
                </Empty>
              ) : (
                <MessageScroller>
                  <MessageScrollerViewport>
                    <MessageScrollerContent
                      aria-busy={busy}
                      className="gap-6 p-(--card-spacing)"
                    >
                      {messages.map((message) => {
                        if (message.role === "user") {
                          return (
                            <MessageScrollerItem
                              key={message.id}
                              messageId={message.id}
                              scrollAnchor
                            >
                              <Message align="end">
                                <MessageContent>
                                  <Bubble align="end" variant="muted">
                                    <BubbleContent>
                                      {messageText(message.parts)}
                                    </BubbleContent>
                                  </Bubble>
                                </MessageContent>
                              </Message>
                            </MessageScrollerItem>
                          );
                        }

                        const text = messageText(message.parts);
                        const streaming =
                          busy && message.id === messages.at(-1)?.id;

                        return (
                          <MessageScrollerItem
                            key={message.id}
                            messageId={message.id}
                          >
                            <Message>
                              <MessageContent className="gap-2">
                                {text ? (
                                  <p className="whitespace-pre-wrap">{text}</p>
                                ) : streaming ? (
                                  <Marker role="status">
                                    <MarkerIcon>
                                      <Spinner />
                                    </MarkerIcon>
                                    <MarkerContent className="shimmer">
                                      Thinking...
                                    </MarkerContent>
                                  </Marker>
                                ) : null}
                                {text && !streaming ? (
                                  <MessageFooter className="px-0">
                                    <MessageAction
                                      label={
                                        copiedId === message.id
                                          ? "Copied"
                                          : "Copy"
                                      }
                                      onClick={() => {
                                        void navigator.clipboard
                                          .writeText(text)
                                          .then(() => setCopiedId(message.id))
                                          .catch(() => undefined);
                                      }}
                                    >
                                      {copiedId === message.id ? (
                                        <CheckIcon />
                                      ) : (
                                        <CopyIcon />
                                      )}
                                    </MessageAction>
                                    <MessageAction
                                      label="Retry"
                                      disabled={busy}
                                      onClick={() => {
                                        void regenerate({
                                          messageId: message.id,
                                        });
                                      }}
                                    >
                                      <RefreshCcwIcon />
                                    </MessageAction>
                                  </MessageFooter>
                                ) : null}
                              </MessageContent>
                            </Message>
                          </MessageScrollerItem>
                        );
                      })}
                      {status === "submitted" ? (
                        <MessageScrollerItem messageId="thinking">
                          <Marker role="status">
                            <MarkerIcon>
                              <Spinner />
                            </MarkerIcon>
                            <MarkerContent className="shimmer">
                              Thinking...
                            </MarkerContent>
                          </Marker>
                        </MessageScrollerItem>
                      ) : null}
                    </MessageScrollerContent>
                  </MessageScrollerViewport>
                  <MessageScrollerButton />
                </MessageScroller>
              )}
            </CardContent>
            {error || raceNote ? (
              <div className="flex flex-col gap-2 px-(--card-spacing) pt-3">
                {error ? (
                  <Alert variant="destructive">
                    <CircleAlertIcon />
                    <AlertTitle>Turn refused</AlertTitle>
                    <AlertDescription>{turnError(error)}</AlertDescription>
                  </Alert>
                ) : null}
                {raceNote ? (
                  <Alert>
                    <AlertTitle>Overlapping turns</AlertTitle>
                    <AlertDescription>{raceNote}</AlertDescription>
                  </Alert>
                ) : null}
              </div>
            ) : null}
            <CardFooter className="flex-col items-stretch gap-2">
              <form
                ref={formRef}
                className="w-full"
                onSubmit={(event) => {
                  event.preventDefault();
                  send(input);
                }}
              >
                <InputGroup>
                  <InputGroupTextarea
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder="Ask the support agent"
                    aria-label="Message"
                    disabled={busy}
                    className="min-h-14 p-3"
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        formRef.current?.requestSubmit();
                      }
                    }}
                  />
                  <InputGroupAddon align="block-end" className="pt-1">
                    {busy ? (
                      <InputGroupButton
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        className="ml-auto rounded-full"
                        aria-label="Stop"
                        onClick={() => stop()}
                      >
                        <SquareIcon />
                      </InputGroupButton>
                    ) : (
                      <InputGroupButton
                        type="submit"
                        variant="default"
                        size="icon-sm"
                        className="ml-auto rounded-full"
                        disabled={!canSend}
                        aria-label="Send"
                      >
                        <ArrowUpIcon />
                      </InputGroupButton>
                    )}
                  </InputGroupAddon>
                </InputGroup>
              </form>
              <Button
                type="button"
                variant="outline"
                onClick={() => void sendOverlappingTurns()}
                disabled={busy}
              >
                Send two overlapping turns
              </Button>
            </CardFooter>
          </Card>
        </MessageScrollerProvider>
      )}
    </main>
  );
}
