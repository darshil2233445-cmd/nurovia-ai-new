import React, { useState } from "react";
import { Calendar, Sparkles, CheckCircle2, Clock, AlertTriangle, BookOpen, Loader2, Award, HeartHandshake } from "lucide-react";
import { RevisionPlan, StudentLevel, RevisionDay } from "../types";
import MathText from "./MathText";
import { saveHistoryItem } from "../historyUtils";

interface RevisionPlannerProps {
  level: StudentLevel;
}

const FALLBACK_PLAN: RevisionPlan = {
  revisionPlan: [
    {
      day: "Day 1",
      topic: "Core Fundamentals & Core Equations",
      subtopics: ["Key Definitions", "Basic Equations", "Diagnostic Practice Test"],
      frequentlyAskedQuestions: ["Define the principal variables in classical kinematics.", "What is the physical interpretation of work done?"],
      estimatedHours: 3,
      tips: "Take a short 5-minute break every 25 minutes using the Pomodoro technique. Today is about finding gaps.",
      completed: false
    },
    {
      day: "Day 2",
      topic: "Advanced Dynamics & Force Systems",
      subtopics: ["Friction coefficient calculation", "Inclined planes and pulley systems", "Free-body diagrams"],
      frequentlyAskedQuestions: ["Calculate acceleration for an object on a 30-degree frictional incline.", "Explain how tension forces scale across a dual-pulley framework."],
      estimatedHours: 3,
      tips: "Draw out all free-body diagrams in large scales. Visualizing force vectors prevents arithmetic sign errors.",
      completed: false
    },
    {
      day: "Day 3",
      topic: "Energy, Power & Conservative Forces",
      subtopics: ["Work-Energy Theorem", "Potential energy curves", "Power conversions"],
      frequentlyAskedQuestions: ["What is a conservative force? Give 2 examples.", "Prove the Work-Energy Theorem for a variable force system."],
      estimatedHours: 3.5,
      tips: "Practice translating Joules to Watts. Power is simply the time-derivative of energy transfer.",
      completed: false
    },
    {
      day: "Day 4",
      topic: "Mid-Plan Active Recall Quiz",
      subtopics: ["Spaced repetition review of Days 1-3", "Solving challenging past-paper problems", "Flashcard drilling"],
      frequentlyAskedQuestions: ["Solve Midterm Exam Question 4 regarding elastic collisions.", "Review previous mistake logs."],
      estimatedHours: 2.5,
      tips: "Don't reread! Use active recall by explaining these concepts out loud to a blank wall or a friend.",
      completed: false
    },
    {
      day: "Day 5",
      topic: "Linear Momentum & Collisions",
      subtopics: ["Conservation of linear momentum", "Elastic vs. Inelastic collisions", "Impulse calculations"],
      frequentlyAskedQuestions: ["Derive the final velocity expressions for a completely elastic head-on collision.", "What is impulse? How does it relate to airbags in cars?"],
      estimatedHours: 3,
      tips: "Remember: Momentum is always conserved in all collisions, but kinetic energy is only conserved in elastic ones.",
      completed: false
    },
    {
      day: "Day 6",
      topic: "Rotational Dynamics Basics",
      subtopics: ["Moment of inertia", "Angular momentum conservation", "Torque equations"],
      frequentlyAskedQuestions: ["State the Parallel Axis Theorem.", "Why does a spinning ice skater rotate faster when they pull their arms in?"],
      estimatedHours: 4,
      tips: "Compare translational formulas to rotational ones side-by-side. m becomes I, v becomes omega, F becomes torque.",
      completed: false
    },
    {
      day: "Day 7",
      topic: "Final Practice Exam & Revision",
      subtopics: ["Full length mock paper under strict exam timing", "Formula final checkout", "Sleep and energy optimization"],
      frequentlyAskedQuestions: ["Review entire course outline core concepts.", "Examine previous years' hard questions."],
      estimatedHours: 2,
      tips: "Put the books away at least 4 hours before sleeping. A well-rested brain performs 15% better than a sleep-deprived one.",
      completed: false
    }
  ],
  generalStrategy: "Focus on Active Recall and Spaced Repetition. Solve mock questions under timed conditions. Keep a 'mistake log' of questions you get wrong and review them daily before sleep."
};

