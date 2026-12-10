import { registerOffline } from '../offline/register.ts';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { TeacherNotes } from './TeacherNotes.tsx';
import './teacher.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TeacherNotes />
  </StrictMode>,
);

registerOffline('../sw.js');
