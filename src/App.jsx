import React, { useEffect, useState } from 'react';
import Layout from './components/Layout';
import LandingHub from './components/LandingHub';
import TrackerApp from './components/tracker/TrackerApp';
import StakeholdersApp from './components/stakeholders/StakeholdersApp';
import { fetchHealth } from './utils/apiClient';

function resolveRoute(pathname) {
  if (pathname.startsWith('/tracker')) return 'tracker';
  if (pathname.startsWith('/stakeholders')) return 'stakeholders';
  return 'hub';
}

export default function App() {
  const [route, setRoute] = useState(() => resolveRoute(window.location.pathname));
  const [health, setHealth] = useState({ geminiConfigured: false, mode: 'checking', model: 'gemini-2.5-flash' });

  useEffect(() => {
    const onPop = () => setRoute(resolveRoute(window.location.pathname));
    window.addEventListener('popstate', onPop);
    fetchHealth().then(setHealth);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (nextRoute) => {
    const path = nextRoute === 'tracker' ? '/tracker' : nextRoute === 'stakeholders' ? '/stakeholders' : '/';
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <Layout route={route} navigate={navigate} health={health}>
      {route === 'hub' && <LandingHub navigate={navigate} health={health} />}
      {route === 'tracker' && <TrackerApp health={health} navigate={navigate} />}
      {route === 'stakeholders' && <StakeholdersApp health={health} navigate={navigate} />}
    </Layout>
  );
}
