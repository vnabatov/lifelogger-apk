import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter as Router } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import App from './App';
import { store } from './redux/store';
import './App.scss';

const theme = createTheme({
  typography: {
    fontFamily: ['Open Sans', 'Arial', 'sans-serif'].join(',')
  },
  palette: {
    primary: {
      main: '#007ea7'
    },
    secondary: {
      main: '#003459'
    }
  }
});

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
root.render(
  <Provider store={store}>
    <Router>
      <ThemeProvider theme={theme}>
        <App />
      </ThemeProvider>
    </Router>
  </Provider>
);
