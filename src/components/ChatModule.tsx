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
  ShieldCheck,
  Edit3,
  Lock,
  Unlock,
  Image as ImageIcon,
  X,
  Download,
  SlidersHorizontal,
} from 'lucide-react';

export const GENERAL_CHAT_ID = 'general';
export const EDIT_DELETE_WINDOW_MS = 30 * 60 * 1000; // 30 minutes

const SENDER_NAME_COLORS = [
  'text-[#7C3AED]',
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

function compressImageToDataUrl(file: File, maxDim = 1100, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('خوێندنەوەی وێنە سەرکەوتوو نەبوو.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('فایلی هەڵبژێردراو وێنەیەکی دروست نییە.'));
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('نەتوانرا وێنەکە ئامادە بکرێت.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length > 650 * 1024) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.55);
        }
        if (dataUrl.length > 820 * 1024) {
          reject(new Error('قەبارەی وێنەکە زۆر گەورەیە، تکایە وێنەیەکی بچووکتر هەڵبژێرە.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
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
  onEditMessage,
  onDeleteMessage,
  onCreateGroup,
  onUpdateGroup,
  onUpdateGroupSettings,
  onDeleteGroup,
  onToast,
  Modal,
  ConfirmDialog,
}: any) {
  const [selectedGroupId, setSelectedGroupId] = useState<string>(GENERAL_CHAT_ID);
  const [mobileShowChat, setMobileShowChat] = useState<boolean>(false);
  const [searchChat, setSearchChat] = useState('');
  const [draftText, setDraftText] = useState('');
  const [pendingImage, setPendingImage] = useState<string>('');
  const [sending, setSending] = useState(false);
  const [showEmojis, setShowEmojis] = useState(false);

  // Edit & Delete Message States (30-minute window)
  const [editingMessage, setEditingMessage] = useState<any>(null);
  const [deleteMsgTarget, setDeleteMsgTarget] = useState<any>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [nowTs, setNowTs] = useState<number>(() => Date.now());

  // Create / Edit Group Modal
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<any>(null);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [groupLocked, setGroupLocked] = useState(false);
  const [groupAllowImages, setGroupAllowImages] = useState(true);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [selectedAdminIds, setSelectedAdminIds] = useState<string[]>([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [deleteGroupTarget, setDeleteGroupTarget] = useState<any>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  // Keep current timestamp updated every 15s so the 30-min edit/delete window stays accurate live
  useEffect(() => {
    const timer = setInterval(() => setNowTs(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  // Visible rooms: always General (merged with chat_groups/general settings doc) + custom groups
  const visibleRooms = useMemo(() => {
    const generalSettingsDoc = chatGroups.find((g: any) => g.id === GENERAL_CHAT_ID);
    const generalRoom = {
      id: GENERAL_CHAT_ID,
      name: generalSettingsDoc?.name || 'گفتوگۆی گشتی ڕێکخراو',
      description: generalSettingsDoc?.description || 'کەناڵی هاوبەشی هەموو ئەندامانی ڕێکخراوی ژیار',
      isGeneral: true,
      memberIds: users.map((u: any) => u.id),
      adminIds: Array.isArray(generalSettingsDoc?.adminIds) ? generalSettingsDoc.adminIds : [],
      isLocked: Boolean(generalSettingsDoc?.isLocked),
      allowImages: generalSettingsDoc?.allowImages !== false,
      createdBy: generalSettingsDoc?.createdBy || '',
    };

    const customRooms = [...chatGroups]
      .filter((g: any) => g.id !== GENERAL_CHAT_ID)
      .filter(
        (g: any) =>
          isSystemAdmin ||
          g.createdBy === currentUser?.id ||
          (Array.isArray(g.adminIds) && g.adminIds.includes(currentUser?.id)) ||
          (Array.isArray(g.memberIds) && g.memberIds.includes(currentUser?.id))
      )
      .map((g: any) => ({
        ...g,
        isGeneral: false,
        adminIds: Array.isArray(g.adminIds) ? g.adminIds : g.createdBy ? [g.createdBy] : [],
        isLocked: Boolean(g.isLocked),
        allowImages: g.allowImages !== false,
      }));

    const all = [generalRoom, ...customRooms];

    return all
      .map((room: any) => {
        const msgs = chatMessages
          .filter((m: any) => m.groupId === room.id)
          .sort((a: any, b: any) => (a.createdAt || '').localeCompare(b.createdAt || ''));
        const lastMsg = msgs.length > 0 ? msgs[msgs.length - 1] : null;
        const lastSeen = lastSeenMap?.[room.id] || '';
        const unread = msgs.filter(
          (m: any) => m.senderId !== currentUser?.id && (m.createdAt || '') > lastSeen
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

  // Role checks for activeRoom
  const isActiveRoomAdmin = useMemo(() => {
    if (!activeRoom || !currentUser) return false;
    if (isSystemAdmin) return true;
    if (activeRoom.createdBy === currentUser.id) return true;
    return Array.isArray(activeRoom.adminIds) && activeRoom.adminIds.includes(currentUser.id);
  }, [activeRoom, currentUser, isSystemAdmin]);

  const canManageAdmins = useMemo(() => {
    if (!activeRoom || !currentUser) return false;
    if (isSystemAdmin) return true;
    if (!activeRoom.isGeneral && activeRoom.createdBy === currentUser.id) return true;
    return false;
  }, [activeRoom, currentUser, isSystemAdmin]);

  const canSendInActiveRoom = !activeRoom?.isLocked || isActiveRoomAdmin;
  const canSendImageInActiveRoom =
    canSendInActiveRoom && (activeRoom?.allowImages !== false || isActiveRoomAdmin);

  useEffect(() => {
    if (!activeRoom) return;
    onMarkGroupSeen(activeRoom.id);
  }, [activeRoom?.id, activeMessages.length, onMarkGroupSeen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeRoom?.id, activeMessages.length]);

  const handleSelectRoom = (roomId: string) => {
    setSelectedGroupId(roomId);
    setMobileShowChat(true);
    setShowEmojis(false);
    setEditingMessage(null);
    setPendingImage('');
    setDraftText('');
    onMarkGroupSeen(roomId);
  };

  const getRemainingEditMinutes = (createdAt?: string): number => {
    if (!createdAt) return 0;
    const elapsed = nowTs - new Date(createdAt).getTime();
    if (elapsed > EDIT_DELETE_WINDOW_MS) return 0;
    return Math.max(1, Math.ceil((EDIT_DELETE_WINDOW_MS - elapsed) / 60000));
  };

  const isWithin30Min = (createdAt?: string): boolean => {
    if (!createdAt) return false;
    return nowTs - new Date(createdAt).getTime() <= EDIT_DELETE_WINDOW_MS;
  };

  const startEditMessage = (msg: any) => {
    if (!isWithin30Min(msg.createdAt)) {
      onToast('ماوەی ٣٠ خولەک بۆ دەستکاریکردنی ئەم نامەیە تێپەڕیوە.', 'error');
      return;
    }
    setEditingMessage(msg);
    setPendingImage('');
    setDraftText(msg.text || '');
    setShowEmojis(false);
  };

  const cancelEditMessage = () => {
    setEditingMessage(null);
    setDraftText('');
  };

  const handlePickImage = async (e: any) => {
    const file: File | undefined = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    if (!canSendImageInActiveRoom) {
      onToast('ناردنی وێنە لەم گرووپەدا لەلایەن ئەدمینەوە داخراوە.', 'error');
      return;
    }
    try {
      const compressed = await compressImageToDataUrl(file);
      setEditingMessage(null);
      setPendingImage(compressed);
    } catch (err: any) {
      onToast(err?.message || 'هەڵەیەک لە هەڵبژاردنی وێنەکەدا ڕوویدا.', 'error');
    }
  };

  const handleSend = async (e?: any) => {
    if (e) e.preventDefault();
    if (!activeRoom || sending) return;

    // Handle Save Edit
    if (editingMessage) {
      const clean = draftText.trim();
      if (!clean && !editingMessage.imageUrl) {
        onToast('ناوەڕۆکی نامەکە ناتوانێت بەتاڵ بێت.', 'error');
        return;
      }
      if (!isWithin30Min(editingMessage.createdAt)) {
        onToast('ماوەی ٣٠ خولەک بۆ دەستکاریکردنی ئەم نامەیە تێپەڕیوە.', 'error');
        setEditingMessage(null);
        setDraftText('');
        return;
      }
      setSending(true);
      try {
        await onEditMessage(editingMessage.id, clean, editingMessage.createdAt);
        setEditingMessage(null);
        setDraftText('');
      } finally {
        setSending(false);
      }
      return;
    }

    if (!canSendInActiveRoom) {
      onToast('ناردنی نامە لەم گرووپەدا لەلایەن ئەدمینەوە داخراوە.', 'error');
      return;
    }

    const clean = draftText.trim();
    if (!clean && !pendingImage) return;
    if (pendingImage && !canSendImageInActiveRoom) {
      onToast('ناردنی وێنە لەم گرووپەدا ڕێگەپێدراو نییە.', 'error');
      return;
    }

    setSending(true);
    try {
      await onSendMessage(activeRoom.id, clean, activeRoom.name, pendingImage || '');
      setDraftText('');
      setPendingImage('');
      setShowEmojis(false);
    } finally {
      setSending(false);
    }
  };

  const handleQuickToggleLock = async () => {
    if (!activeRoom || !isActiveRoomAdmin) return;
    const nextLocked = !activeRoom.isLocked;
    await onUpdateGroupSettings(activeRoom.id, {
      isLocked: nextLocked,
      name: activeRoom.name,
      description: activeRoom.description,
      adminIds: activeRoom.adminIds || [],
      allowImages: activeRoom.allowImages !== false,
    });
    onToast(
      nextLocked
        ? 'گفتوگۆی گرووپەکە لای ئەندامان داخرا (تەنها ئەدمینەکان دەتوانن بنووسن).'
        : 'گفتوگۆی گرووپەکە بۆ هەموو ئەندامان کرایەوە.'
    );
  };

  const handleQuickToggleImages = async () => {
    if (!activeRoom || !isActiveRoomAdmin) return;
    const nextAllow = !(activeRoom.allowImages !== false);
    await onUpdateGroupSettings(activeRoom.id, {
      allowImages: nextAllow,
      name: activeRoom.name,
      description: activeRoom.description,
      adminIds: activeRoom.adminIds || [],
      isLocked: Boolean(activeRoom.isLocked),
    });
    onToast(
      nextAllow
        ? 'تایبەتمەندی ناردنی وێنە لەم گرووپەدا چالاک کرا.'
        : 'تایبەتمەندی ناردنی وێنە لەم گرووپەدا داخرا.'
    );
  };

  const handleToggleMemberAdmin = async (targetUserId: string, targetName: string) => {
    if (!activeRoom || !canManageAdmins) return;
    const currentAdmins: string[] = Array.isArray(activeRoom.adminIds) ? activeRoom.adminIds : [];
    const isAlready = currentAdmins.includes(targetUserId);
    const nextAdmins = isAlready
      ? currentAdmins.filter((id: string) => id !== targetUserId)
      : [...currentAdmins, targetUserId];

    await onUpdateGroupSettings(activeRoom.id, {
      adminIds: nextAdmins,
      name: activeRoom.name,
      description: activeRoom.description,
      isLocked: Boolean(activeRoom.isLocked),
      allowImages: activeRoom.allowImages !== false,
    });
    onToast(
      isAlready
        ? `${targetName} لە ئەدمینی گرووپ لابرا.`
        : `${targetName} کرا بە ئەدمینی گرووپ.`
    );
  };

  const openCreateGroupModal = () => {
    setEditingGroup(null);
    setGroupName('');
    setGroupDesc('');
    setGroupLocked(false);
    setGroupAllowImages(true);
    setSelectedMemberIds(currentUser?.id ? [currentUser.id] : []);
    setSelectedAdminIds(currentUser?.id ? [currentUser.id] : []);
    setMemberSearch('');
    setGroupModalOpen(true);
  };

  const openEditGroupModal = (room: any) => {
    setEditingGroup(room);
    setGroupName(room.name || '');
    setGroupDesc(room.description || '');
    setGroupLocked(Boolean(room.isLocked));
    setGroupAllowImages(room.allowImages !== false);
    setSelectedMemberIds(Array.isArray(room.memberIds) ? [...room.memberIds] : []);
    setSelectedAdminIds(Array.isArray(room.adminIds) ? [...room.adminIds] : []);
    setMemberSearch('');
    setGroupModalOpen(true);
  };

  const toggleMemberSelection = (uid: string) => {
    setSelectedMemberIds((prev: string[]) => {
      if (prev.includes(uid)) {
        setSelectedAdminIds((admins: string[]) => admins.filter((a: string) => a !== uid));
        return prev.filter((id: string) => id !== uid);
      }
      return [...prev, uid];
    });
  };

  const toggleAdminSelection = (uid: string) => {
    setSelectedAdminIds((prev: string[]) => {
      if (prev.includes(uid)) {
        return prev.filter((id: string) => id !== uid);
      }
      setSelectedMemberIds((mems: string[]) => (mems.includes(uid) ? mems : [...mems, uid]));
      return [...prev, uid];
    });
  };

  const handleSaveGroup = async (e: any) => {
    e.preventDefault();
    if (!groupName.trim()) {
      onToast('تکایە ناوی گرووپ بنووسە.', 'error');
      return;
    }
    const finalMembers = Array.from(
      new Set([...selectedMemberIds, ...selectedAdminIds, ...(currentUser?.id ? [currentUser.id] : [])])
    );
    const finalAdmins = Array.from(
      new Set([...selectedAdminIds, ...(currentUser?.id ? [currentUser.id] : [])])
    );
    if (editingGroup) {
      await onUpdateGroup(editingGroup.id, {
        name: groupName.trim(),
        description: groupDesc.trim(),
        memberIds: finalMembers,
        adminIds: finalAdmins,
        isLocked: groupLocked,
        allowImages: groupAllowImages,
      });
    } else {
      const createdId = await onCreateGroup({
        name: groupName.trim(),
        description: groupDesc.trim(),
        memberIds: finalMembers,
        adminIds: finalAdmins,
        isLocked: groupLocked,
        allowImages: groupAllowImages,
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

  const isUserAdminOfActiveRoom = (userObj: any) => {
    if (!userObj || !activeRoom) return false;
    if (userObj.role === 'بەڕێوەبەری سیستەم') return true;
    if (activeRoom.createdBy === userObj.id) return true;
    return Array.isArray(activeRoom.adminIds) && activeRoom.adminIds.includes(userObj.id);
  };

  return (
    <div className="animate-fade-in">
      <div className="bg-white rounded-3xl border border-[#E5E6F2] shadow-[0_8px_30px_-14px_rgba(30,20,80,0.10)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 h-[calc(100vh-11.5rem)] lg:h-[calc(100vh-8.2rem)] min-h-[540px]">
        {/* RIGHT PANE: Telegram Chat List */}
        <div
          className={`lg:col-span-4 border-l border-[#EAEBF4] flex flex-col bg-white min-h-0 ${
            mobileShowChat ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="p-4 border-b border-[#EEEFF6] space-y-3 bg-gradient-to-l from-[#F6FAF8] to-white">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#A855F7] text-white flex items-center justify-center shadow-xs">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-[#1E1B3A] leading-tight">گفتوگۆ</h2>
                  <p className="text-[11px] text-slate-400">{visibleRooms.length} ژووری گفتوگۆ</p>
                </div>
              </div>
              {(isSystemAdmin || canCreateGroup) && (
                <button
                  onClick={openCreateGroupModal}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#A855F7] hover:from-[#6D28D9] hover:to-[#9333EA] shadow-purple-500/20 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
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
                className="w-full pr-9 pl-3 py-2 rounded-2xl bg-[#F4F5FA] border border-transparent focus:bg-white focus:border-[#7C3AED] text-xs"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {filteredRooms.map((room: any) => {
              const isSelected = activeRoom?.id === room.id;
              return (
                <button
                  key={room.id}
                  onClick={() => handleSelectRoom(room.id)}
                  className={`w-full text-right p-3 rounded-2xl flex items-center gap-3 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#F3E8FF] ring-1 ring-[#7C3AED]/20'
                      : 'hover:bg-[#F6F5FC]'
                  }`}
                >
                  <div
                    className={`relative w-12 h-12 rounded-full flex items-center justify-center shrink-0 font-extrabold text-base shadow-xs ${
                      room.isGeneral
                        ? 'bg-gradient-to-br from-[#7C3AED] to-[#C026D3] text-white'
                        : 'bg-gradient-to-br from-[#EC4899] to-[#A855F7] text-white'
                    }`}
                  >
                    {room.isGeneral ? <Globe className="w-5 h-5" /> : (room.name || 'گ')[0]}
                    {room.isLocked && (
                      <span className="absolute -bottom-0.5 -left-0.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center ring-2 ring-white">
                        <Lock className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-extrabold text-[#1E1B3A] truncate flex items-center gap-1">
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
                            <span className="font-semibold text-[#7C3AED]">
                              {room.lastMsg.senderId === currentUser?.id
                                ? 'تۆ'
                                : room.lastMsg.senderName}
                              :{' '}
                            </span>
                            {room.lastMsg.imageUrl && !room.lastMsg.text
                              ? '📷 وێنە'
                              : room.lastMsg.imageUrl
                              ? `📷 ${room.lastMsg.text}`
                              : room.lastMsg.text}
                          </>
                        ) : (
                          room.description || 'هێشتا هیچ نامەیەک نەنێردراوە'
                        )}
                      </p>
                      {room.unread > 0 && (
                        <span className="shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-[#7C3AED] text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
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
              <div className="px-4 sm:px-5 py-3 bg-white border-b border-[#EAEBF4] flex items-center justify-between gap-2 z-10">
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
                        ? 'bg-gradient-to-br from-[#7C3AED] to-[#C026D3]'
                        : 'bg-gradient-to-br from-[#EC4899] to-[#A855F7]'
                    }`}
                  >
                    {activeRoom.isGeneral ? <Globe className="w-4 h-4" /> : (activeRoom.name || 'گ')[0]}
                  </div>
                  <div
                    onClick={() => setInfoModalOpen(true)}
                    className="min-w-0 cursor-pointer"
                  >
                    <h3 className="text-sm sm:text-base font-extrabold text-[#1E1B3A] truncate flex items-center gap-1.5">
                      {activeRoom.name}
                      {activeRoom.isLocked && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                          <Lock className="w-2.5 h-2.5" />
                          داخراوە
                        </span>
                      )}
                    </h3>
                    <p className="text-[11px] text-[#7C3AED] font-medium truncate">
                      {activeRoom.isGeneral
                        ? `هەموو ئەندامان (${activeRoomMembers.length} ئەندام)`
                        : `${activeRoomMembers.length} ئەندام`}
                      {activeRoom.allowImages === false ? ' • ناردنی وێنە داخراوە' : ''}
                    </p>
                  </div>
                </div>

                {/* Telegram-style Admin Quick Controls */}
                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                  {isActiveRoomAdmin && (
                    <>
                      <button
                        onClick={handleQuickToggleLock}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          activeRoom.isLocked
                            ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                            : 'bg-[#F5F3FF] hover:bg-slate-200/70 text-[#1E1B3A] border border-[#E5E6F2]'
                        }`}
                        title={activeRoom.isLocked ? 'کردنەوەی گفتوگۆ لای هەمووان' : 'داخستنی گفتوگۆ لای هەمووان'}
                      >
                        {activeRoom.isLocked ? (
                          <Lock className="w-3.5 h-3.5" />
                        ) : (
                          <Unlock className="w-3.5 h-3.5" />
                        )}
                        <span className="hidden md:inline">
                          {activeRoom.isLocked ? 'کردنەوەی چات' : 'داخستنی چات'}
                        </span>
                      </button>

                      <button
                        onClick={handleQuickToggleImages}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          activeRoom.allowImages !== false
                            ? 'bg-emerald-50 hover:bg-emerald-100 text-[#7C3AED] border border-emerald-200'
                            : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                        }`}
                        title={
                          activeRoom.allowImages !== false
                            ? 'داخستنی ناردنی وێنە'
                            : 'کردنەوەی ناردنی وێنە'
                        }
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span className="hidden xl:inline">
                          {activeRoom.allowImages !== false ? 'وێنە کراوەیە' : 'وێنە داخراوە'}
                        </span>
                      </button>
                    </>
                  )}

                  <button
                    onClick={() => setInfoModalOpen(true)}
                    className="p-2 rounded-xl hover:bg-[#F5F3FF] text-slate-600 transition-colors cursor-pointer"
                    title="ڕێکخستن، ئەدمینەکان و ئەندامانی گرووپ"
                  >
                    {isActiveRoomAdmin ? (
                      <SlidersHorizontal className="w-4 h-4 text-[#7C3AED]" />
                    ) : (
                      <Info className="w-4 h-4" />
                    )}
                  </button>

                  {!activeRoom.isGeneral && canManageAdmins && (
                    <>
                      <button
                        onClick={() => openEditGroupModal(activeRoom)}
                        className="p-2 rounded-xl bg-[#F3E8FF] hover:bg-[#7C3AED] text-[#7C3AED] hover:text-white transition-colors cursor-pointer"
                        title="دەستکاری گرووپ، ئەندامان و ئەدمینەکان"
                      >
                        <UserPlus className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteGroupTarget(activeRoom)}
                        className="p-2 rounded-xl hover:bg-rose-50 text-rose-600 transition-colors cursor-pointer"
                        title="سڕینەوەی گرووپ"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Group Locked / Image Policy Notice Strip */}
              {activeRoom.isLocked && (
                <div className="px-4 py-2 bg-rose-50/95 border-b border-rose-200/80 text-rose-800 text-xs font-semibold flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    گفتوگۆی ئەم گرووپە داخراوە — تەنها ئەدمینەکانی گرووپ دەتوانن نامە بنێرن.
                  </span>
                  {isActiveRoomAdmin && (
                    <button
                      onClick={handleQuickToggleLock}
                      className="text-[11px] font-extrabold underline cursor-pointer shrink-0"
                    >
                      کردنەوە
                    </button>
                  )}
                </div>
              )}

              {/* Telegram-style Patterned Wallpaper Messages Area */}
              <div
                className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-2.5"
                style={{
                  backgroundColor: '#F3F2FA',
                  backgroundImage:
                    'radial-gradient(rgba(124, 58, 237, 0.08) 1.2px, transparent 1.2px), radial-gradient(rgba(192, 38, 211, 0.06) 1.2px, #F3F2FA 1.2px)',
                  backgroundSize: '26px 26px',
                  backgroundPosition: '0 0, 13px 13px',
                }}
              >
                {activeMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-10">
                    <div className="px-5 py-4 rounded-3xl bg-white/85 backdrop-blur-sm border border-[#E5E6F2] shadow-xs max-w-xs">
                      <MessageCircle className="w-8 h-8 text-[#7C3AED] mx-auto mb-2" />
                      <p className="text-sm font-extrabold text-[#1E1B3A]">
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
                    const within30 = isWithin30Min(msg.createdAt);
                    const canEditMsg = isMine && within30;
                    const canDeleteMsg = (isMine && within30) || isActiveRoomAdmin;
                    const remainingMins = getRemainingEditMinutes(msg.createdAt);

                    const prevMsg = idx > 0 ? activeMessages[idx - 1] : null;
                    const curDay = (msg.createdAt || '').slice(0, 10);
                    const prevDay = (prevMsg?.createdAt || '').slice(0, 10);
                    const showDateDivider = idx === 0 || curDay !== prevDay;
                    const showSenderName =
                      !isMine && (!prevMsg || prevMsg.senderId !== msg.senderId || showDateDivider);

                    const senderIsGroupAdmin =
                      msg.senderRole === 'بەڕێوەبەری سیستەم' ||
                      activeRoom.createdBy === msg.senderId ||
                      (Array.isArray(activeRoom.adminIds) && activeRoom.adminIds.includes(msg.senderId));

                    return (
                      <div key={msg.id}>
                        {showDateDivider && (
                          <div className="flex justify-center my-3">
                            <span className="px-3.5 py-1 rounded-full bg-[#162C25]/15 backdrop-blur-xs text-[#1E1B3A] text-[11px] font-bold">
                              {formatDayLabel(msg.createdAt)}
                            </span>
                          </div>
                        )}

                        <div className={`group flex items-end gap-1.5 ${isMine ? 'justify-start' : 'justify-end'}`}>
                          <div
                            className={`max-w-[82%] sm:max-w-[68%] px-3.5 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.08)] relative ${
                              isMine
                                ? 'bg-[#EDE9FE] text-[#1E1B3A] rounded-2xl rounded-tr-sm border border-[#DDD6FE]'
                                : 'bg-white text-[#1E1B3A] rounded-2xl rounded-tl-sm border border-[#EAEBF4]'
                            } ${editingMessage?.id === msg.id ? 'ring-2 ring-[#7C3AED]' : ''}`}
                          >
                            {showSenderName && (
                              <div className="flex items-center gap-1.5 mb-1">
                                <span className={`text-xs font-extrabold ${getNameColor(msg.senderId)}`}>
                                  {msg.senderName}
                                </span>
                                {senderIsGroupAdmin && (
                                  <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#7C3AED]/10 text-[#7C3AED]">
                                    <Shield className="w-2.5 h-2.5" />
                                    {msg.senderRole === 'بەڕێوەبەری سیستەم' ? 'بەڕێوەبەر' : 'ئەدمین'}
                                  </span>
                                )}
                              </div>
                            )}

                            {msg.imageUrl && (
                              <div className="mb-2 overflow-hidden rounded-xl border border-black/8 bg-black/5">
                                <img
                                  src={msg.imageUrl}
                                  alt="وێنەی نێردراو"
                                  onClick={() => setLightboxImage(msg.imageUrl)}
                                  className="max-h-72 w-full object-cover cursor-zoom-in hover:opacity-95 transition-opacity"
                                />
                              </div>
                            )}

                            {msg.text && (
                              <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap break-words">
                                {msg.text}
                              </p>
                            )}

                            <div className="flex items-center justify-between gap-3 mt-1.5">
                              {/* Quick Edit & Delete buttons (visible on hover on desktop, subtly visible on mobile) */}
                              {(canEditMsg || canDeleteMsg) ? (
                                <div className="flex items-center gap-1 opacity-85 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                  {canEditMsg && (
                                    <button
                                      type="button"
                                      onClick={() => startEditMessage(msg)}
                                      className="p-1 rounded-lg hover:bg-black/8 text-[#7C3AED] transition-colors cursor-pointer"
                                      title={`دەستکاریکردن (${remainingMins} خولەک ماوە)`}
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  {canDeleteMsg && (
                                    <button
                                      type="button"
                                      onClick={() => setDeleteMsgTarget(msg)}
                                      className="p-1 rounded-lg hover:bg-rose-500/15 text-rose-600 transition-colors cursor-pointer"
                                      title={
                                        isMine && within30
                                          ? `سڕینەوە لای هەمووان (${remainingMins} خولەک ماوە)`
                                          : 'سڕینەوە لای هەمووان (ئەدمین)'
                                      }
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <span />
                              )}

                              <div className="flex items-center gap-1.5">
                                {msg.edited && (
                                  <span className="text-[10px] text-slate-500 italic">
                                    دەستکاریکراوە
                                  </span>
                                )}
                                <span className="text-[10px] text-slate-500 tabular-nums">
                                  {formatChatTime(msg.createdAt)}
                                </span>
                                {isMine && (
                                  <CheckCheck className="w-3.5 h-3.5 text-[#7C3AED]" />
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Telegram-style Bottom Composer (or Locked Banner for regular members) */}
              <div className="bg-white border-t border-[#EAEBF4] px-3 sm:px-4 py-3 relative">
                {!canSendInActiveRoom && !editingMessage ? (
                  <div className="py-2.5 px-4 rounded-2xl bg-[#F4F3FB] border border-[#E5E6F2] text-center text-xs font-bold text-slate-600 flex items-center justify-center gap-2">
                    <Lock className="w-4 h-4 text-rose-600 shrink-0" />
                    ناردنی نامە لەم گرووپەدا لەلایەن ئەدمینەوە داخراوە
                  </div>
                ) : (
                  <>
                    {/* Editing Banner (like Telegram) */}
                    {editingMessage && (
                      <div className="mb-2.5 px-3.5 py-2 rounded-2xl bg-[#F3E8FF] border-r-4 border-[#7C3AED] flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-extrabold text-[#7C3AED] flex items-center gap-1">
                            <Edit3 className="w-3 h-3" />
                            دەستکاریکردنی نامە ({getRemainingEditMinutes(editingMessage.createdAt)} خولەک ماوە)
                          </p>
                          <p className="text-xs text-slate-600 truncate mt-0.5">
                            {editingMessage.text || 'وێنە'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={cancelEditMessage}
                          className="p-1.5 rounded-xl hover:bg-black/8 text-slate-600 cursor-pointer shrink-0"
                          title="پاشگەزبوونەوە"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {/* Pending Image Preview Bar */}
                    {pendingImage && !editingMessage && (
                      <div className="mb-2.5 p-2.5 rounded-2xl bg-[#F4F3FB] border border-[#E5E6F2] flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={pendingImage}
                            alt="پێشبینینی وێنە"
                            className="w-14 h-14 rounded-xl object-cover border border-[#E5E6F2]"
                          />
                          <div className="text-xs">
                            <p className="font-bold text-[#7C3AED]">وێنەکە ئامادەیە بۆ ناردن</p>
                            <p className="text-slate-500">دەتوانیت نووسینێکیشی لەگەڵ بنێریت یان ڕاستەوخۆ بینێریت</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPendingImage('')}
                          className="p-1.5 rounded-xl hover:bg-rose-100 text-rose-600 cursor-pointer shrink-0"
                          title="لابردنی وێنە"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {showEmojis && (
                      <div className="mb-2.5 p-2 rounded-2xl bg-[#F4F3FB] border border-[#E5E6F2] flex flex-wrap gap-1.5">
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
                          showEmojis ? 'bg-[#F3E8FF] text-[#7C3AED]' : 'text-slate-500 hover:bg-slate-100'
                        }`}
                        title="ئیمۆجی"
                      >
                        <Smile className="w-5 h-5" />
                      </button>

                      {/* Image Upload Button */}
                      {!editingMessage && (
                        <>
                          <input
                            ref={imageInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handlePickImage}
                            className="hidden"
                          />
                          <button
                            type="button"
                            disabled={!canSendImageInActiveRoom}
                            onClick={() => imageInputRef.current?.click()}
                            className={`p-2.5 rounded-full transition-colors shrink-0 ${
                              canSendImageInActiveRoom
                                ? 'text-[#7C3AED] hover:bg-[#F3E8FF] cursor-pointer'
                                : 'text-slate-300 cursor-not-allowed'
                            }`}
                            title={
                              canSendImageInActiveRoom
                                ? 'ناردنی وێنە'
                                : 'ناردنی وێنە لەم گرووپەدا داخراوە'
                            }
                          >
                            <ImageIcon className="w-5 h-5" />
                          </button>
                        </>
                      )}

                      <textarea
                        rows={1}
                        value={draftText}
                        onChange={(e: any) => setDraftText(e.target.value)}
                        onKeyDown={(e: any) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSend();
                          } else if (e.key === 'Escape' && editingMessage) {
                            cancelEditMessage();
                          }
                        }}
                        placeholder={
                          editingMessage
                            ? 'دەقی نوێی نامەکە بنووسە...'
                            : pendingImage
                            ? 'نووسینێک لەگەڵ وێنەکە (ئارەزوومەندانە)...'
                            : `نامەیەک بنووسە لە ${activeRoom.name}...`
                        }
                        className="flex-1 resize-none max-h-28 px-4 py-2.5 rounded-2xl bg-[#F6F7FB] border border-[#E5E6F2] focus:bg-white text-sm leading-relaxed"
                      />

                      <button
                        type="submit"
                        disabled={sending || (!draftText.trim() && !pendingImage && !editingMessage?.imageUrl)}
                        className="w-11 h-11 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#C026D3] hover:from-[#6D28D9] hover:to-[#A21CAF] disabled:opacity-45 text-white flex items-center justify-center shadow-md transition-all cursor-pointer shrink-0"
                        aria-label={editingMessage ? 'پاشەکەوتکردنی دەستکاری' : 'ناردنی نامە'}
                      >
                        {editingMessage ? (
                          <Check className="w-5 h-5" />
                        ) : (
                          <Send className="w-4 h-4 -rotate-90" />
                        )}
                      </button>
                    </form>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Group Info, Telegram Permissions & Admins Modal */}
      <Modal
        isOpen={infoModalOpen}
        onClose={() => setInfoModalOpen(false)}
        title={`زانیاری و ڕێکخستنی: ${activeRoom?.name || ''}`}
        maxWidth="max-w-xl"
      >
        {activeRoom && (
          <div className="space-y-5">
            <div className="p-4 rounded-2xl bg-[#F4F3FB] border border-[#E5E6F2]">
              <p className="text-sm font-extrabold text-[#7C3AED]">{activeRoom.name}</p>
              <p className="text-xs text-slate-600 mt-1">
                {activeRoom.description || 'بێ وەسف'}
              </p>
            </div>

            {/* Telegram-style Group Permissions Controls for Admins */}
            {isActiveRoomAdmin && (
              <div className="p-4 rounded-2xl bg-[#FAF8F2] border border-[#E9DFC5] space-y-3">
                <h4 className="text-xs font-extrabold text-[#7A5B1D] flex items-center gap-1.5">
                  <SlidersHorizontal className="w-4 h-4" />
                  دەسەڵات و ڕێکخستنەکانی گرووپ (ئەدمین)
                </h4>

                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-[#E9DFC5]">
                  <div>
                    <p className="text-xs font-bold text-[#1E1B3A]">داخستنی گفتوگۆی گرووپ لای هەمووان</p>
                    <p className="text-[11px] text-slate-500">
                      کاتێک چالاکە، تەنها ئەدمینەکانی گرووپ دەتوانن نامە بنێرن
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleQuickToggleLock}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                      activeRoom.isLocked
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {activeRoom.isLocked ? 'داخراوە 🔒' : 'کراوەیە 🔓'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-[#E9DFC5]">
                  <div>
                    <p className="text-xs font-bold text-[#1E1B3A]">ڕێگەدان بە ناردنی وێنە</p>
                    <p className="text-[11px] text-slate-500">
                      ئەندامان بتوانن وێنە لە ناو ئەم گرووپەدا بنێرن
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleQuickToggleImages}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                      activeRoom.allowImages !== false
                        ? 'bg-[#7C3AED] text-white'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {activeRoom.allowImages !== false ? 'کراوەیە ✓' : 'داخراوە ✕'}
                  </button>
                </div>
              </div>
            )}

            {/* Members & Admins Management List */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h4 className="text-xs font-extrabold text-slate-600 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#7C3AED]" />
                  ئەندامان و ئەدمینەکانی گرووپ ({activeRoomMembers.length})
                </h4>
                {!activeRoom.isGeneral && canManageAdmins && (
                  <button
                    onClick={() => {
                      setInfoModalOpen(false);
                      openEditGroupModal(activeRoom);
                    }}
                    className="text-xs font-bold text-[#7C3AED] hover:underline cursor-pointer"
                  >
                    زیادکردنی ئەندام
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto space-y-2">
                {activeRoomMembers.map((u: any) => {
                  const isSys = u.role === 'بەڕێوەبەری سیستەم';
                  const isCreator = !activeRoom.isGeneral && activeRoom.createdBy === u.id;
                  const isGrpAdmin = isUserAdminOfActiveRoom(u);
                  return (
                    <div
                      key={u.id}
                      className="p-2.5 rounded-xl bg-[#F8F8FC] border border-[#EEEFF6] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-[#7C3AED]/12 text-[#7C3AED] font-bold flex items-center justify-center shrink-0">
                          {(u.fullName || 'ئ')[0]}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-[#1E1B3A] truncate flex items-center gap-1.5">
                            {u.fullName}
                            {u.id === currentUser?.id && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                تۆ
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">{u.role}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isGrpAdmin && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                            <ShieldCheck className="w-3 h-3" />
                            {isSys ? 'بەڕێوەبەر' : 'ئەدمینی گرووپ'}
                          </span>
                        )}
                        {canManageAdmins && !isSys && !isCreator && (
                          <button
                            type="button"
                            onClick={() => handleToggleMemberAdmin(u.id, u.fullName)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                              isGrpAdmin
                                ? 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                                : 'bg-[#F3E8FF] hover:bg-[#7C3AED] text-[#7C3AED] hover:text-white'
                            }`}
                          >
                            {isGrpAdmin ? 'لابردنی ئەدمین' : '+ کردنی بە ئەدمین'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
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
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveGroup} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold mb-1">ناوی گرووپ *</label>
              <input
                type="text"
                value={groupName}
                onChange={(e: any) => setGroupName(e.target.value)}
                placeholder="بۆ نموونە: گرووپی بەشی ڕاگەیاندن..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E6F2] text-sm"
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E6F2] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-[#FAF8F2] border border-[#E9DFC5]">
            <label className="flex items-center gap-2 text-xs font-bold text-[#1E1B3A] cursor-pointer">
              <input
                type="checkbox"
                checked={groupLocked}
                onChange={(e: any) => setGroupLocked(e.target.checked)}
                className="w-4 h-4 accent-[#7C3AED]"
              />
              داخستنی چاتی گرووپ (تەنها ئەدمین بنووسێت)
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-[#1E1B3A] cursor-pointer">
              <input
                type="checkbox"
                checked={groupAllowImages}
                onChange={(e: any) => setGroupAllowImages(e.target.checked)}
                className="w-4 h-4 accent-[#7C3AED]"
              />
              ڕێگەدان بە ناردنی وێنە لە گرووپدا
            </label>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#7C3AED]">
                هەڵبژاردنی ئەندامان و ئەدمینەکانی گرووپ ({selectedMemberIds.length} ئەندام • {selectedAdminIds.length} ئەدمین)
              </label>
              <button
                type="button"
                onClick={() =>
                  setSelectedMemberIds(
                    users.filter((u: any) => u.active !== false).map((u: any) => u.id)
                  )
                }
                className="text-xs font-bold text-[#7C3AED] hover:underline cursor-pointer"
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
                className="w-full pr-9 pl-3 py-2 rounded-xl border border-[#E5E6F2] text-xs"
              />
            </div>

            <div className="max-h-56 overflow-y-auto rounded-2xl border border-[#EAEBF4] divide-y divide-[#EEF3F0]">
              {filteredUsersForPicker.map((u: any) => {
                const isMe = u.id === currentUser?.id;
                const checked = isMe || selectedMemberIds.includes(u.id);
                const isAdminChecked = isMe || selectedAdminIds.includes(u.id);
                return (
                  <div
                    key={u.id}
                    className={`flex items-center justify-between px-3.5 py-2.5 text-xs transition-colors ${
                      checked ? 'bg-emerald-50/45' : 'hover:bg-[#F8F8FC]'
                    }`}
                  >
                    <label className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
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
                      <div className="min-w-0">
                        <p className="font-bold text-[#1E1B3A] truncate">
                          {u.fullName} {isMe ? '(تۆ)' : ''}
                        </p>
                        <p className="text-[10px] text-slate-400 truncate">{u.email}</p>
                      </div>
                    </label>

                    <button
                      type="button"
                      disabled={isMe}
                      onClick={() => toggleAdminSelection(u.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors shrink-0 ${
                        isAdminChecked
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : 'bg-white text-slate-500 border border-[#E5E6F2] hover:border-[#7C3AED]'
                      } ${isMe ? 'opacity-80 cursor-default' : 'cursor-pointer'}`}
                    >
                      {isAdminChecked ? '★ ئەدمین' : '+ ئەدمین'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setGroupModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E5E6F2] text-sm cursor-pointer"
            >
              پاشگەزبوونەوە
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#A855F7] text-white text-sm font-bold shadow-sm cursor-pointer"
            >
              {editingGroup ? 'پاشەکەوتکردن' : 'دروستکردنی گرووپ'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Fullscreen Image Lightbox */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e: any) => e.stopPropagation()}
            className="relative max-w-4xl max-h-[90vh] flex flex-col items-center gap-3"
          >
            <div className="flex items-center gap-2 self-end">
              <a
                href={lightboxImage}
                download={`zhyar-chat-${Date.now()}.jpg`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold backdrop-blur-md"
              >
                <Download className="w-4 h-4" />
                داگرتنی وێنە
              </a>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="p-2 rounded-xl bg-white/15 hover:bg-rose-600 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={lightboxImage}
              alt="وێنەی گەورەکراو"
              className="max-h-[80vh] max-w-full rounded-2xl shadow-2xl object-contain"
            />
          </div>
        </div>
      )}

      {/* Confirm Delete Message for Everyone */}
      <ConfirmDialog
        isOpen={!!deleteMsgTarget}
        title="سڕینەوەی نامە لای هەمووان"
        message="ئایا دڵنیایت لە سڕینەوەی ئەم نامەیە لای هەموو ئەندامانی گرووپەکە؟ ئەم کردارە گەڕانەوەی نییە."
        onCancel={() => setDeleteMsgTarget(null)}
        onConfirm={async () => {
          if (deleteMsgTarget) {
            await onDeleteMessage(deleteMsgTarget.id, deleteMsgTarget.createdAt, deleteMsgTarget.senderId === currentUser?.id);
            if (editingMessage?.id === deleteMsgTarget.id) cancelEditMessage();
          }
          setDeleteMsgTarget(null);
        }}
      />

      {/* Confirm Delete Group */}
      <ConfirmDialog
        isOpen={!!deleteGroupTarget}
        title="سڕینەوەی گرووپی گفتوگۆ"
        message={`ئایا دڵنیایت لە سڕینەوەی گرووپی "${deleteGroupTarget?.name}"؟`}
        onCancel={() => setDeleteGroupTarget(null)}
        onConfirm={async () => {
          const targetId = deleteGroupTarget.id;
          await onDeleteGroup(targetId, deleteGroupTarget.name);
          if (selectedGroupId === targetId) setSelectedGroupId(GENERAL_CHAT_ID);
          setDeleteGroupTarget(null);
        }}
      />
    </div>
  );
}
