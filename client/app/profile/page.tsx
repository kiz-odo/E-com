'use client';

import React, { useState } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import { useLanguage } from '@/app/context/LanguageContext';
import api from '@/app/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function ProfileSettingsPage() {
  const { user, updateProfile } = useAuth();
  const { t, lang, setLang } = useLanguage();
  const [loading, setLoading] = useState(false);
  
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');

  const handleUpdate = async () => {
    try {
      setLoading(true);
      await updateProfile({ name, phone });
      alert(t('common.success'));
    } catch (e: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) {
      alert(e.message || t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold">{t('profile.settings')}</h2>
      
      <div className="space-y-4 max-w-md">
        <div className="space-y-2">
          <Label>Name</Label>
          <Input value={name} onChange={e => setName(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Phone</Label>
          <Input value={phone} onChange={e => setPhone(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Email</Label>
          <Input value={user?.email || ''} disabled />
        </div>
        <div className="space-y-2">
          <Label>Preferred Language</Label>
          <select 
            className="w-full border rounded-md p-2"
            value={lang} 
            onChange={(e) => setLang(e.target.value as any)}
          >
            <option value="en">English</option>
            <option value="si">සිංහල</option>
          </select>
        </div>
        <Button onClick={handleUpdate} disabled={loading} className="bg-fresh">
          {loading ? t('common.loading') : t('common.save')}
        </Button>
      </div>
      
      <div className="pt-6 border-t">
        <h3 className="text-xl font-bold mb-4">Loyalty Points</h3>
        <p className="text-2xl font-bold text-primary">{user?.loyaltyPoints || 0} Points</p>
      </div>

      <div className="pt-6 border-t">
        <h3 className="text-xl font-bold mb-4">{t('profile.addresses')}</h3>
        {user?.addresses?.map((a: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) => (
          <div key={a.id} className="p-4 border rounded relative mb-4 flex justify-between">
            <div>
              <h4 className="font-bold">{a.label}</h4>
              <p>{a.addressLine1}, {a.city}</p>
            </div>
            <Button variant="ghost" className="text-sm">Edit</Button>
          </div>
        ))}
        {(!user?.addresses || user.addresses.length === 0) && (
          <p className="text-muted-foreground mb-4">No addresses saved.</p>
        )}
        <Button variant="outline">Add New Address</Button>
      </div>
    </div>
  );
}
