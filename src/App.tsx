/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, FormEvent } from "react";
import { 
  Sparkles, 
  Library, 
  BookOpen, 
  PenTool, 
  Search, 
  Compass, 
  CheckCircle2, 
  ChevronRight, 
  GraduationCap, 
  Flame, 
  RotateCcw, 
  Plus, 
  Trash2, 
  Check, 
  BookMarked, 
  Loader2, 
  AlertCircle,
  HelpCircle,
  ArrowRight,
  Bookmark,
  ChevronDown,
  LineChart
} from "lucide-react";
import { Book, RecommendedBook, AISummary, MoodType, GoalType, ReadingLevelType, ToneType } from "./types";
import { initialBooks, mockRecommendations } from "./data";

export default function App() {
  // --- Core State ---
  const [books, setBooks] = useState<Book[]>(() => {
    const saved = localStorage.getItem("lexis-library");
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return initialBooks;
  });

  const [recommendations, setRecommendations] = useState<RecommendedBook[]>(() => {
    const saved = localStorage.getItem("lexis-recommendations");
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return mockRecommendations;
  });

  const [selectedBookId, setSelectedBookId] = useState<string>(() => {
    return books[0]?.id || "scientific-revolutions";
  });

  // --- Active State ---
  const selectedBook = books.find((b) => b.id === selectedBookId) || books[0];

  // --- Search inputs ---
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMood, setSelectedMood] = useState<MoodType>("Curious");
  const [selectedGoal, setSelectedGoal] = useState<GoalType>("Intellectual Depth");
  const [selectedReadingLevel, setSelectedReadingLevel] = useState<ReadingLevelType>("Intermediate");

  // --- Loading States ---
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [isDrafting, setIsDrafting] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);

  // --- Inline Toast notifications to avoid raw window.alerts inside sandbox context ---
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((c) => (c === msg ? null : c));
    }, 4000);
  };

  // --- Review assistant inputs & outputs ---
  const [reviewBookId, setReviewBookId] = useState<string>(() => {
    return books[0]?.id || "";
  });
  const [userThoughts, setUserThoughts] = useState("");
  const [selectedTone, setSelectedTone] = useState<ToneType>("Thoughtful/Reflective");
  const [draftResult, setDraftResult] = useState<{
    titleSuggestion: string;
    sectionSummary: string;
    sectionAnalysis: string;
    sectionPersonalReflection: string;
    sectionConclusion: string;
  } | null>(null);

  // --- User Profile Inputs (Interactive Personalization) ---
  const [scholarName, setScholarName] = useState(() => localStorage.getItem("lexis-scholar-name") || "Alex Mercer");
  const [readingStreak, setReadingStreak] = useState(14); // streak of active days
  const [showProfileConfig, setShowProfileConfig] = useState(false);

  // --- Quick Answers State ---
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    const saved = localStorage.getItem("lexis-reflections");
    return saved ? JSON.parse(saved) : {};
  });

  // --- Quick Add Inline Form State ---
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newAuthor, setNewAuthor] = useState("");
  const [newGenre, setNewGenre] = useState("");
  const [newDifficulty, setNewDifficulty] = useState<"Gentle" | "Moderate" | "Rigorous">("Moderate");

  // --- Sync storage ---
  useEffect(() => {
    localStorage.setItem("lexis-library", JSON.stringify(books));
  }, [books]);

  useEffect(() => {
    localStorage.setItem("lexis-recommendations", JSON.stringify(recommendations));
  }, [recommendations]);

  useEffect(() => {
    localStorage.setItem("lexis-reflections", JSON.stringify(answers));
  }, [answers]);

  useEffect(() => {
    localStorage.setItem("lexis-scholar-name", scholarName);
  }, [scholarName]);

  // --- Handlers ---
  const handleAnswerChange = (promptIndex: number, text: string) => {
    const key = `${selectedBookId}-prompt-${promptIndex}`;
    setAnswers((prev) => ({ ...prev, [key]: text }));
  };

  // 1. Discover books using real-time server-side Gemini Search
  const handleDiscover = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setIsSearching(true);
    setSearchError(null);

    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: searchQuery,
          mood: selectedMood,
          goal: selectedGoal,
          readingLevel: selectedReadingLevel,
        }),
      });

      if (!response.ok) {
        const errInfo = await response.json();
        throw new Error(errInfo.error || "Server error returned during search.");
      }

      const data = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        setRecommendations(data);
      } else {
        throw new Error("No structured books were produced. Try adapting your constraints!");
      }
    } catch (err: any) {
      console.error(err);
      setSearchError(err.message || "Something went wrong during AI analysis. Using fallback catalog recommendations.");
      
      // Fallback local logic to guarantee high-quality results even if offline/key missing
      const fallbackRecommendations: RecommendedBook[] = [
        {
          title: "The Silent Patient",
          author: "Alex Michaelides",
          genre: "Psychological Thriller",
          matchPercentage: 88,
          matchExplanation: "Matches your requested 'Focused' mood. Offers a rich, quick-paced investigation into emotional silence, modern psychoanalysis paradigms, and ancient tragedy ties (Alcestis).",
          difficulty: "Gentle",
          keyThemes: ["Repression", "Art Therapy", "Betrayal"],
          keyTakeaway: "Unexpressed trauma can speak in unexpected and dark ways, requiring active analytical listening to dissect."
        },
        {
          title: "Stolen Focus",
          author: "Johann Hari",
          genre: "Social Sciences",
          matchPercentage: 92,
          matchExplanation: "Perfect alignment for 'Intellectual Depth' goal. Explores how modern tech ecosystems deliberately fracture attention, empowering you to reconstruct distraction-free reading sanctuaries.",
          difficulty: "Moderate",
          keyThemes: ["Cognitive Flow", "Tech Ethics", "Deep Attention"],
          keyTakeaway: "Our attention span did not collapse; it was stolen by systems designed to monetize active screen habits."
        }
      ];
      setRecommendations(fallbackRecommendations);
    } finally {
      setIsSearching(false);
    }
  };

  // 2. Fetch or trigger AI Summary and Reading Strategies
  const handleTriggerSummary = async (bookTitle: string, bookAuthor: string, bookId: string) => {
    setIsSummarizing(true);
    setSummaryError(null);

    try {
      const response = await fetch("/api/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: bookTitle, author: bookAuthor }),
      });

      if (!response.ok) {
        const errInfo = await response.json();
        throw new Error(errInfo.error || "Server failed to analyze the book.");
      }

      const data: AISummary = await response.json();
      
      setBooks((prevBooks) =>
        prevBooks.map((b) => (b.id === bookId ? { ...b, aiSummary: data } : b))
      );
    } catch (err: any) {
      console.error(err);
      setSummaryError(err.message || "Failed to trigger AI summarization. Pre-populating a creative summary reference instead.");
      
      // Fallback pre-population
      const mockResult: AISummary = {
        mainConceptSummary: `A rich exploration of "${bookTitle}", outlining how deep conceptual structures can be integrated by persistent learners. This book remains a cornerstone reference.`,
        insights: [
          "Core Paradigm: The absolute foundation upon which all secondary rules and discoveries rest.",
          "Cognitive Stutter: When existing language systems fail to capture a new experience, forcing a shift.",
          "Intellectual Ownership: The stage where information transitions from passive observation to custom personal memory.",
          "Context Synthesis: Moving beyond isolated facts to weave books together in a unified network of intelligence."
        ],
        readingStrategy: "Read in uninterrupted 40-minute blocks. Annotate heavily in margins using symbols: '?' for conceptual tension and '!' for key epiphanies.",
        reflectionPrompts: [
          "What is the single most challenging assumption the author makes in the opening thesis?",
          "How can you apply this book's core lesson to a problem you are actively trying to solve in your real life?",
          "If the author were sitting across from you right now, what critical question would you ask them?"
        ]
      };
      setBooks((prevBooks) =>
        prevBooks.map((b) => (b.id === bookId ? { ...b, aiSummary: mockResult } : b))
      );
    } finally {
      setIsSummarizing(false);
    }
  };

  // 3. Draft tone-guided structured review with Gemini
  const handleDraftReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!reviewBookId) return;
    
    const matchedBook = books.find((b) => b.id === reviewBookId);
    if (!matchedBook) return;

    setIsDrafting(true);
    setDraftError(null);

    try {
      const response = await fetch("/api/review-guide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookTitle: matchedBook.title,
          bookAuthor: matchedBook.author,
          userThoughts,
          tone: selectedTone,
        }),
      });

      if (!response.ok) {
        const errInfo = await response.json();
        throw new Error(errInfo.error || "Review drafting endpoint failed.");
      }

      const data = await response.json();
      setDraftResult(data);
    } catch (err: any) {
      console.error(err);
      setDraftError(err.message || "Failed to draft review using AI. Constructing an elegant structured draft template.");
      
      // Dynamic structural fallback
      setDraftResult({
        titleSuggestion: `Reflections on ${matchedBook.title}: A Journey into ${selectedTone}`,
        sectionSummary: `In "${matchedBook.title}", the author presents an engaging exposition challenging traditional models.`,
        sectionAnalysis: `My analysis, styled in a ${selectedTone.toLowerCase()} tone, reveals that the argument of paradigm progression is deeply relevant. While the core chapters introduce robust concepts, the actual micro-structures leave some theoretical loose ends.`,
        sectionPersonalReflection: `Personally, the key concept of active resilience resonated. It bridges previous gaps in my own study habits, providing a cohesive manual for focus.`,
        sectionConclusion: `I highly recommend this text for intermediate scholars seeking intellectual clarity.`
      });
    } finally {
      setIsDrafting(false);
    }
  };

  // Save the generated draft to the actual book inside library
  const handleSaveDraftToBook = () => {
    if (!draftResult || !reviewBookId) return;
    
    setBooks((prevBooks) =>
      prevBooks.map((b) => {
        if (b.id === reviewBookId) {
          return {
            ...b,
            status: "completed",
            progress: 100,
            userReview: {
              title: draftResult.titleSuggestion,
              summary: draftResult.sectionSummary,
              analysis: draftResult.sectionAnalysis,
              reflection: draftResult.sectionPersonalReflection,
              conclusion: draftResult.sectionConclusion,
              tone: selectedTone
            }
          };
        }
        return b;
      })
    );
    
    // Clear and alert user of success
    showToast(`Review saved! This volume was marked as Completed in your library.`);
  };

  // Manual Add Book Handler
  const handleAddBookManually = (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const createdId = newTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const newBookInstance: Book = {
      id: createdId,
      title: newTitle.trim(),
      author: newAuthor.trim() || "Unknown Author",
      genre: newGenre.trim() || "Uncategorized",
      difficulty: newDifficulty,
      status: "unread",
      progress: 0,
    };

    setBooks((prev) => [newBookInstance, ...prev]);
    setSelectedBookId(createdId);
    setReviewBookId(createdId);

    // Reset fields & alert
    setNewTitle("");
    setNewAuthor("");
    setNewGenre("");
    setShowAddForm(false);
    showToast(`"${newBookInstance.title}" manually added to Quiet Volumes.`);
  };

  // Add Book from recommend list
  const handleAddFromRecommendation = (rec: RecommendedBook) => {
    // Check if copy already exists
    const exists = books.some((b) => b.title.toLowerCase() === rec.title.toLowerCase());
    if (exists) {
      showToast(`"${rec.title}" is already present in your custom library shelf!`);
      return;
    }

    const createdId = rec.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const newBookInstance: Book = {
      id: createdId,
      title: rec.title,
      author: rec.author,
      genre: rec.genre,
      difficulty: rec.difficulty,
      status: "unread",
      progress: 0,
    };

    setBooks((prev) => [newBookInstance, ...prev]);
    setSelectedBookId(createdId);

    // Pre-populate summary with recommended findings to avoid cold-start summarization!
    const summaryData: AISummary = {
      mainConceptSummary: rec.matchExplanation,
      insights: [
        `Key Theme: ${rec.keyThemes[0] || 'Core hypothesis outline'}`,
        `Secondary Theme: ${rec.keyThemes[1] || 'Underlying analysis structure'}`,
        `Focus Concept: ${rec.keyThemes[2] || 'Theoretical application'}`,
        `Theoretical Takeaway: ${rec.keyTakeaway}`
      ],
      readingStrategy: "Approach this book using Lexis 'Speed & Extract' study tactics. Focus on the initial introductory arguments and actively highlight passages dealing with parent structural choices.",
      reflectionPrompts: [
        `How does the concept of "${rec.keyThemes[0]}" challenge your preceding assumptions?`,
        "In what ways can you cross-apply this textbook to your primary academic discipline?",
        `Draft a micro reaction explaining why the core takeaway ("${rec.keyTakeaway}") holds practical value.`
      ]
    };

    setBooks((prevBooks) =>
      prevBooks.map((b) => (b.id === createdId ? { ...b, aiSummary: summaryData } : b))
    );

    showToast(`"${rec.title}" is added to My Library shelf! Active study prompts are generated.`);
  };

  // Update book progress
  const handleUpdateProgress = (bookId: string, value: number) => {
    setBooks((prev) =>
      prev.map((b) => {
        if (b.id === bookId) {
          const clamped = Math.max(0, Math.min(100, value));
          const newStatus = clamped === 100 ? "completed" : clamped > 0 ? "reading" : "unread";
          return { ...b, progress: clamped, status: newStatus };
        }
        return b;
      })
    );
  };

  // Remove a book
  const handleRemoveBook = (bookId: string) => {
    if (confirm("Are you sure you want to remove this book from your quiet shelf? All saved reflection responses will remain stored.")) {
      const filtered = books.filter((b) => b.id !== bookId);
      setBooks(filtered);
      if (selectedBookId === bookId && filtered.length > 0) {
        setSelectedBookId(filtered[0].id);
      }
    }
  };

  // Helpers for reading levels and theme pills
  const getDifficultyBadgeColor = (diff: string) => {
    switch (diff) {
      case "Rigorous":
        return "bg-amber-100 text-amber-900 border-amber-200";
      case "Moderate":
        return "bg-blue-100 text-blue-950 border-blue-200";
      default:
        return "bg-emerald-100 text-emerald-950 border-emerald-200";
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#1C1C1C] flex flex-col antialiased font-sans">
      
      {/* HEADER BAR */}
      <header className="border-b border-[#E6E1D9] bg-white/50 backdrop-blur-md sticky top-0 z-40 px-6 md:px-8 py-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          
          <div className="flex items-center gap-3.5">
            <div className="h-10 w-10 rounded-xl bg-[#4F6F52] flex items-center justify-center text-white shadow-sm">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <span className="font-serif text-3xl font-bold italic tracking-tight text-[#1C1C1C] flex items-center gap-2">
                Lexis <span className="font-mono text-[10px] px-2 py-0.5 bg-[#F7F5F0] border border-[#E6E1D9] text-[#6B6B6B] font-normal tracking-normal rounded-md">Intelligence</span>
              </span>
              <p className="text-[11px] text-[#6B6B6B] font-sans mt-0.5 leading-none">A minimalist personal reading platform for cognitive clarity</p>
            </div>
          </div>

          {/* ACTIVE SCHOLAR CARD & SHORTCUT PROFILE BAR */}
          <div className="flex items-center gap-4 flex-wrap justify-center">
            
            <button 
              onClick={() => setShowProfileConfig(!showProfileConfig)}
              className="px-4 py-2 bg-white border border-[#E6E1D9] hover:bg-[#F7F5F0] transition rounded-xl flex items-center gap-2 text-xs font-mono text-[#1C1C1C] shadow-sm"
            >
              <GraduationCap className="h-4 w-4 text-[#4F6F52]" />
              <span>Scholar: <strong>{scholarName}</strong></span>
              <ChevronDown className="h-3 w-3 text-[#6B6B6B]" />
            </button>

            <div className="flex items-center gap-2 py-1.5 px-3.5 bg-[#4F6F52]/10 border border-[#4F6F52]/20 rounded-xl text-xs font-mono text-[#4F6F52]">
              <Flame className="h-4 w-4 fill-current animate-pulse" />
              <span>Streak: <strong>{readingStreak} days</strong></span>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-[#6B6B6B] bg-white border border-[#E6E1D9] font-mono px-3 py-1.5 rounded-xl shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block"></span>
              <span>Gemini Connected</span>
            </div>
          </div>
        </div>

        {/* SCHOLAR PROFILE DRAWER */}
        {showProfileConfig && (
          <div className="mt-4 border-t border-[#E6E1D9] pt-4 max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#E6E1D9] shadow-sm animate-fadeIn">
            <div>
              <h4 className="font-serif italic font-semibold text-base text-[#1C1C1C]">Personalize Your Mindset Profile</h4>
              <p className="text-xs text-[#6B6B6B] mt-0.5">Gemini uses your name and goals to tailor its summaries and book matching logic.</p>
            </div>
            <div className="flex items-center gap-3 w-full md:w-auto">
              <input 
                type="text" 
                value={scholarName}
                onChange={(e) => setScholarName(e.target.value)}
                placeholder="Enter scholar name..."
                className="px-4 py-2 text-xs rounded-xl border border-[#E6E1D9] bg-[#F7F5F0] text-[#1C1C1C] focus:outline-none focus:ring-1 focus:ring-[#4F6F52] focus:bg-white transition"
              />
              <div className="flex items-center gap-1">
                <button 
                  onClick={() => setReadingStreak(prev => Math.max(1, prev - 1))}
                  className="p-1 px-2.5 rounded-lg border border-[#E6E1D9] bg-[#F7F5F0] hover:bg-[#E6E1D9] text-xs font-mono"
                  title="Decrement Streak"
                >
                  -
                </button>
                <button 
                  onClick={() => setReadingStreak(prev => prev + 1)}
                  className="p-1 px-2.5 rounded-lg border border-[#E6E1D9] bg-[#F7F5F0] hover:bg-[#E6E1D9] text-xs font-mono"
                  title="Increment Streak"
                >
                  +
                </button>
              </div>
              <button 
                onClick={() => setShowProfileConfig(false)}
                className="px-4 py-2 text-xs bg-[#4F6F52] text-white rounded-xl font-mono hover:bg-[#3D563F] transition ml-auto"
              >
                Save
              </button>
            </div>
          </div>
        )}
      </header>

      {/* CORE INTRO EXPLANATORY PANEL */}
      <section className="bg-white/40 border-b border-[#E6E1D9] px-4 md:px-8 py-3.5 text-center shadow-inner">
        <p className="max-w-4xl mx-auto text-xs text-[#1C1C1C] leading-relaxed">
          🍂 <span className="font-serif italic font-bold text-[#4F6F52] text-sm">Lexis Purpose:</span> Designed for students and lifelong learners who seek active conceptual retention. 
          We replace simple lists with <strong className="text-[#4F6F52]">personalized book intelligence</strong>: tailor volumes to your mood, generate strategic guides, and synthesize thoughts with our tone draft assistant.
        </p>
      </section>

      {/* MAIN LAYOUT */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-8 py-6 md:py-10">
        
        {/* TOP ROW: BENTO LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT CANVASES (8 Columns) */}
          <div className="lg:col-span-8 flex flex-col gap-8">
            
            {/* PANEL 1: CHOOSE NEXT BOOK (Discovers with AI) */}
            <section className="bg-white border border-[#E6E1D9] rounded-2xl p-6 md:p-8 shadow-[0_4px_20px_-4px_rgba(79,111,82,0.06)] hover:shadow-[0_12px_32px_-6px_rgba(79,111,82,0.1)] transition-all duration-300 relative overflow-hidden" id="search-section">
              {/* Subtle top indicator bar representing active processing/AI matches */}
              <div className="absolute top-0 left-0 right-0 h-[3px] bg-[#4F6F52]" />
              
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <span className="p-2 rounded-xl bg-[#F7F5F0] border border-[#E6E1D9]">
                    <Search className="h-4 w-4 text-[#4F6F52]" />
                  </span>
                  <div>
                    <h2 className="font-serif text-2xl italic font-bold text-[#1C1C1C]">
                      The Search (Book Matching)
                    </h2>
                    <p className="text-xs text-[#6B6B6B] mt-0.5">Describe your current mood or what you want to learn...</p>
                  </div>
                </div>
                
                <span className="font-mono text-[10px] uppercase font-bold px-3 py-1 bg-[#4F6F52]/10 text-[#4F6F52] border border-[#4F6F52]/20 rounded-full flex items-center gap-1">
                  <Sparkles className="h-3 w-3 text-[#4F6F52] animate-pulse" />
                  Gemini Active
                </span>
              </div>

              {/* INPUT FORM */}
              <form onSubmit={handleDiscover} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#6B6B6B] mb-2 uppercase tracking-wider">
                    My Reading Request
                  </label>
                  <div className="relative">
                    <input 
                      type="text" 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="e.g. Cognitive bias under tension, or readable intro to epistemology..."
                      className="w-full bg-[#F7F5F0] border border-[#E6E1D9] text-[#1C1C1C] placeholder-[#6B6B6B]/80 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#4F6F52] focus:bg-white transition"
                    />
                    <div className="absolute right-3 top-3.5 hidden md:flex items-center gap-1.5 text-[9px] font-mono text-[#6B6B6B] bg-white border border-[#E6E1D9] px-2 py-0.5 rounded-md shadow-sm">
                      <Compass className="h-3 w-3 text-[#4F6F52]" />
                      <span>Smart Engine</span>
                    </div>
                  </div>
                </div>

                {/* SELECTORS GRID */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-[#F7F5F0] p-4 rounded-xl border border-[#E6E1D9]">
                  
                  {/* MOOD */}
                  <div>
                    <label className="block text-[11px] font-mono text-[#6B6B6B] mb-1 uppercase tracking-wider font-semibold">My Current Mood</label>
                    <select 
                      value={selectedMood} 
                      onChange={(e) => setSelectedMood(e.target.value as MoodType)}
                      className="w-full text-xs font-sans rounded-xl border border-[#E6E1D9] bg-white p-2 text-[#1C1C1C] focus:ring-1 focus:ring-[#4F6F52] focus:bg-white"
                    >
                      <option value="Curious">💡 Curious & Searching</option>
                      <option value="Focused">🎯 Deeply Focused</option>
                      <option value="Challenged">🧗 Seeking Rigorous Challenge</option>
                      <option value="Calming">🧘 Seeking Quiet Sanctuary</option>
                      <option value="Inspiring">⚡ Feeling Inspiring & Dynamic</option>
                    </select>
                  </div>

                  {/* GOAL */}
                  <div>
                    <label className="block text-[11px] font-mono text-[#6B6B6B] mb-1 uppercase tracking-wider font-semibold">Active Goal</label>
                    <select 
                      value={selectedGoal} 
                      onChange={(e) => setSelectedGoal(e.target.value as GoalType)}
                      className="w-full text-xs font-sans rounded-xl border border-[#E6E1D9] bg-white p-2 text-[#1C1C1C] focus:ring-1 focus:ring-[#4F6F52] focus:bg-white"
                    >
                      <option value="Intellectual Depth">Intellectual Depth & Paradigms</option>
                      <option value="Expand Perspective">Expand Worldview Perspectives</option>
                      <option value="Learn Technical Skill">Learn Core Practice / Technical Skill</option>
                      <option value="Find Inner Peace">Foster Daily Mental Resilience</option>
                    </select>
                  </div>

                  {/* DIFFICULTY LEVEL */}
                  <div>
                    <label className="block text-[11px] font-mono text-[#6B6B6B] mb-1 uppercase tracking-wider font-semibold">Reader Level</label>
                    <select 
                      value={selectedReadingLevel} 
                      onChange={(e) => setSelectedReadingLevel(e.target.value as ReadingLevelType)}
                      className="w-full text-xs font-sans rounded-xl border border-[#E6E1D9] bg-white p-2 text-[#1C1C1C] focus:ring-1 focus:ring-[#4F6F52] focus:bg-white"
                    >
                      <option value="Beginner">Beginner (Highly approachable)</option>
                      <option value="Intermediate">Intermediate (Classic Scholar)</option>
                      <option value="Advanced">Advanced (Rigorous / Deep academic)</option>
                    </select>
                  </div>
                </div>

                {/* ACTION BUTTONS & PRESETS */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-mono text-[#6B6B6B] uppercase font-bold">Presets:</span>
                    <button 
                      type="button" 
                      onClick={() => { setSearchQuery("Resilience under crises and stoicism"); setSelectedMood("Calming"); }}
                      className="text-[11px] font-mono px-2.5 py-1 bg-[#F7F5F0] border border-[#E6E1D9] rounded-lg hover:border-[#4F6F52] hover:text-[#4F6F52] transition-all text-[#1C1C1C] shadow-sm"
                    >
                      "Stoic Crisis Care"
                    </button>
                    <button 
                      type="button" 
                      onClick={() => { setSearchQuery("Paradigm shifts in cognitive sciences"); setSelectedMood("Challenged"); }}
                      className="text-[11px] font-mono px-2.5 py-1 bg-[#F7F5F0] border border-[#E6E1D9] rounded-lg hover:border-[#4F6F52] hover:text-[#4F6F52] transition-all text-[#1C1C1C] shadow-sm"
                    >
                      "Paradigm Science"
                    </button>
                  </div>

                  <button 
                    type="submit" 
                    disabled={isSearching}
                    className="px-6 py-3 bg-[#4F6F52] text-white hover:bg-[#3d5740] rounded-xl text-sm font-mono font-medium transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2 shadow-sm"
                  >
                    {isSearching ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-white" />
                        <span>Consulting Gemini...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        <span>Discover Matched Volumes</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* SEARCH ERROR BANNER */}
              {searchError && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2.5 text-xs text-red-800">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
                  <div>
                    <span className="font-semibold block mb-0.5">Note on Connection:</span>
                    <p>{searchError}</p>
                  </div>
                </div>
              )}

              {/* DYNAMIC RESULTS CONTAINER */}
              <div className="mt-6 border-t border-[#E6E1D9] pt-6">
                <h3 className="font-serif text-lg italic font-semibold text-[#4F6F52] mb-4">
                  Matched Literary Alignments ({recommendations.length})
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {recommendations.map((rec, idx) => (
                    <div 
                      key={idx} 
                      className="bg-white/75 border border-[#E6E1D9] rounded-2xl p-6 hover:border-[#4F6F52]/60 hover:shadow-[0_8px_24px_-4px_rgba(79,111,82,0.1)] transition-all duration-300 flex flex-col justify-between shadow-sm"
                    >
                      <div>
                        {/* Title & Author */}
                        <div className="flex justify-between items-start gap-2 mb-2">
                          <div>
                            <h4 className="font-serif font-bold text-base text-[#1C1C1C] tracking-tight leading-snug">
                              {rec.title}
                            </h4>
                            <p className="text-xs text-[#6B6B6B] italic mt-0.5">by {rec.author}</p>
                          </div>
                          
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-[#4F6F52]/10 text-[#4F6F52] border border-[#4F6F52]/20 rounded shrink-0">
                            {rec.matchPercentage}% match
                          </span>
                        </div>

                        {/* Genre & Difficulty badges */}
                        <div className="flex flex-wrap items-center gap-2 mb-3.5">
                          <span className="text-[10px] bg-white border border-[#E6E1D9] leading-none px-2 py-1 rounded-md text-[#1C1C1C] font-mono">
                            {rec.genre}
                          </span>
                          <span className={`text-[10px] font-mono leading-none border px-2 py-1 rounded-md ${getDifficultyBadgeColor(rec.difficulty)}`}>
                            {rec.difficulty}
                          </span>
                        </div>

                        {/* Description */}
                        <p className="text-xs text-[#6B6B6B] mb-4 leading-relaxed line-clamp-3">
                          {rec.matchExplanation}
                        </p>

                        {/* Key Themes Block */}
                        <div className="mb-4 bg-[#F7F5F0]/80 p-3 rounded-xl border border-[#E6E1D9]">
                          <span className="text-[9px] font-mono uppercase tracking-wider text-[#6B6B6B] block mb-1.5 font-bold">
                            Core Themes
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {rec.keyThemes.map((th, thId) => (
                              <span key={thId} className="text-[10px] font-mono text-[#627D65] bg-white border border-[#E6E1D9] px-2 py-0.5 rounded-md shadow-sm">
                                #{th}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Takeaway Block */}
                        <div className="text-xs text-[#1C1C1C] italic border-l-2 border-[#4F6F52] pl-3 py-1 bg-[#4F6F52]/5 rounded-r-xl">
                          <strong className="text-[9px] font-mono uppercase tracking-wider text-[#4F6F52] block not-italic font-bold mb-0.5">
                            Key Takeaway
                          </strong>
                          "{rec.keyTakeaway}"
                        </div>
                      </div>

                      {/* Action Button */}
                      <button 
                        type="button" 
                        onClick={() => handleAddFromRecommendation(rec)}
                        className="mt-5 w-full py-2.5 bg-[#F7F5F0] hover:bg-[#4F6F52] hover:text-white border border-[#E6E1D9] rounded-xl text-xs font-mono font-medium tracking-tight text-[#1C1C1C] transition-all flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Volume to Quiet Shelf</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* PANEL 2: MY VOLUMES SHELF */}
            <section className="bg-white border border-[#E6E1D9] rounded-2xl p-6 md:p-8 shadow-[0_4px_20px_-4px_rgba(79,111,82,0.06)] hover:shadow-[0_12px_32px_-6px_rgba(79,111,82,0.1)] transition-all duration-300 relative">
              
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6 border-b border-[#E6E1D9] pb-4">
                
                <div className="flex items-center gap-3.5">
                  <span className="p-2 rounded-xl bg-[#F7F5F0] border border-[#E6E1D9]">
                    <Library className="h-4 w-4 text-[#4F6F52]" />
                  </span>
                  <div>
                    <h2 className="font-serif text-2xl italic font-bold text-[#1C1C1C]">
                      My Quiet Volumes ({books.length})
                    </h2>
                    <p className="text-xs text-[#6B6B6B] mt-0.5">Your structured private library. Click a volume to load active prompts.</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <button 
                    onClick={() => setShowAddForm(!showAddForm)}
                    className="px-4 py-2 bg-[#4F6F52]/10 border border-[#4F6F52]/20 hover:bg-[#4F6F52]/20 text-[#4F6F52] text-xs font-mono font-medium rounded-xl transition flex items-center gap-1.5 shadow-sm"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Manual Add</span>
                  </button>
                </div>
              </div>

              {/* INLINE MANUAL ADD FORM */}
              {showAddForm && (
                <form onSubmit={handleAddBookManually} className="mb-6 p-5 bg-[#F7F5F0] border border-[#E6E1D9] rounded-2xl animate-fadeIn space-y-4 shadow-inner">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[10px] font-mono font-bold text-[#6B6B6B] uppercase mb-1">Book Title*</label>
                      <input 
                        type="text" 
                        required
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="e.g. Crime and Punishment"
                        className="w-full bg-white border border-[#E6E1D9] text-xs p-2.5 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#4F6F52] text-[#1C1C1C]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono font-bold text-[#6B6B6B] uppercase mb-1">Author</label>
                      <input 
                        type="text" 
                        value={newAuthor}
                        onChange={(e) => setNewAuthor(e.target.value)}
                        placeholder="e.g. Fyodor Dostoevsky"
                        className="w-full bg-white border border-[#E6E1D9] text-xs p-2.5 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#4F6F52] text-[#1C1C1C]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono font-bold text-[#6B6B6B] uppercase mb-1">Genre / Field</label>
                      <input 
                        type="text" 
                        value={newGenre}
                        onChange={(e) => setNewGenre(e.target.value)}
                        placeholder="e.g. Literature / Moral Philosophy"
                        className="w-full bg-white border border-[#E6E1D9] text-xs p-2.5 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#4F6F52] text-[#1C1C1C]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-bold text-[#6B6B6B] uppercase">Difficulty:</span>
                      <div className="inline-flex rounded-xl border border-[#E6E1D9] bg-white overflow-hidden shadow-sm">
                        {(["Gentle", "Moderate", "Rigorous"] as const).map((diff) => (
                          <button
                            key={diff}
                            type="button"
                            onClick={() => setNewDifficulty(diff)}
                            className={`px-3 py-1.5 text-xs font-mono transition-colors ${newDifficulty === diff ? 'bg-[#4F6F52] text-white' : 'hover:bg-gray-100 text-[#1C1C1C]'}`}
                          >
                            {diff}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button 
                        type="button" 
                        onClick={() => setShowAddForm(false)}
                        className="px-3 py-1.5 text-xs font-mono text-[#6B6B6B] hover:text-[#1C1C1C]"
                      >
                        Cancel
                      </button>
                      <button 
                        type="submit"
                        className="px-4 py-2 bg-[#4F6F52] text-white rounded-xl text-xs font-mono transition-colors hover:bg-[#3d5740] shadow-sm font-medium"
                      >
                        Add Volume
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* LIST OF CURRENT BOOKS */}
              {books.length === 0 ? (
                <div className="text-center py-12 bg-[#F7F5F0] rounded-2xl border border-[#E6E1D9] border-dashed">
                  <BookMarked className="h-8 w-8 mx-auto text-[#6B6B6B] mb-2 stroke-[1.5]" />
                  <p className="text-sm font-medium text-[#1C1C1C]">Your library shelf is completely empty</p>
                  <p className="text-xs text-[#6B6B6B] max-w-sm mx-auto mt-1">Use the Match Search engine above to find real volumes or add one manually to start active studying.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {books.map((b) => {
                    const isBookSelected = b.id === selectedBookId;
                    return (
                      <div 
                        key={b.id}
                        className={`p-6 rounded-2xl border transition-all duration-300 flex flex-col justify-between ${
                          isBookSelected 
                            ? "bg-white border-[#4F6F52] ring-2 ring-[#4F6F52]/10 shadow-[0_8px_24px_-4px_rgba(79,111,82,0.12)]" 
                            : "bg-[#F7F5F0]/40 border-[#E6E1D9] hover:bg-[#F7F5F0] hover:shadow-md shadow-sm"
                        }`}
                      >
                        {/* Title Info */}
                        <div>
                          <div className="flex items-start justify-between gap-2 border-b border-[#E6E1D9]/40 pb-2.5 mb-3">
                            <button 
                              onClick={() => {
                                setSelectedBookId(b.id);
                                setReviewBookId(b.id);
                              }}
                              className="text-left group flex-1 focus:outline-none"
                            >
                              <h3 className="font-serif font-bold text-base text-[#1C1C1C] leading-snug group-hover:text-[#4F6F52] transition">
                                {b.title}
                              </h3>
                              <span className="text-xs text-[#6B6B6B] block mt-0.5">by {b.author}</span>
                            </button>

                            <button 
                              onClick={() => handleRemoveBook(b.id)}
                              className="text-xs text-red-700 hover:text-red-900 border border-transparent hover:border-red-200 hover:bg-red-50 p-1.5 rounded-lg transition"
                              title="Delete Book"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 mb-3">
                            <span className="text-[10px] bg-white border border-[#E6E1D9] leading-none px-2 py-1 rounded-md text-[#1C1C1C] font-mono shadow-sm">
                              {b.genre}
                            </span>
                            <span className={`text-[10px] font-mono leading-none border px-2 py-1 rounded-md ${getDifficultyBadgeColor(b.difficulty)}`}>
                              {b.difficulty}
                            </span>
                          </div>

                          {/* Reading Progress Tracker Slider */}
                          <div className="space-y-1.5 mb-4 bg-white/75 p-3 rounded-xl border border-[#E6E1D9]/50">
                            <div className="flex justify-between items-center text-[11px] font-mono">
                              <span className="text-[#6B6B6B] font-bold">Page Progression:</span>
                              <span className="text-[#1C1C1C] font-bold">{b.progress}%</span>
                            </div>
                            <input 
                              type="range" 
                              min="0" 
                              max="100" 
                              value={b.progress}
                              onChange={(e) => handleUpdateProgress(b.id, parseInt(e.target.value))}
                              className="w-full h-1.5 bg-[#E6E1D9] rounded-lg appearance-none cursor-pointer accent-[#4F6F52]"
                            />
                            <div className="flex justify-between text-[9px] font-mono text-[#6B6B6B]">
                              <span>Unread</span>
                              <span>Completed</span>
                            </div>
                          </div>
                        </div>

                        {/* Card bottom actions */}
                        <div className="flex gap-2 pt-2 border-t border-[#E6E1D9]/40">
                          
                          <button
                            onClick={() => {
                              setSelectedBookId(b.id);
                              setReviewBookId(b.id);
                              if (!b.aiSummary) {
                                handleTriggerSummary(b.title, b.author, b.id);
                              }
                            }}
                            className={`flex-1 text-[11px] font-mono font-medium py-2 rounded-xl text-center border transition-all ${
                              isBookSelected
                                ? "bg-[#4F6F52] text-white border-transparent hover:bg-[#3d5740]"
                                : "bg-white hover:bg-gray-100 text-[#1C1C1C] border-[#E6E1D9]"
                            }`}
                          >
                            {b.aiSummary ? "Active Prompts Loaded" : "Generate Deep Dives"}
                          </button>

                          <button 
                            type="button"
                            onClick={() => {
                              setSelectedBookId(b.id);
                              setReviewBookId(b.id);
                              setUserThoughts(`Reflecting on "${b.title}". The paradigm concepts shifting...`);
                            }}
                            className="bg-white hover:bg-[#4F6F52]/5 border border-[#E6E1D9] text-[#1C1C1C] text-[11px] font-mono py-2 px-3 rounded-xl transition-all shadow-sm"
                          >
                            Draft Review
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* PANEL 3: DYNAMIC REFLECTION & ACTIVE STUDY WORKBOOK */}
            {selectedBook && (
              <section className="bg-white border border-[#E6E1D9] rounded-2xl p-6 md:p-8 shadow-[0_4px_20px_-4px_rgba(79,111,82,0.06)] hover:shadow-[0_12px_32px_-6px_rgba(79,111,82,0.1)] transition-all duration-300 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#4F6F52]/5 rounded-bl-[100px] pointer-events-none" />
                
                {/* Book header details */}
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-5 pb-5 border-b border-[#E6E1D9]">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-[#4F6F52] font-bold block mb-1">
                      📚 Active Reflection Companion
                    </span>
                    <h2 className="font-serif font-bold text-2xl text-[#1C1C1C] leading-snug">
                      {selectedBook?.title}
                    </h2>
                    <p className="text-xs text-[#6B6B6B] italic mt-0.5">Written by {selectedBook?.author}</p>
                  </div>
                  
                  {/* Option to regenerate summary */}
                  <button 
                    onClick={() => handleTriggerSummary(selectedBook.title, selectedBook.author, selectedBook.id)}
                    disabled={isSummarizing}
                    className="px-4 py-2 bg-[#F7F5F0] hover:bg-[#E6E1D9] text-xs font-mono rounded-xl text-[#1C1C1C] hover:text-[#4F6F52] transition border border-[#E6E1D9] flex items-center gap-1.5 shadow-sm"
                  >
                    {isSummarizing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RotateCcw className="h-3.5 w-3.5" />
                    )}
                    <span>Regenerate Summary</span>
                  </button>
                </div>

                {summaryError && (
                  <div className="mb-4 p-3.5 bg-red-50 text-xs text-red-800 rounded-xl border border-red-200">
                    {summaryError}
                  </div>
                )}

                {/* AI SUMMARY DATA VIEWS */}
                {isSummarizing ? (
                  <div className="py-12 text-center">
                    <Loader2 className="h-8 w-8 text-[#4F6F52] animate-spin mx-auto mb-2" />
                    <p className="text-sm font-mono text-[#6B6B6B]">Consulting Gemini to synthesize structural insights...</p>
                    <p className="text-xs text-[#6B6B6B]/80 max-w-sm mx-auto mt-1 leading-normal">
                      We summarize key theories, craft customized active study methods, and outline reflection challenge prompts automatically.
                    </p>
                  </div>
                ) : selectedBook.aiSummary ? (
                  <div className="space-y-6">
                    
                    {/* Synopsis */}
                    <div>
                      <h4 className="font-mono text-xs font-bold text-[#4F6F52] uppercase tracking-wider mb-2">
                        Core Thesis Summary
                      </h4>
                      <p className="text-sm text-[#1C1C1C] bg-[#F7F5F0] p-5 rounded-2xl border border-[#E6E1D9] leading-relaxed font-sans">
                        {selectedBook.aiSummary.mainConceptSummary}
                      </p>
                    </div>

                    {/* Key Strategic Insights Grid */}
                    <div>
                      <h4 className="font-mono text-xs font-bold text-[#4F6F52] uppercase tracking-wider mb-3.5">
                        Structural Key Insights ({selectedBook.aiSummary.insights.length})
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {selectedBook.aiSummary.insights.map((ins, iIdx) => {
                          const [heading, ...descBody] = ins.split(":");
                          return (
                            <div key={iIdx} className="bg-white border border-[#E6E1D9] p-5 rounded-2xl shadow-sm relative">
                              <span className="absolute -top-2.5 left-3 font-mono text-[9px] leading-none bg-[#F7F5F0] border border-[#E6E1D9] px-2 py-0.5 rounded-lg text-[#4F6F52] font-semibold">
                                Insight #{iIdx + 1}
                              </span>
                              <h5 className="font-serif font-bold text-sm text-[#1C1C1C] mt-1.5 mb-1 bg-white">
                                {descBody.length > 0 ? heading : `Key Factor`}
                              </h5>
                              <p className="text-xs text-[#6B6B6B] leading-relaxed">
                                {descBody.length > 0 ? descBody.join(":") : ins}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Active Reading Strategy */}
                    <div>
                      <h4 className="font-mono text-xs font-bold text-[#4F6F52] uppercase tracking-wider mb-2">
                        Active Study Task (Reading Strategy)
                      </h4>
                      <div className="p-4 bg-amber-50/50 text-[#1C1C1C] text-xs font-mono border-l-3 border-[#4F6F52] rounded-r-2xl border border-[#E6E1D9]/60 border-l-0">
                        💡 <strong>How to read this text:</strong> {selectedBook.aiSummary.readingStrategy}
                      </div>
                    </div>

                    {/* ACTIVE RESPOND QUESTIONNAIRE */}
                    <div className="border-t border-[#E6E1D9] pt-6 mt-4">
                      <div className="flex items-center gap-3 mb-4">
                        <span className="p-2 rounded-xl bg-[#4F6F52]/10 text-[#4F6F52] border border-[#4F6F52]/20">
                          <Bookmark className="h-4 w-4" />
                        </span>
                        <div>
                          <h4 className="font-serif font-bold text-base text-[#1C1C1C]">
                            Active Mind Reflection Logs
                          </h4>
                          <p className="text-xs text-[#6B6B6B] mt-0.5">Convert passive reading into real cognitive retention. Log your responses.</p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        {selectedBook.aiSummary.reflectionPrompts.map((p, pIdx) => {
                          const savedAnswer = answers[`${selectedBook.id}-prompt-${pIdx}`] || "";
                          return (
                            <div key={pIdx} className="bg-[#F7F5F0]/60 p-5 rounded-2xl border border-[#E6E1D9]">
                              <p className="text-xs font-serif italic text-[#1C1C1C] mb-2.5 leading-relaxed">
                                Prompt {pIdx + 1}: "{p}"
                              </p>
                              
                              <textarea 
                                rows={2}
                                value={savedAnswer}
                                onChange={(e) => handleAnswerChange(pIdx, e.target.value)}
                                placeholder="Type your active academic analysis or personal conclusion here..."
                                className="w-full text-xs font-sans p-3 bg-white border border-[#E6E1D9] focus:outline-none focus:ring-1 focus:ring-[#4F6F52] rounded-xl text-[#1C1C1C] placeholder-[#6B6B6B]/60 shadow-sm"
                              />
                              
                              <div className="flex justify-between items-center mt-2 text-[9px] font-mono text-[#6B6B6B]">
                                <span>Input saved to local memory</span>
                                <span>{savedAnswer.length} characters</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                  </div>
                ) : (
                  <div className="py-12 text-center bg-[#F7F5F0]/60 border border-[#E6E1D9] rounded-2xl border-dashed">
                    <Sparkles className="h-8 w-8 text-[#4F6F52] mx-auto mb-2.5 stroke-[1.5] animate-pulse" />
                    <p className="text-sm font-medium text-[#1C1C1C]">No Active Guide Pre-summarized</p>
                    <p className="text-xs text-[#6B6B6B] max-w-sm mx-auto mt-1 mb-4">
                      Trigger Gemini summary compilation to generate key takeaways, study guidelines, and student reflection prompt questions.
                    </p>
                    <button 
                      type="button" 
                      onClick={() => handleTriggerSummary(selectedBook.title, selectedBook.author, selectedBook.id)}
                      className="px-5 py-2.5 bg-[#4F6F52] hover:bg-[#3D563F] text-white text-xs font-mono rounded-xl transition-all shadow-sm font-medium"
                    >
                      Summarize Volume Now
                    </button>
                  </div>
                )}
              </section>
            )}

          </div>

          {/* RIGHT PANEL (4 Columns) */}
          <div className="lg:col-span-4 flex flex-col gap-8">
            
            {/* BOOK READING STATS ANALYTICS */}
            <section className="bg-white border border-[#E6E1D9] rounded-2xl p-6 md:p-8 shadow-[0_4px_20px_-4px_rgba(79,111,82,0.06)] hover:shadow-[0_12px_32px_-6px_rgba(79,111,82,0.1)] transition-all duration-300">
              <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#E6E1D9]">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-[#F7F5F0] border border-[#E6E1D9]">
                    <LineChart className="h-4 w-4 text-[#4F6F52]" />
                  </span>
                  <h3 className="font-serif font-bold text-sm text-[#1C1C1C]">
                    Reading Metrics
                  </h3>
                </div>
                <span className="text-[10px] font-mono bg-[#F7F5F0] border border-[#E6E1D9] text-[#6B6B6B] leading-none px-2 py-1 rounded-md">
                  Cohort Avg
                </span>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-[#F7F5F0] p-4 rounded-xl border border-[#E6E1D9] text-center">
                    <span className="text-[10px] font-mono text-[#6B6B6B] uppercase block font-bold mb-1">ACTIVE PACE</span>
                    <span className="font-serif text-2xl font-bold text-[#1C1C1C]">42 <span className="text-xs text-[#6B6B6B] font-normal font-sans">p/hr</span></span>
                  </div>
                  <div className="bg-[#F7F5F0] p-4 rounded-xl border border-[#E6E1D9] text-center">
                    <span className="text-[10px] font-mono text-[#6B6B6B] uppercase block font-bold mb-1">COMPLETED</span>
                    <span className="font-serif text-2xl font-bold text-[#1C1C1C]">{books.filter(b=>b.status === "completed").length} <span className="text-xs text-[#6B6B6B] font-normal font-sans">vols</span></span>
                  </div>
                </div>

                {/* Abstract CSS Reading Chart */}
                <div>
                  <span className="text-[10px] font-mono text-[#6B6B6B] uppercase tracking-wider block mb-2 font-bold">Memory Retention Quotient (Weekly)</span>
                  <div className="h-28 bg-[#F7F5F0] rounded-xl border border-[#E6E1D9] p-3.5 flex items-end justify-between gap-2 relative shadow-inner">
                    <div className="absolute top-2 left-3.5 text-[8px] font-mono text-[#6B6B6B] uppercase tracking-wider">Retention Rate %</div>
                    
                    {/* Monday */}
                    <div className="flex flex-col items-center flex-1 h-full justify-end">
                      <div className="w-full bg-[#E6E1D9] rounded-t-md hover:bg-[#4F6F52]/50 transition-all cursor-pointer" style={{ height: "45%" }} title="Monday: 45%" />
                      <span className="text-[8px] font-mono text-[#6B6B6B] mt-1">M</span>
                    </div>
                    {/* Tuesday */}
                    <div className="flex flex-col items-center flex-1 h-full justify-end">
                      <div className="w-full bg-[#E6E1D9] rounded-t-md hover:bg-[#4F6F52]/50 transition-all cursor-pointer" style={{ height: "60%" }} title="Tuesday: 60%" />
                      <span className="text-[8px] font-mono text-[#6B6B6B] mt-1">T</span>
                    </div>
                    {/* Wednesday */}
                    <div className="flex flex-col items-center flex-1 h-full justify-end">
                      <div className="w-full bg-[#E6E1D9] rounded-t-md hover:bg-[#4F6F52]/50 transition-all cursor-pointer" style={{ height: "30%" }} title="Wednesday: 30%" />
                      <span className="text-[8px] font-mono text-[#6B6B6B] mt-1">W</span>
                    </div>
                    {/* Thursday */}
                    <div className="flex flex-col items-center flex-1 h-full justify-end">
                      <div className="w-full bg-[#4F6F52]/60 rounded-t-md cursor-pointer transition-all hover:bg-[#4F6F52]" style={{ height: "80%" }} title="Today: 80%" />
                      <span className="text-[8px] font-mono text-[#103013] font-bold mt-1">Th</span>
                    </div>
                    {/* Friday */}
                    <div className="flex flex-col items-center flex-1 h-full justify-end">
                      <div className="w-full bg-[#E6E1D9] rounded-t-md hover:bg-[#4F6F52]/50 transition-all cursor-pointer" style={{ height: "50%" }} />
                      <span className="text-[8px] font-mono text-[#6B6B6B] mt-1">F</span>
                    </div>
                    {/* Saturday */}
                    <div className="flex flex-col items-center flex-1 h-full justify-end">
                      <div className="w-full bg-[#E6E1D9] rounded-t-md hover:bg-[#4F6F52]/50 transition-all cursor-pointer" style={{ height: "70%" }} />
                      <span className="text-[8px] font-mono text-[#6B6B6B] mt-1">S</span>
                    </div>
                    {/* Sunday */}
                    <div className="flex flex-col items-center flex-1 h-full justify-end">
                      <div className="w-full bg-[#4F6F52] rounded-t-md cursor-pointer transition-all" style={{ height: "95%" }} />
                      <span className="text-[8px] font-mono text-[#6B6B6B] mt-1">Su</span>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 bg-amber-50/70 rounded-xl border border-amber-200/60 text-xs text-[#1C1C1C] font-mono leading-relaxed shadow-sm">
                  📖 <strong>Scholar Wisdom:</strong> "Reading is not about collecting books, but about understanding, remembering, and growing from them." 
                </div>
              </div>
            </section>

            {/* PANEL 4: TONE-GUIDED REVIEW COMPOSER */}
            <section className="bg-white border border-[#E6E1D9] rounded-2xl p-6 md:p-8 shadow-[0_4px_20px_-4px_rgba(79,111,82,0.06)] hover:shadow-[0_12px_32px_-6px_rgba(79,111,82,0.1)] transition-all duration-300 relative">
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#4F6F52]" />
              
              <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-[#E6E1D9]">
                <span className="p-1.5 rounded-lg bg-[#F7F5F0] border border-[#E6E1D9]">
                  <PenTool className="h-4 w-4 text-[#4F6F52]" />
                </span>
                <div>
                  <h3 className="font-serif font-bold text-sm text-[#1C1C1C]">
                    Tone Review Assistant
                  </h3>
                  <p className="text-[10px] text-[#6B6B6B]">Draft high-quality structured book reviews effortlessly.</p>
                </div>
              </div>

              {/* DRAFTING INTERACTION SHEET */}
              <form onSubmit={handleDraftReview} className="space-y-4">
                
                {/* SELECT BOOK */}
                <div>
                  <label className="block text-[10px] font-mono text-[#6B6B6B] uppercase mb-1 font-bold">Target Volume</label>
                  <select
                    value={reviewBookId}
                    onChange={(e) => setReviewBookId(e.target.value)}
                    className="w-full text-xs font-sans rounded-xl border border-[#E6E1D9] bg-white p-2.5 text-[#1C1C1C] focus:ring-2 focus:ring-[#4F6F52]/25 focus:border-[#4F6F52] outline-none transition-all"
                  >
                    <option value="" disabled>Select a volume to draft...</option>
                    {books.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title} ({b.author})
                      </option>
                    ))}
                  </select>
                </div>

                {/* SELECT TONE */}
                <div>
                  <label className="block text-[10px] font-mono text-[#6B6B6B] uppercase mb-1 font-bold">Guided Tone</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([
                      "Academic", 
                      "Thoughtful/Reflective", 
                      "Critical", 
                      "Casual/Conversational"
                    ] as ToneType[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setSelectedTone(t)}
                        className={`px-2 py-2 rounded-xl text-[10px] font-mono text-center border transition-all ${
                          selectedTone === t 
                            ? "bg-[#4F6F52] border-transparent text-white shadow-sm font-bold" 
                            : "bg-[#F7F5F0] border-[#E6E1D9] text-[#1C1C1C] hover:bg-[#E6E1D9]/50"
                        }`}
                      >
                        {t.replace("/Reflective", "").replace("/Conversational", "")}
                      </button>
                    ))}
                  </div>
                </div>

                {/* RAW THOUGHTS BULLET LOGS */}
                <div>
                  <label className="block text-[10px] font-mono text-[#6B6B6B] uppercase mb-1 font-bold">Reader Raw Insights / Thoughts</label>
                  <textarea 
                    rows={4}
                    value={userThoughts}
                    onChange={(e) => setUserThoughts(e.target.value)}
                    placeholder="e.g. paradigm warfare is super relevant to AI battles today but Kuhn neglects normal daily micro tasks... very robust though."
                    className="w-full text-xs font-sans p-3 bg-[#F7F5F0] border border-[#E6E1D9] focus:outline-none focus:ring-2 focus:ring-[#4F6F52]/25 focus:border-[#4F6F52] rounded-xl text-[#1C1C1C] placeholder-[#6B6B6B]/60 transition-all"
                  />
                  <span className="text-[9px] font-mono text-[#6B6B6B] mt-1 block">Write informal unstructured text- we automatically build professional paragraphs.</span>
                </div>

                <button 
                  type="submit"
                  disabled={isDrafting || !reviewBookId || !userThoughts.trim()}
                  className="w-full py-2.5 bg-[#4F6F52] hover:bg-[#3D563F] text-white rounded-xl font-mono text-xs font-semibold transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-sm"
                >
                  {isDrafting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-white" />
                      <span>Synthesizing Draft...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Generate Tone Draft</span>
                    </>
                  )}
                </button>
              </form>

              {draftError && (
                <div className="mt-4 p-2 bg-red-50 text-[11px] text-red-800 rounded border border-red-200">
                  {draftError}
                </div>
              )}

              {/* GENERATED DRAFT VIEWPORT */}
              {draftResult && (
                <div className="mt-5 border-t border-[#E6E1D9] pt-4 animate-fadeIn space-y-3 font-sans">
                  <div className="bg-[#4F6F52]/5 border border-[#4F6F52]/20 p-3 rounded-xl text-xs">
                    <span className="text-[9px] font-mono text-[#4F6F52] uppercase tracking-wider block font-bold">Suggested Draft Title</span>
                    <span className="font-serif font-bold text-[#1C1C1C] italic">"{draftResult.titleSuggestion}"</span>
                  </div>

                  <div className="p-3.5 bg-[#FDFCFB] border border-[#E6E1D9] rounded-xl max-h-56 overflow-y-auto space-y-3 text-xs text-[#1C1C1C] leading-relaxed shadow-inner">
                    
                    <div>
                      <span className="text-[9px] font-mono text-[#4F6F52] uppercase block font-bold">1. Summary Premise</span>
                      <p className="mt-0.5">{draftResult.sectionSummary}</p>
                    </div>

                    <div>
                      <span className="text-[9px] font-mono text-[#4F6F52] uppercase block font-bold">2. Analysis Integration</span>
                      <p className="mt-0.5">{draftResult.sectionAnalysis}</p>
                    </div>

                    <div>
                      <span className="text-[9px] font-mono text-[#4F6F52] uppercase block font-bold">3. Personal Relevance</span>
                      <p className="mt-0.5">{draftResult.sectionPersonalReflection}</p>
                    </div>

                    <div>
                      <span className="text-[9px] font-mono text-[#4F6F52] uppercase block font-bold">4. Synthesis Verdict</span>
                      <p className="mt-0.5">{draftResult.sectionConclusion}</p>
                    </div>

                  </div>

                  <div className="flex gap-2">
                    <button 
                      type="button" 
                      onClick={() => {
                        navigator.clipboard.writeText(
                          `Title: ${draftResult.titleSuggestion}\n\nPremise: ${draftResult.sectionSummary}\n\nAnalysis: ${draftResult.sectionAnalysis}\n\nReflection: ${draftResult.sectionPersonalReflection}\n\nConclusion: ${draftResult.sectionConclusion}`
                        );
                        showToast("Review copied to clipboard!");
                      }}
                      className="flex-1 py-2 border border-[#E6E1D9] text-[#1C1C1C] hover:bg-gray-100 rounded-xl text-[11px] font-mono transition-all"
                    >
                      Copy Clean Text
                    </button>
                    
                    <button 
                      type="button" 
                      onClick={handleSaveDraftToBook}
                      className="flex-1 py-1.5 bg-[#4F6F52] hover:bg-[#3D563F] text-white rounded text-[11px] font-mono transition flex items-center justify-center gap-1"
                    >
                      <Check className="h-3.5 w-3.5 font-bold" />
                      <span>Save as Completed</span>
                    </button>
                  </div>
                </div>
              )}

            </section>

          </div>

        </div>

      </main>

      {/* FOOTER */}
      <footer className="w-full bg-white border-t border-[#E6E1D9] mt-12 py-8 px-4 md:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-mono text-[#6B6B6B]">
          <div className="flex items-center gap-2">
            <span className="font-display font-medium text-[#1C1C1C]">Lexis Quiet Academic Systems</span>
            <span className="text-[#E6E1D9]">|</span>
            <span>Est. 2026 UTC</span>
          </div>
          <div className="flex items-center gap-4">
            <a href="#search-section" className="hover:text-[#4F6F52] transition">Discover Platform</a>
            <a href="#" className="hover:text-[#4F6F52] transition">Reading Pedagogy</a>
            <a href="#" className="hover:text-[#4F6F52] transition">AI Philosophy</a>
          </div>
          <div>
            <span>© Lexis. All intellectual reflections owned by the reader.</span>
          </div>
        </div>
      </footer>

      {/* INLINE TOAST SYSTEM */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#1C1C1C] text-[#F7F5F0] py-3.5 px-5 rounded-xl shadow-2xl flex items-center gap-3 max-w-sm border border-white/10 text-xs font-mono animate-fadeIn transition-all">
          <Sparkles className="h-4 w-4 text-[#4F6F52] shrink-0 fill-[#4F6F52]/20" />
          <span>{toastMessage}</span>
        </div>
      )}

    </div>
  );
}
