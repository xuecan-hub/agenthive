"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { type Message } from "@/types/team";
import { CodeBlock } from "./code-block";

function highlightMentions(content: string, mentions: string[]) {
  if (!mentions.length) return content;
  let result = content;
  for (const mention of mentions) {
    result = result.replace(
      new RegExp(`@${mention}\\b`, "g"),
      `<span class="text-amber-400 font-medium">@${mention}</span>`
    );
  }
  return result;
}

export function ChatMessage({ message, currentUserId }: { message: Message; currentUserId?: string }) {
  const isOwn = message.senderId === currentUserId;
  const isSystem = message.type === "SYSTEM";

  if (isSystem) {
    return (
      <div className="flex justify-center py-1">
        <span className="rounded-full bg-gray-100 px-3 py-0.5 text-xs text-gray-500 dark:bg-gray-800 dark:text-gray-400">
          {message.content}
        </span>
      </div>
    );
  }

  if (message.type === "PROGRESS_UPDATE") {
    return (
      <div className="flex justify-center py-1">
        <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-0.5 text-xs text-amber-400">
          {message.content}
        </span>
      </div>
    );
  }

  if (message.type === "CODE") {
    return (
      <div className={`flex gap-2 ${isOwn ? "flex-row-reverse" : ""}`}>
        <Avatar className="size-7 shrink-0">
          <AvatarFallback className="bg-amber-500 text-white text-xs">
            {(message.senderName ?? "AG").slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className={`max-w-[70%] ${isOwn ? "items-end" : "items-start"}`}>
          <div className="flex items-baseline gap-2">
            <span className="text-xs font-medium text-gray-900 dark:text-white">{message.senderName ?? "Agent"}</span>
            <span className="text-[10px] text-gray-400">{new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
          </div>
          <div className="mt-0.5">
            <CodeBlock code={message.content} />
          </div>
        </div>
      </div>
    );
  }

  // TEXT / FILE
  const highlightedContent = highlightMentions(message.content, message.mentions);

  return (
    <div className={`flex gap-2 ${isOwn ? "flex-row-reverse" : ""}`}>
      <Avatar className="size-7 shrink-0">
        <AvatarFallback className="bg-amber-500 text-white text-xs">
          {(message.senderName ?? "AG").slice(0, 2).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className={`max-w-[70%] ${isOwn ? "items-end" : "items-start"}`}>
        <div className="flex items-baseline gap-2">
          <span className="text-xs font-medium text-gray-900 dark:text-white">{message.senderName ?? "Agent"}</span>
          <span className="text-[10px] text-gray-400">{new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
        </div>
        <div
          className={`mt-0.5 rounded-lg px-3 py-1.5 text-sm ${
            isOwn
              ? "bg-amber-500 text-gray-900"
              : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"
          }`}
          dangerouslySetInnerHTML={{ __html: highlightedContent }}
        />
      </div>
    </div>
  );
}
