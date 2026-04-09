'use client';

import { useEffect, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { useLanguage } from '@/app/context/LanguageContext';
import api from '@/app/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface DeliverySettings {
  deliveryFee: number;
  freeDeliveryThreshold: number;
}

export default function AdminDeliveryPage() {
  const [settings, setSettings] = useState<DeliverySettings>({ deliveryFee: 250, freeDeliveryThreshold: 3000 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    const loadSettings = async () => {
      const res = await api.get<DeliverySettings>('/delivery/settings');
      if (res.data) setSettings(res.data);
      setLoading(false);
    };
    loadSettings();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    await api.put('/delivery/settings', {
      deliveryFee: Number(settings.deliveryFee),
      freeDeliveryThreshold: Number(settings.freeDeliveryThreshold)
    });
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold">{t('Delivery Settings', 'බෙදාහැරීමේ සැකසුම්')}</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {t('Configure global delivery rules and fees', 'ගෝලීය බෙදාහැරීමේ නීති සහ ගාස්තු වින්‍යාස කරන්න')}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pricing Rules</CardTitle>
          <CardDescription>Set the base delivery fee and the threshold for free delivery.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="deliveryFee">Standard Delivery Fee (Rs.)</Label>
            <Input
              id="deliveryFee"
              type="number"
              value={settings.deliveryFee}
              onChange={(e) => setSettings({ ...settings, deliveryFee: Number(e.target.value) })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="freeThreshold">Free Delivery Threshold (Rs.)</Label>
            <Input
              id="freeThreshold"
              type="number"
              value={settings.freeDeliveryThreshold}
              onChange={(e) => setSettings({ ...settings, freeDeliveryThreshold: Number(e.target.value) })}
            />
            <p className="text-xs text-muted-foreground">Orders above this amount will have free delivery.</p>
          </div>

          <Button onClick={handleSave} disabled={saving} className="w-full sm:w-auto">
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Save Settings
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
