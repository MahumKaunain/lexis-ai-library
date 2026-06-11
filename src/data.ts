import { Book } from "./types";

export const initialBooks: Book[] = [
  {
    id: "scientific-revolutions",
    title: "The Structure of Scientific Revolutions",
    author: "Thomas S. Kuhn",
    genre: "Philosophy of Science",
    difficulty: "Rigorous",
    status: "reading",
    progress: 75,
    aiSummary: {
      mainConceptSummary: "A landmark work that argued scientific advancement is not a linear accumulation of facts, but a series of peaceful interludes punctuated by violent intellectual revolutions where scientific paradigms shift entirely.",
      insights: [
        "Normal Science: Periods where researchers operate within a universally accepted conceptual framework (paradigm), solving puzzles without questioning the framework itself.",
        "Anomalies & Crisis: The gradual accumulation of observation violations that the current paradigm cannot resolve, leading to absolute systemic crisis.",
        "Paradigm Shift: An abrupt, non-cumulative revolutionary transition where the scientific community adopts an entirely new, incommensurable framework.",
        "Incommensurability: Different scientific paradigms cannot be compared directly using a neutral language—each describes the world in incompatible terms."
      ],
      readingStrategy: "Read chapters VI to X twice; focus heavily on Kuhn's view of 'puzzles' versus 'problems' and pay attention to how visual Gestalt shifts illustrate worldview transitions.",
      reflectionPrompts: [
        "Can you identify a current scientific field that is experiencing a crisis of anomalies? If so, what is the reigning paradigm?",
        "How is the transition between scientific paradigms different from intellectual progression in the humanities?",
        "If different paradigms are incommensurable, is genuine scientific progress actually possible, or is it merely popular consensus of the era?"
      ]
    }
  },
  {
    id: "meditations",
    title: "Meditations",
    author: "Marcus Aurelius",
    genre: "Stoic Philosophy",
    difficulty: "Moderate",
    status: "reading",
    progress: 42,
    aiSummary: {
      mainConceptSummary: "A private journal of reflections and self-reassurance written by the Roman Emperor Marcus Aurelius to maintain mental clarity, moral fortitude, and stoic discipline amidst constant warfare and political betrayal.",
      insights: [
        "The Dichotomy of Control: Realize you only have influence over your internal choices and judgments; external world forces must be accepted with absolute serenity.",
        "Transient Existence: Human life is brief, insignificant in cosmic scale, and constantly changing—embrace the passing of time without regret.",
        "Internal Citadel: The human mind is an unassailable fortress that can never be harmed or polluted unless one surrenders their own moral values.",
        "Universal Reason (Logos): Outer chaos is governed by an overarching natural orchestration; align yourself with nature to find peace."
      ],
      readingStrategy: "Approach this book as a series of bite-sized aphorisms. Keep a notebook nearby and rewrite single verses in your own words relative to things in your personal control today.",
      reflectionPrompts: [
        "Which of your current sources of anxiety are entirely outside your circle of control?",
        "How would your day-to-day choices change if you fully accepted Marcus Aurelius's focus on impermanence?",
        "Is Stoicism a form of active resilience or passive resignation? Support your stance using specific quotes."
      ]
    }
  },
  {
    id: "godel-escher-bach",
    title: "Gödel, Escher, Bach: An Eternal Golden Braid",
    author: "Douglas R. Hofstadter",
    genre: "Cognitive Science & Mathematics",
    difficulty: "Rigorous",
    status: "unread",
    progress: 0,
    aiSummary: {
      mainConceptSummary: "A brilliant, playful exploration of how cognition, self-reference, and consciousness can emerge from formal, non-biological formal systems using mathematical logic, visual arts, and classical music.",
      insights: [
        "Strange Loops: Systems that violate standard hierarchical levels, where moving upwards leads right back to the beginning of the chain (e.g. Escher drawing hands).",
        "Self-Reference: The capacity of a mathematical or formal language to reflect on itself, a prerequisite to consciousness and formal limitations.",
        "Isomorphism: Patterns of information that mirror one another in mapping structures, letting meaningless symbols represent complex world concepts.",
        "Incompleteness: Meaningful logical systems are inherently bounded; there are true mathematical statements that can never be formally proven inside that system."
      ],
      readingStrategy: "Take your time with the fictional dialogues (e.g., Achilles and the Tortoise) between chapters; they are fun analogies for the heavy logical concepts that follow.",
      reflectionPrompts: [
        "How is a computer code of a simple loop different from Hofstadter's concept of a 'strange loop of self-reference'?",
        "Does Gödel's incompleteness theorem imply there are absolute bounds to what human minds can discover, or only what logic can prove?",
        "In what ways are Bach's fugues mathematically isomorphic to biological DNA transcription?"
      ]
    }
  }
];

export const mockRecommendations = [
  {
    title: "Thinking, Fast and Slow",
    author: "Daniel Kahneman",
    genre: "Cognitive Psychology",
    matchPercentage: 96,
    matchExplanation: "Perfect match for a structured, analytical mind checking cognitive development. Kahneman reveals how our brain utilizes two very different engines for judgments and answers, illustrating how systemic biases impact academic execution.",
    difficulty: "Moderate",
    keyThemes: ["System 1 & 2 Cognition", "Loss Aversion", "Prospect Theory"],
    keyTakeaway: "Most of our critical thoughts occur automatically, but we can actively deploy slower logical checks to avoid common mental traps."
  },
  {
    title: "Man's Search for Meaning",
    author: "Viktor E. Frankl",
    genre: "Psychology & Existentialism",
    matchPercentage: 94,
    matchExplanation: "Highly relevant for anyone experiencing intellectual burnout or pursuing deeper resilience. Frankl outlines logotherapy, the idea that our primary drive isn't pleasure, but the discovery of tangible personal purpose and meaning.",
    difficulty: "Gentle",
    keyThemes: ["Logotherapy", "Tragic Optimism", "Inner Freedom"],
    keyTakeaway: "We cannot choose our outer conditions, but we can always choose our attitude and response in any historical circumstance."
  }
];
