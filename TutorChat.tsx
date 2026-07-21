import React, { useState, useEffect, useRef } from "react";
import {
  Send,
  Sparkles,
  BookOpen,
  User,
  GraduationCap,
  ChevronRight,
  RotateCcw,
  AlertCircle,
  Terminal,
  Paperclip,
  X,
  FileText,
  Image,
  Plus,
  MessageSquare,
  Trash2,
  Edit3,
  Check,
  PanelLeftClose,
  PanelLeft,
  Menu,
  LogIn,
  LogOut,
  Cloud,
  Lock
} from "lucide-react";
import { ChatMessage, ChatSession, StudentLevel, StudyMode } from "../types";
import MarkdownRenderer from "./MarkdownRenderer";

interface TutorChatProps {
  level: string; // TargetLevel + Difficulty Level e.g., "College (Beginner)"
  targetLevel: "School" | "College";
  setTargetLevel: (lvl: "School" | "College") => void;
  difficulty: "Beginner" | "Advanced";
  setDifficulty: (diff: "Beginner" | "Advanced") => void;
  activeMode: StudyMode;
  setActiveMode: (mode: StudyMode) => void;
  userEmail: string | null;
  onSignIn: (email: string) => void;
  onSignOut: () => void;
  authToken: string | null;
}

const QUICK_STARTS = [
  {
    title: "Explain recursion",
    prompt: "Explain the concept of recursion like I am five, with a real-world analogy.",
    icon: Sparkles,
    color: "text-amber-500 bg-amber-50"
  },
  {
    title: "Derive quadratic",
    prompt: "Show me step-by-step how to derive the quadratic formula.",
    icon: BookOpen,
    color: "text-emerald-500 bg-emerald-50"
  },
  {
    title: "MVC architecture",
    prompt: "Explain MVC architecture in software engineering, and why we use it.",
    icon: Terminal,
    color: "text-blue-500 bg-blue-50"
  }
];

