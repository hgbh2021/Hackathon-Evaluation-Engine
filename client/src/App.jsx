import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import HackathonPage from './pages/HackathonPage';
import StartupPage from './pages/StartupPage';

function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/hackathon" element={<HackathonPage />} />
        <Route path="/startup" element={<StartupPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
