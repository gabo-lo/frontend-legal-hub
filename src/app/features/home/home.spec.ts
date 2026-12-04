import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_URL } from '@core/api/api.config';
import { Home } from './home';

describe('Home', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should render the hero title', async () => {
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();
    httpMock.expectOne(`${API_URL}/units`).flush([]);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Tu estudio de derecho');
  });

  it('should render one card per unit plus the featured quiz card', () => {
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();
    httpMock
      .expectOne(`${API_URL}/units`)
      .flush([
        { id: 1, unitNumber: 1, title: 'Nociones del derecho', objective: 'Objetivo' },
        { id: 2, unitNumber: 2, title: 'Derecho Constitucional', objective: '' },
      ]);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelectorAll('app-legal-area-card').length).toBe(3);
    expect(compiled.querySelectorAll('.featured-card').length).toBe(1);
    expect(compiled.textContent).toContain('Nociones del derecho');
  });
});
