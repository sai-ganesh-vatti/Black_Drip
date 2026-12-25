import type { Metadata } from "next";
import "./chatbot.css";

export const metadata: Metadata = {
  title: "Blackdrip Customer Care Hub",
  description:
    "Instant order tracking, returns, and bespoke WhatsApp atelier routing.",
};

export default function ChatbotLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="chatbot-hub flex flex-col">{children}</div>;
}
