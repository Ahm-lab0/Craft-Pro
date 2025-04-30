'use client';

import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Globe } from 'lucide-react'; // Using Globe icon

const LanguageSwitcher = () => {
  const { i18n } = useTranslation();

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
    // Optionally: Persist language preference (e.g., in localStorage or user settings)
    // localStorage.setItem('preferredLanguage', lng);
  };

  // Get current language for display, handle potential loading/undefined states
  const currentLanguage = i18n.language || 'en'; // Default to 'en'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Change language">
           <Globe className="h-[1.2rem] w-[1.2rem]" />
          {/* Optional: Display current language code */}
          {/* <span className="ml-1 text-xs uppercase">{currentLanguage}</span> */}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={() => changeLanguage('en')}
          disabled={currentLanguage === 'en'}
          aria-current={currentLanguage === 'en' ? 'page' : undefined}
        >
          English
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => changeLanguage('es')}
          disabled={currentLanguage === 'es'}
           aria-current={currentLanguage === 'es' ? 'page' : undefined}
        >
          Español
        </DropdownMenuItem>
        {/* Add more languages here as needed */}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default LanguageSwitcher;
