import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import FeedbackCenter from './components/FeedbackCenter';
import AppRoutes from './routes/AppRoutes';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes /><FeedbackCenter />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
