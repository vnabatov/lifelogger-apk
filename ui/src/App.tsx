import { CssBaseline } from '@mui/material';
import { Route, Routes } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';

import Layout from './components/Layout/Layout';
import 'react-toastify/dist/ReactToastify.css';
import KVStore from './pages/KVStore';
import Cv from './pages/CV';

function App() {
  return (
    <>
      <CssBaseline />
      <ToastContainer />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/kvStore" element={<KVStore dataPredefined={undefined} onSubmitTest={undefined} />} />
        </Route>
        <Route path="/me" element={<Cv />} />
      </Routes>
    </>
  );
}

export default App;
