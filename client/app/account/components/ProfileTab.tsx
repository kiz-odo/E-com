'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut, MapPin, Plus } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { useAuth } from '@/app/context/AuthContext'
import { useLanguage } from '@/app/context/LanguageContext'
import type { Address as UserAddress } from '@/app/types'

export function ProfileTab() {
    const { t } = useLanguage()
    const { user, updateProfile, logout } = useAuth()
    const router = useRouter()

    const [profileName, setProfileName] = useState('')
    const [profilePhone, setProfilePhone] = useState('')
    const [profileEmail, setProfileEmail] = useState('')
    const [profileSaving, setProfileSaving] = useState(false)

    const [showAddAddress, setShowAddAddress] = useState(false)
    const [newAddress, setNewAddress] = useState({
        label: '',
        addressLine1: '',
        addressLine2: '',
        city: '',
        postalCode: '',
    })

    useEffect(() => {
        if (user) {
            setProfileName(user.name || '')
            setProfilePhone(user.phone || '')
            setProfileEmail(user.email || '')
        }
    }, [user])

    const handleSaveProfile = async () => {
        setProfileSaving(true)
        try {
            await updateProfile({
                name: profileName,
                phone: profilePhone,
                email: profileEmail,
            })
        } catch {
            // handled by context
        }
        setProfileSaving(false)
    }

    const handleAddAddress = async () => {
        if (!newAddress.label || !newAddress.addressLine1 || !newAddress.city || !newAddress.postalCode) return
        const updatedAddresses: UserAddress[] = [
            ...(user?.addresses || []),
            {
                id: `addr-${Date.now()}`,
                label: newAddress.label,
                addressLine1: newAddress.addressLine1,
                addressLine2: newAddress.addressLine2 || undefined,
                city: newAddress.city,
                postalCode: newAddress.postalCode,
                isDefault: false,
            },
        ]
        await updateProfile({ addresses: updatedAddresses })
        setNewAddress({ label: '', addressLine1: '', addressLine2: '', city: '', postalCode: '' })
        setShowAddAddress(false)
    }

    const handleSignOut = () => {
        logout()
        router.push('/')
    }

    if (!user) return null

    return (
        <div className="space-y-6">
            {/* Profile Settings */}
            <Card>
                <CardHeader>
                    <CardTitle>{t('Profile Settings', 'ප්‍රොෆයිල සැකසුම්')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="profile-name">
                            {t('Full Name', 'සම්පූර්ණ නම')}
                        </Label>
                        <Input
                            id="profile-name"
                            value={profileName}
                            onChange={(e) => setProfileName(e.target.value)}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="profile-phone">
                            {t('Phone', 'දුරකථන')}
                        </Label>
                        <Input
                            id="profile-phone"
                            value={profilePhone}
                            onChange={(e) => setProfilePhone(e.target.value)}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="profile-email">
                            {t('Email', 'ඊමේල්')}
                        </Label>
                        <Input
                            id="profile-email"
                            type="email"
                            value={profileEmail}
                            onChange={(e) => setProfileEmail(e.target.value)}
                        />
                    </div>
                    <Button
                        onClick={handleSaveProfile}
                        disabled={profileSaving}
                    >
                        {profileSaving
                            ? t('Saving...', 'සුරකිමින්...')
                            : t('Save Changes', 'වෙනස්කම් සුරකින්න')}
                    </Button>
                </CardContent>
            </Card>

            {/* Addresses */}
            <Card>
                <CardHeader className="flex-row items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                        <MapPin className="h-5 w-5" />
                        {t('Saved Addresses', 'සුරකින ලිපින')}
                    </CardTitle>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowAddAddress(!showAddAddress)}
                    >
                        <Plus className="h-4 w-4 mr-1" />
                        {t('Add', 'එකතු කරන්න')}
                    </Button>
                </CardHeader>
                <CardContent className="space-y-3">
                    {(!user.addresses || user.addresses.length === 0) && !showAddAddress && (
                        <p className="text-sm text-muted-foreground">
                            {t('No saved addresses', 'සුරැකි ලිපින නොමැත')}
                        </p>
                    )}

                    {user.addresses?.map((addr) => (
                        <div
                            key={addr.id}
                            className="rounded-lg border bg-muted/50 p-4"
                        >
                            <p className="font-semibold text-sm text-foreground">{addr.label}</p>
                            <p className="text-sm text-muted-foreground mt-0.5">
                                {addr.addressLine1}
                                {addr.addressLine2 ? `, ${addr.addressLine2}` : ''}
                                , {addr.city} {addr.postalCode}
                            </p>
                        </div>
                    ))}

                    {showAddAddress && (
                        <div className="rounded-lg border p-4 space-y-3">
                            <p className="font-medium text-sm text-foreground">
                                {t('New Address', 'නව ලිපිනය')}
                            </p>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <Label className="text-xs">{t('Label', 'ලේබලය')}</Label>
                                    <Input
                                        placeholder={t('e.g. Home', 'උදා: නිවස')}
                                        value={newAddress.label}
                                        onChange={(e) => setNewAddress((p) => ({ ...p, label: e.target.value }))}
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">{t('City', 'නගරය')}</Label>
                                    <Input
                                        value={newAddress.city}
                                        onChange={(e) => setNewAddress((p) => ({ ...p, city: e.target.value }))}
                                    />
                                </div>
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">{t('Address Line 1', 'ලිපිනය 1')}</Label>
                                <Input
                                    value={newAddress.addressLine1}
                                    onChange={(e) => setNewAddress((p) => ({ ...p, addressLine1: e.target.value }))}
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">{t('Address Line 2 (optional)', 'ලිපිනය 2 (අමතර)')}</Label>
                                <Input
                                    value={newAddress.addressLine2}
                                    onChange={(e) => setNewAddress((p) => ({ ...p, addressLine2: e.target.value }))}
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">{t('Postal Code', 'තැපැල් කේතය')}</Label>
                                <Input
                                    value={newAddress.postalCode}
                                    onChange={(e) => setNewAddress((p) => ({ ...p, postalCode: e.target.value }))}
                                />
                            </div>
                            <div className="flex gap-2">
                                <Button size="sm" onClick={handleAddAddress}>
                                    {t('Save Address', 'ලිපිනය සුරකින්න')}
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => setShowAddAddress(false)}>
                                    {t('Cancel', 'අවලංගු')}
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Sign Out */}
            <Separator />
            <Button
                variant="ghost"
                className="text-destructive hover:text-destructive hover:bg-destructive/10 gap-2"
                onClick={handleSignOut}
            >
                <LogOut className="h-4 w-4" />
                {t('Sign Out', 'පිටවන්න')}
            </Button>
        </div>
    )
}
