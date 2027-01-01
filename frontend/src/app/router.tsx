import { Navigate, createBrowserRouter } from 'react-router';
import { AppShell } from '../components/layout/AppShell';
import { OnboardedRoute, ProtectedRoute, PublicOnlyRoute } from './guards';
import { LandingPage } from '../pages/LandingPage';
import {
  AuthCallbackPage,
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
} from '../pages/AuthPages';
import { OnboardingPage } from '../pages/OnboardingPage';
import { DashboardPage } from '../pages/DashboardPage';
import {
  CourseDetailPage,
  VocabularyLibraryPage,
  WordDetailPage,
} from '../pages/VocabularyPages';
import { LearnSessionPage, ReviewSessionPage } from '../pages/SessionPages';
import {
  ListeningWorkspacePage,
  PracticeHubPage,
  ReadingWorkspacePage,
  SpeakingComingSoonPage,
  WritingWorkspacePage,
} from '../pages/PracticePages';
import { RankingPage } from '../pages/RankingPage';
import { ProfilePage } from '../pages/ProfilePage';
import {
  ChallengeHubPage,
  ChallengeMatchPage,
  ChallengeRoomPage,
} from '../pages/ChallengePages';
import { SettingsPage } from '../pages/SettingsPage';
import { NotFoundPage } from '../pages/NotFoundPage';

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  { path: '/auth/callback', element: <AuthCallbackPage /> },
  {
    element: <PublicOnlyRoute />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [{ path: '/onboarding', element: <OnboardingPage /> }],
  },
  {
    element: <OnboardedRoute />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/app', element: <Navigate to="/app/dashboard" replace /> },
          { path: '/app/dashboard', element: <DashboardPage /> },
          { path: '/app/vocabulary', element: <VocabularyLibraryPage /> },
          { path: '/app/vocabulary/:courseId', element: <CourseDetailPage /> },
          { path: '/app/vocabulary/word/:wordId', element: <WordDetailPage /> },
          { path: '/app/practice', element: <PracticeHubPage /> },
          { path: '/app/practice/speaking', element: <SpeakingComingSoonPage /> },
          { path: '/app/ranking', element: <RankingPage /> },
          { path: '/app/profile', element: <ProfilePage /> },
          { path: '/app/profile/:userId', element: <ProfilePage /> },
          { path: '/app/challenge', element: <ChallengeHubPage /> },
          { path: '/app/settings', element: <Navigate to="/app/settings/goal" replace /> },
          { path: '/app/settings/profile', element: <Navigate to="/app/profile" replace /> },
          { path: '/app/settings/:tab', element: <SettingsPage /> },
        ],
      },
      // Focus Layouts (hide sidebar)
      { path: '/app/learn/:sessionId', element: <LearnSessionPage /> },
      { path: '/app/review', element: <ReviewSessionPage /> },
      { path: '/app/practice/reading/:id', element: <ReadingWorkspacePage /> },
      { path: '/app/practice/listening/:id', element: <ListeningWorkspacePage /> },
      { path: '/app/practice/writing/:id', element: <WritingWorkspacePage /> },
      { path: '/app/challenge/room/:code', element: <ChallengeRoomPage /> },
      { path: '/app/challenge/match/:id', element: <ChallengeMatchPage /> },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]);
