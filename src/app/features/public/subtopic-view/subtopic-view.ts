import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { getApiErrorMessage } from '@core/api/http-error';
import { ContentAggregate, PublicApiService, Question, QuestionOption } from '@core/public';
import { PageHeader, ToastService } from '@shared';

interface NavigationState {
  code?: string;
  title?: string;
  unitId?: number;
  topicId?: number;
}

@Component({
  selector: 'app-subtopic-view',
  imports: [MatButtonModule, MatIconModule, PageHeader],
  templateUrl: './subtopic-view.html',
  styleUrl: './subtopic-view.scss',
})
export class SubtopicView implements OnInit {
  private readonly api = inject(PublicApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly toastService = inject(ToastService);

  private readonly navigationState = (history.state ?? {}) as NavigationState;

  protected readonly subtopicId = Number(this.route.snapshot.paramMap.get('subtopicId'));
  protected readonly pageTitle = this.navigationState.title
    ? `${this.navigationState.code ?? ''} ${this.navigationState.title}`.trim()
    : 'Contenido del subtema';
  protected readonly backUrl = this.navigationState.topicId
    ? `/enciclopedia/topics/${this.navigationState.topicId}`
    : this.navigationState.unitId
      ? `/enciclopedia/units/${this.navigationState.unitId}`
      : '/enciclopedia';

  protected readonly aggregate = signal<ContentAggregate | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly answers = signal<Record<number, number>>({});

  protected readonly mediaEmbedUrl = computed<SafeResourceUrl | null>(() => {
    const content = this.aggregate()?.content;
    if (!content || content.mediaType !== 'VIDEO' || !content.mediaUrl) {
      return null;
    }

    const match = content.mediaUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]+)/);
    return match
      ? this.sanitizer.bypassSecurityTrustResourceUrl(`https://www.youtube.com/embed/${match[1]}`)
      : null;
  });

  protected readonly score = computed(() => {
    const questions = this.aggregate()?.questions ?? [];
    const answers = this.answers();
    let correct = 0;
    let answered = 0;

    for (const question of questions) {
      const optionId = answers[question.id];
      if (optionId === undefined) {
        continue;
      }
      answered += 1;
      if (question.options.some((option) => option.id === optionId && option.isCorrect)) {
        correct += 1;
      }
    }

    return { correct, answered, total: questions.length };
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    if (!Number.isFinite(this.subtopicId)) {
      const message = 'El subtema solicitado no es válido.';
      this.error.set(message);
      this.toastService.error('Subtema no válido', message);
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.api.getSubtopicContent(this.subtopicId).subscribe({
      next: (aggregate) => {
        this.aggregate.set(aggregate);
        this.answers.set({});
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        const message = getApiErrorMessage(err, 'No se pudo cargar el subtema.');
        this.error.set(message);
        this.toastService.error('Error al cargar el subtema', message);
      },
    });
  }

  protected selectOption(question: Question, option: QuestionOption): void {
    if (this.selectedOptionId(question) !== undefined) {
      return;
    }
    this.answers.update((answers) => ({ ...answers, [question.id]: option.id }));
  }

  protected selectedOptionId(question: Question): number | undefined {
    return this.answers()[question.id];
  }

  protected isRevealed(question: Question): boolean {
    return this.selectedOptionId(question) !== undefined;
  }

  protected isWrongSelection(question: Question, option: QuestionOption): boolean {
    return this.selectedOptionId(question) === option.id && !option.isCorrect;
  }

  protected isCorrectSelection(question: Question): boolean {
    const selectedId = this.selectedOptionId(question);
    return (
      selectedId !== undefined &&
      question.options.some((option) => option.id === selectedId && option.isCorrect)
    );
  }

  protected resetQuiz(): void {
    this.answers.set({});
  }
}
