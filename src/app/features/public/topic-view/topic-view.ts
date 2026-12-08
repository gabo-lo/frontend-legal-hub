import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { getApiErrorMessage } from '@core/api/http-error';
import {
  ContentAggregate,
  PublicApiService,
  Question,
  QuestionOption,
  Subtopic,
  Topic,
} from '@core/public';
import { PageHeader, ToastService } from '@shared';
import { forkJoin } from 'rxjs';

interface NavigationState {
  code?: string;
  title?: string;
  unitId?: number;
}

@Component({
  selector: 'app-topic-view',
  imports: [RouterLink, MatButtonModule, MatIconModule, PageHeader],
  templateUrl: './topic-view.html',
  styleUrl: './topic-view.scss',
})
export class TopicView implements OnInit {
  private readonly api = inject(PublicApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly toastService = inject(ToastService);

  private readonly navigationState = (history.state ?? {}) as NavigationState;

  protected readonly topicId = Number(this.route.snapshot.paramMap.get('topicId'));
  protected readonly topic = signal<Topic | null>(null);
  protected readonly subtopics = signal<Subtopic[]>([]);
  protected readonly aggregate = signal<ContentAggregate | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly answers = signal<Record<number, number>>({});

  protected readonly pageTitle = computed(() => {
    const topic = this.topic();
    if (topic) {
      return `${topic.code} ${topic.title}`.trim();
    }

    return this.navigationState.title
      ? `${this.navigationState.code ?? ''} ${this.navigationState.title}`.trim()
      : 'Contenido del tema';
  });

  protected readonly backUrl = computed(() => {
    const unitId = this.navigationState.unitId ?? this.topic()?.unitId;
    return unitId ? `/enciclopedia/units/${unitId}` : '/enciclopedia';
  });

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
    if (!Number.isFinite(this.topicId)) {
      const message = 'El tema solicitado no es válido.';
      this.error.set(message);
      this.toastService.error('Tema no válido', message);
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      topic: this.api.getTopic(this.topicId),
      subtopics: this.api.listSubtopics(this.topicId),
      aggregate: this.api.getTopicContent(this.topicId),
    }).subscribe({
      next: ({ topic, subtopics, aggregate }) => {
        this.topic.set(topic);
        this.subtopics.set(subtopics);
        this.aggregate.set(aggregate);
        this.answers.set({});
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        const message = getApiErrorMessage(err, 'No se pudo cargar el tema.');
        this.error.set(message);
        this.toastService.error('Error al cargar el tema', message);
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