export default function TutorChat({
  level,
  targetLevel,
  setTargetLevel,
  difficulty,
  setDifficulty,
  activeMode,
  setActiveMode,
  userEmail,
  onSignIn,
  onSignOut,
  authToken
}: TutorChatProps) {
  // All sessions saved in local storage
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  // Active session ID
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);

  // Search query for filtering sidebar chats
  const [searchQuery, setSearchQuery] = useState("");

  // Sidebar controls
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);

  // Chat states
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // File attachments
  const chatFileInputRef = useRef<HTMLInputElement>(null);
  const [attachedFile, setAttachedFile] = useState<{
    name: string;
    type: "image" | "text" | "document";
    mimeType: string;
    data: string;
    previewUrl?: string;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Simulated Login Panel inside sidebar
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");

  // Load sessions from localStorage
  useEffect(() => {
    const storageKey = userEmail ? `nurovia_chat_sessions_${userEmail}` : "nurovia_guest_chat_sessions";
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        const parsed: ChatSession[] = JSON.parse(saved);
        setSessions(parsed);
      } catch (e) {
        console.error("Failed to load chat sessions", e);
        setSessions([]);
      }
    } else {
      setSessions([]);
    }
  }, [userEmail]);

  // Determine active session & messages
  const activeSession = sessions.find(s => s.id === currentSessionId);
  const activeMessages = activeSession ? activeSession.messages : [];

  // Since storage is partitioned by key, sessions contains only the current user's/guest's chats
  const userSessions = sessions;

  // Keep the active session valid when userEmail changes, but DO NOT auto-select on mount/switch
  useEffect(() => {
    if (currentSessionId) {
      const isCurrentValid = sessions.some(s => s.id === currentSessionId);
      if (!isCurrentValid) {
        setCurrentSessionId(null);
      }
    }
  }, [userEmail, sessions]);

  // State to check if guest chats are present for migration
  const [hasGuestChats, setHasGuestChats] = useState(false);

  useEffect(() => {
    if (userEmail) {
      try {
        const guestData = localStorage.getItem("nurovia_guest_chat_sessions");
        if (guestData) {
          const parsed = JSON.parse(guestData);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setHasGuestChats(true);
          }
        }
      } catch (e) {
        console.error("Failed to check guest sessions", e);
      }
    } else {
      setHasGuestChats(false);
    }
  }, [userEmail]);

  const handleMigrateGuestChats = async () => {
    if (!userEmail) return;
    try {
      const guestData = localStorage.getItem("nurovia_guest_chat_sessions");
      if (guestData) {
        const parsedGuestChats: ChatSession[] = JSON.parse(guestData);
        // Map over them and set the userId to the current logged-in user
        const migratedChats = parsedGuestChats.map(s => ({
          ...s,
          userId: userEmail
        }));

        // Merge with current user's sessions
        const updated = [...migratedChats, ...sessions];
        saveSessions(updated);

        // Also migrate history if present
        const guestHistoryKey = "studyai_global_history_guest";
        const guestHistoryData = localStorage.getItem(guestHistoryKey);
        if (guestHistoryData) {
          try {
            const parsedGuestHist = JSON.parse(guestHistoryData);
            const userHistKey = `studyai_global_history_${userEmail}`;
            const existingUserHist = localStorage.getItem(userHistKey);
            const parsedUserHist = existingUserHist ? JSON.parse(existingUserHist) : [];
            const mergedHist = [...parsedGuestHist, ...parsedUserHist];
            localStorage.setItem(userHistKey, JSON.stringify(mergedHist));
            localStorage.removeItem(guestHistoryKey);

            // Force sync history to cloud
            if (authToken) {
              await fetch("/api/sync/history", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  "Authorization": `Bearer ${authToken}`
                },
                body: JSON.stringify({ history: mergedHist })
              });
            }
          } catch (histErr) {
            console.error("Failed to migrate history", histErr);
          }
        }

        // Clean up guest keys
        localStorage.removeItem("nurovia_guest_chat_sessions");
        setHasGuestChats(false);
      }
    } catch (e) {
      console.error("Migration failed", e);
    }
  };

  const handleDismissMigration = () => {
    localStorage.removeItem("nurovia_guest_chat_sessions");
    setHasGuestChats(false);
  };

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages, loading]);

  const saveSessions = (updated: ChatSession[]) => {
    setSessions(updated);
    const storageKey = userEmail ? `nurovia_chat_sessions_${userEmail}` : "nurovia_guest_chat_sessions";
    localStorage.setItem(storageKey, JSON.stringify(updated));
    
    if (authToken && userEmail) {
      fetch("/api/sync/chats", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`
        },
        body: JSON.stringify({ sessions: updated })
      }).catch(err => console.error("Failed to sync chat sessions to cloud server", err));
    }
  };

  const handleCreateNewChat = () => {
    setCurrentSessionId(null);
    setInput("");
    setError(null);
  };

  const handleStartRename = (id: string, currentTitle: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingSessionId(id);
    setEditingTitle(currentTitle);
  };

  const handleSaveRename = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!editingTitle.trim()) return;
    const updated = sessions.map(s => {
      if (s.id === id) {
        return { ...s, title: editingTitle.trim() };
      }
      return s;
    });
    saveSessions(updated);
    setEditingSessionId(null);
  };

  const handleCancelRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingSessionId(null);
  };

  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = sessions.filter(s => s.id !== id);
    saveSessions(updated);
    if (currentSessionId === id) {
      setCurrentSessionId(updated.length > 0 ? updated[0].id : null);
    }
    setDeletingSessionId(null);
  };

  const handleChatFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const isImage = file.type.startsWith("image/") || /\.(png|jpe?g)$/i.test(file.name);
      const isText = file.type.startsWith("text/") || /\.(txt|md|csv)$/i.test(file.name);
      const isBinaryDoc = /\.(pdf|docx?|docm|pptx?)$/i.test(file.name);

      if (!isImage && !isText && !isBinaryDoc) {
        setError("Unsupported format. Please upload PDF, DOC, TXT, PPT, CSV, or Image.");
        return;
      }

      setError(null);

      if (isImage || isBinaryDoc) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const dataUrl = event.target?.result;
          if (typeof dataUrl === "string") {
            const base64 = dataUrl.split(",")[1];
            
            let mimeType = file.type;
            if (!mimeType) {
              if (/\.(pdf)$/i.test(file.name)) mimeType = "application/pdf";
              else if (/\.(png)$/i.test(file.name)) mimeType = "image/png";
              else if (/\.(jpe?g)$/i.test(file.name)) mimeType = "image/jpeg";
              else mimeType = "application/octet-stream";
            }

            setAttachedFile({
              name: file.name,
              type: isImage ? "image" : "document",
              mimeType: mimeType,
              data: base64,
              previewUrl: isImage ? dataUrl : undefined
            });
          }
        };
        reader.readAsDataURL(file);
      } else {
        const reader = new FileReader();
        reader.onload = (event) => {
          const text = event.target?.result;
          if (typeof text === "string") {
            setAttachedFile({
              name: file.name,
              type: "text",
              mimeType: "text/plain",
              data: text
            });
          }
        };
        reader.readAsText(file);
      }
    }
  };

  const handleSend = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed && !attachedFile) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content: trimmed || `[Attached file: ${attachedFile?.name}]`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      attachment: attachedFile ? {
        name: attachedFile.name,
        type: attachedFile.type,
        previewUrl: attachedFile.previewUrl
      } : undefined
    };

    let sessionToUpdate: ChatSession;
    let updatedSessions: ChatSession[];

    if (!currentSessionId) {
      // 1. Create a brand new session with auto title from first prompt
      const newSessionId = "session_" + Date.now().toString() + Math.random().toString(36).substr(2, 5);
      const titleCandidate = trimmed || attachedFile?.name || "New Chat";
      const autoTitle = titleCandidate.substring(0, 35) + (titleCandidate.length > 35 ? "..." : "");

      sessionToUpdate = {
        id: newSessionId,
        title: autoTitle,
        messages: [userMsg],
        createdAt: new Date().toISOString(),
        userId: userEmail
      };

      updatedSessions = [sessionToUpdate, ...sessions];
      setCurrentSessionId(newSessionId);
    } else {
      // 2. Append to existing active session
      const existing = sessions.find(s => s.id === currentSessionId);
      if (!existing) return;

      sessionToUpdate = {
        ...existing,
        messages: [...existing.messages, userMsg]
      };

      updatedSessions = sessions.map(s => (s.id === currentSessionId ? sessionToUpdate : s));
    }

    saveSessions(updatedSessions);
    setInput("");
    setLoading(true);

    const payloadFile = attachedFile ? {
      name: attachedFile.name,
      type: attachedFile.type,
      mimeType: attachedFile.mimeType,
      data: attachedFile.data
    } : undefined;

    setAttachedFile(null);
    if (chatFileInputRef.current) {
      chatFileInputRef.current.value = "";
    }

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: sessionToUpdate.messages.map(m => ({ role: m.role, content: m.content })),
          level,
          mode: activeMode,
          attachedFile: payloadFile
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Server returned ${response.status}`);
      }

      const data = await response.json();
      const modelMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "model",
        content: data.text || "I was unable to formulate a response.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      // Add assistant response to the active session
      const finalSessions = updatedSessions.map(s => {
        if (s.id === sessionToUpdate.id) {
          return {
            ...s,
            messages: [...s.messages, modelMsg]
          };
        }
        return s;
      });

      saveSessions(finalSessions);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Something went wrong while connecting to Nurovia AI.");
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginEmail.trim() && loginEmail.includes("@")) {
      onSignIn(loginEmail.trim());
      setLoginEmail("");
      setShowLoginPrompt(false);
    }
  };

  // Group chat sessions by date groups (ChatGPT style)
  const getGroupedSessions = (sessionsList: ChatSession[]) => {
    const groups: { [key: string]: ChatSession[] } = {
      "Today": [],
      "Yesterday": [],
      "Previous 7 Days": [],
      "Older": []
    };

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    sessionsList.forEach(session => {
      const date = new Date(session.createdAt);
      if (date >= today) {
        groups["Today"].push(session);
      } else if (date >= yesterday) {
        groups["Yesterday"].push(session);
      } else if (date >= sevenDaysAgo) {
        groups["Previous 7 Days"].push(session);
      } else {
        groups["Older"].push(session);
      }
    });

    return Object.keys(groups).reduce((acc, key) => {
      if (groups[key].length > 0) {
        acc[key] = groups[key];
      }
      return acc;
    }, {} as { [key: string]: ChatSession[] });
  };

  // Filter sessions by search query (checks title and previous message contents)
  const filteredSessions = userSessions.filter(session => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase().trim();
    const titleMatch = session.title.toLowerCase().includes(query);
    const messagesMatch = session.messages.some(m => m.content.toLowerCase().includes(query));
    return titleMatch || messagesMatch;
  });

  const groupedSessions = getGroupedSessions(filteredSessions);

  return (
    <div id="tutor-chat-module" className="flex h-[calc(100vh-180px)] min-h-[500px] bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm relative font-sans">
      
      {/* 1. COLLAPSIBLE LEFT SIDEBAR (ChatGPT Style) */}
      <div
        className={`bg-slate-900 border-r border-slate-800 flex flex-col shrink-0 transition-all duration-300 z-20 ${
          sidebarOpen ? "w-64" : "w-0 overflow-hidden md:w-0"
        }`}
      >
        <div className="flex flex-col h-full text-slate-200">
          
          {/* New Chat Button */}
          <div className="p-3 pb-1.5">
            <button
              onClick={handleCreateNewChat}
              className="w-full flex items-center justify-between gap-2 px-3 py-2.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-750 text-white rounded-lg text-sm font-semibold border border-slate-700/60 transition-colors shadow-xs group"
            >
              <div className="flex items-center gap-2">
                <Plus size={16} className="text-blue-400 group-hover:scale-110 transition-transform" />
                <span>New Chat</span>
              </div>
              <span className="text-[10px] bg-slate-900/60 px-1.5 py-0.5 rounded-md text-slate-400 font-mono">⌘N</span>
            </button>
          </div>

          {/* Search Box */}
          <div className="px-3 pb-2 border-b border-slate-800/60">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chats..."
                className="w-full bg-slate-950/60 border border-slate-800 focus:border-slate-700 focus:outline-hidden text-xs rounded-lg pl-3 pr-8 py-2 text-slate-300 placeholder-slate-600 transition-colors"
                id="sidebar-chat-search"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 p-0.5"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {/* Collapsible Chat List Container */}
          <div className="flex-1 overflow-y-auto px-3 space-y-4 py-2 select-none no-scrollbar">
            {userEmail && hasGuestChats && (
              <div className="p-3 bg-blue-950/40 border border-blue-800/60 rounded-lg text-slate-300">
                <div className="flex items-start gap-2">
                  <Sparkles size={14} className="text-blue-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-[10px] font-semibold text-white leading-tight">Found Guest Chats</p>
                    <p className="text-[9px] text-slate-400 leading-normal">
                      Migrate your local guest chats into this account so they sync across devices.
                    </p>
                    <div className="flex gap-2 pt-1.5">
                      <button
                        onClick={handleMigrateGuestChats}
                        className="text-[9px] bg-blue-600 hover:bg-blue-500 text-white font-bold px-2 py-1 rounded transition-colors"
                      >
                        Migrate
                      </button>
                      <button
                        onClick={handleDismissMigration}
                        className="text-[9px] text-slate-400 hover:text-white px-1.5 py-1 transition-colors"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {Object.keys(groupedSessions).length === 0 ? (
              <div className="flex flex-col items-center justify-center h-32 text-center text-xs text-slate-500 px-4 space-y-2">
                <MessageSquare size={20} className="text-slate-600 opacity-60" />
                <p>No chat history yet</p>
                <p className="text-[10px] leading-relaxed">Start a conversation to automatically generate a title!</p>
              </div>
            ) : (
              Object.entries(groupedSessions).map(([groupName, groupItems]) => (
                <div key={groupName} className="space-y-1">
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-2 font-display">
                    {groupName}
                  </h3>
                  <div className="space-y-0.5">
                    {groupItems.map(session => {
                      const isActive = session.id === currentSessionId;
                      const isEditing = session.id === editingSessionId;
                      const isDeleting = session.id === deletingSessionId;

                      return (
                        <div
                          key={session.id}
                          onClick={() => {
                            if (!isEditing && !isDeleting) {
                              setCurrentSessionId(session.id);
                              setError(null);
                            }
                          }}
                          className={`group/item flex items-center justify-between px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-all relative ${
                            isActive
                              ? "bg-slate-800 text-white font-medium"
                              : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
                          }`}
                        >
                          <div className="flex items-center gap-2 overflow-hidden flex-1">
                            <MessageSquare size={14} className={isActive ? "text-blue-400 shrink-0" : "text-slate-500 shrink-0"} />
                            
                            {isEditing ? (
                              <input
                                type="text"
                                value={editingTitle}
                                onChange={(e) => setEditingTitle(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") handleSaveRename(session.id, e as any);
                                  if (e.key === "Escape") handleCancelRename(e as any);
                                }}
                                onClick={(e) => e.stopPropagation()}
                                className="bg-slate-700 text-white rounded-md px-1.5 py-0.5 w-full focus:outline-hidden focus:ring-1 focus:ring-blue-500 border-none text-xs"
                                autoFocus
                              />
                            ) : (
                              <span className="truncate pr-4">{session.title}</span>
                            )}
                          </div>

                          {/* Quick Actions (Rename / Delete) */}
                          {!isEditing && !isDeleting && (
                            <div className="opacity-0 group-hover/item:opacity-100 flex items-center gap-1 shrink-0 bg-gradient-to-l from-slate-900 group-hover/item:from-slate-800/80 via-slate-900/90 pl-3 absolute right-2 top-0 bottom-0 py-1.5 transition-opacity">
                              <button
                                onClick={(e) => handleStartRename(session.id, session.title, e)}
                                title="Rename Chat"
                                className="p-1 text-slate-400 hover:text-blue-400 rounded-md hover:bg-slate-700/50 transition-colors"
                              >
                                <Edit3 size={12} />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeletingSessionId(session.id);
                                }}
                                title="Delete Chat"
                                className="p-1 text-slate-400 hover:text-rose-400 rounded-md hover:bg-slate-700/50 transition-colors"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          )}

                          {/* Deleting inline confirmation */}
                          {isDeleting && (
                            <div className="absolute inset-0 bg-slate-950/95 rounded-lg flex items-center justify-between px-3 text-[10px] text-white">
                              <span className="truncate text-rose-300 font-medium font-display">Delete this chat?</span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  onClick={(e) => handleDeleteSession(session.id, e)}
                                  className="bg-rose-600 hover:bg-rose-700 px-1.5 py-0.5 rounded-md text-white font-bold transition-all"
                                >
                                  Yes
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDeletingSessionId(null);
                                  }}
                                  className="bg-slate-800 hover:bg-slate-700 px-1.5 py-0.5 rounded-md text-slate-300 transition-all"
                                >
                                  No
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Editing controls */}
                          {isEditing && (
                            <div className="flex items-center gap-0.5 shrink-0 ml-1">
                              <button
                                onClick={(e) => handleSaveRename(session.id, e)}
                                className="p-1 text-emerald-400 hover:text-emerald-300"
                              >
                                <Check size={12} />
                              </button>
                              <button
                                onClick={handleCancelRename}
                                className="p-1 text-rose-400 hover:text-rose-300"
                              >
                                <X size={12} />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* User Account Section at Sidebar Bottom (ChatGPT style) */}
          <div className="p-3 border-t border-slate-800 bg-slate-950/60 space-y-2">
            {userEmail ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-slate-800/40 border border-slate-800 text-left">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-sm shrink-0 border border-blue-500 shadow-sm">
                      {userEmail[0].toUpperCase()}
                    </div>
                    <div className="overflow-hidden">
                      <p className="text-[11px] font-bold text-white truncate">{userEmail}</p>
                      <span className="text-[9px] text-emerald-400 font-semibold font-display tracking-wide uppercase flex items-center gap-0.5">
                        <Cloud size={10} /> Cloud Synced
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={onSignOut}
                  className="w-full flex items-center justify-center gap-2 py-2 bg-slate-800/40 hover:bg-rose-950/30 text-slate-400 hover:text-rose-400 border border-slate-800 hover:border-rose-900/40 rounded-lg text-xs font-semibold transition-all"
                >
                  <LogOut size={13} />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="p-2 space-y-2 text-center">
                {showLoginPrompt ? (
                  <form onSubmit={handleLoginSubmit} className="space-y-1.5 text-left">
                    <p className="text-[10px] text-slate-400 leading-none mb-1 font-semibold">Enter your school/college email:</p>
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="student@school.edu"
                      className="w-full bg-slate-800 text-white text-xs px-2 py-1.5 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500 border border-slate-700 placeholder-slate-500"
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="submit"
                        className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[10px] px-2 py-1 rounded-md flex-1 text-center transition-all"
                      >
                        Sign In
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowLoginPrompt(false)}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] px-2 py-1 rounded-md transition-all"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-2">
                    <div className="text-[11px] text-slate-500 leading-normal px-1 text-left">
                      <span className="font-semibold text-slate-400 block mb-0.5">🔑 Local Browser Storage</span>
                      Chats are saved locally in this browser. Sign in to link chats to your private account.
                    </div>
                    <button
                      onClick={() => setShowLoginPrompt(true)}
                      className="w-full flex items-center justify-center gap-2 py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-750 text-white rounded-lg text-xs font-bold transition-all shadow-xs"
                    >
                      <LogIn size={13} />
                      <span>Sign In / Sync Account</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

        </div>
      </div>

      {/* 2. MAIN CHAT PANE */}
      <div className="flex-1 flex flex-col h-full bg-[#FAFCFF] overflow-hidden relative">
        
        {/* Toggle Sidebar Button & Header Toolbar */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-white/80 backdrop-blur-md sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              title={sidebarOpen ? "Hide Sidebar" : "Show Sidebar"}
              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-all"
            >
              {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeft size={18} />}
            </button>
            <div className="h-4 w-[1px] bg-slate-200" />
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 shadow-2xs">
              <BookOpen size={13} className="text-slate-500" />
              <select
                id="study-mode-selector"
                value={activeMode}
                onChange={(e) => setActiveMode(e.target.value as StudyMode)}
                className="text-[11px] font-bold text-slate-700 focus:outline-hidden bg-transparent cursor-pointer font-display"
              >
                <option value="doubt">Doubt Solver</option>
                <option value="homework">Homework Helper</option>
                <option value="coding">Coding Tutor</option>
                <option value="notes">Note Simplifier</option>
                <option value="exam">Exam Revision Coach</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1 text-[11px] text-slate-400 font-semibold font-display">
              <GraduationCap size={13} className="text-blue-500" />
              <span>{level}</span>
            </div>
            {currentSessionId && (
              <button
                onClick={handleCreateNewChat}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700 transition-all shadow-2xs"
              >
                <Plus size={13} className="text-blue-500" />
                <span>New Chat</span>
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Chat Area Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6 no-scrollbar bg-slate-50/30">
          {activeMessages.length === 0 ? (
            
            /* 3. WELCOME SCREEN (ChatGPT style starting screen) */
            <div className="flex flex-col items-center justify-center min-h-[85%] max-w-2xl mx-auto text-center space-y-6 p-4">
              <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white font-black font-display text-3xl shadow-xl shadow-blue-500/20 border-2 border-blue-400 animate-bounce [animation-duration:3s]">
                N
              </div>
              <div className="space-y-1.5">
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-display">
                  How can Nurovia AI help you today?
                </h2>
                <p className="text-sm text-slate-500 max-w-lg leading-relaxed">
                  I am your personalized AI doubts solver, concept summarizer, and exam revision coach. Pick a topic or type any question below to begin!
                </p>
              </div>

              {/* Dynamic Level Quick Adjust */}
              <div className="flex flex-wrap items-center justify-center gap-4 bg-white p-3 rounded-2xl border border-slate-100 shadow-xs max-w-lg w-full">
                <div className="flex items-center gap-1 text-xs font-semibold text-slate-500 font-display">
                  <GraduationCap size={14} className="text-blue-500" />
                  <span>Target Level:</span>
                </div>
                <div className="flex gap-1">
                  {(["School", "College"] as const).map(lvl => (
                    <button
                      key={lvl}
                      onClick={() => setTargetLevel(lvl)}
                      className={`px-3 py-1 text-[11px] font-bold font-display rounded-lg transition-all ${
                        targetLevel === lvl
                          ? "bg-blue-600 text-white shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
                <div className="h-4 w-[1px] bg-slate-200 hidden sm:block" />
                <div className="flex gap-1">
                  {(["Beginner", "Advanced"] as const).map(diff => (
                    <button
                      key={diff}
                      onClick={() => setDifficulty(diff)}
                      className={`px-3 py-1 text-[11px] font-bold font-display rounded-lg transition-all ${
                        difficulty === diff
                          ? "bg-slate-900 text-white shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick starts grids */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-2xl pt-4">
                {QUICK_STARTS.map((qs, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(qs.prompt)}
                    className="flex flex-col text-left p-4 rounded-xl border border-slate-200 bg-white hover:border-blue-500 hover:bg-blue-50/20 hover:shadow-xs transition-all group duration-250 cursor-pointer"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <div className={`p-2 rounded-lg ${qs.color}`}>
                        <qs.icon size={14} />
                      </div>
                      <span className="text-xs font-bold text-slate-800">{qs.title}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed font-sans line-clamp-2">
                      {qs.prompt}
                    </p>
                    <div className="mt-3 flex items-center text-[10px] font-bold text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">
                      <span>Try this prompt</span>
                      <ChevronRight size={12} className="ml-0.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </button>
                ))}
              </div>

              {/* Secure Privacy Disclaimer */}
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400 pt-6">
                <Lock size={12} className="text-slate-400 shrink-0" />
                <p>
                  {userEmail 
                    ? `Signed in as ${userEmail}. Chats are saved privately to your workspace.` 
                    : "Browsing as guest. Conversation history is isolated in local browser memory."}
                </p>
              </div>

            </div>
          ) : (
            /* ACTIVE MESSAGES LIST */
            <div className="max-w-3xl mx-auto space-y-6">
              {activeMessages.map((m) => (
                <div
                  key={m.id}
                  className={`flex gap-3.5 ${
                    m.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {m.role !== "user" && (
                    <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs border border-blue-500">
                      <Sparkles size={14} />
                    </div>
                  )}

                  <div className={`flex flex-col space-y-1 max-w-[85%] ${m.role === "user" ? "items-end" : "items-start"}`}>
                    <div
                      className={`px-4 py-3 rounded-2xl ${
                        m.role === "user"
                          ? "bg-slate-900 text-white shadow-sm rounded-tr-xs text-sm leading-relaxed"
                          : "bg-white border border-slate-200 shadow-2xs rounded-tl-xs text-slate-800 text-sm leading-relaxed"
                      }`}
                    >
                      {m.role === "user" ? (
                        <div className="space-y-2">
                          {m.attachment && (
                            <div className="mb-2 max-w-xs rounded-lg overflow-hidden border border-slate-800 bg-slate-950 p-1 flex flex-col gap-1.5">
                              {m.attachment.type === "image" && m.attachment.previewUrl ? (
                                <img
                                  src={m.attachment.previewUrl}
                                  alt={m.attachment.name}
                                  className="max-h-32 object-contain rounded-md"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className="flex items-center gap-1.5 px-2 py-1 text-xs font-semibold text-slate-300">
                                  <FileText size={14} className="text-blue-400 shrink-0" />
                                  <span className="truncate max-w-[150px]">{m.attachment.name}</span>
                                </div>
                              )}
                            </div>
                          )}
                          <p className="whitespace-pre-wrap font-sans text-slate-100">{m.content}</p>
                        </div>
                      ) : (
                        <div className="prose prose-blue prose-sm max-w-none text-slate-850 font-sans">
                          <MarkdownRenderer content={m.content} />
                        </div>
                      )}
                    </div>
                    <span className="text-[9px] text-slate-400 font-medium px-1 font-display">
                      {m.timestamp}
                    </span>
                  </div>

                  {m.role === "user" && (
                    <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 border border-blue-200">
                      <User size={15} />
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex gap-3.5 justify-start">
                  <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs border border-blue-500">
                    <Sparkles size={14} className="animate-spin" />
                  </div>
                  <div className="flex flex-col space-y-1 items-start">
                    <div className="bg-white border border-slate-200 px-4 py-3 rounded-2xl shadow-2xs rounded-tl-xs">
                      <div className="flex items-center gap-2 text-slate-500 text-sm">
                        <span className="flex gap-1 shrink-0">
                          <span className="w-2 h-2 rounded-full bg-blue-400 animate-bounce [animation-delay:-0.3s]"></span>
                          <span className="w-2 h-2 rounded-full bg-blue-400 animate-bounce [animation-delay:-0.15s]"></span>
                          <span className="w-2 h-2 rounded-full bg-blue-400 animate-bounce"></span>
                        </span>
                        <span className="text-[11px] font-bold text-slate-400 font-display uppercase tracking-wider">Nurovia AI is thinking...</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div className="flex items-center gap-2 p-3.5 bg-rose-50 text-rose-700 border border-rose-100 rounded-xl text-xs max-w-2xl mx-auto shadow-sm">
                  <AlertCircle size={15} className="shrink-0" />
                  <p className="font-semibold">{error}</p>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* FLOATING BOTTOM INPUT BAR */}
        <div className="p-4 border-t border-slate-100 bg-white sticky bottom-0 z-10 shadow-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className="max-w-3xl mx-auto flex flex-col gap-2"
          >
            {attachedFile && (
              <div className="flex items-center justify-between gap-2 p-2 bg-slate-50 border border-slate-150 rounded-xl max-w-md animate-fade-in shadow-2xs">
                <div className="flex items-center gap-2 overflow-hidden">
                  {attachedFile.type === "image" && attachedFile.previewUrl ? (
                    <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-slate-200 bg-white">
                      <img
                        src={attachedFile.previewUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <FileText size={16} />
                    </div>
                  )}
                  <div className="text-left overflow-hidden">
                    <p className="text-xs font-bold text-slate-700 truncate max-w-[200px]">{attachedFile.name}</p>
                    <p className="text-[9px] text-slate-400 uppercase tracking-wider font-bold font-display">
                      {attachedFile.type === "image" ? "Photo Attachment" : "Document Attachment"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachedFile(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg transition-colors bg-white hover:bg-slate-100 border border-slate-200"
                >
                  <X size={13} />
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 w-full">
              <input
                type="file"
                ref={chatFileInputRef}
                accept=".pdf,.doc,.docx,.docm,.txt,.ppt,.pptx,.png,.jpg,.jpeg,.csv"
                onChange={handleChatFileChange}
                className="hidden"
              />
              <button
                type="button"
                title="Attach Document or Image"
                disabled={loading}
                onClick={() => chatFileInputRef.current?.click()}
                className="p-3 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all border border-slate-200 bg-white shadow-2xs shrink-0 cursor-pointer"
              >
                <Paperclip size={16} />
              </button>
              
              <input
                id="chat-user-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  attachedFile 
                    ? "Add a message about your attachment..." 
                    : `Ask Nurovia AI a question in ${activeMode === "doubt" ? "Doubt Solver" : activeMode} mode...`
                }
                disabled={loading}
                className="flex-1 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all bg-slate-50/50 focus:bg-white"
                autoComplete="off"
              />
              <button
                type="submit"
                disabled={loading || (!input.trim() && !attachedFile)}
                className="p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 active:bg-blue-850 focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0 shadow-xs cursor-pointer"
              >
                <Send size={16} />
              </button>
            </div>
          </form>
        </div>

      </div>
    </div>
  );
}
