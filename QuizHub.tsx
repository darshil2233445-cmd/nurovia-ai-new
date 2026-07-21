import React, { useState, useEffect } from "react";
import { HelpCircle, CheckCircle2, AlertCircle, RefreshCw, Trophy, ArrowRight, BookOpen, Clock, Heart, Sparkles } from "lucide-react";
import { QuizQuestion } from "../types";
import MathText from "./MathText";
import { saveHistoryItem } from "../historyUtils";

interface QuizHubProps {
  generatedQuiz: QuizQuestion[];
  topicName?: string;
}

const FALLBACK_QUIZ: QuizQuestion[] = [
  {
    question: "Which of the following is responsible for facilitating oxygen transport in vertebrate blood?",
    options: [
      "Hemoglobin",
      "Myoglobin",
      "Chlorophyll",
      "Hemocyanin"
    ],
    correctAnswerIndex: 0,
    explanation: "Hemoglobin is an iron-rich protein in red blood cells that binds oxygen in lungs and transports it to muscles and tissues. Myoglobin stores oxygen in muscles only; Chlorophyll absorbs light in plants; Hemocyanin carries oxygen in some invertebrates using copper."
  },
  {
    question: "If a car accelerates from rest at a constant rate of 4 m/s² for 5 seconds, how far does it travel?",
    options: [
      "10 meters",
      "20 meters",
      "50 meters",
      "100 meters"
    ],
    correctAnswerIndex: 2,
    explanation: "Using the kinematic formula: d = v_i*t + (1/2)*a*t². Since it starts from rest, v_i = 0. Therefore d = 0.5 * 4 * (5)² = 2 * 25 = 50 meters."
  },
  {
    question: "Which of the following sorting algorithms has the best worst-case time complexity?",
    options: [
      "Bubble Sort",
      "Quick Sort",
      "Merge Sort",
      "Selection Sort"
    ],
    correctAnswerIndex: 2,
    explanation: "Merge Sort has a worst-case time complexity of O(n log n). Bubble and Selection Sort are worst-case O(n²). Quick Sort is worst-case O(n²) if pivot choices are highly unbalanced (though it averages O(n log n))."
  },
  {
    question: "What is the primary function of the ribosomes in a cell?",
    options: [
      "Energy production",
      "Protein synthesis",
      "Waste removal",
      "Lipid creation"
    ],
    correctAnswerIndex: 1,
    explanation: "Ribosomes are cell organelles responsible for translating genetic code from mRNA into long chains of amino acids, which fold to form proteins (Protein Synthesis)."
  }
];

