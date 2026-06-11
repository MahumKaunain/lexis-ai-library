export interface Book {
  id: string;
  title: string;
  author: string;
  genre: string;
  difficulty: "Gentle" | "Moderate" | "Rigorous" | string;
  status: "unread" | "reading" | "completed";
  progress: number; // 0 to 100 percentage
  userReview?: {
    title: string;
    summary: string;
    analysis: string;
    reflection: string;
    conclusion: string;
    tone: string;
  };
  aiSummary?: AISummary;
}

export interface AISummary {
  mainConceptSummary: string;
  insights: string[];
  readingStrategy: string;
  reflectionPrompts: string[];
}

export interface RecommendedBook {
  title: string;
  author: string;
  genre: string;
  matchPercentage: number;
  matchExplanation: string;
  difficulty: "Gentle" | "Moderate" | "Rigorous";
  keyThemes: string[];
  keyTakeaway: string;
}

export type MoodType = "Challenged" | "Calming" | "Inspiring" | "Curious" | "Focused";
export type GoalType = "Expand Perspective" | "Learn Technical Skill" | "Find Inner Peace" | "Intellectual Depth";
export type ReadingLevelType = "Beginner" | "Intermediate" | "Advanced";
export type ToneType = "Academic" | "Thoughtful/Reflective" | "Critical" | "Casual/Conversational";
