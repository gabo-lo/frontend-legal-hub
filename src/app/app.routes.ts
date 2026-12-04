import { Routes } from '@angular/router';
import { authGuard } from '@core/auth';
import { pendingChangesGuard } from './core/guards/pending-changes.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./core/layout/layout').then((m) => m.Layout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Inicio | LegalHub',
        loadComponent: () => import('./features/home/home').then((m) => m.Home),
      },
      {
        path: 'enciclopedia',
        title: 'Enciclopedia | LegalHub',
        loadComponent: () =>
          import('./features/public/encyclopedia/encyclopedia').then((m) => m.Encyclopedia),
      },
      {
        path: 'enciclopedia/units/:unitId',
        title: 'Unidad | LegalHub',
        loadComponent: () =>
          import('./features/public/unit-detail/unit-detail').then((m) => m.UnitDetail),
      },
      {
        path: 'enciclopedia/topics/:topicId',
        title: 'Tema | LegalHub',
        loadComponent: () =>
          import('./features/public/topic-view/topic-view').then((m) => m.TopicView),
      },
      {
        path: 'enciclopedia/subtopics/:subtopicId',
        title: 'Subtema | LegalHub',
        loadComponent: () =>
          import('./features/public/subtopic-view/subtopic-view').then((m) => m.SubtopicView),
      },
      {
        path: 'admin/login',
        title: 'Admin Login | LegalHub',
        canDeactivate: [pendingChangesGuard],
        loadComponent: () => import('./features/admin/login/login').then((m) => m.AdminLogin),
      },
      {
        path: 'admin',
        canActivate: [authGuard],
        loadComponent: () => import('./features/admin/admin-shell').then((m) => m.AdminShell),
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'units' },
          {
            path: 'units',
            title: 'Unidades | Admin',
            canDeactivate: [pendingChangesGuard],
            loadComponent: () =>
              import('./features/admin/units/units-admin').then((m) => m.UnitsAdmin),
          },
          {
            path: 'topics',
            title: 'Temas | Admin',
            canDeactivate: [pendingChangesGuard],
            loadComponent: () =>
              import('./features/admin/topics/topics-admin').then((m) => m.TopicsAdmin),
          },
          {
            path: 'subtopics',
            title: 'Subtemas | Admin',
            canDeactivate: [pendingChangesGuard],
            loadComponent: () =>
              import('./features/admin/subtopics/subtopics-admin').then((m) => m.SubtopicsAdmin),
          },
          {
            path: 'content',
            title: 'Contenido | Admin',
            canDeactivate: [pendingChangesGuard],
            loadComponent: () =>
              import('./features/admin/content/content-admin').then((m) => m.ContentAdmin),
          },
          {
            path: 'cards',
            title: 'Tarjetas | Admin',
            canDeactivate: [pendingChangesGuard],
            loadComponent: () =>
              import('./features/admin/cards/cards-admin').then((m) => m.CardsAdmin),
          },
          {
            path: 'questions',
            title: 'Preguntas | Admin',
            canDeactivate: [pendingChangesGuard],
            loadComponent: () =>
              import('./features/admin/questions/questions-admin').then((m) => m.QuestionsAdmin),
          },
        ],
      },
      {
        path: 'temas',
        title: 'Temas | LegalHub',
        loadComponent: () =>
          import('./features/public/encyclopedia/encyclopedia').then((m) => m.Encyclopedia),
      },
      {
        path: 'quiz/general',
        title: 'Quiz general | LegalHub',
        loadComponent: () =>
          import('./features/placeholder/placeholder').then((m) => m.Placeholder),
        data: { title: 'Quiz general', icon: 'checklist' },
      },
      {
        path: 'quiz',
        title: 'Quiz | LegalHub',
        loadComponent: () =>
          import('./features/placeholder/placeholder').then((m) => m.Placeholder),
        data: { title: 'Quiz', icon: 'quiz' },
      },
      {
        path: '**',
        redirectTo: '',
      },
    ],
  },
];
