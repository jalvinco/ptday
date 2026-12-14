import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { BookPage } from './pages/BookPage';
import { FaqsPage } from './pages/FaqsPage';
import { PortalPage } from './pages/PortalPage';

export function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<BookPage />} />
          <Route path="/portal" element={<PortalPage />} />
          <Route path="/faqs" element={<FaqsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
