export interface UnitRequest {
  unitNumber: number;
  title: string;
  objective: string;
}

export interface UnitResponse extends UnitRequest {
  id: number;
}

export interface TopicRequest {
  unitId: number;
  code: string;
  title: string;
}

export interface TopicResponse {
  id: number;
  unitId: number;
  code: string;
  title: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SubtopicRequest {
  topicId: number;
  code: string;
  title: string;
}

export interface SubtopicResponse {
  id: number;
  unitId: number;
  topicId: number;
  code: string;
  title: string;
  createdAt?: string;
  updatedAt?: string;
}

export type MediaType = 'IMAGE' | 'VIDEO' | 'NONE';

export type ContentTarget = 'TOPIC' | 'SUBTOPIC';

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
  topicId: number;
  subtopicId: number | null;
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
  topicId: number;
  subtopicId: number | null;
  reagent: string;
  explanation: string;
  options: QuestionOptionResponse[];
}

export interface ContentAggregateResponse {
  topicId: number;
  subtopicId: number | null;
  content: ContentResponse | null;
  cards: CardResponse[];
  questions: QuestionResponse[];
}
