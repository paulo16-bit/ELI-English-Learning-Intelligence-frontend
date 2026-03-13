import { useState, useCallback, useEffect } from 'react';
import { Chat, Message } from '@/types/chat';

const API_URL = import.meta.env.VITE_API_URL;

const generateId = () => crypto.randomUUID();

const generateTitle = (message: string): string => {
  const words = message.split(' ').slice(0, 5).join(' ');
  return words.length > 30 ? words.substring(0, 30) + '...' : words || 'New Chat';
};

export function useChat() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentChat = chats.find(chat => chat.id === currentChatId) || null;

  // Load sessions from backend
  useEffect(() => {
    const fetchSessions = async () => {
      try {
        const response = await fetch(`${API_URL}/api/chat/sessions`);
        if (!response.ok) throw new Error('Failed to fetch sessions');
        const data = await response.json();
        const mappedChats: Chat[] = data.map((session: any) => ({
          id: session.session_id,
          title: session.title,
          messages: [], // History will be loaded on selection
          createdAt: new Date(session.updated_at),
          updatedAt: new Date(session.updated_at),
        }));
        setChats(mappedChats);
      } catch (err) {
        console.error('Error fetching sessions:', err);
      }
    };
    fetchSessions();
  }, []);

  const selectChat = useCallback(async (chatId: string) => {
    setCurrentChatId(chatId);
    setError(null);

    // Fetch message history for the selected chat if it's not already loaded
    const chat = chats.find(c => c.id === chatId);
    if (chat && chat.messages.length === 0) {
      setIsLoading(true);
      try {
        const response = await fetch(`${API_URL}/api/chat/history/${chatId}`);
        if (!response.ok) throw new Error('Failed to fetch history');
        const data = await response.json();
        const mappedMessages: Message[] = data.map((msg: any) => ({
          id: msg.id.toString(),
          role: msg.role,
          content: msg.content,
          timestamp: new Date(msg.created_at),
        }));

        setChats(prev => prev.map(c => 
          c.id === chatId ? { ...c, messages: mappedMessages } : c
        ));
      } catch (err) {
        console.error('Error fetching history:', err);
      } finally {
        setIsLoading(false);
      }
    }
  }, [chats]);

  const createNewChat = useCallback(() => {
    const newChat: Chat = {
      id: generateId(),
      title: 'New Chat',
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    setChats(prev => [newChat, ...prev]);
    setCurrentChatId(newChat.id);
    setError(null);
    return newChat.id;
  }, []);

  const renameChat = useCallback((chatId: string, newTitle: string) => {
    setChats(prev =>
      prev.map(chat =>
        chat.id === chatId
          ? { ...chat, title: newTitle, updatedAt: new Date() }
          : chat
      )
    );
  }, []);

  const deleteChat = useCallback(async (chatId: string) => {
    try {
      const response = await fetch(`${API_URL}/api/chat/session/${chatId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete session');
      
      setChats(prev => prev.filter(chat => chat.id !== chatId));
      if (currentChatId === chatId) {
        setCurrentChatId(null);
      }
    } catch (err) {
      console.error('Error deleting session:', err);
      setError('Failed to delete chat.');
    }
  }, [currentChatId]);

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isLoading) return;

    let chatId = currentChatId;

    // Create new chat if none selected
    if (!chatId) {
      chatId = generateId();
      const newChat: Chat = {
        id: chatId,
        title: generateTitle(content),
        messages: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      setChats(prev => [newChat, ...prev]);
      setCurrentChatId(chatId);
    }

    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      content,
      timestamp: new Date(),
    };

    // Add user message locally for immediate feedback
    setChats(prev =>
      prev.map(chat => {
        if (chat.id === chatId) {
          const isFirstMessage = chat.messages.length === 0;
          return {
            ...chat,
            title: isFirstMessage ? generateTitle(content) : chat.title,
            messages: [...chat.messages, userMessage],
            updatedAt: new Date(),
          };
        }
        return chat;
      })
    );

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/chat/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          session_id: chatId,
          message: content,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response');
      }

      const data = await response.json();

      const assistantMessage: Message = {
        id: generateId(),
        role: 'assistant',
        content: data.response,
        timestamp: new Date(),
      };

      setChats(prev =>
        prev.map(chat =>
          chat.id === chatId
            ? {
                ...chat,
                messages: [...chat.messages, assistantMessage],
                updatedAt: new Date(),
              }
            : chat
        )
      );
    } catch (err) {
      setError('Failed to send message. Please try again.');
      console.error('Chat error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [currentChatId, isLoading]);

  return {
    chats,
    currentChat,
    currentChatId,
    isLoading,
    error,
    createNewChat,
    selectChat,
    renameChat,
    deleteChat,
    sendMessage,
    clearError: () => setError(null),
  };
}
