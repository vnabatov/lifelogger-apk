import { CssBaseline } from '@mui/material';
import { Route, Routes } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';

import CV from './pages/CV';
import Layout from './components/Layout/Layout';
import 'react-toastify/dist/ReactToastify.css';
import PersonalData from './pages/PersonalData';

function App() {
  return (
    <>
      <CssBaseline />
      <ToastContainer />
      <Routes>
        <Route element={<Layout />}>
          <Route>
            <Route index element={<PersonalData />} />
          </Route>
        </Route>
        <Route path="/me" element={<CV />} />
      </Routes>
    </>
  );
}

export default App;
