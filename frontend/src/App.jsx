import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { MovieDetailsPage } from './pages/MovieDetailsPage';
import { PersonalizedDashboardPage } from './pages/PersonalizedDashboardPage';
import { RecommendationsPage } from './pages/RecommendationsPage';
import { AboutUsPage } from './pages/AboutUsPage';
import { ContactUsPage } from './pages/ContactUsPage';
import { MoodContextPage } from './pages/MoodContextPage';
import { WatchlistPage } from './pages/WatchlistPage';
import { ProfilePage } from './pages/ProfilePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <div className="app-layout">
            <Navbar />
            <main className="main-content">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/movie/:id" element={<MovieDetailsPage />} />
                <Route path="/dashboard" element={<PersonalizedDashboardPage />} />
                <Route path="/recommendations" element={<RecommendationsPage />} />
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
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
