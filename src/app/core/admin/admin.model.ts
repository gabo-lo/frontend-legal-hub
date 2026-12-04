export interface UnitRequest {
  unitNumber: number;
  title: string;
  objective: string;
}

export interface UnitResponse extends UnitRequest {
  id: number;
}

export interface SubtopicRequest {
  unitId: number;
  code: string;
  title: string;
}

export interface SubtopicResponse {
  id: number;
  unitId: number;
  code: string;
  title: string;
}

export type MediaType = 'IMAGE' | 'VIDEO' | 'NONE';

export interface ContentRequest {
  htmlBody: string;
  apaReferences: string | null;
  extraData: string | null;
  mediaUrl: string | null;
  mediaType: MediaType;
}

export interface ContentResponse {
  id: number;
  htmlBody: string;
  apaReferences: string | null;
  extraData: string | null;
  mediaUrl: string | null;
  mediaType: MediaType;
  updatedAt: string;
}

export interface CardRequest {
  title: string;
  description: string;
}

export interface CardResponse extends CardRequest {
  id: number;
  subtopicId: number;
}

export interface QuestionOptionRequest {
  optionText: string;
  isCorrect: boolean;
}

export interface QuestionOptionResponse extends QuestionOptionRequest {
  id: number;
}

export interface QuestionRequest {
  reagent: string;
  explanation: string;
  options: QuestionOptionRequest[];
}

export interface QuestionResponse {
  id: number;
  subtopicId: number;
  reagent: string;
  explanation: string;
  options: QuestionOptionResponse[];
}

export interface ContentAggregateResponse {
  subtopicId: number;
  content: ContentResponse | null;
  cards: CardResponse[];
  questions: QuestionResponse[];
}
