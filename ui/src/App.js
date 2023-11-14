import { CssBaseline } from '@mui/material';
import { Route, Routes, BrowserRouter } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';

import Layout from './components/Layout/Layout';
import 'react-toastify/dist/ReactToastify.css';
import KVStore from './pages/KVStore';
import Cv from './pages/CV';
import Dr from './pages/DR';
import QuestionGen from './pages/QuestionGen';
import Index from './pages/Index';

function App() {
  return (
    <BrowserRouter>
      <CssBaseline />
      <ToastContainer />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/kvStore" element={<KVStore dataPredefined={undefined} onSubmitTest={undefined} />} />
        </Route>
        <Route path="/me" element={<Cv />} />
        <Route path="/questions" element={<QuestionGen />} />
        <Route path="/" element={<Index />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
