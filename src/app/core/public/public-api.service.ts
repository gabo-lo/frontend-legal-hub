import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from '@core/api/api.config';
import { ContentAggregate, Subtopic, Unit } from './public.model';

@Injectable({ providedIn: 'root' })
export class PublicApiService {
  private readonly http = inject(HttpClient);

  listUnits() {
    return this.http.get<Unit[]>(`${API_URL}/units`);
  }

  listSubtopics(unitId: number) {
    return this.http.get<Subtopic[]>(`${API_URL}/units/${unitId}/subtopics`);
  }

  getContent(subtopicId: number) {
    return this.http.get<ContentAggregate>(`${API_URL}/subtopics/${subtopicId}/content`);
  }
}
