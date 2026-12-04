import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from '@core/api/api.config';
import {
  CardRequest,
  CardResponse,
  ContentAggregateResponse,
  ContentRequest,
  ContentResponse,
  QuestionRequest,
  QuestionResponse,
  SubtopicRequest,
  SubtopicResponse,
  UnitRequest,
  UnitResponse,
} from './admin.model';

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);

  listUnits() {
    return this.http.get<UnitResponse[]>(`${API_URL}/units`);
  }

  createUnit(request: UnitRequest) {
    return this.http.post<UnitResponse>(`${API_URL}/admin/units`, request);
  }

  updateUnit(unitId: number, request: UnitRequest) {
    return this.http.put<UnitResponse>(`${API_URL}/admin/units/${unitId}`, request);
  }

  deleteUnit(unitId: number) {
    return this.http.delete<void>(`${API_URL}/admin/units/${unitId}`);
  }

  listSubtopics(unitId: number) {
    return this.http.get<SubtopicResponse[]>(`${API_URL}/units/${unitId}/subtopics`);
  }

  createSubtopic(request: SubtopicRequest) {
    return this.http.post<SubtopicResponse>(`${API_URL}/admin/subtopics`, request);
  }

  updateSubtopic(subtopicId: number, request: { code: string; title: string }) {
    return this.http.put<SubtopicResponse>(`${API_URL}/admin/subtopics/${subtopicId}`, request);
  }

  deleteSubtopic(subtopicId: number) {
    return this.http.delete<void>(`${API_URL}/admin/subtopics/${subtopicId}`);
  }

  getContent(subtopicId: number) {
    return this.http.get<ContentAggregateResponse>(`${API_URL}/subtopics/${subtopicId}/content`);
  }

  upsertContent(subtopicId: number, request: ContentRequest) {
    return this.http.put<ContentResponse>(`${API_URL}/admin/subtopics/${subtopicId}/content`, request);
  }

  createCard(subtopicId: number, request: CardRequest) {
    return this.http.post<CardResponse>(`${API_URL}/admin/subtopics/${subtopicId}/cards`, request);
  }

  updateCard(cardId: number, request: CardRequest) {
    return this.http.put<CardResponse>(`${API_URL}/admin/cards/${cardId}`, request);
  }

  deleteCard(cardId: number) {
    return this.http.delete<void>(`${API_URL}/admin/cards/${cardId}`);
  }

  createQuestion(subtopicId: number, request: QuestionRequest) {
    return this.http.post<QuestionResponse>(`${API_URL}/admin/subtopics/${subtopicId}/questions`, request);
  }

  updateQuestion(questionId: number, request: QuestionRequest) {
    return this.http.put<QuestionResponse>(`${API_URL}/admin/questions/${questionId}`, request);
  }

  deleteQuestion(questionId: number) {
    return this.http.delete<void>(`${API_URL}/admin/questions/${questionId}`);
  }
}
