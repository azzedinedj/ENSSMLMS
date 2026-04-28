import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';

// Student pages
import StudentPortal from './pages/student/StudentPortal';
import SpecialtyPage from './pages/student/SpecialtyPage';
import CourseDetail from './pages/student/CourseDetail';
import QuizPage from './pages/student/QuizPage';

// Teacher pages
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import ManageCourse from './pages/teacher/ManageCourse';
import ManageQuiz from './pages/teacher/ManageQuiz';

import { isSupabaseConfigured } from './lib/supabase';
import './App.css';

export default function App() {
  return (
    <div className="page">
      <Navbar />
      {!isSupabaseConfigured() && (
        <div style={{
          position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 200,
          background: 'linear-gradient(90deg, #92400e, #78350f)',
          borderTop: '1px solid #f59e0b',
          padding: '10px 24px',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px',
          fontSize: '13px', color: '#fef3c7'
        }}>
          ⚠️ <strong>Configuration requise:</strong> Ajoutez vos clés Supabase dans le fichier
          <code style={{ background: 'rgba(0,0,0,0.3)', padding: '2px 6px', borderRadius: '4px' }}>.env</code>
        </div>
      )}
      <main style={{ flex: 1, paddingTop: '70px' }}>
        <Routes>
          {/* Home */}
          <Route path="/" element={<Home />} />

          {/* ===== STUDENT ROUTES ===== */}
          <Route path="/student" element={<StudentPortal />} />
          <Route path="/student/:specialtyId" element={<SpecialtyPage />} />
          <Route path="/student/:specialtyId/course/:courseId" element={<CourseDetail />} />
          <Route path="/student/:specialtyId/course/:courseId/quiz/:quizId" element={<QuizPage />} />

          {/* ===== TEACHER ROUTES ===== */}
          <Route path="/teacher" element={<TeacherDashboard />} />
          <Route path="/teacher/courses/:courseId" element={<ManageCourse />} />
          <Route path="/teacher/courses/:courseId/quiz/:quizId" element={<ManageQuiz />} />

          {/* Legacy redirect */}
          <Route path="/courses" element={<Navigate to="/student" />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  );
}
