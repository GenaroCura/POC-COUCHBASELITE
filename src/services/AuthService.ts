import AsyncStorage from '@react-native-async-storage/async-storage';
import { Institution } from '../../App';

const AUTH_KEY = '@auth_session';

export interface SessionData {
    couchbase: {
        username: string;
        user_id: string;
        password?: string;
        session_id: string;
        channels: string[];
    };
    institutions: Institution[];
}

export class AuthService {
    static async saveSession(data: SessionData): Promise<void> {
        try {
            await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(data));
        } catch (e) {
            console.error('Error saving session:', e);
        }
    }

    static async getSession(): Promise<SessionData | null> {
        try {
            const json = await AsyncStorage.getItem(AUTH_KEY);
            return json != null ? JSON.parse(json) : null;
        } catch (e) {
            console.error('Error getting session:', e);
            return null;
        }
    }

    static async clearSession(): Promise<void> {
        try {
            await AsyncStorage.removeItem(AUTH_KEY);
        } catch (e) {
            console.error('Error clearing session:', e);
        }
    }

    static async saveLastInstitution(institutionId: string): Promise<void> {
        try {
            await AsyncStorage.setItem('@last_institution', String(institutionId));
        } catch (e) {
            console.error('Error saving last institution:', e);
        }
    }

    static async getLastInstitution(): Promise<string | null> {
        try {
            return await AsyncStorage.getItem('@last_institution');
        } catch (e) {
            console.error('Error getting last institution:', e);
            return null;
        }
    }
}
