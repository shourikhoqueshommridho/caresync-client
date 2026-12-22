import type { Metadata } from "next";
import AiHealthAssistantClient from "./AiHealthAssistantClient";

export const metadata: Metadata = {
  title: "AI Health Assistant | CareSync",
  description:
    "Ask general health education questions, explore common symptoms, and connect with CareSync specialists. General guidance only—not a substitute for medical advice.",
};

export default function AiHealthAssistantPage() {
  return <AiHealthAssistantClient />;
}
