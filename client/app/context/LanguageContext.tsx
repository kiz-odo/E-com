'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

type Lang = 'en' | 'si';

interface LanguageContextType {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string, siText?: string) => string;
}

const translations: Record<string, Record<Lang, string>> = {
  "nav.home": { en: "Home", si: "මුල් පිටුව" },
  "nav.products": { en: "Products", si: "නිෂ්පාදන" },
  "nav.categories": { en: "Categories", si: "කාණ්ඩ" },
  "nav.deals": { en: "Deals", si: "දීමනා" },
  "nav.cart": { en: "Cart", si: "කරත්තය" },
  "nav.profile": { en: "Profile", si: "පැතිකඩ" },
  "auth.login": { en: "Login", si: "පිවිසෙන්න" },
  "auth.register": { en: "Register", si: "ලියාපදිංචි වන්න" },
  "auth.logout": { en: "Logout", si: "ඉවත් වන්න" },
  "auth.email": { en: "Email", si: "විද්‍යුත් තැපෑල" },
  "auth.password": { en: "Password", si: "මුරපදය" },
  "cart.empty": { en: "Your cart is empty", si: "ඔබේ කරත්තය හිස්ය" },
  "cart.total": { en: "Total", si: "එකතුව" },
  "cart.subtotal": { en: "Subtotal", si: "අනු එකතුව" },
  "cart.checkout": { en: "Proceed to Checkout", si: "මිලදී ගන්න" },
  "checkout.delivery": { en: "Delivery Details", si: "බෙදාහැරීමේ තොරතුරු" },
  "checkout.payment": { en: "Payment Method", si: "ගෙවීමේ ක්‍රමය" },
  "checkout.confirm": { en: "Confirm Order", si: "ඇණවුම තහවුරු කරන්න" },
  "product.add_to_cart": { en: "Add to Cart", si: "කරත්තයට එක් කරන්න" },
  "product.out_of_stock": { en: "Out of Stock", si: "තොග අවසන්" },
  "product.organic": { en: "Organic", si: "කාබනික" },
  "product.reviews": { en: "Reviews", si: "සමාලෝචන" },
  "product.related": { en: "Related Products", si: "ආශ්‍රිත නිෂ්පාදන" },
  "profile.orders": { en: "My Orders", si: "මගේ ඇණවුම්" },
  "profile.wishlist": { en: "Wishlist", si: "කැමති ලැයිස්තුව" },
  "profile.addresses": { en: "Saved Addresses", si: "ලිපින" },
  "profile.settings": { en: "Settings", si: "සැකසුම්" },
  "common.save": { en: "Save", si: "සුරකින්න" },
  "common.cancel": { en: "Cancel", si: "අවලංගු කරන්න" },
  "common.edit": { en: "Edit", si: "සංස්කරණය කරන්න" },
  "common.delete": { en: "Delete", si: "මකන්න" },
  "common.search": { en: "Search...", si: "සොයන්න..." },
  "common.loading": { en: "Loading...", si: "පූරණය වෙමින්..." },
  "common.success": { en: "Success", si: "සාර්ථකයි" },
  "common.error": { en: "Error", si: "දෝෂයකි" },
  "common.no_results": { en: "No results found", si: "ප්‍රතිඵල හමු නොවීය" },
  "word.fresh": { en: "Fresh", si: "නැවුම්" },
  "word.vegetables": { en: "Vegetables", si: "එළවළු" },
  "word.fruits": { en: "Fruits", si: "පළතුරු" },
  "word.delivery": { en: "Delivery", si: "බෙදාහැරීම" },
  "word.quality": { en: "Quality", si: "ගුණාත්මක" }
};

const LanguageContext = createContext<LanguageContextType>({} as LanguageContextType);

export const LanguageProvider = ({ children }: { children: React.ReactNode }) => {
  const [lang, setLangState] = useState<Lang>('en');

  useEffect(() => {
    const saved = localStorage.getItem('preferredLang') as Lang;
    if (saved === 'en' || saved === 'si') {
      setLangState(saved);
    }
  }, []);

  const setLang = (newLang: Lang) => {
    setLangState(newLang);
    localStorage.setItem('preferredLang', newLang);
  };

  const t = (key: string, siText?: string): string => {
    const mapped = translations[key];
    if (mapped) {
      return mapped[lang];
    }

    if (siText) {
      return lang === 'si' ? siText : key;
    }

    return key;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
