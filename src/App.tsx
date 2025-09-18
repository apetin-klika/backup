import { useEffect } from 'react';
import { Provider } from 'react-redux';
import { SnackbarProvider, closeSnackbar } from 'notistack';
import { IconButton } from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { ThemeProviderWrapper } from './theme';
import { AppRouter } from './components/AppRouter';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { PageLoadingBar } from './components/common/Loading';
import { useAuth } from './hooks/useAuth';
import store from './store';
import './i18n';
import { BreadcrumbProvider } from './contexts/BreadcrumbContext';

const AppContent = () => {
  const { initializeAuth, isLoading } = useAuth();

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  return (
    <>
      <PageLoadingBar isLoading={isLoading} />
      <AppRouter />
    </>
  );
};

function App() {
  return (
    <Provider store={store}>
      <ErrorBoundary>
        <ThemeProviderWrapper>
          <SnackbarProvider
            maxSnack={5}
            anchorOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
            dense
            preventDuplicate
            action={(snackbarId) => (
              <IconButton size="small" aria-label="close" color="inherit" onClick={() => closeSnackbar(snackbarId)}>
                <CloseIcon fontSize="small" />
              </IconButton>
            )}
          >
            <BreadcrumbProvider>
              <AppContent />
            </BreadcrumbProvider>
          </SnackbarProvider>
        </ThemeProviderWrapper>
      </ErrorBoundary>
    </Provider>
  );
}

export default App;
