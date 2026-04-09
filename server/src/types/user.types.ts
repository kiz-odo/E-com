import { TimestampFields } from './common.types';

export enum UserRole {
    CUSTOMER = 'customer',
    ADMIN = 'admin',
    DRIVER = 'driver'
}

export enum LanguageEnum {
    EN = 'en',
    SI = 'si',
    TA = 'ta'
}

export interface UserAddress {
    id: string;
    label: 'Home' | 'Office' | 'Other';
    receiverName?: string;
    receiverPhone?: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    district?: string;
    province?: string;
    postalCode: string;
    lat?: number;
    lng?: number;
    isDefault: boolean;
}

export interface User extends TimestampFields {
    uid: string;
    email: string;
    name: string;
    phone: string;
    role: UserRole;
    addresses: UserAddress[];
    loyaltyPoints: number;
    preferredLanguage: LanguageEnum;
    isActive: boolean;
    avatar?: string;
    isEmailVerified: boolean;
    isPhoneVerified: boolean;
    lastLoginAt?: Date;
    fcmTokens?: string[];
}

export interface CreateUserDTO extends Pick<User, 'email' | 'name' | 'phone'> {
    password: string;
    preferredLanguage?: LanguageEnum;
    role?: UserRole;
}

export interface UpdateUserDTO extends Partial<Pick<User, 'name' | 'phone' | 'preferredLanguage' | 'avatar'>> { }

export interface LoginDTO extends Pick<CreateUserDTO, 'email' | 'password'> { }
