'use client'

import { useLanguage } from '@/app/context/LanguageContext'

export default function PrivacyPolicyPage() {
    const { t } = useLanguage()

    return (
        <div className="container mx-auto px-4 py-12 max-w-4xl pt-24">
            <h1 className="text-3xl font-bold mb-8">
                {t('Privacy Policy', 'රහස්‍යතා ප්‍රතිපත්තිය')}
            </h1>
            
            <div className="prose prose-sm sm:prose-base dark:prose-invert max-w-none space-y-6 text-muted-foreground">
                <section>
                    <h2 className="text-xl font-semibold text-foreground mb-3">{t('Information Collection', 'තොරතුරු එකතු කිරීම')}</h2>
                    <p>{t('We collect information you provide directly to us when creating an account, making a purchase, or contacting customer support. This may include your name, email, phone number, and delivery address.', 'ගිණුමක් සෑදීමේදී, මිලදී ගැනීමක් කිරීමේදී තොරතුරු අපි එකතු කරමු. මෙයට ඔබගේ නම, ඊමේල්, දුරකථන අංකය සහ බෙදා හැරීමේ ලිපිනය ඇතුළත් විය හැක.')}</p>
                </section>

                <section>
                    <h2 className="text-xl font-semibold text-foreground mb-3">{t('Use of Information', 'තොරතුරු භාවිතය')}</h2>
                    <p>{t('We use the information we collect to process your orders, communicate with you about your account and purchases, and improve our services.', 'අප එකතු කරන තොරතුරු ඔබගේ ඇණවුම් සැකසීමට, ඔබගේ ගිණුම පිළිබඳව ඔබ සමඟ සන්නිවේදනය කිරීමට සහ අපගේ සේවාවන් වැඩිදියුණු කිරීමට භාවිතා කරමු.')}</p>
                </section>

                <section>
                    <h2 className="text-xl font-semibold text-foreground mb-3">{t('Information Sharing', 'තොරතුරු බෙදාගැනීම')}</h2>
                    <p>{t('We do not sell your personal information. We may share your information with trusted third-party service providers who assist us in operating our website and fulfilling your orders (e.g., delivery partners).', 'අපි ඔබේ පුද්ගලික තොරතුරු විකුණන්නේ නැත. අපගේ වෙබ් අඩවිය ක්‍රියාත්මක කිරීමට සහ ඔබගේ ඇණවුම් ඉටු කිරීමට සහාය වන තෙවන පාර්ශවීය සේවා සපයන්නන් (උදා, බෙදාහැරීමේ හවුල්කරුවන්) සමඟ අපි ඔබේ තොරතුරු බෙදා ගත හැක.')}</p>
                </section>

                <section>
                    <h2 className="text-xl font-semibold text-foreground mb-3">{t('Data Security', 'දත්ත ආරක්ෂාව')}</h2>
                    <p>{t('We implement sensible security measures to protect your personal information. However, no method of transmission over the Internet or electronic storage is 100% secure.', 'ඔබගේ පුද්ගලික තොරතුරු ආරක්ෂා කිරීම සඳහා අපි සංවේදී ආරක්ෂක පියවරයන් ක්‍රියාත්මක කරමු.')}</p>
                </section>
                
                <p className="text-sm pt-8 border-t border-border/50">
                    {t('Last updated: March 2026', 'අවසන් වරට යාවත්කාලීන කරන ලද්දේ: 2026 මාර්තු')}
                </p>
            </div>
        </div>
    )
}
