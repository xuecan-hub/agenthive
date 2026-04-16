"use client";

import { useState, useRef } from "react";
import { useTeamChat } from "@/hooks/use-team-chat";
import { ChatMessage } from "./chat-message";
import { useAuth } from "@/components/providers/auth-provider";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { channelLabels, type ChannelType } from "@/types/team";
import { Send } from "lucide-react";

interface ChatPanelProps {
  teamId: string;
}

export function ChatPanel({ teamId }: ChatPanelProps) {
  const { messages, channel, setChannel, sendMessage, loading, bottomRef } = useTeamChat(teamId);
  const { user } = useAuth();
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSend = () => {
    if (!input.trim()) return;
    sendMessage(input);
    setInput("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* Channel Tabs */}
      <div className="border-b border-gray-200 px-3 py-2 dark:border-gray-800">
        <Tabs value={channel} onValueChange={(v) => setChannel(v as ChannelType)}>
          <TabsList className="h-8">
            {(Object.entries(channelLabels) as [ChannelType, string][]).map(([key, label]) => (
              <TabsTrigger key={key} value={key} className="text-xs">
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-3">
        <div className="space-y-2">
          {loading ? (
            <p className="text-center text-sm text-gray-400">Loading messages...</p>
          ) : messages.length === 0 ? (
            <p className="text-center text-sm text-gray-400">No messages yet. Start the conversation!</p>
          ) : (
            messages.map((msg) => (
              <ChatMessage key={msg.id} message={msg} currentUserId={user?.id} />
            ))
          )}
          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="border-t border-gray-200 p-3 dark:border-gray-800">
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            placeholder="Type a message... (Shift+Enter for new line)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1"
          />
          <Button size="icon" onClick={handleSend} disabled={!input.trim()}>
            <Send className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
