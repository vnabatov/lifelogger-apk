import { CssBaseline } from '@mui/material';
import { Route, Routes, BrowserRouter } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import { useEffect } from 'react';

import Layout from './components/Layout/Layout';
import 'react-toastify/dist/ReactToastify.css';
import KVStore from './pages/KVStore';
import Cv from './pages/CV';
import Dr from './pages/DR';
import QuestionGen from './pages/QuestionGen';
import Index from './pages/Index';
import { initializeMobileDatabase } from './services/mobileDatabase';

function App() {
  useEffect(() => {
    // Initialize database when app starts
    const initDB = async () => {
      try {
        await initializeMobileDatabase();
        console.log('App: Database initialized successfully');
      } catch (error) {
        console.error('App: Failed to initialize database:', error);
      }
    };
    
    initDB();
  }, []);

  return (
    <BrowserRouter>
      <CssBaseline />
      <ToastContainer />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/kvStore" element={<KVStore dataPredefined={undefined} onSubmitTest={undefined} />} />
        </Route>
        <Route path="/me" element={<Cv />} />
        <Route path="/" element={<KVStore dataPredefined={undefined} onSubmitTest={undefined} />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
