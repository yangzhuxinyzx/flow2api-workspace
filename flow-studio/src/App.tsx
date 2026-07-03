import { useState } from 'react';
import Landing from './components/Landing';
import Workbench from './components/Workbench';

export default function App() {
  const [view, setView] = useState<'landing' | 'workbench'>('landing');
  if (view === 'landing') {
    return <Landing onEnter={() => setView('workbench')} />;
  }
  return <Workbench onBack={() => setView('landing')} />;
}
