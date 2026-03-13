import { useState } from 'react';
import { useChat } from '@/hooks/useChat';
import { ChatSidebar } from '@/components/chat/ChatSidebar';
import { ChatArea } from '@/components/chat/ChatArea';

const Index = () => {
  const {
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
  } = useChat();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleNewChat = () => {
    createNewChat();
    setSidebarOpen(false);
  };

  const handleSelectChat = (chatId: string) => {
    selectChat(chatId);
    setSidebarOpen(false);
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <ChatSidebar
        chats={chats}
        currentChatId={currentChatId}
        onSelectChat={handleSelectChat}
        onNewChat={handleNewChat}
        onRenameChat={renameChat}
        onDeleteChat={deleteChat}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />
      <main className="flex-1 flex flex-col min-w-0">
        <ChatArea
          chat={currentChat}
          isLoading={isLoading}
          error={error}
          onSend={sendMessage}
          onNewChat={handleNewChat}
        />
      </main>
    </div>
  );
};

export default Index;
