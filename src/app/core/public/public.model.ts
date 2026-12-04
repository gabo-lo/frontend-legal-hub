export type MediaType = 'IMAGE' | 'VIDEO' | 'NONE';

export interface Unit {
  id: number;
  unitNumber: number;
  title: string;
  objective: string;
}

export interface Subtopic {
  id: number;
  unitId: number;
  code: string;
  title: string;
}

export interface SubtopicContent {
  id: number;
  htmlBody: string;
  apaReferences: string | null;
  extraData: string | null;
  mediaUrl: string | null;
  mediaType: MediaType;
  updatedAt: string;
}

export interface ReinforcementCard {
  id: number;
  subtopicId: number;
  title: string;
  description: string;
}

export interface QuestionOption {
  id: number;
  optionText: string;
  isCorrect: boolean;
}

export interface Question {
  id: number;
  subtopicId: number;
  reagent: string;
  explanation: string;
  options: QuestionOption[];
}

export interface ContentAggregate {
  subtopicId: number;
  content: SubtopicContent | null;
  cards: ReinforcementCard[];
  questions: Question[];
}
