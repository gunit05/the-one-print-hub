import { useEffect, useState } from 'react';

export const useNavigator = () => {
  const [supported, setSupported] = useState<boolean>(false);

  useEffect(() => {
    // Check if WebAPK can be installed
    setSupported(
      'standalone' in window.navigator && 
      (window.navigator.standalone === false) &&
      (window.matchMedia('(display-mode: standalone)').matches || !window.matchMedia)
    );
  }, []);

  const navigateToHomeScreen = () => {
    // For iOS - prompt to add to home screen
    if ((window.navigator as any).standalone === false) {
      // Show prompt
      const prompt = confirm(
        'Add The One Print Hub to your home screen for the best experience?'
      );
      if (prompt) {
        // Redirect to the app store or set up PWA
        window.location.href = window.location.href;
      }
    } else {
      // Already on home screen
      alert('The One Print Hub is already installed on your home screen!');
    }
  };

  return { supported, navigateToHomeScreen };
};