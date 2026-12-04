import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from '@core/api/api.config';
import { ContentAggregate, Subtopic, Topic, Unit } from './public.model';

@Injectable({ providedIn: 'root' })
export class PublicApiService {
  private readonly http = inject(HttpClient);

  listUnits() {
    return this.http.get<Unit[]>(`${API_URL}/units`);
  }

  listTopics(unitId: number) {
    return this.http.get<Topic[]>(`${API_URL}/units/${unitId}/topics`);
  }

  getTopic(topicId: number) {
    return this.http.get<Topic>(`${API_URL}/topics/${topicId}`);
  }

  listSubtopics(topicId: number) {
    return this.http.get<Subtopic[]>(`${API_URL}/topics/${topicId}/subtopics`);
  }

  getSubtopic(subtopicId: number) {
    return this.http.get<Subtopic>(`${API_URL}/subtopics/${subtopicId}`);
  }

  getTopicContent(topicId: number) {
    return this.http.get<ContentAggregate>(`${API_URL}/topics/${topicId}/content`);
  }

  getSubtopicContent(subtopicId: number) {
    return this.http.get<ContentAggregate>(`${API_URL}/subtopics/${subtopicId}/content`);
  }
}
