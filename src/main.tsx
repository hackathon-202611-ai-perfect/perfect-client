/* 앱 엔트리: 라우트 정의. 페이지는 지연 로딩 (Phaser는 /office 에서만 내려받음) */
import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './checklist/AuthContext';
import { AuthGuard } from './checklist/AuthGuard';
import './styles.css';

const HomePage = lazy(() => import('./pages/HomePage'));
const EditorPage = lazy(() => import('./pages/EditorPage'));
const JoinPage = lazy(() => import('./pages/JoinPage'));
const OfficePage = lazy(() => import('./pages/OfficePage'));
const CustomizePage = lazy(() => import('./pages/CustomizePage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AuthGuard>
          <Suspense fallback={null}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/editor" element={<EditorPage />} />
              <Route path="/editor/:mapId" element={<EditorPage />} />
              <Route path="/join/:mapId" element={<JoinPage />} />
              <Route path="/customize" element={<CustomizePage />} />
              <Route path="/office/:mapId" element={<OfficePage />} />
              <Route path="/reports" element={<ReportsPage />} />
            </Routes>
          </Suspense>
        </AuthGuard>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
