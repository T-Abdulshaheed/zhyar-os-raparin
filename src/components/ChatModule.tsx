import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  Send,
  Plus,
  Users,
  MessageCircle,
  ChevronRight,
  Trash2,
  UserPlus,
  Check,
  CheckCheck,
  Smile,
  Info,
  Globe,
  Shield,
} from 'lucide-react';

export const GENERAL_CHAT_ID = 'general';

const SENDER_NAME_COLORS = [
  'text-[#0F513E]',
  'text-[#1D6F8A]',
  'text-[#9A6324]',
  'text-[#7E3AF2]',
  'text-[#BE185D]',
  'text-[#047857]',
  'text-[#C2410C]',
];

const QUICK_EMOJIS = ['👋', '👍', '❤️', '🙏', '🎉', '✅', '👏', '🌹', '💡', '📌'];

function getNameColor(id: string): string {
  let hash = 0;
  for (let i = 0; i < (id || '').length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) % SENDER_NAME_COLORS.length;
  }
  return SENDER_NAME_COLORS[Math.abs(hash) % SENDER_NAME_COLORS.length];
}

function formatChatTime(iso?: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function formatDayLabel(iso?: string): string {
  if (!iso) return '';
  const datePart = iso.slice(0, 10);
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  if (datePart === today) return 'ئەمڕۆ';
  if (datePart === yesterday) return 'دوێنێ';
  return datePart;
}

export function ChatModule({
  currentUser,
  isSystemAdmin,
  canCreateGroup,
  users,
  chatGroups,
  chatMessages,
  lastSeenMap,
  onMarkGroupSeen,
  onSendMessage,
  onCreateGroup,
  onUpdateGroup,
  onDeleteGroup,
  onToast,
  Modal,
  ConfirmDialog,
}: any) {
  const [selectedGroupId, setSelectedGroupId] = useState<string>(GENERAL_CHAT_ID);
  const [mobileShowChat, setMobileShowChat] = useState<boolean>(false);
  const [searchChat, setSearchChat] = useState('');
  const [draftText, setDraftText] = useState('');
  const [sending, setSending] = useState(false);
  const [showEmojis, setShowEmojis] = useState(false);

  // Create / Edit Group Modal
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<any>(null);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Visible rooms: always General + custom groups the user belongs to (or all for System Admin)
  const visibleRooms = useMemo(() => {
    const generalRoom = {
      id: GENERAL_CHAT_ID,
      name: 'گفتوگۆی گشتی ڕێکخراو',
      description: 'کەناڵی هاوبەشی هەموو ئەندامانی ڕێکخراوی ژیار',
      isGeneral: true,
      memberIds: users.map((u: any) => u.id),
    };

    const customRooms = [...chatGroups]
      .filter(
        (g: any) =>
          isSystemAdmin ||
          g.createdBy === currentUser?.id ||
          (Array.isArray(g.memberIds) && g.memberIds.includes(currentUser?.id))
      )
      .map((g: any) => ({ ...g, isGeneral: false }));

    const all = [generalRoom, ...customRooms];

    // Enrich with last message & unread count
    return all
      .map((room: any) => {
        const msgs = chatMessages
          .filter((m: any) => m.groupId === room.id)
          .sort((a: any, b: any) => (a.createdAt || '').localeCompare(b.createdAt || ''));
        const lastMsg = msgs.length > 0 ? msgs[msgs.length - 1] : null;
        const lastSeen = lastSeenMap?.[room.id] || '';
        const unread = msgs.filter(
          (m: any) =>
            m.senderId !== currentUser?.id &&
            (m.createdAt || '') > lastSeen
        ).length;
        return {
          ...room,
          lastMsg,
          unread,
          lastActivity: lastMsg?.createdAt || room.createdAt || '',
        };
      })
      .sort((a: any, b: any) => {
        if (a.isGeneral) return -1;
        if (b.isGeneral) return 1;
        return (b.lastActivity || '').localeCompare(a.lastActivity || '');
      });
  }, [chatGroups, chatMessages, users, isSystemAdmin, currentUser, lastSeenMap]);

  const filteredRooms = useMemo(() => {
    const q = searchChat.trim().toLowerCase();
    if (!q) return visibleRooms;
    return visibleRooms.filter(
      (r: any) =>
        (r.name || '').toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q)
    );
  }, [visibleRooms, searchChat]);

  const activeRoom = useMemo(
    () => visibleRooms.find((r: any) => r.id === selectedGroupId) || visibleRooms[0],
    [visibleRooms, selectedGroupId]
  );

  const activeMessages = useMemo(() => {
    if (!activeRoom) return [];
    return chatMessages
      .filter((m: any) => m.groupId === activeRoom.id)
      .sort((a: any, b: any) => (a.createdAt || '').localeCompare(b.createdAt || ''));
  }, [chatMessages, activeRoom]);

  // Mark active room as seen whenever opened or new messages arrive while viewing
  useEffect(() => {
    if (!activeRoom) return;
    onMarkGroupSeen(activeRoom.id);
  }, [activeRoom?.id, activeMessages.length, onMarkGroupSeen]);

  // Smooth scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeRoom?.id, activeMessages.length]);

  const handleSelectRoom = (roomId: string) => {
    setSelectedGroupId(roomId);
    setMobileShowChat(true);
    setShowEmojis(false);
    onMarkGroupSeen(roomId);
  };

  const handleSend = async (e?: any) => {
    if (e) e.preventDefault();
    const clean = draftText.trim();
    if (!clean || !activeRoom || sending) return;
    setSending(true);
    try {
      await onSendMessage(activeRoom.id, clean, activeRoom.name);
      setDraftText('');
      setShowEmojis(false);
    } finally {
      setSending(false);
    }
  };

  const openCreateGroupModal = () => {
    setEditingGroup(null);
    setGroupName('');
    setGroupDesc('');
    setSelectedMemberIds(currentUser?.id ? [currentUser.id] : []);
    setMemberSearch('');
    setGroupModalOpen(true);
  };

  const openEditGroupModal = (room: any) => {
    setEditingGroup(room);
    setGroupName(room.name || '');
    setGroupDesc(room.description || '');
    setSelectedMemberIds(Array.isArray(room.memberIds) ? [...room.memberIds] : []);
    setMemberSearch('');
    setGroupModalOpen(true);
  };

  const toggleMemberSelection = (uid: string) => {
    setSelectedMemberIds((prev: string[]) =>
      prev.includes(uid) ? prev.filter((id: string) => id !== uid) : [...prev, uid]
    );
  };

  const handleSaveGroup = async (e: any) => {
    e.preventDefault();
    if (!groupName.trim()) {
      onToast('تکایە ناوی گرووپ بنووسە.', 'error');
      return;
    }
    const finalMembers = Array.from(
      new Set([...selectedMemberIds, ...(currentUser?.id ? [currentUser.id] : [])])
    );
    if (editingGroup) {
      await onUpdateGroup(editingGroup.id, {
        name: groupName.trim(),
        description: groupDesc.trim(),
        memberIds: finalMembers,
      });
    } else {
      const createdId = await onCreateGroup({
        name: groupName.trim(),
        description: groupDesc.trim(),
        memberIds: finalMembers,
      });
      if (createdId) {
        setSelectedGroupId(createdId);
        setMobileShowChat(true);
      }
    }
    setGroupModalOpen(false);
  };

  const filteredUsersForPicker = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return users.filter((u: any) => {
      if (u.active === false) return false;
      if (!q) return true;
      return (
        (u.fullName || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q)
      );
    });
  }, [users, memberSearch]);

  const activeRoomMembers = useMemo(() => {
    if (!activeRoom) return [];
    if (activeRoom.isGeneral) return users.filter((u: any) => u.active !== false);
    const ids = Array.isArray(activeRoom.memberIds) ? activeRoom.memberIds : [];
    return users.filter((u: any) => ids.includes(u.id));
  }, [activeRoom, users]);

  const canManageActiveGroup =
    activeRoom && !activeRoom.isGeneral && (isSystemAdmin || activeRoom.createdBy === currentUser?.id);

  return (
    <div className="animate-fade-in">
      {/* Telegram-inspired Full-Height Messenger Frame */}
      <div className="bg-white rounded-3xl border border-[#DCE6E0] shadow-[0_8px_30px_-14px_rgba(12,50,38,0.14)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 h-[calc(100vh-11.5rem)] lg:h-[calc(100vh-8.2rem)] min-h-[540px]">
        {/* RIGHT PANE: Chat List (Telegram Sidebar) */}
        <div
          className={`lg:col-span-4 border-l border-[#E4ECE7] flex flex-col bg-white min-h-0 ${
            mobileShowChat ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Chat Sidebar Header */}
          <div className="p-4 border-b border-[#E7EFEA] space-y-3 bg-gradient-to-l from-[#F6FAF8] to-white">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#0F513E] to-[#218568] text-white flex items-center justify-center shadow-xs">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-[#162C25] leading-tight">گفتوگۆ</h2>
                  <p className="text-[11px] text-slate-400">{visibleRooms.length} ژووری گفتوگۆ</p>
                </div>
              </div>
              {(isSystemAdmin || canCreateGroup) && (
                <button
                  onClick={openCreateGroupModal}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-l from-[#0F513E] to-[#1A7359] hover:from-[#0C4232] hover:to-[#15614B] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  گرووپی نوێ
                </button>
              )}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-2.5" />
              <input
                type="text"
                value={searchChat}
                onChange={(e: any) => setSearchChat(e.target.value)}
                placeholder="گەڕان لە گفتوگۆ و گرووپەکان..."
                className="w-full pr-9 pl-3 py-2 rounded-2xl bg-[#F1F5F3] border border-transparent focus:bg-white focus:border-[#0F513E] text-xs"
              />
            </div>
          </div>

          {/* Chat Rooms List */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {filteredRooms.map((room: any) => {
              const isSelected = activeRoom?.id === room.id;
              return (
                <button
                  key={room.id}
                  onClick={() => handleSelectRoom(room.id)}
                  className={`w-full text-right p-3 rounded-2xl flex items-center gap-3 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#E6F3EE] ring-1 ring-[#0F513E]/20'
                      : 'hover:bg-[#F5F8F6]'
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 font-extrabold text-base shadow-xs ${
                      room.isGeneral
                        ? 'bg-gradient-to-br from-[#0F513E] to-[#238D6E] text-white'
                        : 'bg-gradient-to-br from-[#C7A45B] to-[#A47E35] text-white'
                    }`}
                  >
                    {room.isGeneral ? <Globe className="w-5 h-5" /> : (room.name || 'گ')[0]}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-extrabold text-[#162C25] truncate">
                        {room.name}
                      </p>
                      <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
                        {formatChatTime(room.lastMsg?.createdAt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <p className="text-xs text-slate-500 truncate">
                        {room.lastMsg ? (
                          <>
                            <span className="font-semibold text-[#0F513E]">
                              {room.lastMsg.senderId === currentUser?.id
                                ? 'تۆ'
                                : room.lastMsg.senderName}
                              :{' '}
                            </span>
                            {room.lastMsg.text}
                          </>
                        ) : (
                          room.description || 'هێشتا هیچ نامەیەک نەنێردراوە'
                        )}
                      </p>
                      {room.unread > 0 && (
                        <span className="shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-[#1C8568] text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                          {room.unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* LEFT PANE: Active Telegram Conversation */}
        <div
          className={`lg:col-span-8 flex flex-col min-h-0 relative ${
            mobileShowChat ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {activeRoom && (
            <>
              {/* Conversation Top Bar */}
              <div className="px-4 sm:px-5 py-3 bg-white border-b border-[#E4ECE7] flex items-center justify-between gap-3 z-10">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    onClick={() => setMobileShowChat(false)}
                    className="lg:hidden p-1.5 rounded-xl hover:bg-slate-100 text-slate-600 cursor-pointer"
                    aria-label="گەڕانەوە"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <div
                    onClick={() => setInfoModalOpen(true)}
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-extrabold text-sm text-white cursor-pointer ${
                      activeRoom.isGeneral
                        ? 'bg-gradient-to-br from-[#0F513E] to-[#238D6E]'
                        : 'bg-gradient-to-br from-[#C7A45B] to-[#A47E35]'
                    }`}
                  >
                    {activeRoom.isGeneral ? <Globe className="w-4 h-4" /> : (activeRoom.name || 'گ')[0]}
                  </div>
                  <div
                    onClick={() => setInfoModalOpen(true)}
                    className="min-w-0 cursor-pointer"
                  >
                    <h3 className="text-sm sm:text-base font-extrabold text-[#162C25] truncate">
                      {activeRoom.name}
                    </h3>
                    <p className="text-[11px] text-[#1C8568] font-medium truncate">
                      {activeRoom.isGeneral
                        ? `هەموو ئەندامان (${activeRoomMembers.length} ئەندام)`
                        : `${activeRoomMembers.length} ئەندام لەم گرووپەدان`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setInfoModalOpen(true)}
                    className="p-2 rounded-xl hover:bg-[#F3F7F5] text-slate-600 transition-colors cursor-pointer"
                    title="زانیاری و ئەندامانی گرووپ"
                  >
                    <Info className="w-4 h-4" />
                  </button>
                  {canManageActiveGroup && (
                    <>
                      <button
                        onClick={() => openEditGroupModal(activeRoom)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#EDF5F1] hover:bg-[#0F513E] text-[#0F513E] hover:text-white text-xs font-bold transition-colors cursor-pointer"
                        title="زیادکردن و بەڕێوەبردنی ئەندامان"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">ئەندامان</span>
                      </button>
                      <button
                        onClick={() => setDeleteTarget(activeRoom)}
                        className="p-2 rounded-xl hover:bg-rose-50 text-rose-600 transition-colors cursor-pointer"
                        title="سڕینەوەی گرووپ"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Telegram-style Patterned Wallpaper Messages Area */}
              <div
                className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-2.5"
                style={{
                  backgroundColor: '#E8F0EC',
                  backgroundImage:
                    'radial-gradient(rgba(15, 81, 62, 0.08) 1.2px, transparent 1.2px), radial-gradient(rgba(199, 164, 91, 0.09) 1.2px, #E8F0EC 1.2px)',
                  backgroundSize: '26px 26px',
                  backgroundPosition: '0 0, 13px 13px',
                }}
              >
                {activeMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-10">
                    <div className="px-5 py-4 rounded-3xl bg-white/85 backdrop-blur-sm border border-[#DCE6E0] shadow-xs max-w-xs">
                      <MessageCircle className="w-8 h-8 text-[#0F513E] mx-auto mb-2" />
                      <p className="text-sm font-extrabold text-[#162C25]">
                        گفتوگۆ لێرەوە دەست پێدەکات
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        یەکەمین نامە بنێرە لە «{activeRoom.name}»
                      </p>
                    </div>
                  </div>
                ) : (
                  activeMessages.map((msg: any, idx: number) => {
                    const isMine = msg.senderId === currentUser?.id;
                    const prevMsg = idx > 0 ? activeMessages[idx - 1] : null;
                    const curDay = (msg.createdAt || '').slice(0, 10);
                    const prevDay = (prevMsg?.createdAt || '').slice(0, 10);
                    const showDateDivider = idx === 0 || curDay !== prevDay;
                    const showSenderName = !isMine && (!prevMsg || prevMsg.senderId !== msg.senderId || showDateDivider);

                    return (
                      <div key={msg.id}>
                        {showDateDivider && (
                          <div className="flex justify-center my-3">
                            <span className="px-3.5 py-1 rounded-full bg-[#162C25]/15 backdrop-blur-xs text-[#162C25] text-[11px] font-bold">
                              {formatDayLabel(msg.createdAt)}
                            </span>
                          </div>
                        )}

                        <div className={`flex ${isMine ? 'justify-start' : 'justify-end'}`}>
                          <div
                            className={`max-w-[82%] sm:max-w-[68%] px-3.5 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.08)] relative ${
                              isMine
                                ? 'bg-[#D6F4E5] text-[#122A22] rounded-2xl rounded-tr-sm border border-[#BBE7D2]'
                                : 'bg-white text-[#1A2E28] rounded-2xl rounded-tl-sm border border-[#E2EAE5]'
                            }`}
                          >
                            {showSenderName && (
                              <div className="flex items-center gap-1.5 mb-1">
                                <span className={`text-xs font-extrabold ${getNameColor(msg.senderId)}`}>
                                  {msg.senderName}
                                </span>
                                {msg.senderRole === 'بەڕێوەبەری سیستەم' && (
                                  <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#0F513E]/10 text-[#0F513E]">
                                    <Shield className="w-2.5 h-2.5" />
                                    بەڕێوەبەر
                                  </span>
                                )}
                              </div>
                            )}

                            <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap break-words">
                              {msg.text}
                            </p>

                            <div className="flex items-center justify-end gap-1 mt-1">
                              <span className="text-[10px] text-slate-500 tabular-nums">
                                {formatChatTime(msg.createdAt)}
                              </span>
                              {isMine && (
                                <CheckCheck className="w-3.5 h-3.5 text-[#177E60]" />
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Telegram-style Bottom Message Composer */}
              <div className="bg-white border-t border-[#E4ECE7] px-3 sm:px-4 py-3 relative">
                {showEmojis && (
                  <div className="mb-2.5 p-2 rounded-2xl bg-[#F4F8F6] border border-[#DCE6E0] flex flex-wrap gap-1.5">
                    {QUICK_EMOJIS.map((em: string) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setDraftText((prev: string) => prev + em)}
                        className="w-9 h-9 rounded-xl hover:bg-white text-lg flex items-center justify-center transition-colors cursor-pointer"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}

                <form onSubmit={handleSend} className="flex items-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowEmojis(!showEmojis)}
                    className={`p-2.5 rounded-full transition-colors cursor-pointer shrink-0 ${
                      showEmojis ? 'bg-[#EDF5F1] text-[#0F513E]' : 'text-slate-500 hover:bg-slate-100'
                    }`}
                    title="ئیمۆجی"
                  >
                    <Smile className="w-5 h-5" />
                  </button>

                  <textarea
                    rows={1}
                    value={draftText}
                    onChange={(e: any) => setDraftText(e.target.value)}
                    onKeyDown={(e: any) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder={`نامەیەک بنووسە لە ${activeRoom.name}...`}
                    className="flex-1 resize-none max-h-28 px-4 py-2.5 rounded-2xl bg-[#F3F6F4] border border-[#DCE6E0] focus:bg-white text-sm leading-relaxed"
                  />

                  <button
                    type="submit"
                    disabled={sending || !draftText.trim()}
                    className="w-11 h-11 rounded-full bg-gradient-to-br from-[#0F513E] to-[#1E8266] hover:from-[#0B3F30] hover:to-[#176D55] disabled:opacity-45 text-white flex items-center justify-center shadow-md transition-all cursor-pointer shrink-0"
                    aria-label="ناردنی نامە"
                  >
                    <Send className="w-4 h-4 -rotate-90" />
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Group Info & Members Modal */}
      <Modal
        isOpen={infoModalOpen}
        onClose={() => setInfoModalOpen(false)}
        title={activeRoom?.name || 'زانیاری گرووپ'}
        maxWidth="max-w-lg"
      >
        {activeRoom && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#F4F8F6] border border-[#DCE6E0]">
              <p className="text-sm font-extrabold text-[#0F513E]">{activeRoom.name}</p>
              <p className="text-xs text-slate-600 mt-1">
                {activeRoom.description || 'بێ وەسف'}
              </p>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h4 className="text-xs font-extrabold text-slate-600 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#0F513E]" />
                  ئەندامانی ئەم گفتوگۆیە ({activeRoomMembers.length})
                </h4>
                {canManageActiveGroup && (
                  <button
                    onClick={() => {
                      setInfoModalOpen(false);
                      openEditGroupModal(activeRoom);
                    }}
                    className="text-xs font-bold text-[#0F513E] hover:underline cursor-pointer"
                  >
                    دەستکاری ئەندامان
                  </button>
                )}
              </div>
              <div className="max-h-64 overflow-y-auto space-y-2">
                {activeRoomMembers.map((u: any) => (
                  <div
                    key={u.id}
                    className="p-2.5 rounded-xl bg-[#F7FAF8] border border-[#E6EFEA] flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-[#0F513E]/12 text-[#0F513E] font-bold flex items-center justify-center">
                        {(u.fullName || 'ئ')[0]}
                      </div>
                      <div>
                        <p className="font-bold text-[#162C25]">{u.fullName}</p>
                        <p className="text-[11px] text-slate-400">{u.role}</p>
                      </div>
                    </div>
                    {u.id === currentUser?.id && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        تۆ
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Create / Edit Group Modal */}
      <Modal
        isOpen={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        title={editingGroup ? `دەستکاری گرووپی: ${editingGroup.name}` : 'دروستکردنی گرووپی گفتوگۆی نوێ'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveGroup} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1">ناوی گرووپ *</label>
            <input
              type="text"
              value={groupName}
              onChange={(e: any) => setGroupName(e.target.value)}
              placeholder="بۆ نموونە: گرووپی بەشی ڕاگەیاندن..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE6E0] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">وەسفی گرووپ (ئارەزوومەندانە)</label>
            <input
              type="text"
              value={groupDesc}
              onChange={(e: any) => setGroupDesc(e.target.value)}
              placeholder="ئامانجی ئەم گرووپە..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE6E0] text-sm"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#0F513E]">
                هەڵبژاردنی ئەندامانی گرووپ ({selectedMemberIds.length} هەڵبژێردراوە)
              </label>
              <button
                type="button"
                onClick={() =>
                  setSelectedMemberIds(
                    users.filter((u: any) => u.active !== false).map((u: any) => u.id)
                  )
                }
                className="text-xs font-bold text-[#0F513E] hover:underline cursor-pointer"
              >
                هەڵبژاردنی هەمووان
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
              <input
                type="text"
                value={memberSearch}
                onChange={(e: any) => setMemberSearch(e.target.value)}
                placeholder="گەڕان بۆ ناوی ئەندام..."
                className="w-full pr-9 pl-3 py-2 rounded-xl border border-[#DCE6E0] text-xs"
              />
            </div>

            <div className="max-h-56 overflow-y-auto rounded-2xl border border-[#E2EAE5] divide-y divide-[#EEF3F0]">
              {filteredUsersForPicker.map((u: any) => {
                const isMe = u.id === currentUser?.id;
                const checked = isMe || selectedMemberIds.includes(u.id);
                return (
                  <label
                    key={u.id}
                    className={`flex items-center justify-between px-3.5 py-2.5 text-xs cursor-pointer transition-colors ${
                      checked ? 'bg-emerald-50/50' : 'hover:bg-[#F7FAF8]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-5 h-5 rounded-lg border flex items-center justify-center ${
                          checked
                            ? 'bg-[#0F513E] border-[#0F513E] text-white'
                            : 'border-[#CBD8D1] bg-white'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={isMe}
                        onChange={() => toggleMemberSelection(u.id)}
                        className="hidden"
                      />
                      <div>
                        <p className="font-bold text-[#162C25]">
                          {u.fullName} {isMe ? '(تۆ)' : ''}
                        </p>
                        <p className="text-[10px] text-slate-400">{u.email}</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold text-slate-500">{u.role}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setGroupModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#DCE6E0] text-sm cursor-pointer"
            >
              پاشگەزبوونەوە
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#0F513E] to-[#1A7359] text-white text-sm font-bold shadow-sm cursor-pointer"
            >
              {editingGroup ? 'پاشەکەوتکردن' : 'دروستکردنی گرووپ'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="سڕینەوەی گرووپی گفتوگۆ"
        message={`ئایا دڵنیایت لە سڕینەوەی گرووپی "${deleteTarget?.name}"؟`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          const targetId = deleteTarget.id;
          await onDeleteGroup(targetId, deleteTarget.name);
          if (selectedGroupId === targetId) setSelectedGroupId(GENERAL_CHAT_ID);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
