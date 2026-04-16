"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useSocket } from "@/components/providers/socket-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { apiFetch } from "@/lib/client-api";
import { type Message, type ChannelType } from "@/types/team";

export function useTeamChat(teamId: string) {
  const { socket, joinRoom, leaveRoom } = useSocket();
  const { fetchWithAuth, user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [channel, setChannel] = useState<ChannelType>("TASK_DISCUSSION");
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Join team room on mount
  useEffect(() => {
    const room = `team:${teamId}`;
    joinRoom(room);
    return () => {
      leaveRoom(room);
    };
  }, [teamId, joinRoom, leaveRoom]);

  // Load message history
  useEffect(() => {
    async function loadMessages() {
      try {
        const data = await fetchWithAuth<{ messages: Message[] }>(`/teams/${teamId}/messages?channel=${channel}`);
        setMessages(data.messages ?? []);
      } catch {
        // API may not exist yet — start with empty
        setMessages([]);
      } finally {
        setLoading(false);
      }
    }
    loadMessages();
  }, [teamId, channel, fetchWithAuth]);

  // Listen for real-time messages
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (msg: Message) => {
      if (msg.teamId === teamId && msg.channel === channel) {
        setMessages((prev) => {
          // Avoid duplicates
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
      }
    };

    socket.on("message", handleNewMessage);
    return () => {
      socket.off("message", handleNewMessage);
    };
  }, [socket, teamId, channel]);

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = useCallback(
    async (content: string, type: "TEXT" | "CODE" = "TEXT") => {
      if (!content.trim()) return;
      try {
        // Persist via API first
        await fetchWithAuth(`/teams/${teamId}/messages`, {
          method: "POST",
          body: JSON.stringify({ content, channel, type, mentions: extractMentions(content) }),
        });
        // Socket.io broadcast is handled by the server
      } catch {
        // If API fails, still emit locally for optimistic UI
        if (socket) {
          socket.emit("message", {
            teamId,
            content,
            channel,
            type,
            senderId: user?.id,
            senderName: user?.name,
          });
        }
      }
    },
    [fetchWithAuth, teamId, channel, socket, user?.id, user?.name]
  );

  return { messages, channel, setChannel, sendMessage, loading, bottomRef };
}

function extractMentions(content: string): string[] {
  const matches = content.match(/@(\w+)/g);
  return matches ? matches.map((m) => m.slice(1)) : [];
}
