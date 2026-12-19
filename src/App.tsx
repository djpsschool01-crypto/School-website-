import React from 'react';
import { AppProvider } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { JarvisFab } from './components/JarvisFab';
import { ToastContainer } from './components/ToastContainer';
import { useHashRoute } from './hooks/useHashRoute';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { GalleryPage } from './pages/GalleryPage';
import { UpdatesPage } from './pages/UpdatesPage';
import { AdmissionPage } from './pages/AdmissionPage';
import { MandatoryDisclosurePage } from './pages/MandatoryDisclosurePage';
import { ViewDocumentPage } from './pages/ViewDocumentPage';
import { AcademicArchivePage } from './pages/AcademicArchivePage';
import { EbookPage } from './pages/EbookPage';
import { PortalLauncherPage } from './pages/PortalLauncherPage';
import { ContactPage } from './pages/ContactPage';
import { JarvisPage } from './pages/JarvisPage';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';

const AppRouter: React.FC = () => {
  const { route, params, navigate } = useHashRoute();
  const isDashboard = route === '/dashboard';

  const renderPage = () => {
    switch (route) {
      case '/':
        return <HomePage navigate={navigate} />;
      case '/about':
        return <AboutPage navigate={navigate} />;
      case '/gallery':
        return <GalleryPage navigate={navigate} />;
      case '/updates':
        return <UpdatesPage navigate={navigate} />;
      case '/admission':
        return <AdmissionPage navigate={navigate} />;
      case '/mandatory-disclosure':
        return <MandatoryDisclosurePage navigate={navigate} />;
      case '/view-document':
        return <ViewDocumentPage docId={params.get('id')} navigate={navigate} />;
      case '/papers':
        return <AcademicArchivePage mode="papers" navigate={navigate} />;
      case '/curricular':
        return <AcademicArchivePage mode="curricular" navigate={navigate} />;
      case '/ebook':
        return <EbookPage navigate={navigate} />;
      case '/digilocker':
        return <PortalLauncherPage portal="digilocker" navigate={navigate} />;
      case '/pariksha':
        return <PortalLauncherPage portal="pariksha" navigate={navigate} />;
      case '/cbse':
        return <PortalLauncherPage portal="cbse" navigate={navigate} />;
      case '/contact':
        return <ContactPage navigate={navigate} />;
      case '/djps-bot':
        return <JarvisPage navigate={navigate} />;
      case '/admin-login':
        return <LoginPage navigate={navigate} initialRole={params.get('role')} />;
      case '/dashboard':
        return <DashboardPage navigate={navigate} />;
      default:
        return <HomePage navigate={navigate} />;
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {!isDashboard && <Navbar route={route} navigate={navigate} />}
      <main className="flex-1">{renderPage()}</main>
      {!isDashboard && route !== '/djps-bot' && <Footer navigate={navigate} />}
      <JarvisFab route={route} navigate={navigate} />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}
