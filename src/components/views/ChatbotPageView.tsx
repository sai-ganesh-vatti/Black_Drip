"use client";

import { useEffect, useRef, useState } from "react";
import {
  MessageSquare,
  RefreshCw,
  Ruler,
  Shirt,
  Truck,
  type LucideIcon,
} from "lucide-react";

const HOLOGRAM_LOGO_URL =
  "https://lh3.googleusercontent.com/aida/ALJJyrCvEx1n5-Y0C1eY3Uf00qDQbWadvr17Hv2b-7ce999kRgp8Y3gOJOFXHndEWcG6Yb7sm9IXUcF3jDGTi8xOIaXZCenqEzuX8Uy-Q0cZrBbB9v_9my_QjS7hDAbHbwDhqv-1ndWeQdBg4OfFj2ivrqWZv0OwNnC4IALFXVq_G-QnSeHL4ttVYxt-42MuJA7jvSylWRdzAbubAOYUcepDoJ3TrksTEtpKSGZ3mMzTsxdifsF9KWX_mbds92wiR9dBmvTo8A";

type TabId = "tab-orders" | "tab-custom" | "tab-returns" | "tab-care";

interface VectorMatch {
  chunk_id: string;
  section: string;
  cosine_similarity: number;
  text: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  timestamp: string;
  text: string;
  modelName?: string;
  confidence?: number;
  topMatch?: VectorMatch;
  isError?: boolean;
}

const HUB_ITEMS: Array<{
  tabId: TabId;
  Icon: LucideIcon;
  iconColorClass: string;
  title: string;
  subtitle: string;
  prompt: string;
}> = [
  {
    tabId: "tab-orders",
    Icon: Truck,
    iconColorClass: "text-primary",
    title: "Track My Order",
    subtitle: "Live courier & dispatch updates",
    prompt: "What is Blackdrip shipping turnaround and order lifecycle?",
  },
  {
    tabId: "tab-custom",
    Icon: Ruler,
    iconColorClass: "text-tertiary",
    title: "Custom Garments",
    subtitle: "Bespoke design via WhatsApp",
    prompt: "Tell me about custom 3D garments and available fabrics",
  },
  {
    tabId: "tab-returns",
    Icon: RefreshCw,
    iconColorClass: "text-primary",
    title: "Returns & Exchanges",
    subtitle: "14-day unworn exchange",
    prompt: "What is the refund policy for standard and custom garments?",
  },
  {
    tabId: "tab-care",
    Icon: Shirt,
    iconColorClass: "text-tertiary",
    title: "Garment Care",
    subtitle: "Fleece & gold print care",
    prompt: "Share heavyweight cotton, French terry, and raw denim care instructions",
  },
];

const GLOW_TABS: Array<{
  id: TabId;
  label: string;
  Icon: LucideIcon;
  prompt: string;
}> = [
  {
    id: "tab-orders",
    label: "Shipping & Orders",
    Icon: Truck,
    prompt: "Where do you ship and what is the delivery turnaround?",
  },
  {
    id: "tab-custom",
    label: "3D Customizer",
    Icon: Ruler,
    prompt: "What fabrics and customization options are supported in the 3D studio?",
  },
  {
    id: "tab-returns",
    label: "Returns & Refunds",
    Icon: RefreshCw,
    prompt: "How much refund do I get for standard vs customized garments?",
  },
  {
    id: "tab-care",
    label: "Care & Hours",
    Icon: Shirt,
    prompt: "What are Black Drip customer care active days and support hours?",
  },
];

let messageSequence = 0;

function nextMessageId(prefix: string): string {
  messageSequence += 1;
  return `${prefix}-${messageSequence}`;
}

const EMBER_SPARKS = [
  { left: "7%", size: 4, dur: "2.9s", delay: "0s" },
  { left: "14%", size: 3, dur: "3.4s", delay: "0.7s" },
  { left: "21%", size: 5, dur: "3.1s", delay: "1.2s" },
  { left: "29%", size: 3, dur: "2.7s", delay: "0.4s" },
  { left: "36%", size: 4, dur: "3.6s", delay: "1.5s" },
  { left: "44%", size: 3, dur: "2.8s", delay: "0.9s" },
  { left: "51%", size: 5, dur: "3.3s", delay: "0.2s" },
  { left: "58%", size: 4, dur: "3.0s", delay: "1.7s" },
  { left: "66%", size: 3, dur: "3.5s", delay: "0.5s" },
  { left: "74%", size: 5, dur: "2.9s", delay: "1.1s" },
  { left: "81%", size: 4, dur: "3.2s", delay: "0.3s" },
  { left: "89%", size: 3, dur: "2.6s", delay: "1.4s" },
  { left: "94%", size: 4, dur: "3.4s", delay: "0.8s" },
];

function formatCurrentTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ChatbotPageView() {
  const [activeTab, setActiveTab] = useState<TabId>("tab-orders");
  const [inputValue, setInputValue] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const threadRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    fetch("/api/chatbot")
      .then((res) => setBackendOnline(res.ok))
      .catch(() => setBackendOnline(false));
  }, []);

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  async function sendQuery(rawQuery: string) {
    const query = rawQuery.trim();
    if (query.length < 2 || isLoading) return;

    const userMsg: ChatMessage = {
      id: nextMessageId("user"),
      role: "user",
      timestamp: formatCurrentTime(),
      text: query,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    setIsLoading(true);

    try {
      const response = await fetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, top_k: 3 }),
      });

      const data = await response.json();

      if (!response.ok) {
        setBackendOnline(false);
        setMessages((prev) => [
          ...prev,
          {
            id: nextMessageId("err"),
            role: "assistant",
            timestamp: formatCurrentTime(),
            text:
              data?.detail ||
              "Chatbot service is offline. Start it with .\\chatbot_cust\\start.ps1",
            isError: true,
          },
        ]);
        return;
      }

      setBackendOnline(true);
      const topMatch: VectorMatch | undefined =
        data?.vector_search?.top_matches?.[0];

      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId("bot"),
          role: "assistant",
          timestamp: formatCurrentTime(),
          text:
            data?.answer ||
            "No matching policy found. Contact support@blackdrip.studio.",
          modelName: data?.selected_model?.model_name,
          confidence: data?.selected_model?.confidence,
          topMatch,
        },
      ]);
    } catch {
      setBackendOnline(false);
      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId("err"),
          role: "assistant",
          timestamp: formatCurrentTime(),
          text: "Could not reach /api/chatbot. Please make sure the Windows RAG API is running via .\\chatbot_cust\\start.ps1",
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  function selectHubTopic(tabId: TabId, prompt: string) {
    setActiveTab(tabId);
    void sendQuery(prompt);
  }

  function sendQuickPrompt(prompt: string) {
    void sendQuery(prompt);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendQuery(inputValue);
  }

  function handleTextareaChange(event: React.ChangeEvent<HTMLTextAreaElement>) {
    const el = event.target;
    setInputValue(el.value);
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }

  function handleTextareaKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendQuery(inputValue);
    }
  }

  return (
    <div className="chatbot-hub-shell max-w-7xl mx-auto w-full p-gutter-md grid grid-cols-1 lg:grid-cols-12 gap-gutter-md flex-1 items-stretch">
      {/* Left Sidebar: Brand Hologram + All-in-One Care Hub + Custom Atelier WhatsApp */}
      <aside className="chatbot-hub-sidebar lg:col-span-3 flex flex-col justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-md">
          {/* Brand Hologram Card */}
          <section className="rounded-xl bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col items-center text-center gap-gutter-sm">
            <div className="w-24 h-24 rounded-lg overflow-hidden border border-primary hologram-badge bg-surface-container-lowest flex items-center justify-center">
              {!logoFailed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={HOLOGRAM_LOGO_URL}
                  alt="Blackdrip 3D holographic logo in gold, black, and red"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                <span className="font-headline text-title-lg text-primary tracking-widest">
                  BD
                </span>
              )}
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-headline text-title-lg text-primary tracking-widest">
                BLACKDRIP
              </span>
              <span className="font-label text-label-sm text-on-surface-variant">
                {backendOnline === false ? "Atelier · Offline" : "Atelier · Live"}
              </span>
            </div>
          </section>

          {/* All-in-One Care Hub Navigation */}
          <nav aria-label="All-in-one care hub" className="flex flex-col gap-gutter-sm">
            <span className="font-label text-label-sm text-outline uppercase tracking-widest px-gutter-xs">
              ALL-IN-ONE CARE HUB
            </span>

            {HUB_ITEMS.map((item) => {
              const isSelected = activeTab === item.tabId;
              const ItemIcon = item.Icon;
              return (
                <button
                  key={item.tabId}
                  type="button"
                  onClick={() => selectHubTopic(item.tabId, item.prompt)}
                  className={`w-full text-left rounded-lg border p-gutter-md flex items-start gap-gutter-sm transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F2CA50] ${
                    isSelected
                      ? "bg-surface-container border-primary hover:bg-surface-container-high"
                      : "bg-surface-container-low border-outline-variant hover:border-primary hover:bg-surface-container"
                  }`}
                >
                  <ItemIcon
                    size={16}
                    className={`${item.iconColorClass} shrink-0 mt-1`}
                    aria-hidden="true"
                  />
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-title text-title-md text-on-surface">
                      {item.title}
                    </span>
                    <span className="font-body text-body-md text-on-surface-variant">
                      {item.subtitle}
                    </span>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Custom Atelier Direct WhatsApp Card */}
        <article className="rounded-xl bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
          <header className="flex items-start justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-title text-title-md text-on-surface">
                Custom Atelier
              </h2>
              <p className="font-label text-label-sm text-primary">
                Custom Design &amp; Sizing
              </p>
            </div>
            <span className="font-label text-label-sm text-tertiary">Direct</span>
          </header>
          <div>
            <p className="font-body text-body-md text-on-surface-variant text-pretty">
              All custom garment designs, fabric swatches, and personal sizing are
              handled directly with our stylists on WhatsApp.
            </p>
          </div>
          <footer className="pt-gutter-xs">
            <button
              type="button"
              onClick={() =>
                sendQuickPrompt(
                  "Connect me with a Blackdrip stylist on WhatsApp for custom garment sizing and studio contact"
                )
              }
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full bg-surface-container-high text-primary border border-primary font-label text-label-lg transition-colors duration-150 hover:bg-primary hover:text-on-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F2CA50]"
            >
              <MessageSquare size={16} aria-hidden="true" />
              <span>Chat on WhatsApp</span>
            </button>
          </footer>
        </article>
      </aside>

      {/* Right Main Panel: Customer Care Chat + Glowing Tabs + Fire-Lined Search Bar */}
      <main className="chatbot-hub-main lg:col-span-9 rounded-xl bg-surface-container-low border border-outline-variant flex flex-col justify-between overflow-hidden">
        {/* Top Header */}
        <header className="px-gutter-lg py-gutter-md border-b border-outline-variant bg-surface-container flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-md text-on-surface">
              Blackdrip Customer Care
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Instant order tracking, returns, and bespoke WhatsApp atelier routing
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-primary tabular-nums">
              Order #BD-8492
            </span>
            <button
              type="button"
              onClick={() =>
                sendQuickPrompt("How do order modifications and cancellations work?")
              }
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-surface-container-high border border-primary text-primary font-label text-label-sm hover:bg-primary hover:text-on-primary transition-colors duration-150"
            >
              <MessageSquare size={14} aria-hidden="true" />
              <span>Custom Sizing on WhatsApp</span>
            </button>
          </div>
        </header>

        {/* Conversation Thread */}
        <div
          id="chat-thread"
          ref={threadRef}
          className="chatbot-hub-thread flex-1 p-gutter-lg flex flex-col gap-gutter-lg overflow-y-auto"
        >
          {/* Concierge Welcome */}
          <div className="flex items-start gap-gutter-md max-w-2xl">
            {!logoFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={HOLOGRAM_LOGO_URL}
                alt="Blackdrip Concierge"
                className="w-9 h-9 shrink-0 rounded-full object-cover border border-primary"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
              />
            ) : (
              <div className="w-9 h-9 shrink-0 rounded-full border border-primary bg-surface-container-lowest flex items-center justify-center font-headline text-label-sm text-primary">
                BD
              </div>
            )}
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant">
                Blackdrip Concierge · 09:00 AM
              </span>
              <div className="rounded-lg bg-surface-container border border-outline-variant p-gutter-md">
                <p className="font-body text-body-md text-on-surface text-pretty">
                  Welcome to Blackdrip. I can help you track an active drop, start a
                  return or exchange, or share garment care instructions. For custom
                  clothing designs and personal sizing, I will connect you straight to
                  our atelier team on WhatsApp.
                </p>
              </div>
            </div>
          </div>

          {/* User Message */}
          <div className="flex flex-col items-end gap-gutter-xs self-end max-w-xl">
            <span className="font-label text-label-sm text-on-surface-variant">
              You · 09:01 AM
            </span>
            <div className="rounded-lg bg-surface-container-high border border-outline-variant p-gutter-md">
              <p className="font-body text-body-md text-on-surface text-pretty">
                Can you check order #BD-8492? Also I want to customize a hoodie with
                gold crest embroidery.
              </p>
            </div>
          </div>

          {/* Concierge Reply + Side-by-Side Order & WhatsApp Cards */}
          <div className="flex items-start gap-gutter-md max-w-3xl">
            {!logoFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={HOLOGRAM_LOGO_URL}
                alt="Blackdrip Concierge"
                className="w-9 h-9 shrink-0 rounded-full object-cover border border-primary"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
              />
            ) : (
              <div className="w-9 h-9 shrink-0 rounded-full border border-primary bg-surface-container-lowest flex items-center justify-center font-headline text-label-sm text-primary">
                BD
              </div>
            )}
            <div className="flex flex-col gap-gutter-md flex-1">
              <span className="font-label text-label-sm text-on-surface-variant">
                Blackdrip Concierge · 09:01 AM
              </span>

              <div className="rounded-lg bg-surface-container border border-outline-variant p-gutter-md">
                <p className="font-body text-body-md text-on-surface text-pretty">
                  Your order is packed and moving with Pan-India Express. Since custom
                  gold crest embroidery and sizing are tailored one-on-one, tap the
                  WhatsApp card below to continue with a stylist.
                </p>
              </div>

              {/* Dual Action/Status Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-stretch">
                {/* Order Status Card */}
                <article className="h-full rounded-lg bg-surface-container border border-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-sm">
                  <header className="flex items-start justify-between gap-gutter-sm">
                    <div className="flex flex-col gap-gutter-xs">
                      <span className="font-mono text-mono-md text-primary">
                        #BD-8492
                      </span>
                      <h2 className="font-title text-title-md text-on-surface">
                        In Transit · Pan-India Express
                      </h2>
                    </div>
                    <Truck size={16} className="text-primary shrink-0" aria-hidden="true" />
                  </header>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Dispatched from atelier QC. Estimated turnaround 5–8 business days
                    across India.
                  </p>
                  <footer className="pt-gutter-xs">
                    <button
                      type="button"
                      onClick={() =>
                        sendQuickPrompt(
                          "What are the order lifecycle stages and delivery time?"
                        )
                      }
                      className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-surface-container-high border border-outline-variant text-on-surface font-label text-label-sm hover:border-primary hover:text-primary transition-colors duration-150"
                    >
                      <span>View Lifecycle Stages</span>
                    </button>
                  </footer>
                </article>

                {/* WhatsApp Stylist Card */}
                <article className="h-full rounded-lg bg-surface-container border border-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-sm">
                  <header className="flex items-start justify-between gap-gutter-sm">
                    <div className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-tertiary">
                        Bespoke Atelier
                      </span>
                      <h2 className="font-title text-title-md text-on-surface">
                        Gold Crest &amp; Custom Fit
                      </h2>
                    </div>
                    <Ruler size={16} className="text-tertiary shrink-0" aria-hidden="true" />
                  </header>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Ask about 380gsm cotton, 14oz raw denim, French terry, or custom
                    return rules.
                  </p>
                  <footer className="pt-gutter-xs">
                    <button
                      type="button"
                      onClick={() =>
                        sendQuickPrompt(
                          "How does custom 3D garment return and refund work?"
                        )
                      }
                      className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-surface-container-high border border-primary text-primary font-label text-label-sm hover:bg-primary hover:text-on-primary transition-colors duration-150"
                    >
                      <span>Ask About Custom Policy</span>
                    </button>
                  </footer>
                </article>
              </div>
            </div>
          </div>

          {/* Live Vector-RAG Conversation Messages */}
          {messages.map((msg) =>
            msg.role === "user" ? (
              <div
                key={msg.id}
                className="flex flex-col items-end gap-gutter-xs self-end max-w-xl"
              >
                <span className="font-label text-label-sm text-on-surface-variant">
                  You · {msg.timestamp}
                </span>
                <div className="rounded-lg bg-surface-container-high border border-outline-variant p-gutter-md">
                  <p className="font-body text-body-md text-on-surface text-pretty">
                    {msg.text}
                  </p>
                </div>
              </div>
            ) : (
              <div key={msg.id} className="flex items-start gap-gutter-md max-w-3xl">
                {!logoFailed ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={HOLOGRAM_LOGO_URL}
                    alt="Blackdrip Concierge"
                    className="w-9 h-9 shrink-0 rounded-full object-cover border border-primary"
                    referrerPolicy="no-referrer"
                    onError={() => setLogoFailed(true)}
                  />
                ) : (
                  <div className="w-9 h-9 shrink-0 rounded-full border border-primary bg-surface-container-lowest flex items-center justify-center font-headline text-label-sm text-primary">
                    BD
                  </div>
                )}
                <div className="flex flex-col gap-gutter-xs flex-1">
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <span className="font-label text-label-sm text-on-surface-variant">
                      Blackdrip Concierge · {msg.timestamp}
                    </span>
                    {msg.modelName && (
                      <span className="font-mono text-label-sm text-primary">
                        {msg.modelName}
                        {typeof msg.confidence === "number"
                          ? ` · cos ${msg.confidence.toFixed(2)}`
                          : ""}
                      </span>
                    )}
                  </div>
                  <div
                    className={`rounded-lg bg-surface-container border p-gutter-md ${
                      msg.isError ? "border-[#FFB4AB]" : "border-outline-variant"
                    }`}
                  >
                    <p className="font-body text-body-md text-on-surface text-pretty whitespace-pre-line">
                      {msg.text}
                    </p>
                  </div>
                </div>
              </div>
            )
          )}

          {isLoading && (
            <div className="flex items-start gap-gutter-md max-w-2xl">
              <div className="w-9 h-9 shrink-0 rounded-full border border-primary bg-surface-container-lowest flex items-center justify-center font-headline text-label-sm text-primary">
                BD
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant">
                  Blackdrip Concierge · Searching vectors...
                </span>
                <div className="rounded-lg bg-surface-container border border-outline-variant p-gutter-md">
                  <p className="font-mono text-mono-md text-on-surface-variant">
                    Tokenizing query &amp; matching knowledge chunks...
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Dock: Flame Waves + Ember Sparks + Glowing Tabs + Dark Pill Chatbar */}
        <footer className="fire-dock px-gutter-lg py-gutter-md border-t border-outline-variant bg-surface-container flex flex-col gap-gutter-sm">
          {/* Flowing Flame Waves & Floating Ember Sparks */}
          <div className="fire-stage" aria-hidden="true">
            <div className="fire-underglow" />
            <svg
              className="fire-waves-track fire-waves-track--back"
              viewBox="0 0 1200 80"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="flameWaveGradBack" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FF6B00" stopOpacity="0.15" />
                  <stop offset="55%" stopColor="#F7A00F" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#BB0112" stopOpacity="0.7" />
                </linearGradient>
              </defs>
              <path
                fill="url(#flameWaveGradBack)"
                d="M0,48 C100,16 200,64 300,34 C400,6 500,56 600,48 C700,16 800,64 900,34 C1000,6 1100,56 1200,48 L1200,80 L0,80 Z"
              />
            </svg>
            <svg
              className="fire-waves-track"
              viewBox="0 0 1200 80"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="flameWaveGradFront" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FF9E2C" stopOpacity="0.35" />
                  <stop offset="50%" stopColor="#F2CA50" stopOpacity="0.78" />
                  <stop offset="100%" stopColor="#FFF0B8" stopOpacity="0.95" />
                </linearGradient>
              </defs>
              <path
                fill="url(#flameWaveGradFront)"
                d="M0,56 C120,26 220,66 330,38 C440,14 510,60 600,56 C720,26 820,66 930,38 C1040,14 1110,60 1200,56 L1200,80 L0,80 Z"
              />
            </svg>
            {EMBER_SPARKS.map((spark, idx) => (
              <span
                key={idx}
                className="ember-spark"
                style={
                  {
                    left: spark.left,
                    width: `${spark.size}px`,
                    height: `${spark.size}px`,
                    "--ember-dur": spark.dur,
                    "--ember-delay": spark.delay,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>

          {/* Glowing Tabs above Search Bar */}
          <div className="fire-tabs-row flex flex-wrap items-center gap-gutter-sm">
            {GLOW_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              const TabIcon = tab.Icon;
              return (
                <button
                  key={tab.id}
                  id={tab.id}
                  type="button"
                  onClick={() => selectHubTopic(tab.id, tab.prompt)}
                  className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border font-label text-label-sm transition-all duration-150 ${
                    isActive
                      ? "bg-surface-container-high border-primary text-primary tab-glow-active"
                      : "fire-tab-idle border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary tab-glow-idle"
                  }`}
                >
                  <TabIcon size={14} aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Animated Fire Chatbar */}
          <form onSubmit={handleSubmit} className="fire-chat-wrapper">
            <div className="chat-inner">
              <textarea
                id="chatInput"
                ref={textareaRef}
                className="fire-chat-input"
                rows={1}
                value={inputValue}
                onChange={handleTextareaChange}
                onKeyDown={handleTextareaKeyDown}
                placeholder="Ask about orders, returns, garment care, or custom drops..."
                aria-label="Ask Blackdrip Customer Care"
              />
              <button
                type="submit"
                className="send-btn"
                title="Send"
                disabled={isLoading || inputValue.trim().length < 2}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                </svg>
              </button>
            </div>
          </form>
        </footer>
      </main>
    </div>
  );
}
