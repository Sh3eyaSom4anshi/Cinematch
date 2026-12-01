import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';

// Code-split secondary routes to minimize initial JS payload
const MovieDetailsPage = lazy(() =>
  import('./pages/MovieDetailsPage').then((m) => ({ default: m.MovieDetailsPage }))
);
const PersonalizedDashboardPage = lazy(() =>
  import('./pages/PersonalizedDashboardPage').then((m) => ({ default: m.PersonalizedDashboardPage }))
);
const RecommendationsPage = lazy(() =>
  import('./pages/RecommendationsPage').then((m) => ({ default: m.RecommendationsPage }))
);
const AboutUsPage = lazy(() =>
  import('./pages/AboutUsPage').then((m) => ({ default: m.AboutUsPage }))
);
const ContactUsPage = lazy(() =>
  import('./pages/ContactUsPage').then((m) => ({ default: m.ContactUsPage }))
);
const MoodContextPage = lazy(() =>
  import('./pages/MoodContextPage').then((m) => ({ default: m.MoodContextPage }))
);
const WatchlistPage = lazy(() =>
  import('./pages/WatchlistPage').then((m) => ({ default: m.WatchlistPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);

const PageLoader = () => (
  <div className="container" style={{ padding: '4rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
    Loading CineMatch...
  </div>
);

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <div className="app-layout">
            <Navbar />
            <main className="main-content">
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/movie/:id" element={<MovieDetailsPage />} />
                  <Route path="/dashboard" element={<PersonalizedDashboardPage />} />
                  <Route path="/recommendations" element={<RecommendationsPage />} />
                  <Route path="/search" element={<RecommendationsPage />} />
                  <Route path="/about" element={<AboutUsPage />} />
                  <Route path="/analytics" element={<Navigate to="/about" replace />} />
                  <Route path="/academic" element={<Navigate to="/about" replace />} />
                  <Route path="/academic-insights" element={<Navigate to="/about" replace />} />
                  <Route path="/contact" element={<ContactUsPage />} />
                  <Route path="/contact-us" element={<Navigate to="/contact" replace />} />
                  <Route path="/mood" element={<MoodContextPage />} />
                  <Route path="/mood-context" element={<MoodContextPage />} />
                  <Route path="/watchlist" element={<WatchlistPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="*" element={<HomePage />} />
                </Routes>
              </Suspense>
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
