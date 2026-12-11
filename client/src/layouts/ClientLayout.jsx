import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';

export default function ClientLayout() {
  const { pathname } = useLocation();
  // The home page is full-bleed with the header floating over the hero photo.
  const isHome = pathname === '/';

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className={isHome ? 'page site site-home' : 'page site'}>
      <Header />
      <main className={isHome ? 'main' : 'container main'}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
