import React, { useState, useEffect } from "react";
import { History, Trash2, CheckSquare, Square, Search, Filter, AlertTriangle } from "lucide-react";
import { HistoryItem } from "../types";
import { getHistory, deleteHistoryItem, deleteHistoryItems, clearHistory } from "../historyUtils";
import MathText from "./MathText";

interface HistoryViewerProps {
  onLoadItem: (item: HistoryItem) => void;
}

export default function HistoryViewer({ onLoadItem }: HistoryViewerProps) {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filterType, setFilterType] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  useEffect(() => {
    setHistory(getHistory());
  }, []);

  const refresh = () => setHistory(getHistory());

  const handleDeleteSelected = () => {
    if (selectedIds.size === 0) return;
    if (window.confirm(`Are you sure you want to delete ${selectedIds.size} items?`)) {
      deleteHistoryItems(Array.from(selectedIds));
      setSelectedIds(new Set());
      refresh();
    }
  };

  const handleClearAll = () => {
    clearHistory();
    setShowClearConfirm(false);
    setSelectedIds(new Set());
    refresh();
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const filteredHistory = history.filter(item => {
    if (filterType !== "all" && item.type !== filterType) return false;
    if (searchQuery && !item.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const getTypeLabel = (type: string) => {
    switch(type) {
      case "chat": return "Chat Question";
      case "note": return "Study Note";
      case "quiz": return "Practice Quiz";
      case "formula": return "Formula Library";
      case "planner": return "Revision Plan";
      default: return type;
    }
  };

  const getTypeColor = (type: string) => {
    switch(type) {
      case "chat": return "bg-blue-100 text-blue-700 border-blue-200";
      case "note": return "bg-purple-100 text-purple-700 border-purple-200";
      case "quiz": return "bg-orange-100 text-orange-700 border-orange-200";
      case "formula": return "bg-emerald-100 text-emerald-700 border-emerald-200";
      case "planner": return "bg-pink-100 text-pink-700 border-pink-200";
      default: return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[calc(100vh-160px)] md:h-[calc(100vh-210px)]">
      {/* Header */}
      <div className="border-b border-slate-200 p-4 bg-slate-50 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
        <div className="flex items-center gap-2">
          <History className="text-slate-600" size={20} />
          <h2 className="font-display font-bold text-slate-800 text-lg">Activity History</h2>
        </div>
        
        <div className="flex flex-col sm:flex-row w-full md:w-auto gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
            <input 
              type="text"
              placeholder="Search history..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-48 pl-8 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
            />
          </div>
          <select 
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-hidden bg-white"
          >
            <option value="all">All Types</option>
            <option value="chat">Chats</option>
            <option value="note">Notes</option>
            <option value="quiz">Quizzes</option>
            <option value="formula">Formulas</option>
            <option value="planner">Plans</option>
          </select>
        </div>
      </div>

      {/* Toolbar */}
      {selectedIds.size > 0 && (
        <div className="bg-blue-50 p-3 border-b border-blue-100 flex items-center justify-between">
          <span className="text-sm font-semibold text-blue-800">{selectedIds.size} items selected</span>
          <button 
            onClick={handleDeleteSelected}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-red-100 text-red-700 rounded-lg text-sm font-semibold hover:bg-red-200 transition-colors"
          >
            <Trash2 size={14} />
            Delete Selected
          </button>
        </div>
      )}

      {/* List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
        {filteredHistory.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500 space-y-2">
            <History size={40} className="text-slate-300" />
            <p className="font-medium text-sm">No history found</p>
          </div>
        ) : (
          filteredHistory.map(item => (
            <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-4 flex gap-4 hover:shadow-md transition-shadow">
              <button 
                onClick={() => toggleSelect(item.id)}
                className="mt-1 text-slate-400 hover:text-blue-600 transition-colors shrink-0"
              >
                {selectedIds.has(item.id) ? <CheckSquare className="text-blue-600" size={20} /> : <Square size={20} />}
              </button>
              
              <div className="flex-1 min-w-0 cursor-pointer" onClick={() => onLoadItem(item)}>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${getTypeColor(item.type)}`}>
                    {getTypeLabel(item.type)}
                  </span>
                  <span className="text-xs text-slate-400">
                    {new Date(item.timestamp).toLocaleString()}
                  </span>
                </div>
                <h3 className="font-display font-bold text-slate-800 text-sm truncate">
                  <MathText content={item.title} />
                </h3>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if(window.confirm("Delete this item?")) {
                    deleteHistoryItem(item.id);
                    refresh();
                  }
                }}
                className="shrink-0 p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Footer Clear All */}
      {history.length > 0 && (
        <div className="border-t border-slate-200 p-4 bg-white flex justify-end">
          {showClearConfirm ? (
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-red-600 flex items-center gap-1">
                <AlertTriangle size={14} />
                Permanently delete all history?
              </span>
              <button onClick={() => setShowClearConfirm(false)} className="px-3 py-1.5 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg">Cancel</button>
              <button onClick={handleClearAll} className="px-3 py-1.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-sm">Confirm Clear</button>
            </div>
          ) : (
            <button 
              onClick={() => setShowClearConfirm(true)}
              className="text-sm font-semibold text-slate-500 hover:text-red-600 transition-colors"
            >
              Clear All History
            </button>
          )}
        </div>
      )}
    </div>
  );
}
