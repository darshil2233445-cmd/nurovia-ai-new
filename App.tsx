import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Sparkles, FileText, BookOpen, Award, Table, Calendar, GraduationCap, Github, History, LogIn, LogOut, X, User, ShieldAlert } from "lucide-react";
import { TargetLevel, DifficultyLevel, StudyMode, StudySuite, HistoryItem } from "./types";
import TutorChat from "./components/TutorChat";
import NoteSummarizer from "./components/NoteSummarizer";
import FlashcardStudio from "./components/FlashcardStudio";
import QuizHub from "./components/QuizHub";
import FormulaSheet from "./components/FormulaSheet";
import RevisionPlanner from "./components/RevisionPlanner";
import HistoryViewer from "./components/HistoryViewer";

import AuthWelcome from "./components/AuthWelcome";
import UserProfileModal from "./components/UserProfileModal";

export default function App() {
  const [targetLevel, setTargetLevel] = useState<TargetLevel>("College");
  const [difficulty, setDifficulty] = useState<DifficultyLevel>("Beginner");
  const [activeMode, setActiveMode] = useState<StudyMode>("doubt");
  const [activeTab, setActiveTab] = useState<"chat" | "notes" | "cards" | "quiz" | "formulas" | "planner" | "history">("chat");
  
  // The current active study suite (Summary, Analogy, Flashcards, Quiz) generated from Note Simplifier
  const [currentSuite, setCurrentSuite] = useState<StudySuite | null>(null);

  // Authentication & Cloud Sync States
  const [authToken, setAuthToken] = useState<string | null>(() => localStorage.getItem("nurovia_auth_token"));
  const [userEmail, setUserEmail] = useState<string | null>(() => localStorage.getItem("nurovia_user_email"));
  const [userProfile, setUserProfile] = useState<any | null>(() => {
    const saved = localStorage.getItem("nurovia_user_profile");
    return saved ? JSON.parse(saved) : null;
  });
  const [isGuest, setIsGuest] = useState<boolean>(() => localStorage.getItem("nurovia_is_guest") === "true");
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Load level, activeMode, active tab, and current study suite from localStorage on load
  useEffect(() => {
    const savedLevel = localStorage.getItem("studyai_target_level");
    if (savedLevel) setTargetLevel(savedLevel as TargetLevel);

    const savedDiff = localStorage.getItem("studyai_difficulty");
    if (savedDiff) setDifficulty(savedDiff as DifficultyLevel);

    const savedMode = localStorage.getItem("studyai_mode");
    if (savedMode) setActiveMode(savedMode as StudyMode);

    const savedTab = localStorage.getItem("studyai_tab");
    if (savedTab) setActiveTab(savedTab as any);

    const savedSuite = localStorage.getItem("studyai_active_suite");
    if (savedSuite) {
      try {
        setCurrentSuite(JSON.parse(savedSuite));
      } catch (e) {
        console.error("Failed to parse saved study suite", e);
      }
    }
  }, []);

  // Verify Auth Session token on mount or token change
  useEffect(() => {
    if (authToken) {
      fetch("/api/auth/profile", {
        headers: { "Authorization": `Bearer ${authToken}` }
      })
        .then((res) => {
          if (!res.ok) throw new Error("Invalid or expired cloud session");
          return res.json();
        })
        .then((profile) => {
          setUserProfile(profile);
          setUserEmail(profile.email);
          localStorage.setItem("nurovia_user_profile", JSON.stringify(profile));
          localStorage.setItem("nurovia_user_email", profile.email);
          setIsGuest(false);
          localStorage.removeItem("nurovia_is_guest");
          pullUserDataFromServer(authToken, profile.email);
        })
        .catch((err) => {
          console.error("Session validation failed. Reverting to login screen.", err);
          handleForceSignOut();
        });
    }
  }, [authToken]);

  // Sync / Auto-Save history items to server when active tab switches
  useEffect(() => {
    if (!authToken || !userEmail) return;
    
    const syncLocalHistoryToCloud = async () => {
      const storageKey = `studyai_global_history_${userEmail}`;
      const localHistory = localStorage.getItem(storageKey);
      if (localHistory) {
        try {
          await fetch("/api/sync/history", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${authToken}`
            },
            body: JSON.stringify({ history: JSON.parse(localHistory) })
          });
        } catch (e) {
          console.error("Failed to sync history to cloud", e);
        }
      }
    };

    syncLocalHistoryToCloud();
  }, [authToken, userEmail, activeTab]);

  const handleForceSignOut = () => {
    setAuthToken(null);
    setUserEmail(null);
    setUserProfile(null);
    setIsGuest(false);
    localStorage.removeItem("nurovia_auth_token");
    localStorage.removeItem("nurovia_user_email");
    localStorage.removeItem("nurovia_user_profile");
    localStorage.removeItem("nurovia_is_guest");
  };

  const pullUserDataFromServer = async (token: string, email: string) => {
    try {
      // 1. Pull settings
      const settingsRes = await fetch("/api/sync/settings", {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (settingsRes.ok) {
        const data = await settingsRes.json();
        if (data) {
          if (data.targetLevel) setTargetLevel(data.targetLevel);
          if (data.difficulty) setDifficulty(data.difficulty);
          if (data.activeMode) setActiveMode(data.activeMode);
        }
      }

      // 2. Pull Chats
      const chatsRes = await fetch("/api/sync/chats", {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (chatsRes.ok) {
        const chats = await chatsRes.json();
        if (chats && chats.length > 0) {
          localStorage.setItem(`nurovia_chat_sessions_${email}`, JSON.stringify(chats));
        }
      }

      // 3. Pull history
      const histRes = await fetch("/api/sync/history", {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (histRes.ok) {
        const history = await histRes.json();
        if (history && history.length > 0) {
          localStorage.setItem(`studyai_global_history_${email}`, JSON.stringify(history));
        }
      }
    } catch (e) {
      console.error("Failed to restore cloud backups", e);
    }
  };

  const handleAuthSuccess = async (token: string, profile: any) => {
    setAuthToken(token);
    setUserEmail(profile.email);
    setUserProfile(profile);
    setIsGuest(false);
    localStorage.setItem("nurovia_auth_token", token);
    localStorage.setItem("nurovia_user_email", profile.email);
    localStorage.setItem("nurovia_user_profile", JSON.stringify(profile));
    localStorage.removeItem("nurovia_is_guest");

    // Pull configurations and synchronized history/chats
    await pullUserDataFromServer(token, profile.email);
  };

  const handleContinueAsGuest = () => {
    setIsGuest(true);
    localStorage.setItem("nurovia_is_guest", "true");
  };

  const handleUpdateProfile = async (updated: any) => {
    if (!authToken) return false;
    try {
      const response = await fetch("/api/auth/update-profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`
        },
        body: JSON.stringify(updated)
      });
      if (!response.ok) return false;
      const data = await response.json();
      if (data.success) {
        setUserProfile(data.user);
        localStorage.setItem("nurovia_user_profile", JSON.stringify(data.user));
        return true;
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  const handleDeleteAccount = async () => {
    if (!authToken) return false;
    try {
      const response = await fetch("/api/auth/delete-account", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${authToken}`
        }
      });
      if (response.ok) {
        handleForceSignOut();
        // Reset local data
        localStorage.removeItem("nurovia_chat_sessions");
        localStorage.removeItem("studyai_global_history");
        localStorage.removeItem("studyai_active_suite");
        setCurrentSuite(null);
        return true;
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  // Setting modifications with Cloud Sync Support
  const handleTargetLevelChange = async (lvl: TargetLevel) => {
    setTargetLevel(lvl);
    localStorage.setItem("studyai_target_level", lvl);
    if (authToken) {
      await syncSettings(lvl, difficulty, activeMode);
    }
  };

  const handleDifficultyChange = async (diff: DifficultyLevel) => {
    setDifficulty(diff);
    localStorage.setItem("studyai_difficulty", diff);
    if (authToken) {
      await syncSettings(targetLevel, diff, activeMode);
    }
  };

  const handleModeChange = async (mode: StudyMode) => {
    setActiveMode(mode);
    localStorage.setItem("studyai_mode", mode);
    if (authToken) {
      await syncSettings(targetLevel, difficulty, mode);
    }
  };

  const syncSettings = async (lvl: TargetLevel, diff: DifficultyLevel, mode: StudyMode) => {
    try {
      await fetch("/api/sync/settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`
        },
        body: JSON.stringify({
          settings: { targetLevel: lvl, difficulty: diff, activeMode: mode }
        })
      });
    } catch (e) {
      console.error("Failed to sync settings", e);
    }
  };

  const handleTabChange = (tab: "chat" | "notes" | "cards" | "quiz" | "formulas" | "planner" | "history") => {
    setActiveTab(tab);
    localStorage.setItem("studyai_tab", tab);
  };

  const handleSuiteGenerated = (suite: StudySuite) => {
    setCurrentSuite(suite);
    localStorage.setItem("studyai_active_suite", JSON.stringify(suite));
    // Automatically switch tabs so they can see the generated summary
    setActiveTab("notes");
  };

  const clearActiveSuite = () => {
    if (confirm("Are you sure you want to unload the current study notes and reset to fallbacks?")) {
      setCurrentSuite(null);
      localStorage.removeItem("studyai_active_suite");
    }
  };

  // Color logic for target level buttons based on difficulty
  const getTargetBtnColor = (lvl: TargetLevel) => {
    if (targetLevel !== lvl) return "text-slate-500 hover:bg-slate-200/50";
    if (difficulty === "Beginner") return "bg-green-100 text-green-700 shadow-sm border border-green-200/50";
    return "bg-red-100 text-red-700 shadow-sm border border-red-200/50";
  };

  // Pass these to components
  const fullLevel = `${targetLevel} (${difficulty})` as any;

  // Show beautiful premium welcome/sign-in screen if not logged in or guest
  if (!authToken && !isGuest) {
    return (
      <AuthWelcome
        onAuthSuccess={handleAuthSuccess}
        onContinueAsGuest={handleContinueAsGuest}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col antialiased text-slate-900">
      {/* Upper Navigation Banner */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            
            {/* Title Block */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold shadow-md shadow-blue-600/10 border border-blue-500 font-display text-lg">
                N
              </div>
              <div>
                <h1 className="font-display font-extrabold text-slate-950 text-lg sm:text-xl tracking-tight leading-none">
                  Nurovia AI
                </h1>
                <p className="text-[10px] sm:text-xs font-semibold text-slate-400 font-display mt-0.5">
                  Patient, Intelligent Bento Workspace
                </p>
              </div>
            </div>

            {/* Application-Wide Student Level Selector */}
            <div className="hidden md:flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 font-display flex items-center gap-1">
                  <GraduationCap size={15} className="text-blue-600" />
                  Target:
                </span>
                <div className="bg-slate-100 p-0.5 rounded-xl border border-slate-200 flex gap-1">
                  {(["School", "College"] as TargetLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => handleTargetLevelChange(lvl)}
                      className={`px-3 py-1 text-xs font-bold font-display rounded-lg transition-colors duration-300 ${getTargetBtnColor(lvl)}`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 font-display">Difficulty:</span>
                <div className="bg-slate-100 p-0.5 rounded-xl border border-slate-200 flex gap-1">
                  {(["Beginner", "Advanced"] as DifficultyLevel[]).map((diff) => (
                    <button
                      key={diff}
                      onClick={() => handleDifficultyChange(diff)}
                      className={`px-3 py-1 text-xs font-bold font-display rounded-lg transition-colors duration-300 ${
                        difficulty === diff
                          ? "bg-white text-blue-700 shadow-xs border border-slate-200/50"
                          : "text-slate-500 hover:bg-slate-200/50"
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>

              {/* Vertical divider */}
              <div className="h-6 w-[1px] bg-slate-200" />

              {/* Header account sign in / sign out dropdown */}
              <div className="flex items-center gap-2">
                {authToken && userProfile ? (
                  <div 
                    onClick={() => setShowProfileModal(true)}
                    className="flex items-center gap-2 bg-slate-50 border border-slate-200 hover:bg-slate-100 hover:border-slate-300 rounded-xl px-3 py-1.5 cursor-pointer select-none transition-all duration-150 animate-fade-in"
                    id="profile-dropdown-trigger"
                  >
                    <img
                      src={userProfile.photoUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(userProfile.name)}`}
                      alt={userProfile.name}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-lg border border-slate-200 shadow-inner"
                    />
                    <div className="flex flex-col text-left max-w-[120px] hidden sm:flex">
                      <span className="text-[11px] font-bold text-slate-800 truncate leading-tight">{userProfile.name}</span>
                      <span className="text-[9px] text-blue-600 font-extrabold uppercase tracking-wider flex items-center gap-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse shrink-0" />
                        <span>Cloud Active</span>
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-700 font-bold text-[10px] sm:text-xs px-2.5 py-1.5 rounded-xl">
                      <ShieldAlert size={12} className="text-amber-600" />
                      <span>Guest Mode</span>
                    </div>
                    <button
                      onClick={() => {
                        setIsGuest(false);
                        localStorage.removeItem("nurovia_is_guest");
                      }}
                      className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-3 py-1.5 rounded-xl shadow-xs transition-all cursor-pointer"
                      id="header-sync-btn"
                    >
                      <LogIn size={12} />
                      <span>Sign In to Sync</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Mobile / Responsive Level Indicator */}
            <div className="md:hidden flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-xl px-2.5 py-1 text-xs font-semibold text-slate-600 font-display">
              <GraduationCap size={14} className="text-blue-600" />
              <span>{targetLevel} • {difficulty}</span>
            </div>

          </div>
        </div>
      </header>

      {/* Main Tab Controller Bar - Sidebar-style Navigation rendered horizontally like high-fidelity Bento tabs */}
      <nav className="bg-white border-b border-slate-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex overflow-x-auto gap-4 py-3 no-scrollbar scroll-smooth">
            
            <button
              onClick={() => handleTabChange("chat")}
              className={`flex items-center gap-2.5 py-2 px-4 rounded-lg text-xs font-bold font-display transition-all whitespace-nowrap shrink-0 border ${
                activeTab === "chat"
                  ? "bg-blue-50 border-blue-200 text-blue-700 shadow-xs"
                  : "bg-white hover:bg-slate-50 text-slate-600 border-slate-200"
              }`}
            >
              <Sparkles size={14} className={activeTab === "chat" ? "text-blue-600" : "text-slate-400"} />
              <span>AI Doubt Solver</span>
            </button>

            <button
              onClick={() => handleTabChange("notes")}
              className={`flex items-center gap-2.5 py-2 px-4 rounded-lg text-xs font-bold font-display transition-all whitespace-nowrap shrink-0 border ${
                activeTab === "notes"
                  ? "bg-blue-50 border-blue-200 text-blue-700 shadow-xs"
                  : "bg-white hover:bg-slate-50 text-slate-600 border-slate-200"
              }`}
            >
              <FileText size={14} className={activeTab === "notes" ? "text-blue-600" : "text-slate-400"} />
              <span>Notes Simplifier</span>
            </button>

            <button
              onClick={() => handleTabChange("cards")}
              className={`flex items-center gap-2.5 py-2 px-4 rounded-lg text-xs font-bold font-display transition-all whitespace-nowrap shrink-0 border ${
                activeTab === "cards"
                  ? "bg-blue-50 border-blue-200 text-blue-700 shadow-xs"
                  : "bg-white hover:bg-slate-50 text-slate-600 border-slate-200"
              }`}
            >
              <BookOpen size={14} className={activeTab === "cards" ? "text-blue-600" : "text-slate-400"} />
              <span>Flashcard Studio</span>
            </button>

            <button
              onClick={() => handleTabChange("quiz")}
              className={`flex items-center gap-2.5 py-2 px-4 rounded-lg text-xs font-bold font-display transition-all whitespace-nowrap shrink-0 border ${
                activeTab === "quiz"
                  ? "bg-blue-50 border-blue-200 text-blue-700 shadow-xs"
                  : "bg-white hover:bg-slate-50 text-slate-600 border-slate-200"
              }`}
            >
              <Award size={14} className={activeTab === "quiz" ? "text-blue-600" : "text-slate-400"} />
              <span>Practice Quiz</span>
            </button>

            <button
              onClick={() => handleTabChange("formulas")}
              className={`flex items-center gap-2.5 py-2 px-4 rounded-lg text-xs font-bold font-display transition-all whitespace-nowrap shrink-0 border ${
                activeTab === "formulas"
                  ? "bg-blue-50 border-blue-200 text-blue-700 shadow-xs"
                  : "bg-white hover:bg-slate-50 text-slate-600 border-slate-200"
              }`}
            >
              <Table size={14} className={activeTab === "formulas" ? "text-blue-600" : "text-slate-400"} />
              <span>Formula Library</span>
            </button>

            <button
              onClick={() => handleTabChange("planner")}
              className={`flex items-center gap-2.5 py-2 px-4 rounded-lg text-xs font-bold font-display transition-all whitespace-nowrap shrink-0 border ${
                activeTab === "planner"
                  ? "bg-blue-50 border-blue-200 text-blue-700 shadow-xs"
                  : "bg-white hover:bg-slate-50 text-slate-600 border-slate-200"
              }`}
            >
              <Calendar size={14} className={activeTab === "planner" ? "text-blue-600" : "text-slate-400"} />
              <span>Study Timetable</span>
            </button>

            <button
              onClick={() => handleTabChange("history")}
              className={`flex items-center gap-2.5 py-2 px-4 rounded-lg text-xs font-bold font-display transition-all whitespace-nowrap shrink-0 border ${
                activeTab === "history"
                  ? "bg-slate-800 border-slate-700 text-white shadow-xs"
                  : "bg-white hover:bg-slate-50 text-slate-600 border-slate-200"
              }`}
            >
              <History size={14} className={activeTab === "history" ? "text-white" : "text-slate-400"} />
              <span>History</span>
            </button>

          </div>
        </div>
      </nav>

      {/* Main Body Canvas */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* Bento Welcome Header Block */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-display">
              Welcome back, Scholar.
            </h2>
            <p className="text-slate-500 text-sm">
              Ready to simplify, practice, and test your knowledge on {currentSuite?.topic || "your study topics"}?
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
            {/* Avatars */}
            <div className="flex -space-x-2 shrink-0">
              <div className="w-8 h-8 rounded-full bg-indigo-100 border-2 border-white flex items-center justify-center text-[10px] font-bold text-indigo-700">
                JD
              </div>
              <div className="w-8 h-8 rounded-full bg-emerald-100 border-2 border-white flex items-center justify-center text-[10px] font-bold text-emerald-700">
                AM
              </div>
              <div className="w-8 h-8 rounded-full bg-blue-100 border-2 border-white flex items-center justify-center text-[10px] font-bold text-blue-700">
                YOU
              </div>
            </div>

            {/* Weekly Goal Progress Pill */}
            <div className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 flex items-center gap-3 text-xs flex-1 md:flex-none">
              <div className="text-left">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display">Weekly Study Goal</span>
                <span className="font-semibold text-slate-700">12 / 20 Hours Completed</span>
              </div>
              <div className="w-12 bg-slate-200 h-1.5 rounded-full overflow-hidden shrink-0">
                <div className="bg-blue-600 h-full w-[60%]"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Study Material Active Banner */}
        {currentSuite && activeTab !== "notes" && (
          <div className="bg-blue-50 border border-blue-100/70 px-5 py-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-2.5 text-sm text-blue-900">
              <span className="shrink-0 w-2.5 h-2.5 rounded-full bg-blue-600 animate-ping" />
              <span>
                Active Study Deck: <strong className="text-blue-950 font-bold">{currentSuite.topic}</strong> (Includes {currentSuite.flashcards.length} cards, {currentSuite.quiz.length} practice MCQs)
              </span>
            </div>
            <div className="flex gap-2 shrink-0 w-full sm:w-auto">
              <button
                onClick={() => handleTabChange("notes")}
                className="text-xs bg-blue-100 text-blue-800 font-bold px-3 py-1.5 rounded-lg hover:bg-blue-200 transition-all font-display flex-1 sm:flex-none text-center"
              >
                View Summaries
              </button>
              <button
                onClick={clearActiveSuite}
                className="text-xs bg-white text-slate-500 border border-slate-200 font-bold px-3 py-1.5 rounded-lg hover:bg-rose-50 hover:text-rose-600 transition-all font-display flex-1 sm:flex-none text-center"
              >
                Reset Notes
              </button>
            </div>
          </div>
        )}

        {/* Tab Router Switch */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="w-full"
          >
            {activeTab === "chat" && (
              <TutorChat
                level={fullLevel}
                targetLevel={targetLevel}
                setTargetLevel={handleTargetLevelChange}
                difficulty={difficulty}
                setDifficulty={handleDifficultyChange}
                activeMode={activeMode}
                setActiveMode={handleModeChange}
                userEmail={userEmail}
                onSignIn={(email) => handleAuthSuccess(authToken || "", { email, name: email.split("@")[0] })}
                onSignOut={handleForceSignOut}
                authToken={authToken}
              />
            )}

            {activeTab === "notes" && (
              <NoteSummarizer
                level={fullLevel}
                onSuiteGenerated={handleSuiteGenerated}
                currentSuite={currentSuite}
              />
            )}

            {activeTab === "cards" && (
              <FlashcardStudio
                generatedCards={currentSuite?.flashcards || []}
                topicName={currentSuite?.topic}
              />
            )}

            {activeTab === "quiz" && (
              <QuizHub
                generatedQuiz={currentSuite?.quiz || []}
                topicName={currentSuite?.topic}
              />
            )}

            {activeTab === "formulas" && (
              <FormulaSheet
                level={fullLevel}
              />
            )}

            {activeTab === "planner" && (
              <RevisionPlanner
                level={fullLevel}
              />
            )}

            {activeTab === "history" && (
              <HistoryViewer
                onLoadItem={(item) => {
                  if (item.type === "chat") {
                    handleTabChange("chat");
                  } else if (item.type === "note" || item.type === "quiz") {
                    if (item.data.suite) {
                      handleSuiteGenerated(item.data.suite);
                      handleTabChange(item.type === "note" ? "notes" : "quiz");
                    }
                  } else if (item.type === "formula") {
                    handleTabChange("formulas");
                  } else if (item.type === "planner") {
                    handleTabChange("planner");
                  }
                }}
              />
            )}
          </motion.div>
        </AnimatePresence>

      </main>

      {/* Footer bar */}
      <footer className="bg-white border-t border-slate-200 py-6 mt-12 text-center text-xs text-slate-400 font-medium font-display">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 Nurovia AI. All lesson materials and interactive plan suites are generated server-side.</p>
          <div className="flex items-center gap-1.5">
            <span>Powered by</span>
            <span className="font-extrabold text-blue-600 tracking-tight flex items-center gap-1">
              Gemini <Sparkles size={12} className="text-blue-500 animate-pulse" />
            </span>
          </div>
        </div>
      </footer>

      {showProfileModal && userProfile && (
        <UserProfileModal
          user={userProfile}
          onClose={() => setShowProfileModal(false)}
          onUpdateProfile={handleUpdateProfile}
          onSignOut={handleForceSignOut}
          onDeleteAccount={handleDeleteAccount}
        />
      )}
    </div>
  );
}
