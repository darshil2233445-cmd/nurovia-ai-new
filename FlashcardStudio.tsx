import React, { useState, useEffect } from "react";
import { BookOpen, HelpCircle, Plus, RefreshCw, Check, AlertCircle, ArrowLeft, ArrowRight, Award } from "lucide-react";
import { Flashcard } from "../types";
import MathText from "./MathText";

interface FlashcardStudioProps {
  generatedCards: Flashcard[];
  topicName?: string;
}

const FALLBACK_DECK: Flashcard[] = [
  {
    front: "What is an Ecosystem?",
    back: "A biological community of interacting organisms and their physical environment."
  },
  {
    front: "What are Mitochondria?",
    back: "The powerhouse of the cell: organelles responsible for generating energy (ATP) through cellular respiration."
  },
  {
    front: "What is Newton's Third Law?",
    back: "For every action, there is an equal and opposite reaction."
  },
  {
    front: "What is the Big O complexity of Binary Search?",
    back: "O(log n) because the search space is divided in half at each step."
  },
  {
    front: "What is the difference between compiler and interpreter?",
    back: "A compiler translates the entire source code into machine code at once, whereas an interpreter translates it line-by-line during runtime."
  }
];

export default function FlashcardStudio({ generatedCards, topicName }: FlashcardStudioProps) {
  const [deck, setDeck] = useState<Flashcard[]>(FALLBACK_DECK);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [customFront, setCustomFront] = useState("");
  const [customBack, setCustomBack] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  
  // Learning statistics state
  const [scores, setScores] = useState<{ [index: number]: "correct" | "incorrect" }>({});

  // Sync with note generator deck if it changes
  useEffect(() => {
    if (generatedCards && generatedCards.length > 0) {
      setDeck(generatedCards);
      setCurrentIndex(0);
      setFlipped(false);
      setScores({});
    }
  }, [generatedCards]);

  const handleNext = () => {
    if (currentIndex < deck.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setFlipped(false);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setFlipped(false);
    }
  };

  const handleScore = (status: "correct" | "incorrect") => {
    setScores(prev => ({ ...prev, [currentIndex]: status }));
    // Automatically advance next after a short delay
    setTimeout(() => {
      if (currentIndex < deck.length - 1) {
        setCurrentIndex(currentIndex + 1);
        setFlipped(false);
      }
    }, 400);
  };

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customFront.trim() || !customBack.trim()) return;

    const newCard: Flashcard = {
      front: customFront,
      back: customBack
    };

    setDeck([newCard, ...deck]);
    setCustomFront("");
    setCustomBack("");
    setShowAddForm(false);
    setCurrentIndex(0);
    setFlipped(false);
    setScores({});
  };

  const resetDeckProgress = () => {
    setCurrentIndex(0);
    setFlipped(false);
    setScores({});
  };

  // Compute session stats
  const totalCards = deck.length;
  const cardsScored = Object.keys(scores).length;
  const correctCount = Object.values(scores).filter(s => s === "correct").length;
  const percentMastered = cardsScored > 0 ? Math.round((correctCount / cardsScored) * 100) : 0;

  return (
    <div id="flashcard-studio-module" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Deck List & Control Stats */}
      <div className="lg:col-span-4 flex flex-col space-y-4">
        {/* Session Stats */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Award className="text-blue-500 w-5 h-5" />
              <h3 className="font-display font-bold text-slate-800 text-sm">Active Recall Stats</h3>
            </div>
            <button
              onClick={resetDeckProgress}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 transition-all border border-slate-200"
              title="Reset progress"
            >
              <RefreshCw size={13} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
              <span className="text-[10px] text-slate-400 font-bold uppercase block font-display">Studied</span>
              <span className="text-xl font-display font-bold text-slate-800">{cardsScored} / {totalCards}</span>
            </div>
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
              <span className="text-[10px] text-slate-400 font-bold uppercase block font-display">Accuracy</span>
              <span className="text-xl font-display font-bold text-blue-600">{percentMastered}%</span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-slate-500 font-medium">
              <span>Deck Study Progress</span>
              <span>{Math.round((cardsScored / totalCards) * 100)}%</span>
            </div>
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div
                className="bg-blue-500 h-full transition-all duration-300"
                style={{ width: `${(cardsScored / totalCards) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Add custom card form trigger */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          {!showAddForm ? (
            <button
              onClick={() => setShowAddForm(true)}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-display font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs"
            >
              <Plus size={15} />
              <span>Add Custom Flashcard</span>
            </button>
          ) : (
            <form onSubmit={handleAddCard} className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h4 className="font-display font-bold text-slate-800 text-xs uppercase tracking-wider">
                  New Flashcard
                </h4>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="text-[10px] font-bold text-slate-400 hover:text-slate-600 font-display"
                >
                  Cancel
                </button>
              </div>

              <div className="space-y-1">
                <label htmlFor="card-front" className="text-[10px] font-bold text-slate-500">
                  Front Side (Question / Concept)
                </label>
                <input
                  id="card-front"
                  type="text"
                  value={customFront}
                  onChange={(e) => setCustomFront(e.target.value)}
                  placeholder="e.g., What is gravity?"
                  required
                  className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-hidden focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="card-back" className="text-[10px] font-bold text-slate-500">
                  Back Side (Answer / Details)
                </label>
                <textarea
                  id="card-back"
                  value={customBack}
                  onChange={(e) => setCustomBack(e.target.value)}
                  placeholder="e.g., A natural force that attracts bodies toward..."
                  required
                  rows={2}
                  className="w-full border border-slate-200 rounded-lg p-2.5 text-xs focus:outline-hidden focus:border-blue-500 font-sans"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-display font-bold text-xs transition-all shadow-xs"
              >
                Create Flashcard
              </button>
            </form>
          )}
        </div>

        {/* List of current deck */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex-1 overflow-y-auto max-h-[300px]">
          <h4 className="font-display font-bold text-slate-400 text-[10px] uppercase tracking-wider mb-2.5">
            Deck Outline ({deck.length})
          </h4>
          <div className="space-y-1.5">
            {deck.map((card, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setCurrentIndex(idx);
                  setFlipped(false);
                }}
                className={`w-full text-left p-2.5 rounded-lg border text-xs transition-all flex items-center justify-between ${
                  idx === currentIndex
                    ? "border-blue-500 bg-blue-50/25 font-semibold text-slate-800"
                    : "border-slate-100 bg-slate-50 hover:bg-slate-100/50 text-slate-600"
                }`}
              >
                <span className="truncate pr-2">{card.front}</span>
                {scores[idx] && (
                  <span className={`p-0.5 rounded-full ${
                    scores[idx] === "correct" ? "bg-blue-100 text-blue-600" : "bg-rose-100 text-rose-600"
                  }`}>
                    {scores[idx] === "correct" ? <Check size={10} /> : <AlertCircle size={10} />}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right Column: Flippable Flashcard Canvas */}
      <div className="lg:col-span-8 flex flex-col justify-between space-y-4">
        {/* Title details */}
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] bg-slate-100 text-slate-600 border border-slate-200 font-bold px-2 py-0.5 rounded-md font-mono">
              {topicName || "Basic STEM Concepts"}
            </span>
          </div>
          <span className="text-xs font-bold text-slate-500 font-display">
            Card {currentIndex + 1} of {deck.length}
          </span>
        </div>

        {/* Flippable Card Container */}
        <div
          onClick={() => setFlipped(!flipped)}
          className="perspective-1000 w-full min-h-[280px] h-full flex cursor-pointer"
        >
          <div
            className={`w-full h-full min-h-[280px] transition-transform duration-500 preserve-3d relative rounded-2xl border border-slate-200 shadow-sm ${
              flipped ? "rotate-y-180" : ""
            }`}
          >
            {/* Front of Card */}
            <div className="backface-hidden absolute inset-0 w-full h-full bg-white rounded-2xl p-6 flex flex-col justify-between">
              <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase font-display flex items-center gap-1">
                <BookOpen size={12} className="text-blue-500" />
                Active Recall • Front
              </span>
              <div className="text-center my-auto">
                <div className="font-display font-bold text-slate-800 text-lg md:text-xl leading-snug px-4">
                  <MathText content={deck[currentIndex]?.front} />
                </div>
              </div>
              <p className="text-center text-[11px] text-slate-400 font-medium">
                💡 Click card to reveal answer
              </p>
            </div>

            {/* Back of Card */}
            <div className="backface-hidden rotate-y-180 absolute inset-0 w-full h-full bg-slate-50 border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
              <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase font-display flex items-center gap-1">
                <HelpCircle size={12} className="text-blue-500" />
                Explanation • Back
              </span>
              <div className="text-center my-auto max-w-lg mx-auto">
                <div className="font-sans font-medium text-slate-700 text-sm md:text-base leading-relaxed px-4">
                  <MathText content={deck[currentIndex]?.back} />
                </div>
              </div>
              <p className="text-center text-[11px] text-slate-400 font-medium">
                💡 Click to flip back
              </p>
            </div>
          </div>
        </div>

        {/* Card evaluation control actions */}
        <div className="flex flex-col items-center gap-4 border-t border-slate-100 pt-4">
          <div className="flex gap-2.5 w-full max-w-sm justify-center">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleScore("incorrect");
              }}
              className="flex-1 py-2.5 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded-xl font-display font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-xs"
            >
              <AlertCircle size={14} />
              <span>Study Again</span>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleScore("correct");
              }}
              className="flex-1 py-2.5 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-xl font-display font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-xs"
            >
              <Check size={14} />
              <span>I Got It!</span>
            </button>
          </div>

          {/* Navigation sliders */}
          <div className="flex items-center gap-6">
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="p-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
            >
              <ArrowLeft size={16} />
            </button>
            <span className="text-xs font-mono font-bold text-slate-500">
              {currentIndex + 1} / {deck.length}
            </span>
            <button
              onClick={handleNext}
              disabled={currentIndex === deck.length - 1}
              className="p-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
            >
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