export default function QuizHub({ generatedQuiz, topicName }: QuizHubProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>(FALLBACK_QUIZ);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [topicInput, setTopicInput] = useState("");
  const [numQuestions, setNumQuestions] = useState(5);
  const [difficultyInput, setDifficultyInput] = useState<"Beginner" | "Advanced">("Beginner");

  const generateNewQuiz = async () => {
    if (!topicInput.trim()) return;
    setGenerating(true);
    try {
      const response = await fetch("/api/generate-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: topicInput, numQuestions, difficulty: difficultyInput })
      });
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        setQuestions(data);
        handleRestart();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setGenerating(false);
    }
  };

  // Sync when Note Summarizer generates a new quiz
  useEffect(() => {
    if (generatedQuiz && generatedQuiz.length > 0) {
      setQuestions(generatedQuiz);
      setCurrentIndex(0);
      setSelectedOption(null);
      setSubmitted(false);
      setScore(0);
      setQuizFinished(false);
    }
  }, [generatedQuiz]);

  const handleOptionSelect = (idx: number) => {
    if (submitted) return;
    setSelectedOption(idx);
  };

  const handleSubmit = () => {
    if (selectedOption === null || submitted) return;
    setSubmitted(true);
    if (selectedOption === questions[currentIndex].correctAnswerIndex) {
      setScore(prev => prev + 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setSelectedOption(null);
      setSubmitted(false);
    } else {
      setQuizFinished(true);
      
      const currentScore = selectedOption === questions[currentIndex].correctAnswerIndex ? score + 1 : score;
      saveHistoryItem({
        type: "quiz",
        title: `Quiz Attempt: ${topicName || topicInput || 'Practice Quiz'}`,
        data: {
          score: currentScore,
          total: questions.length,
          questions
        }
      });
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setSubmitted(false);
    setScore(0);
    setQuizFinished(false);
  };

  const currentQuestion = questions[currentIndex];

  if (quizFinished) {
    const scorePercent = Math.round((score / questions.length) * 100);
    return (
      <div id="quiz-finished-screen" className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center max-w-xl mx-auto space-y-6">
        <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto border border-blue-100 shadow-xs animate-bounce">
          <Trophy size={40} />
        </div>

        <div className="space-y-1.5">
          <h2 className="font-display font-bold text-slate-800 text-2xl">Quiz Completed!</h2>
          <p className="text-sm text-slate-500">Great job testing your active recall. Here is your scorecard:</p>
        </div>

        {/* Score Ring / Badge */}
        <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 inline-block px-10">
          <div className="text-4xl font-display font-bold text-slate-800 mb-1">
            {score} / {questions.length}
          </div>
          <div className="text-sm font-bold text-blue-600 font-display">
            {scorePercent}% Accuracy
          </div>
        </div>

        <p className="text-slate-600 text-sm leading-relaxed px-4">
          {scorePercent === 100
            ? "Flawless score! You have completely mastered this material."
            : scorePercent >= 70
            ? "Excellent understanding! You're in a great spot for your exams."
            : "A solid effort. Review your incorrect answers and try again to cement the knowledge!"}
        </p>

        <button
          onClick={handleRestart}
          className="w-full max-w-xs mx-auto py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-display font-bold text-sm shadow-xs transition-all flex items-center justify-center gap-2"
        >
          <RefreshCw size={15} />
          <span>Retake Practice Quiz</span>
        </button>
      </div>
    );
  }

  return (
    <div id="quiz-player-screen" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Area: Quiz Question Canvas */}
      <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between">
        <div className="space-y-4">
          {/* Progress Header */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-[10px] bg-slate-100 border border-slate-200 font-bold px-2.5 py-1 rounded-md text-slate-600 font-mono">
              {topicName || "Practice Quiz Mode"}
            </span>
            <span className="text-xs font-bold text-slate-500 font-display">
              Question {currentIndex + 1} of {questions.length}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-blue-500 h-full transition-all duration-300"
              style={{ width: `${((currentIndex) / questions.length) * 100}%` }}
            />
          </div>

          {/* The Question */}
          <div className="font-display font-bold text-slate-800 text-lg leading-snug pt-2">
            <MathText content={currentQuestion?.question} />
          </div>

          {/* MCQ Options */}
          <div className="space-y-2.5 pt-2">
            {currentQuestion?.options.map((opt, oIdx) => {
              // Determine button styling based on state
              let btnClass = "border-slate-200 bg-white text-slate-700 hover:bg-slate-50";
              if (selectedOption === oIdx && !submitted) {
                btnClass = "border-slate-850 bg-slate-50 text-slate-900 font-semibold ring-2 ring-slate-100";
              } else if (submitted) {
                if (oIdx === currentQuestion.correctAnswerIndex) {
                  // Always highlight correct answer green
                  btnClass = "border-emerald-500 bg-emerald-50 text-emerald-800 font-semibold ring-2 ring-emerald-100";
                } else if (selectedOption === oIdx) {
                  // Selected wrong option gets highlighted red
                  btnClass = "border-rose-500 bg-rose-50 text-rose-800 font-semibold ring-2 ring-rose-100";
                } else {
                  // Non-selected wrong options get faded
                  btnClass = "border-slate-100 bg-white text-slate-400 opacity-60";
                }
              }

              return (
                <button
                  key={oIdx}
                  onClick={() => handleOptionSelect(oIdx)}
                  disabled={submitted}
                  className={`w-full text-left p-4 rounded-xl border text-sm transition-all flex items-center justify-between ${btnClass}`}
                >
                  <span className="leading-relaxed">
                    <MathText content={opt} />
                  </span>
                  {submitted && oIdx === currentQuestion.correctAnswerIndex && (
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0 ml-2" />
                  )}
                  {submitted && selectedOption === oIdx && oIdx !== currentQuestion.correctAnswerIndex && (
                    <AlertCircle size={16} className="text-rose-600 shrink-0 ml-2" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Action button bar */}
        <div className="flex justify-end pt-5 border-t border-slate-100 mt-6 gap-3">
          {!submitted ? (
            <button
              onClick={handleSubmit}
              disabled={selectedOption === null}
              className="py-2.5 px-6 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-display font-bold text-xs disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm"
            >
              Check Answer
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="py-2.5 px-6 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-display font-bold text-xs transition-all flex items-center gap-1.5 shadow-sm"
            >
              <span>{currentIndex < questions.length - 1 ? "Next Question" : "Finish Quiz"}</span>
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Right Area: Interactive StudyAI Feedback & Explanation */}
      <div className="lg:col-span-4 flex flex-col gap-4">
        {/* Quiz Generator */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles size={16} className="text-blue-600" />
            <h4 className="font-display font-bold text-slate-800 text-sm">Generate Custom Quiz</h4>
          </div>
          
          <input
            type="text"
            value={topicInput}
            onChange={(e) => setTopicInput(e.target.value)}
            placeholder="Enter a topic (e.g. Calculus)"
            className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-hidden focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
          
          <div className="flex gap-2">
            <select
              value={numQuestions}
              onChange={(e) => setNumQuestions(Number(e.target.value))}
              className="flex-1 border border-slate-200 rounded-xl px-2 py-2 text-xs focus:outline-hidden"
            >
              <option value={3}>3 Questions</option>
              <option value={5}>5 Questions</option>
              <option value={10}>10 Questions</option>
            </select>
            
            <select
              value={difficultyInput}
              onChange={(e) => setDifficultyInput(e.target.value as "Beginner" | "Advanced")}
              className="flex-1 border border-slate-200 rounded-xl px-2 py-2 text-xs focus:outline-hidden"
            >
              <option value="Beginner">Beginner</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
          
          <button
            onClick={generateNewQuiz}
            disabled={generating || !topicInput.trim()}
            className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-display font-bold text-xs disabled:opacity-50 transition-all shadow-sm"
          >
            {generating ? "Generating..." : "Generate Quiz"}
          </button>
        </div>

        {/* Tutor explanation card */}
        {submitted ? (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col space-y-3.5 h-full shadow-sm flex-1">
            <div className="flex items-center gap-2">
              <BookOpen size={18} className="text-blue-600" />
              <h4 className="font-display font-bold text-slate-800 text-sm">StudyAI Explains</h4>
            </div>

            <div className="flex items-center gap-2">
              {selectedOption === currentQuestion.correctAnswerIndex ? (
                <span className="text-xs font-bold text-blue-700 bg-blue-100 px-2.5 py-1 rounded-full">
                  Correct Answer!
                </span>
              ) : (
                <span className="text-xs font-bold text-rose-700 bg-rose-100 px-2.5 py-1 rounded-full">
                  Review Concept
                </span>
              )}
            </div>

            <div className="text-slate-600 text-xs leading-relaxed overflow-y-auto max-h-[300px] border-l-2 border-slate-200 pl-3">
              <MathText content={currentQuestion.explanation} />
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 h-full flex flex-col justify-center items-center text-center space-y-3.5 shadow-sm flex-1">
            <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 border border-slate-100">
              <Clock size={22} className="animate-spin [animation-duration:10s]" />
            </div>
            <div>
              <h4 className="font-display font-bold text-slate-700 text-xs uppercase tracking-wider">
                Explanations Await
              </h4>
              <p className="text-slate-400 text-[11px] max-w-xs mt-1">
                Choose an option and click "Check Answer" to reveal the step-by-step logic from StudyAI.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
