export type MediaType = 'IMAGE' | 'VIDEO' | 'NONE';

export interface Unit {
  id: number;
  unitNumber: number;
  title: string;
  objective: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Topic {
  id: number;
  unitId: number;
  code: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface Subtopic {
  id: number;
  unitId: number;
  topicId: number;
  code: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContentBlock {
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
  topicId: number;
  subtopicId: number | null;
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
  topicId: number;
  subtopicId: number | null;
  reagent: string;
  explanation: string;
  options: QuestionOption[];
}

export interface ContentAggregate {
  topicId: number;
  subtopicId: number | null;
  content: ContentBlock | null;
  cards: ReinforcementCard[];
  questions: Question[];
}
