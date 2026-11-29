import { Auth } from './js/auth.js';

export const API = {
    DEFAULT_ENDPOINT: 'https://script.google.com/macros/s/AKfycbyayEf9OvLZobQLP3FT6ws_Urxe9gHucjAEOo3F2H0pJLXfeBmbII7pEmBUWhP5PyApWg/exec',

    get ENDPOINT() {
        const user = Auth.getCurrentUser();
        if (user && user.cloudUrl && user.cloudUrl.trim().startsWith('http')) {
            return user.cloudUrl.trim();
        }
        return this.DEFAULT_ENDPOINT;
    },

    async checkHealth() {
        try {
            const response = await fetch(this.ENDPOINT + '?action=ping');
            return response.ok;
        } catch (e) {
            console.warn("Health check failed", e);
            return false;
        }
    },

    async _post(action, data) {
        try {
            const user = Auth.getCurrentUser();
            const payload = (typeof data === 'object' && data !== null) ? { ...data } : { value: data };
            if (user) {
                payload.userId = user.id;
                payload.userName = user.name;
                payload.userEmail = user.email;
                payload.isPrimary = !!user.isPrimary;
            }

            const response = await fetch(this.ENDPOINT + '?action=' + action, {
                method: 'POST',
                body: JSON.stringify(payload)
            });
            if (response.ok) return { success: true };
            return { success: false, error: 'Server ' + response.status };
        } catch (error) {
            console.error(action + ' failed:', error);
            return { success: false, error: String(error) };
        }
    },

    saveReport(report) { return this._post('saveReport', report); },
    deleteReport(id) { return this._post('deleteReport', { id }); },
    saveContact(contact) { return this._post('saveContact', contact); },
    deleteContact(id) { return this._post('deleteContact', { id }); },
    updateContact(id, contact) { return this._post('updateContact', { id, ...contact }); },
    saveSettings(settings) { return this._post('saveSettings', settings); },

    async getContacts() {
        try {
            const user = Auth.getCurrentUser();
            let url = this.ENDPOINT + '?action=getData';
            if (user) {
                url += `&userId=${encodeURIComponent(user.id)}&userEmail=${encodeURIComponent(user.email || '')}&isPrimary=${user.isPrimary ? '1' : '0'}`;
            }

            const response = await fetch(url);
            if (!response.ok) return { success: false, error: 'Server ' + response.status };
            const data = await response.json();
            return { success: true, data: data.contacts || [] };
        } catch (error) {
            console.error('getContacts failed:', error);
            return { success: false, error: String(error) };
        }
    },

    // Settings per user per month/year
    saveSettingsMensili(month, year, settings) {
        return this._post('saveSettingsMensili', { month, year, ...settings });
    },

    async getSettingsMensili(month, year) {
        try {
            const user = Auth.getCurrentUser();
            let url = this.ENDPOINT + '?action=getSettingsMensili';
            if (user) {
                url += `&userId=${encodeURIComponent(user.id)}&userEmail=${encodeURIComponent(user.email || '')}&isPrimary=${user.isPrimary ? '1' : '0'}`;
            }
            url += `&month=${encodeURIComponent(month)}&year=${encodeURIComponent(year)}`;

            const response = await fetch(url);
            if (!response.ok) return { success: false, error: 'Server ' + response.status };
            const data = await response.json();
            return { success: true, data };
        } catch (error) {
            console.error('getSettingsMensili failed:', error);
            return { success: false, error: String(error) };
        }
    },

    async fetchCloudData() {
        try {
            const user = Auth.getCurrentUser();
            let url = this.ENDPOINT + '?action=getData';
            if (user) {
                url += `&userId=${encodeURIComponent(user.id)}&userEmail=${encodeURIComponent(user.email || '')}&isPrimary=${user.isPrimary ? '1' : '0'}`;
            }

            const response = await fetch(url);
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Fetch failed:', error);
            return null;
        }
    }
};
