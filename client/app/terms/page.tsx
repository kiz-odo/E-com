'use client'

import { useLanguage } from '@/app/context/LanguageContext'

export default function TermsPage() {
    const { t } = useLanguage()

    return (
        <div className="container mx-auto px-4 py-12 max-w-4xl pt-24">
            <h1 className="text-3xl font-bold mb-8">
                {t('Terms of Service', 'සේවා කොන්දේසි')}
            </h1>
            
            <div className="prose prose-sm sm:prose-base dark:prose-invert max-w-none space-y-6 text-muted-foreground">
                <section>
                    <h2 className="text-xl font-semibold text-foreground mb-3">{t('1. Introduction', '1. හැඳින්වීම')}</h2>
                    <p>{t('Welcome to Veggie E-Commerce. By using our website and services, you agree to comply with and be bound by the following terms and conditions.', 'අපගේ වෙබ් අඩවිය සහ සේවාවන් භාවිතා කිරීමෙන්, පහත සඳහන් නියමයන් සහ කොන්දේසි වලට යටත් වීමට ඔබ එකඟ වේ.')}</p>
                </section>

                <section>
                    <h2 className="text-xl font-semibold text-foreground mb-3">{t('2. Ordering & Delivery', '2. ඇණවුම් කිරීම සහ බෙදා හැරීම')}</h2>
                    <p>{t('We strive to deliver fresh products as described. Delivery times depend on your location. We reserve the right to modify or cancel orders if necessary.', 'විස්තර කර ඇති පරිදි නැවුම් නිෂ්පාදන ලබා දීමට අපි උත්සාහ කරමු. බෙදා හැරීමේ වේලාවන් ඔබගේ ස්ථානය මත රඳා පවතී.')}</p>
                </section>

                <section>
                    <h2 className="text-xl font-semibold text-foreground mb-3">{t('3. User Accounts', '3. පරිශීලක ගිණුම්')}</h2>
                    <p>{t('You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account.', 'ඔබගේ ගිණුමේ අක්තපත්‍ර රහසිගතව තබාගැනීම සහ ඔබගේ ගිණුම යටතේ සිදුවන සියලුම ක්‍රියාකාරකම් සඳහා ඔබ වගකිව යුතුය.')}</p>
                </section>

                <section>
                    <h2 className="text-xl font-semibold text-foreground mb-3">{t('4. Product Information', '4. නිෂ්පාදන තොරතුරු')}</h2>
                    <p>{t('While we make every effort to ensure product details and prices are accurate, errors may occur. We reserve the right to correct any errors and change prices without prior notice.', 'නිෂ්පාදන තොරතුරු සහ මිල ගණන් නිවැරදි බව සහතික කිරීමට අපි සෑම උත්සාහයක්ම ගන්නා අතරම, දෝෂ ඇතිවිය හැක.')}</p>
                </section>

                <section>
                    <h2 className="text-xl font-semibold text-foreground mb-3">{t('5. Returns and Refunds', '5. ප්‍රතිලාභ සහ මුදල් ආපසු ගෙවීම')}</h2>
                    <p>{t('If you are not satisfied with your purchase, please contact our support team within 24 hours of delivery. Refunds will be processed according to our refund policy.', 'ඔබගේ මිලදී ගැනීම පිළිබඳව ඔබ සෑහීමකට පත් නොවන්නේ නම්, කරුණාකර භාණ්ඩ ලැබී පැය 24ක් ඇතුළත අපගේ සහාය කණ්ඩායම අමතන්න.')}</p>
                </section>
                
                <p className="text-sm pt-8 border-t border-border/50">
                    {t('Last updated: March 2026', 'අවසන් වරට යාවත්කාලීන කරන ලද්දේ: 2026 මාර්තු')}
                </p>
            </div>
        </div>
    )
}