export default function RevisionPlanner({ level }: RevisionPlannerProps) {
  const [plan, setPlan] = useState<RevisionPlan>(FALLBACK_PLAN);
  const [subjects, setSubjects] = useState("");
  const [days, setDays] = useState(7);
  const [hours, setHours] = useState(3);
  const [goal, setGoal] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!subjects.trim()) {
      setError("Please input subjects or topics to cover.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/generate-timetable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjects,
          daysAvailable: days,
          hoursPerDay: hours,
          examGoal: goal,
          level
        })
      });

      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }

      const data = await response.json();
      if (data && data.revisionPlan) {
        setPlan(data);
        saveHistoryItem({
          type: "planner",
          title: `Revision Plan: ${subjects}`,
          data: { plan: data }
        });
      } else {
        throw new Error("Invalid plan structure received.");
      }
    } catch (err: any) {
      console.error(err);
      setError("Failed to generate planner. Try reducing days or checking subjects.");
    } finally {
      setLoading(false);
    }
  };

  const toggleDayCompletion = (idx: number) => {
    const updatedPlan = { ...plan };
    updatedPlan.revisionPlan[idx].completed = !updatedPlan.revisionPlan[idx].completed;
    setPlan(updatedPlan);
  };

  // Stats calculation
  const totalDays = plan.revisionPlan.length;
  const completedDays = plan.revisionPlan.filter(d => d.completed).length;
  const totalHours = plan.revisionPlan.reduce((acc, d) => acc + d.estimatedHours, 0);

  return (
    <div id="revision-planner-module" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Input form */}
      <div className="lg:col-span-4 flex flex-col space-y-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 rounded-xl text-blue-600">
              <Calendar size={20} />
            </div>
            <div>
              <h2 className="font-display font-bold text-slate-800 text-lg">Revision Timetable Creator</h2>
              <p className="text-xs text-slate-500">Custom chronological study pacing engine</p>
            </div>
          </div>

          {/* Subjects input */}
          <div className="space-y-1.5">
            <label htmlFor="subjects-list" className="text-xs font-bold text-slate-700 font-display">
              Subjects / Core Chapters
            </label>
            <input
              id="subjects-list"
              type="text"
              value={subjects}
              onChange={(e) => setSubjects(e.target.value)}
              placeholder="e.g., Biology Cell Cycle, Chemistry Stoichiometry..."
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-50 text-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Days available */}
            <div className="space-y-1.5">
              <label htmlFor="days-input" className="text-xs font-bold text-slate-700 font-display">
                Days Available
              </label>
              <input
                id="days-input"
                type="number"
                min={3}
                max={30}
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-hidden focus:border-blue-500 text-slate-800"
              />
            </div>

            {/* Hours per day */}
            <div className="space-y-1.5">
              <label htmlFor="hours-input" className="text-xs font-bold text-slate-700 font-display">
                Hours Per Day
              </label>
              <input
                id="hours-input"
                type="number"
                min={1}
                max={12}
                value={hours}
                onChange={(e) => setHours(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-hidden focus:border-blue-500 text-slate-800"
              />
            </div>
          </div>

          {/* Exam details */}
          <div className="space-y-1.5">
            <label htmlFor="goal-input" className="text-xs font-bold text-slate-700 font-display">
              Target Exam / Grade Goal
            </label>
            <input
              id="goal-input"
              type="text"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g., Term Midterm Exam, AP Finals, A Grade"
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-hidden focus:border-blue-500 text-slate-800"
            />
          </div>

          {error && (
            <div className="text-xs bg-rose-50 border border-rose-100 p-2.5 rounded-xl text-rose-700 font-medium">
              {error}
            </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={loading || !subjects.trim()}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-display font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Designing Study Plan...</span>
              </>
            ) : (
              <>
                <Sparkles size={16} />
                <span>Create Personalized Timetable</span>
              </>
            )}
          </button>
        </div>

        {/* Timetable Overview metrics */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3.5">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Award className="text-blue-500 w-5 h-5" />
            <h3 className="font-display font-bold text-slate-800 text-sm">Study Tracker</h3>
          </div>

          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-500">Progress Completed</span>
            <span className="font-mono font-bold text-slate-700">{completedDays} / {totalDays} Days</span>
          </div>

          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div
              className="bg-blue-500 h-full transition-all duration-300"
              style={{ width: `${(completedDays / totalDays) * 100}%` }}
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-500 pt-1">
            <Clock size={14} className="text-slate-400" />
            <span>Total Dedicated Study Weight: <strong>{totalHours} hours</strong></span>
          </div>
        </div>
      </div>

      {/* Right Chronological Revision Timetable list */}
      <div className="lg:col-span-8 space-y-5">
        {/* Spaced repetition tip banner */}
        <div className="bg-indigo-50 border border-indigo-100/80 p-4 rounded-2xl flex items-start gap-3 shadow-xs">
          <HeartHandshake className="text-indigo-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-display font-bold text-indigo-950 text-sm">Spaced Repetition Strategy</h4>
            <div className="text-xs text-indigo-800 leading-relaxed">
              <MathText content={plan.generalStrategy} />
            </div>
          </div>
        </div>

        {/* Timetable Items */}
        <div className="space-y-4">
          {plan.revisionPlan.map((block, idx) => (
            <div
              key={idx}
              className={`bg-white rounded-2xl border transition-all p-5 shadow-sm ${
                block.completed
                  ? "border-blue-100 bg-blue-50/10 opacity-75"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => toggleDayCompletion(idx)}
                    className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                      block.completed
                        ? "border-blue-500 bg-blue-500 text-white"
                        : "border-slate-300 hover:border-blue-500 bg-white"
                    }`}
                  >
                    {block.completed && <CheckCircle2 size={12} className="stroke-[3]" />}
                  </button>
                  <div>
                    <span className="text-[10px] bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded-md font-mono">
                      {block.day}
                    </span>
                    <h3 className={`font-display font-bold text-slate-800 text-base mt-1 ${block.completed ? "line-through text-slate-400" : ""}`}>
                      {block.topic}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-1 text-xs text-slate-500 bg-slate-50 border border-slate-150 px-2.5 py-1 rounded-lg font-display shrink-0 w-fit">
                  <Clock size={13} className="text-slate-400" />
                  <span>{block.estimatedHours} Hours</span>
                </div>
              </div>

              {/* Subtopics & FAQs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                {/* Subtopics */}
                <div className="space-y-1.5">
                  <h4 className="font-display font-bold text-slate-400 text-[10px] uppercase tracking-wider flex items-center gap-1">
                    <BookOpen size={11} className="text-blue-500" />
                    Subtopics to Master
                  </h4>
                  <ul className="space-y-1">
                    {block.subtopics.map((sub, sIdx) => (
                      <li key={sIdx} className="flex items-center gap-2 text-xs text-slate-600">
                        <span className="w-1 h-1 bg-blue-500 rounded-full shrink-0" />
                        <span className="w-full">
                          <MathText content={sub} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* FAQ High Yield Qs */}
                <div className="space-y-1.5">
                  <h4 className="font-display font-bold text-rose-400 text-[10px] uppercase tracking-wider flex items-center gap-1">
                    <AlertTriangle size={11} className="text-rose-500" />
                    High-Yield Practice Questions
                  </h4>
                  <ul className="space-y-1">
                    {block.frequentlyAskedQuestions.map((faq, fIdx) => (
                      <li key={fIdx} className="text-xs text-slate-600 italic leading-relaxed">
                        • <MathText content={faq} className="inline" />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Time management/focus tip */}
              <div className="mt-4 bg-slate-50 rounded-xl p-3 border border-slate-150 text-[11px] text-slate-500 leading-relaxed font-sans flex gap-2">
                <span className="text-blue-600 font-bold shrink-0">💡 Tutor Tip:</span>
                <div className="w-full">
                  <MathText content={block.tips} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
