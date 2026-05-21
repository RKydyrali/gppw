import { useState, useRef, useEffect } from 'react';
import { MessageCircle, Send, X, Users } from 'lucide-react';
import { useGuestAuth } from '../hooks/useGuestAuth';
import { useQuery, useMutation, useAction } from 'convex/react';
import { api } from '../../convex/_generated/api';

const FRIENDS = [
  { id: 'friend1', name: 'Friend_One', avatar: '👤' },
  { id: 'friend2', name: 'Friend_Two', avatar: '🧑' },
  { id: 'friend3', name: 'Friend_Three', avatar: '👩' },
  { id: 'friend4', name: 'Friend_Four', avatar: '🧔' },
];

export default function CommunityPage() {
  const { user, userId, isReady } = useGuestAuth();
  const sendMessage = useMutation(api.chat.sendMessage);
  const generateChatResponse = useAction(api.openrouter.generateChatResponse);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatRoom, setChatRoom] = useState('');
  const [chatTitle, setChatTitle] = useState('');
  const [inputText, setInputText] = useState('');
  const [aiTyping, setAiTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const messages = useQuery(api.chat.getMessages, chatRoom ? { roomId: chatRoom } : 'skip');

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const openChat = (roomId: string, title: string) => {
    setChatRoom(roomId);
    setChatTitle(title);
    setChatOpen(true);
    setInputText('');
  };

  const handleSend = async () => {
    if (!inputText.trim() || !userId || !user) return;

    const text = inputText.trim();
    setInputText('');

    await sendMessage({
      roomId: chatRoom,
      senderId: userId,
      senderName: user.name,
      text,
      isAi: false,
    });

    // AI response for clan or friend chat
    const context = chatRoom === 'clan' ? 'clan' : 'friend';
    setAiTyping(true);
    try {
      const aiText = await generateChatResponse({ context, userText: text });
      await sendMessage({
        roomId: chatRoom,
        senderId: userId,
        senderName: chatRoom === 'clan' ? 'AI Moderator' : 'AI Friend',
        text: aiText,
        isAi: true,
      });
    } catch (e) {
      // Silent fail for AI
    } finally {
      setAiTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!isReady || !user) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-[#ffd700] text-xl animate-pulse">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full p-4">
      <div className="text-center mb-4">
        <h1 className="text-2xl font-bold text-[#ffd700]">Community</h1>
        <p className="text-[#a080c0] text-sm">Chat with friends and clan</p>
      </div>

      {/* Clan Chat */}
      <button
        onClick={() => openChat('clan', 'CLAN CHAT')}
        className="flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r from-purple-600 to-purple-800 border border-[#4a3060] hover:scale-[1.02] transition-transform mb-3"
      >
        <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
          <Users className="w-6 h-6 text-white" />
        </div>
        <div className="text-left">
          <div className="text-white font-bold">Clan Chat</div>
          <div className="text-white/70 text-xs">AI-moderated group chat</div>
        </div>
        <MessageCircle className="w-5 h-5 text-white/50 ml-auto" />
      </button>

      {/* Friends List */}
      <div className="flex-1 overflow-y-auto">
        <div className="text-[#a080c0] text-xs font-bold mb-2 tracking-wider">FRIENDS</div>
        <div className="space-y-2">
          {FRIENDS.map((friend) => (
            <button
              key={friend.id}
              onClick={() => openChat(friend.id, friend.name)}
              className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#1a0f2e] border border-[#4a3060] hover:border-[#ffd700]/50 transition-all text-left"
            >
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#2d1b4e] to-[#4a3060] flex items-center justify-center text-lg">
                {friend.avatar}
              </div>
              <div>
                <div className="text-[#f0e6ff] text-sm font-bold">{friend.name}</div>
                <div className="text-[#a080c0] text-xs">Tap to chat</div>
              </div>
              <MessageCircle className="w-4 h-4 text-[#4a3060] ml-auto" />
            </button>
          ))}
        </div>
      </div>

      {/* Chat Modal */}
      {chatOpen && (
        <div className="fixed inset-0 bg-black/90 flex items-end justify-center z-50 sm:items-center sm:p-4">
          <div className="w-full sm:w-[400px] h-[80vh] sm:h-[600px] bg-gradient-to-b from-[#2d1b4e] to-[#1a0f2e] rounded-t-2xl sm:rounded-2xl border border-[#4a3060] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-[#4a3060]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#ffd700] to-[#ff8c00] flex items-center justify-center text-sm">
                  {chatRoom === 'clan' ? '👥' : '👤'}
                </div>
                <span className="text-[#f0e6ff] font-bold">{chatTitle}</span>
              </div>
              <button onClick={() => setChatOpen(false)} className="text-[#a080c0] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages?.length === 0 && (
                <div className="text-center text-[#a080c0] text-sm py-8">
                  {chatRoom === 'clan'
                    ? 'Welcome to clan chat! AI moderator is online.'
                    : `Chat with ${chatTitle}. AI simulates your friend.`}
                </div>
              )}
              {messages?.map((msg: any) => (
                <div
                  key={msg._id}
                  className={`flex ${msg.isAi || msg.senderId !== userId ? 'justify-start' : 'justify-end'}`}
                >
                  <div
                    className={`max-w-[80%] px-3 py-2 rounded-xl text-sm ${
                      msg.isAi
                        ? 'bg-[#4a3060] text-[#f0e6ff]'
                        : msg.senderId === userId
                        ? 'bg-[#ffd700] text-[#1a0f2e]'
                        : 'bg-[#2d1b4e] text-[#f0e6ff] border border-[#4a3060]'
                    }`}
                  >
                    <div className="text-[10px] opacity-70 mb-0.5">{msg.senderName}</div>
                    <div>{msg.text}</div>
                  </div>
                </div>
              ))}
              {aiTyping && (
                <div className="flex justify-start">
                  <div className="bg-[#4a3060] text-[#f0e6ff] px-3 py-2 rounded-xl text-sm">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-white/50 rounded-full animate-bounce" />
                      <span className="w-2 h-2 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                      <span className="w-2 h-2 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t border-[#4a3060]">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleKeyPress}
                  placeholder="Type a message..."
                  className="flex-1 bg-[#0d0618] border border-[#4a3060] rounded-xl px-3 py-2 text-[#f0e6ff] text-sm focus:outline-none focus:border-[#ffd700]"
                />
                <button
                  onClick={handleSend}
                  disabled={!inputText.trim() || aiTyping}
                  className="p-2 rounded-xl bg-gradient-to-r from-[#ffd700] to-[#ff8c00] text-[#1a0f2e] disabled:opacity-30"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
