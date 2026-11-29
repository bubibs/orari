
import { Store } from './store.js';
import { API } from './api.js';
import { Auth } from './auth.js';
import { AI } from './ai.js';

// --- Helper: Generate Time Options ---
const generateTimeOptions = (selected = '') => {
    let options = '<option value="" disabled selected>--:--</option>'; // Default empty
    for (let h = 0; h < 24; h++) {
        for (let m of ['00', '30']) {
            const time = `${h.toString().padStart(2, '0')}:${m}`;
            const isSelected = time === selected ? 'selected' : '';
            options += `<option value="${time}" ${isSelected}>${time}</option>`;
        }
    }
    return options;
};

// --- View Components ---

const Views = {
    home: () => `
        <div class="fade-in">
            <!-- Dynamic Dashboard (Header, Stats, Alert, Quote) -->
            <div id="home-dashboard">
                <div class="text-center" style="padding: 20px 0;">
                    <i class="ph ph-spinner ph-spin text-gold" style="font-size:2rem;"></i>
                </div>
            </div>

                        

            <div class="nav-grid">
                <button class="btn btn-nav" onclick="app.navigate('report')">
                    <i class="ph ph-note-pencil"></i>
                    <span>Nuovo Report</span>
                </button>
                <button class="btn btn-nav" onclick="app.navigate('history')">
                    <i class="ph ph-clock-counter-clockwise"></i>
                    <span>Storico Interventi</span>
                </button>
                <button class="btn btn-nav" onclick="app.navigate('salary')">
                    <i class="ph ph-money"></i>
                    <span>Stipendio</span>
                </button>
                <button class="btn btn-nav" onclick="app.navigate('contacts')">
                    <i class="ph ph-address-book"></i>
                    <span>Rubrica</span>
                </button>
            </div>
        </div>
    `,

    report: () => `
        <div class="fade-in">
            <button class="btn btn-icon-only" style="background-color: #3b82f6; color: white; padding: 8px 16px;" onclick="app.navigate('home')">
                <i class="ph ph-arrow-left"></i> Indietro
            </button>
            <h2 class="text-center text-gold mt-4 mb-4" id="report-title">Nuovo Report</h2>
            
            <form id="report-form" onsubmit="app.handleReportSubmit(event)">
                <input type="hidden" name="id" id="field-id"> <!-- Hidden ID for edits -->
                
                <div class="card">
                    <div class="form-group text-center">
                        <label>Data</label>
                        <input type="date" name="date" required id="field-date" class="input-centered">
                    </div>

                    <div class="form-group">
                        <label>Tipo di Lavoro</label>
                        <select name="type" id="field-type" onchange="app.handleTypeChange(this.value)" required>
                            <option value="" disabled selected>-- Seleziona Tipo --</option>
                            <option value="sede">In Sede</option>
                            <option value="trasferta_rientro">Trasferta con Rientro</option>
                            <option value="trasferta_notte">Trasferta con Pernottamento</option>
                            <option value="trasferta_estero">Trasferta Estero</option>
                        </select>
                    </div>

                    <div class="form-group">
                        <label>Assenza</label>
                        <select name="absence" id="field-absence">
                            <option value="">Nessuna</option>
                            <option value="ferie">Ferie</option>
                            <option value="malattia">Malattia</option>
                            <option value="permesso">Permesso</option>
                        </select>
                    </div>

                    <div class="form-group">
                        <label>Orari (Step 30 min)</label>
                        <div style="display: flex; gap: 10px;">
                            <select name="startTime" id="field-start" required>${generateTimeOptions()}</select>
                            <select name="endTime" id="field-end" required>${generateTimeOptions()}</select>
                        </div>
                    </div>

                    <div class="form-group checkbox-wrapper">
                        <input type="checkbox" name="lunchBreak" id="field-lunch">
                        <label for="field-lunch">Pausa Mensa (1h)</label>
                    </div>

                    <div class="form-group">
                        <label>Luogo Intervento</label>
                        <input type="text" name="location" id="field-location" list="contacts-list" placeholder="Cerca azienda..." autocomplete="off">
                        <datalist id="contacts-list"></datalist>
                    </div>

                    <div class="form-group">
                        <label>Note</label>
                        <textarea name="notes" rows="3" id="field-notes"></textarea>
                    </div>
                </div>

                <div class="card">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                        <span>Ore Totali:</span>
                        <span id="calc-total" class="text-gold">0h</span>
                    </div>
                    <div style="display: flex; justify-content: space-between;">
                        <span>Straordinari:</span>
                        <div id="calc-overtime" class="text-gold" style="text-align:right;">0h</div>
                    </div>
                </div>
                <!-- Hidden OT Fields -->
                <input type="hidden" name="overtime25" id="field-ot25" value="0">
                <input type="hidden" name="overtime50" id="field-ot50" value="0">

                <button type="submit" class="btn btn-primary" id="save-btn">
                    <i class="ph ph-floppy-disk"></i> Salva Report
                </button>
            </form>
        </div>
    `,

    contacts: () => `
        <div class="fade-in">
            <button class="btn btn-icon-only" style="background-color: #3b82f6; color: white; padding: 8px 16px;" onclick="app.navigate('home')">
                <i class="ph ph-arrow-left"></i> Indietro
            </button>
            <h2 class="text-center text-gold mt-4 mb-4">Rubrica</h2>

            <div class="card" id="contact-form-card">
                <h3 style="margin-bottom:15px; font-size:1rem;" id="contact-form-title">Nuovo Contatto</h3>
                <form onsubmit="app.handleContactSubmit(event)" id="contact-form">
                    <input type="hidden" name="id" id="contact-id">
                    <div class="form-group">
                        <input type="text" name="company" id="contact-company" placeholder="Azienda" required>
                    </div>
                    <!-- Split Address -->
                    <div style="display:grid; grid-template-columns: 2fr 1fr; gap:10px;">
                        <div class="form-group">
                            <input type="text" name="street" id="contact-street" placeholder="Via/Piazza">
                        </div>
                         <div class="form-group">
                            <input type="text" name="number" id="contact-number" placeholder="N°">
                        </div>
                    </div>
                    <div class="form-group">
                        <input type="text" name="city" id="contact-city" placeholder="Città">
                    </div>
                    
                    <div class="form-group">
                        <input type="text" name="person" id="contact-person" placeholder="Referente">
                    </div>
                    <div class="form-group">
                        <input type="tel" name="phone" id="contact-phone" placeholder="Telefono">
                    </div>
                    <div style="display:flex; gap:10px;">
                         <button type="submit" class="btn btn-primary" style="flex:1;">Salva</button>
                         <button type="button" class="btn hidden" id="contact-cancel-edit" onclick="app.cancelContactEdit()">Annulla</button>
                    </div>
                </form>
            </div>

            <div id="contacts-list-view">
                <!-- Rendered by JS -->
            </div>
        </div>
    `,

    history: () => {
        const currentMonth = new Date().toISOString().slice(0, 7);
        return `
        <div class="fade-in">
             <div style="display:flex; flex-direction:column; gap:10px; margin-top:10px;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <button class="btn btn-icon-only" style="background-color: #3b82f6; color: white; padding: 8px 16px;" onclick="app.navigate('home')">
                        <i class="ph ph-arrow-left"></i> Indietro
                    </button>
                    <!-- Export Controls -->
                    <div style="display:flex; align-items:center; gap:5px;">
                        <input type="month" id="export-month" value="${currentMonth}" style="padding:5px; border-radius:8px; border:1px solid #444; background:#222; color:white;">
                    </div>
                </div>
                
                <div style="display:flex; justify-content:flex-end; gap:6px; flex-wrap:wrap;">
                     <button class="btn btn-sm" onclick="app.exportPDF('month')" title="Scarica PDF Mese" style="font-size:0.8rem;">
                        <i class="ph ph-file-pdf"></i> Scarica PDF
                    </button>
                    <button class="btn btn-sm" style="background-color: #2563eb; color: white; font-size:0.8rem; font-weight:600;" onclick="app.sendPDFViaEmail('month')" title="Invia PDF ad Amministrazione">
                        <i class="ph ph-envelope-simple"></i> Invia ad Amministrazione
                    </button>
                    <button class="btn btn-sm" onclick="app.exportPDF('year')" title="PDF Anno Selezionato" style="font-size:0.8rem;">
                        <i class="ph ph-calendar"></i> PDF Anno
                    </button>
                </div>
            </div>
            <h2 class="text-center text-gold mt-2 mb-4">Storico</h2>
            <div id="history-list">
                <!-- Rendered JS -->
            </div>
            <div id="pagination-controls" style="display:none; justify-content:center; align-items:center; gap:8px; margin-top:20px; padding:10px 0;"></div>
        </div>
        `;
    },

    salary: () => `
        <div class="fade-in">
             <button class="btn btn-icon-only" style="background-color: #3b82f6; color: white; padding: 8px 16px;" onclick="app.navigate('home')">
                <i class="ph ph-arrow-left"></i> Indietro
            </button>
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <h2 class="text-gold mt-4 mb-4">Stipendio</h2>
                <div style="display:flex; gap:10px;">
                    <button class="btn btn-icon-only" onclick="app.toggleAnnual()" title="Vista Annuale">
                        <i class="ph ph-calendar"></i>
                    </button>
                    <button class="btn btn-icon-only" onclick="app.toggleSettings()">
                        <i class="ph ph-gear"></i>
                    </button>
                </div>
            </div>

            
            <div class="card" id="salary-month-picker-card" style="display:flex; flex-direction:column; align-items:center;">
                <input type="month" id="salary-month" style="margin-bottom:15px; width:100%; max-width:250px; font-size:1.1rem; padding:10px;" onchange="app.renderSalary(this.value)">
                
                <div id="salary-stats">
                    <p class="text-center text-muted"><i class="ph ph-spinner ph-spin"></i> Caricamento...</p>
                </div>
            </div>

            <!-- Settings Modal (Hidden by default) -->
            <div id="settings-modal" class="card hidden" style="position:absolute; top:80px; left:20px; right:20px; z-index:50; box-shadow: 0 10px 50px rgba(0,0,0,0.5);">
                 <h3>Impostazioni</h3>
                 <p style="font-size:0.8rem; color:#aaa; margin-bottom:10px;">Modifica i valori per il mese selezionato.</p>
                 <form onsubmit="app.saveSettings(event)" style="margin-top:15px;">
                    <div class="form-group"><label>Paga Base (€)</label><input type="number" name="baseSalary" step="0.01"></div>
                    <div class="form-group"><label>Paga Oraria (€)</label><input type="number" name="hourlyRate" step="0.01"></div>
                    <div class="form-group"><label>Indennità Rientro (€)</label><input type="number" name="allowanceReturn" step="0.01"></div>
                    <div class="form-group"><label>Indennità Notte (€)</label><input type="number" name="allowanceOvernight" step="0.01"></div>
                    <div class="form-group"><label>Indennità Estero (€)</label><input type="number" name="allowanceForeign" step="0.01"></div>
                    
                    <div style="display:flex; gap:10px; margin-top:20px;">
                        <button type="button" class="btn" onclick="app.toggleSettings()">Chiudi</button>
                        <button type="submit" class="btn btn-primary">Salva Mese</button>
                    </div>
                 </form>
            </div>
        </div>
    `,

    login: () => `
        <div class="fade-in auth-wrapper">
            <div class="auth-card">
                <div class="auth-header">
                    <div style="font-size:2.4rem; color:var(--primary); margin-bottom:8px;">
                        <i class="ph ph-shield-check"></i>
                    </div>
                    <h2>Accedi ad Orari TS</h2>
                    <p>Inserisci le tue credenziali aziendali</p>
                </div>

                <form onsubmit="app.handleLoginSubmit(event)">
                    <div class="form-group">
                        <label style="font-size:0.85rem; color:var(--text-muted); display:block; margin-bottom:6px;">Username</label>
                        <input type="text" id="login-identifier" required placeholder="es. nome.cognome" autocomplete="username" style="font-size:1rem; padding:12px;">
                        <small style="font-size:0.75rem; color:var(--text-muted); margin-top:4px; display:block;">Lo username va in minuscolo</small>
                    </div>


                    <div class="form-group">
                        <label style="font-size:0.85rem; color:var(--text-muted); display:block; margin-bottom:6px;">Password</label>
                        <div class="input-password-wrapper">
                            <input type="password" id="login-password" required placeholder="Inserisci password" autocomplete="current-password" style="font-size:1rem; padding:12px;">
                            <button type="button" class="btn-toggle-pwd" onclick="app.togglePasswordVisibility('login-password', this)">
                                <i class="ph ph-eye"></i>
                            </button>
                        </div>
                        <div style="display:flex; justify-content:flex-end; margin-top:6px;">
                            <button type="button" onclick="app.showResetPasswordRequestModal()" style="background:none; border:none; color:var(--primary); font-size:0.82rem; cursor:pointer; text-decoration:underline; padding:0;">Hai dimenticato la password?</button>
                        </div>
                    </div>

                    <button type="submit" class="btn btn-primary" style="margin-top:16px; padding:14px; font-size:1rem;">
                        <i class="ph ph-sign-in"></i> Accedi
                    </button>
                </form>

                <div style="text-align:center; margin-top:22px; padding-top:16px; border-top:1px solid rgba(255,255,255,0.08);">
                    <span style="font-size:0.85rem; color:var(--text-muted);">Non hai ancora un account?</span><br>
                    <button type="button" class="btn btn-sm" style="background:none; border:none; color:var(--primary); font-size:0.9rem; font-weight:600; text-decoration:underline; cursor:pointer; padding:6px; margin-top:4px;" onclick="app.navigate('register')">
                        Crea un nuovo account utente
                    </button>
                </div>
            </div>
        </div>
    `,

    register: () => `
        <div class="fade-in auth-wrapper">
            <div class="auth-card">
                <div class="auth-header">
                    <div style="font-size:2.4rem; color:var(--primary); margin-bottom:8px;">
                        <i class="ph ph-user-plus"></i>
                    </div>
                    <h2>Nuovo Utente</h2>
                    <p>Registra un profilo personale su Orari TS</p>
                </div>

                <form onsubmit="app.handleRegisterSubmit(event)">
                    <div class="form-group">
                        <label style="font-size:0.85rem; color:var(--text-muted); display:block; margin-bottom:6px;">Nome e Cognome</label>
                        <input type="text" id="reg-name" required placeholder="es. Mario Rossi" autocomplete="name" style="font-size:1rem; padding:12px;">
                    </div>

                    <div class="form-group">
                        <label style="font-size:0.85rem; color:var(--text-muted); display:block; margin-bottom:6px;">Username (generato automaticamente)</label>
                        <input type="text" id="reg-username" readonly style="font-size:1rem; padding:12px; background:#f8fafc; color:#64748b; cursor:not-allowed;">
                        <small style="font-size:0.75rem; color:var(--text-muted); margin-top:3px;">Basato sul tuo nome e cognome</small>
                    </div>

                    <div class="form-group">
                        <label style="font-size:0.85rem; color:var(--text-muted); display:block; margin-bottom:6px;">Password</label>
                        <div class="input-password-wrapper">
                            <input type="password" id="reg-password" required placeholder="Scegli una password" autocomplete="new-password" style="font-size:1rem; padding:12px;">
                            <button type="button" class="btn-toggle-pwd" onclick="app.togglePasswordVisibility('reg-password', this)">
                                <i class="ph ph-eye"></i>
                            </button>
                        </div>
                    </div>

                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                        <div class="form-group">
                            <label style="font-size:0.85rem; color:var(--text-muted); display:block; margin-bottom:6px;">Stipendio Mensile (€)</label>
                            <input type="number" id="reg-base-salary" step="0.01" min="0" placeholder="es. 1800.00" style="font-size:1rem; padding:12px;">
                        </div>
                        <div class="form-group">
                            <label style="font-size:0.85rem; color:var(--text-muted); display:block; margin-bottom:6px;">Paga Oraria (€/h)</label>
                            <input type="number" id="reg-hourly-rate" step="0.01" min="0" placeholder="es. 12.50" style="font-size:1rem; padding:12px;">
                        </div>
                    </div>

                    <button type="submit" class="btn btn-primary" style="margin-top:16px; padding:14px; font-size:1rem;">
                        <i class="ph ph-check"></i> Registrati e Accedi
                    </button>
                </form>

                <div style="text-align:center; margin-top:20px; padding-top:14px; border-top:1px solid rgba(255,255,255,0.08);">
                    <button type="button" class="btn btn-sm" style="background:none; border:none; color:var(--text-muted); font-size:0.88rem; cursor:pointer;" onclick="app.navigate('login')">
                        ← Hai già un account? Torna al Login
                    </button>
                </div>
            </div>
        </div>
    `
};

// --- Main App Logic ---

class App {
    constructor() {
        this.root = document.getElementById('main-content');
        this.currentView = 'home';
        this.editReportId = null;
        this.showAnnual = false;
        this.init();
    }

    async init() {
        console.log('[init] Starting initialization...');
        await Auth.init();
        window.auth = Auth;

        const currentUser = Auth.getCurrentUser();
        console.log('[init] Current user:', currentUser?.id, currentUser?.isPrimary);
        this.updateAuthUI(currentUser);

        if (!currentUser) {
            console.log('[init] No current user, navigating to login');
            this.navigate('login');
            return;
        }

        this.navigate('home');
        this.updateCloudStatus();

        // Auto-sync on start
        console.log("[init] Auto-syncing data...");
        const localUsers = Auth.getUsers();
        console.log('[init] Local users before sync:', localUsers.length);

        this.fetchWeather();
        await this.sync();

        const syncedUsers = Auth.getUsers();
        console.log('[init] Local users after sync:', syncedUsers.length);
    }

    navigate(viewName, params = null) {
        const currentUser = Auth.getCurrentUser();
        if (!currentUser && viewName !== 'login' && viewName !== 'register') {
            this.navigate('login');
            return;
        }

        if (!Views[viewName]) return;
        this.currentView = viewName;
        this.root.innerHTML = Views[viewName]();

        // Post-render lifecycle
        if (viewName === 'home') this.renderHomeDashboard();
        if (viewName === 'report') this.initReportForm(params);
        if (viewName === 'contacts') this.renderContacts();
        if (viewName === 'history') this.renderHistory();
        if (viewName === 'salary') this.renderSalary(new Date().toISOString().slice(0, 7));
        if (viewName === 'register') this.initRegisterForm();
    }

    updateAuthUI(user) {
        const userBadge = document.getElementById('user-header-badge');
        const userNameSpan = document.getElementById('user-header-name');
        const footer = document.getElementById('app-footer');

        if (user) {
            if (userBadge) {
                userBadge.style.display = 'flex';
                if (userNameSpan) userNameSpan.textContent = user.name ? user.name.split(' ')[0] : user.username;
                userBadge.title = `${user.name || user.username} (${user.email || user.username})`;
            }
            if (footer) {
                footer.textContent = user.isPrimary ? 'Fabio Sandrini' : (user.name || 'Tecnosistem');
            }
        } else {
            if (userBadge) userBadge.style.display = 'none';
            if (footer) footer.textContent = 'Tecnosistem';
        }
    }

    togglePasswordVisibility(inputId, btn) {
        const input = document.getElementById(inputId);
        if (!input) return;
        const isPwd = input.type === 'password';
        input.type = isPwd ? 'text' : 'password';
        const icon = btn.querySelector('i');
        if (icon) {
            icon.className = isPwd ? 'ph ph-eye-slash' : 'ph ph-eye';
        }
    }

    initRegisterForm() {
        const nameInput = document.getElementById('reg-name');
        const usernameInput = document.getElementById('reg-username');
        if (!nameInput || !usernameInput) return;

        const updateUsername = (name) => {
            const nameParts = (name || '').trim().toLowerCase().split(/\s+/);
            const username = nameParts.length > 1
                ? `${nameParts[0]}.${nameParts.slice(-1)[0]}`
                : nameParts[0] || '';
            usernameInput.value = username;
        };

        nameInput.addEventListener('input', (e) => updateUsername(e.target.value));
        updateUsername(nameInput.value);
    }

    async handleLoginSubmit(event) {
        event.preventDefault();
        const identifier = document.getElementById('login-identifier')?.value;
        const password = document.getElementById('login-password')?.value;

        const res = await Auth.login(identifier, password);
        if (!res.success) {
            this.showToast(res.error, 'error');
            return;
        }

        Store.init();
        this.updateAuthUI(res.user);
        this.navigate('home');
        this.showToast(`Bentornato, ${res.user.name}!`, 'success');
        this.sync();

        
    }

    async handleRegisterSubmit(event) {
        event.preventDefault();
        let name = document.getElementById('reg-name')?.value;
        const password = document.getElementById('reg-password')?.value;

        // Capitalizza il nome: prima lettera maiuscola di ogni parola
        if (name) {
            name = name.trim().split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
        }

        // Genera automaticamente username e email dal nome
        const nameParts = name.toLowerCase().split(/\s+/);
        const username = nameParts.length > 1
            ? `${nameParts[0]}.${nameParts.slice(-1)[0]}`
            : nameParts[0] || `user_${Date.now()}`;
        const email = `${username}@tecnosistem.com`;

        const parseNumInput = (id) => {
            const raw = document.getElementById(id)?.value;
            if (!raw) return 0;
            const n = parseFloat(String(raw).replace(',', '.'));
            return isNaN(n) || n < 0 ? 0 : n;
        };
        const regBaseSalary = parseNumInput('reg-base-salary');
        const regHourlyRate = parseNumInput('reg-hourly-rate');

        const res = await Auth.register({ name, username, email, password });
        if (!res.success) {
            this.showToast(res.error, 'error');
            return;
        }

        Store.init();
        if (regBaseSalary > 0 || regHourlyRate > 0) {
            this.applyUserSalarySettings(regBaseSalary, regHourlyRate);
        }
        this.updateAuthUI(Auth.getCurrentUser() || res.user);
        this.navigate('home');
        this.showToast(`Benvenuto in Orari TS, ${res.user.name}!`, 'success');
        this.sync();

        // Se non inseriti in fase di registrazione, chiedi i parametri stipendio nel modale
        if (regBaseSalary <= 0 && regHourlyRate <= 0) {
            this.showSalaryOnboardingModal(res.user);
        }
    }

    async handleFastLogin(username, password) {
        const res = await Auth.login(username, password);
        if (!res.success) {
            this.showToast(res.error, 'error');
            return;
        }

        Store.init();
        this.updateAuthUI(res.user);
        this.navigate('home');
        this.showToast(`Accesso rapido effettuato. Ciao ${res.user.name}!`, 'success');
        this.sync();

        
    }

    handleLogout() {
        this.closeUserMenu();
        Auth.logout();
        this.updateAuthUI(null);
        this.navigate('login');
        this.showToast('Disconnessione effettuata.', 'info');
    }

    toggleUserMenu() {
        const container = document.getElementById('user-modal-container');
        if (!container) return;

        if (document.getElementById('user-profile-modal-overlay')) {
            this.closeUserMenu();
            return;
        }

        const user = Auth.getCurrentUser();
        if (!user) return;

        let userManagementHtml = '';
        if (user.isPrimary) {
            userManagementHtml = this.renderAdminUsersSection();
        }

        const modalDiv = document.createElement('div');
        modalDiv.id = 'user-profile-modal-overlay';
        modalDiv.className = 'modal-overlay';
        modalDiv.onclick = () => this.closeUserMenu();

        modalDiv.innerHTML = `
            <div class="modal-card fade-in" onclick="event.stopPropagation()">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <i class="ph ph-user-circle text-gold" style="font-size:2rem;"></i>
                        <div style="text-align:left;">
                            <h3 style="margin:0; font-size:1.15rem; color:var(--text); font-weight:700;">${user.name}</h3>
                            <span style="font-size:0.8rem; color:var(--text-muted;">${user.username} ${user.isPrimary ? '★ (Principale)' : ''}</span>
                        </div>
                    </div>
                    <button type="button" class="btn btn-icon-only" style="padding:4px 8px; font-size:1.1rem; background:rgba(255,255,255,0.1);" onclick="app.closeUserMenu()">
                        <i class="ph ph-x"></i>
                    </button>
                </div>

                ${userManagementHtml}

                <!-- Bottone Cambia Password (solo utenti non primari) -->
                ${!user.isPrimary ? `
                <button type="button" class="btn" style="background:#3b82f6; color:white; width:100%; font-size:0.95rem; font-weight:600; padding:10px; margin-top:12px;" onclick="app.showChangePasswordModal()">
                    <i class="ph ph-key"></i> Cambia Password
                </button>
                ` : ''}

                <!-- Pulsante Logout -->
                <button type="button" class="btn btn-danger" style="background:#ef4444; color:white; width:100%; font-size:0.95rem; font-weight:600; padding:12px; margin-top:16px;" onclick="app.handleLogout()">
                    <i class="ph ph-sign-out"></i> Disconnetti Account
                </button>
            </div>
        `;

        container.appendChild(modalDiv);

        // Integra gli utenti dal cloud e aggiorna la lista (dopo che il modal è nel DOM)
        if (user.isPrimary) {
            API.fetchUsers().then(cloudUsers => {
                if (cloudUsers && cloudUsers.length > 0) {
                    Auth.mergeCloudUsers(cloudUsers);
                }
                this.refreshAdminUserList();
            }).catch(e => {
                console.warn('Errore sincronizzazione utenti:', e);
                this.refreshAdminUserList();
            });
        }
    }

    closeUserMenu() {
        const modal = document.getElementById('user-profile-modal-overlay');
        if (modal) modal.remove();
    }

    showChangePasswordModal() {
        const currentUser = Auth.getCurrentUser();
        if (!currentUser) return;

        // Chiudi il menu corrente
        this.closeUserMenu();

        const modalDiv = document.createElement('div');
        modalDiv.id = 'change-password-modal-overlay';
        modalDiv.className = 'modal-overlay';
        modalDiv.onclick = () => document.getElementById('change-password-modal-overlay')?.remove();

        modalDiv.innerHTML = `
            <div class="modal-card fade-in" onclick="event.stopPropagation()">
                <h3 style="margin:0 0 16px 0; font-size:1.25rem; color:var(--text);">Cambia Password</h3>
                <form onsubmit="app.handleChangePasswordSubmit(event)">
                    <div style="margin-bottom:14px;">
                        <label style="font-size:0.8rem; color:var(--text-muted); display:block; margin-bottom:6px;">Password attuale</label>
                        <input type="password" id="change-pwd-current" required placeholder="Inserisci la password attuale" style="width:100%; padding:10px; border-radius:6px; border:1px solid rgba(255,255,255,0.2);">
                    </div>
                    <div style="margin-bottom:14px;">
                        <label style="font-size:0.8rem; color:var(--text-muted); display:block; margin-bottom:6px;">Nuova password</label>
                        <input type="password" id="change-pwd-new" required placeholder="Inserisci la nuova password" style="width:100%; padding:10px; border-radius:6px; border:1px solid rgba(255,255,255,0.2);" minlength="3">
                    </div>
                    <div style="display:flex; gap:10px; justify-content:flex-end; margin-top:20px;">
                        <button type="button" class="btn" style="padding:8px 16px;" onclick="document.getElementById('change-password-modal-overlay')?.remove()">
                            Annulla
                        </button>
                        <button type="submit" class="btn" style="background:#3b82f6; color:white; padding:8px 16px;">
                            Salva Nuova Password
                        </button>
                    </div>
                </form>
            </div>
        `;

        document.body.appendChild(modalDiv);
    }

    async handleChangePasswordSubmit(event) {
        event.preventDefault();
        const currentPwd = document.getElementById('change-pwd-current')?.value;
        const newPwd = document.getElementById('change-pwd-new')?.value;

        if (!currentPwd || !newPwd || newPwd.length < 3) {
            this.showToast('Inserisci password attuale e nuova (almeno 3 caratteri)', 'error');
            return;
        }

        const res = await Auth.changePassword(currentPwd, newPwd);
        if (!res.success) {
            this.showToast(res.error, 'error');
            return;
        }

        this.showToast('Password cambiata con successo!', 'success');
        document.getElementById('change-password-modal-overlay')?.remove();
    }

    async refreshAdminUserList() {
        const section = document.getElementById('admin-users-list');
        if (section) section.innerHTML = await this.buildAdminUserRows();
    }

    async buildAdminUserRows() {
        const user = Auth.getCurrentUser();
        const otherUsers = Auth.getUsers().filter(u => !u.isPrimary && (!user || u.id !== user.id));

        // Recupera richieste reset password dal Cloud (visibili su tutti i dispositivi admin)
        // Solo il cloud è la fonte della verità per l'admin - non usare fallback locale che può mostrare dati stale
        let pendingRequests = [];
        if (window.API && typeof window.API.getResetRequests === 'function') {
            try {
                pendingRequests = await window.API.getResetRequests('pending');
            } catch (e) {
                console.warn('Errore fetch reset requests dal cloud:', e);
                // Non usare fallback locale: mostra 0 richieste se il cloud non è disponibile
            }
        }

        let html = '';

        // Sezione Utenti Registrati
        if (otherUsers.length > 0) {
            html += `
                <div style="margin-bottom:16px;">
                    <h4 style="margin:0 0 10px 0; color:var(--text-muted); font-size:0.85rem;">Utenti Registrati (${otherUsers.length})</h4>
            `;

            html += otherUsers.map(u => `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid rgba(255,255,255,0.06);">
                    <div style="text-align:left; flex:1; min-width:0; margin-right:8px;">
                        <div style="font-weight:600; font-size:0.88rem; color:var(--text); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${u.name}</div>
                        <div style="font-size:0.75rem; color:var(--text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${u.email || u.username}</div>
                    </div>
                    <div style="display:flex; gap:6px; flex-shrink:0;">
                        <button type="button" class="btn btn-sm" style="padding:4px 8px; font-size:0.75rem; background:#3b82f6; color:white; width:auto;" onclick="app.adminResetUserPassword('${u.id}', '${(u.name || '').replace(/'/g, "\\'")}')" title="Reimposta Password">
                            <i class="ph ph-key"></i> Reset
                        </button>
                        <button type="button" class="btn btn-sm btn-danger" style="padding:4px 8px; font-size:0.75rem; background:#ef4444; color:white; width:auto;" onclick="app.confirmDeleteUser('${u.id}', '${(u.name || '').replace(/'/g, "\\'")}')" title="Elimina Utente">
                            <i class="ph ph-trash"></i> Elimina
                        </button>
                    </div>
                </div>
            `).join('');

            html += '</div>';
        } else {
            html += '<p style="font-size:0.8rem; color:var(--text-muted); font-style:italic; padding:6px 0;">Nessun altro utente registrato al momento.</p>';
        }

        // Sezione Richieste Reset Password
        if (pendingRequests.length > 0) {
            html += `
                <div style="margin-top:16px; padding-top:16px; border-top:1px solid rgba(255,215,0,0.3);">
                    <h4 style="margin:0 0 10px 0; color:#facc15; font-size:0.85rem; display:flex; align-items:center; gap:6px;">
                        <i class="ph ph-shield-warning"></i> Richieste Reset Password (${pendingRequests.length})
                    </h4>
            `;

            html += pendingRequests.map(req => `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid rgba(255,255,255,0.06); background:rgba(250,204,21,0.05); border-radius:8px; margin-bottom:8px;">
                    <div style="text-align:left; flex:1; min-width:0; margin-right:8px;">
                        <div style="font-weight:600; font-size:0.88rem; color:var(--text);">${req.userName}</div>
                        <div style="font-size:0.75rem; color:var(--text-muted);">${req.userEmail || req.username}</div>
                        <div style="font-size:0.7rem; color:var(--text-muted); margin-top:2px;">Richiesta: ${new Date(req.requestedAt).toLocaleString('it-IT')}</div>
                    </div>
                    <div style="display:flex; gap:6px; flex-shrink:0;">
                        <button type="button" class="btn btn-sm" style="padding:4px 8px; font-size:0.7rem; background:#facc15; color:#1a1a1a; width:auto;" onclick="app.generateTempPassword('${req.id}', '${req.userId}', '${req.userName}', '${req.userEmail || ''}', '${req.username || ''}')" title="Genera password temporanea">
                            <i class="ph ph-key"></i> Password Temp
                        </button>
                        <button type="button" class="btn btn-sm" style="padding:4px 8px; font-size:0.7rem; background:#22c55e; color:white; width:auto;" onclick="app.markResetRequestDone('${req.id}')" title="Segna come gestita">
                            <i class="ph ph-check"></i> Fatto
                        </button>
                    </div>
                </div>
            `).join('');

            html += '</div>';
        }

        return html;
    }

    renderAdminUsersSection() {
        return `
            <!-- Sezione Amministrazione Utenti Aziendali (Solo Utente Principale) -->
            <div style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,215,0,0.3); border-radius:12px; padding:14px; margin-bottom:16px; text-align:left;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <div style="display:flex; align-items:center; gap:8px;">
                        <i class="ph ph-users-three text-gold" style="font-size:1.25rem;"></i>
                        <span style="font-weight:700; font-size:0.92rem; color:var(--primary);">Gestione Utenti Azienda</span>
                    </div>
                    <span style="font-size:0.75rem; background:rgba(255,215,0,0.2); color:var(--primary); padding:2px 6px; border-radius:4px; font-weight:700;">ADMIN</span>
                </div>
                <p style="font-size:0.76rem; color:var(--text-muted); margin-bottom:10px;">
                    Cancella colleghi non più presenti in azienda, reimposta password o gestisci richieste reset.
                </p>
                <div id="admin-users-list" style="max-height:280px; overflow-y:auto; padding-right:4px;">
                    <p style="font-size:0.8rem; color:var(--text-muted); padding:6px 0;"><i class="ph ph-spinner ph-spin"></i> Sincronizzazione cloud...</p>
                </div>
            </div>
        `;
    }

    async generateTempPassword(requestId, userId, userName, userEmail, username) {
        const tempPwd = 'Temp' + Math.random().toString(36).slice(-6);
        // Usa email o username direttamente dalla richiesta (funziona anche se utente non in localStorage)
        const identifier = userEmail || username || userName;
        const overrideUser = { userId, userName, userEmail, username };
        const res = await Auth.resetPassword(identifier, tempPwd, overrideUser);
        if (res.success) {
            // Chiudi il popup subito dopo aver generato la password
            this.closeUserMenu();
            // Mostra la password per 15 secondi (tempo adequate per leggerla/copiarla)
            this.showToast(`Password temporanea per ${userName}: <strong>${tempPwd}</strong>`, 'success', 15000);
            // Copia negli appunti e mostra conferma
            navigator.clipboard.writeText(tempPwd).then(() => {
                setTimeout(() => this.showToast('Password copiata negli appunti!', 'info', 4000), 500);
            });
            // Segna la richiesta come gestita nel cloud
            if (requestId) {
                await API.updateResetRequest({ id: requestId, status: 'done', handledAt: new Date().toISOString() });
            }
        } else {
            this.showToast(res.error, 'error');
        }
        this.refreshAdminUserList();
    }

    async markResetRequestDone(requestId) {
        // Aggiorna locale
        const localRequests = JSON.parse(localStorage.getItem('tecnosistem_reset_requests') || '[]');
        const req = localRequests.find(r => r.id === requestId);
        if (req) {
            req.status = 'done';
            req.handledAt = new Date().toISOString();
            localStorage.setItem('tecnosistem_reset_requests', JSON.stringify(localRequests));
        }

        // Aggiorna Cloud (Google Sheets)
        if (window.API && typeof window.API.updateResetRequest === 'function') {
            try {
                await window.API.updateResetRequest({ id: requestId, status: 'done', handledAt: new Date().toISOString() });
            } catch (err) {
                console.warn('Errore aggiornamento richiesta reset su cloud:', err);
            }
        }

        this.showToast('Richiesta segnata come gestita.', 'success');
        this.refreshAdminUserList();
    }

    // --- Weather Logic ---
    async fetchWeather() {
        const container = document.getElementById('weather-header');
        if (!container) return;

        if (!navigator.geolocation) {
            // container.innerHTML = '<span style="font-size:0.8rem; opacity:0.7">No GPS</span>';
            return;
        }

        navigator.geolocation.getCurrentPosition(async position => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            try {
                const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
                const data = await res.json();

                if (data.current_weather) {
                    const temp = Math.round(data.current_weather.temperature);
                    const code = data.current_weather.weathercode;
                    const icon = this.getWeatherIcon(code);

                    container.innerHTML = `
                        <div class="fade-in" style="display:flex; align-items:center; gap:8px;">
                            <i class="${icon}" style="font-size:1.5rem; color:#facc15;"></i>
                            <span style="font-size:1.2rem; font-weight:600;">${temp}°</span>
                        </div>
                    `;
                }
            } catch (e) {
                console.error("Weather error", e);
                container.innerHTML = '<span style="font-size:0.8rem; opacity:0.7">N/A</span>';
            }
        }, err => {
            console.warn("GPS Denied", err);
            container.innerHTML = `<span style="font-size:0.8rem; opacity:0.7">GPS Off</span>`;
        });
    }

    getWeatherIcon(code) {
        // WMO Weather interpretation codes (WW)
        // 0: Clear sky
        // 1, 2, 3: Mainly clear, partly cloudy, and overcast
        // 45, 48: Fog
        // 51-55: Drizzle
        // 61-65: Rain
        // 71-77: Snow
        // 80-82: Rain showers
        // 95-99: Thunderstorm

        if (code === 0) return 'ph ph-sun';
        if (code >= 1 && code <= 3) return 'ph ph-cloud-sun';
        if (code >= 45 && code <= 48) return 'ph ph-cloud-fog';
        if (code >= 51 && code <= 67) return 'ph ph-cloud-rain';
        if (code >= 71 && code <= 77) return 'ph ph-snowflake';
        if (code >= 80 && code <= 82) return 'ph ph-cloud-rain';
        if (code >= 95 && code <= 99) return 'ph ph-cloud-lightning';
        return 'ph ph-sun'; // Default
    }

    // --- Home Dashboard Logic ---
    renderHomeDashboard() {
        const container = document.getElementById('home-dashboard');
        if (!container) return;

        // 1. Date & Greeting
        const now = new Date();
        const options = { weekday: 'long', day: 'numeric', month: 'long' };
        const dateStr = now.toLocaleDateString('it-IT', options);
        const hour = now.getHours();
        let greeting = 'Buongiorno';
        if (hour >= 13) greeting = 'Buon Pomeriggio';
        if (hour >= 18) greeting = 'Buonasera';

        // 2. Local Dates & Reports
        const localYear = now.getFullYear();
        const localMonth = String(now.getMonth() + 1).padStart(2, '0');
        const localDay = String(now.getDate()).padStart(2, '0');
        const todayStr = `${localYear}-${localMonth}-${localDay}`;
        const currentMonthKey = `${localYear}-${localMonth}`;

        const reports = Store.getReports();
        const existingDates = new Set(reports.map(r => r.date).filter(Boolean));

        // Stats (Current Month Hours)
        const monthReports = reports.filter(r => r.date && r.date.startsWith(currentMonthKey));
        let totalHours = 0;
        let daysWorked = 0;
        monthReports.forEach(r => {
            totalHours += parseFloat(r.totalHours) || 0;
            if (!r.absence && r.type !== 'Assenza') daysWorked++;
        });

        // 3. Alert Logic (Missing Report for TODAY + PAST WORK DAYS)
        const dayOfWeek = now.getDay(); // 0=Sun, 1=Mon, ..., 5=Fri, 6=Sat
        const isTodayWorkDay = (dayOfWeek >= 1 && dayOfWeek <= 5);
        const isTodayMissing = isTodayWorkDay && !existingDates.has(todayStr);

        // Find missing past workdays (Mon-Fri)
        // Check backwards from yesterday
        let earliestDateStr = null;
        if (reports.length > 0) {
            const sortedDates = reports.map(r => r.date).filter(Boolean).sort();
            if (sortedDates.length > 0) earliestDateStr = sortedDates[0];
        }

        let regDateStr = null;
        const currentUser = Auth.getCurrentUser();
        if (currentUser && !currentUser.isPrimary && currentUser.createdAt) {
            const regD = new Date(currentUser.createdAt);
            if (!isNaN(regD.getTime())) {
                const ry = regD.getFullYear();
                const rm = String(regD.getMonth() + 1).padStart(2, '0');
                const rd = String(regD.getDate()).padStart(2, '0');
                regDateStr = `${ry}-${rm}-${rd}`;
            }
        }

        const missingPastDays = [];
        const daysToCheck = (now.getDate() <= 7) ? 14 : Math.min(30, now.getDate());

        for (let i = 1; i <= daysToCheck; i++) {
            const checkD = new Date(localYear, now.getMonth(), now.getDate() - i);
            const cy = checkD.getFullYear();
            const cm = String(checkD.getMonth() + 1).padStart(2, '0');
            const cd = String(checkD.getDate()).padStart(2, '0');
            const dateStrCheck = `${cy}-${cm}-${cd}`;

            // Non mostrare come "da compilare" i giorni precedenti alla registrazione dell'utente
            if (regDateStr && dateStrCheck < regDateStr) {
                break;
            }

            // Do not check older than earliest report if outside current month
            if (earliestDateStr && dateStrCheck < earliestDateStr && i > now.getDate()) {
                break;
            }

            const dow = checkD.getDay();
            // Monday to Friday only
            if (dow >= 1 && dow <= 5) {
                if (!existingDates.has(dateStrCheck)) {
                    const rawWd = checkD.toLocaleDateString('it-IT', { weekday: 'short' });
                    const wdCap = rawWd.charAt(0).toUpperCase() + rawWd.slice(1);
                    missingPastDays.push({
                        date: dateStrCheck,
                        label: `${wdCap} ${cd}/${cm}`,
                        fullLabel: checkD.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })
                    });
                }
            }
        }

        // Build Alert HTML
        let alertHtml = '';
        if (isTodayMissing || missingPastDays.length > 0) {
            let titleText = '';
            let mainActionBtn = '';

            if (isTodayMissing) {
                titleText = 'Non hai ancora compilato il report di oggi.';
                mainActionBtn = `<button type="button" class="alert-action" onclick="event.stopPropagation(); app.navigate('report', { date: '${todayStr}' })">Compila Oggi</button>`;
            } else {
                const count = missingPastDays.length;
                titleText = `Attenzione: manca il report di ${count} giorn${count === 1 ? 'o passato' : 'i passati'}.`;
                mainActionBtn = `<button type="button" class="alert-action" onclick="event.stopPropagation(); app.navigate('report', { date: '${missingPastDays[0].date}' })">Compila</button>`;
            }

            let pastDaysHtml = '';
            if (missingPastDays.length > 0) {
                const pillsHtml = missingPastDays.map(item => `
                    <button type="button" class="missing-day-pill" title="Compila report di ${item.fullLabel}" onclick="event.stopPropagation(); app.navigate('report', { date: '${item.date}' })">
                        <i class="ph ph-calendar-plus"></i>
                        <span>${item.label}</span>
                    </button>
                `).join('');

                pastDaysHtml = `
                <div class="missing-days-section">
                    <div class="missing-days-title">
                        <i class="ph ph-clock-counter-clockwise"></i>
                        <span>${isTodayMissing ? 'Mancano anche report nei giorni passati:' : 'Giorni passati da compilare:'}</span>
                    </div>
                    <div class="missing-days-pills">
                        ${pillsHtml}
                    </div>
                </div>`;
            }

            alertHtml = `
            <div class="alert-box" style="flex-direction: column; align-items: stretch; gap: 8px;">
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%;">
                    <div class="alert-content">
                        <i class="ph ph-warning-circle" style="font-size:1.5rem; flex-shrink:0;"></i>
                        <span>${titleText}</span>
                    </div>
                    ${mainActionBtn}
                </div>
                ${pastDaysHtml}
            </div>`;
        }

        // 4. Quote (Get existing logic)
        // We will fetch it and render it inside the dashboard grid
        const cloudQuote = Store.get(Store.KEYS.DAILY_QUOTE);
        const quoteText = (cloudQuote && cloudQuote.text) ? `"${cloudQuote.text}"` : '"Caricamento ispirazione..."';
        const quoteAuthor = (cloudQuote && cloudQuote.author) ? `- ${cloudQuote.author}` : '';

        // RENDER
        container.innerHTML = `
            <div class="dashboard-header fade-in">
                <div class="dashboard-greeting">${greeting}, ${Auth.getCurrentUser() ? (Auth.getCurrentUser().name ? Auth.getCurrentUser().name.split(' ')[0] : Auth.getCurrentUser().username) : 'Fabio'}</div>
                <div class="dashboard-date">${dateStr}</div>
            </div>

            ${alertHtml}

            <!-- Stats Row -->
            <div class="stat-card fade-in">
                <div class="stat-item">
                    <div class="stat-value">${totalHours}h</div>
                    <div class="stat-label">Ore Mese</div>
                </div>
                <div style="width:1px; height:40px; background:rgba(255,255,255,0.1);"></div>
                <div class="stat-item">
                    <div class="stat-value">${daysWorked}</div>
                    <div class="stat-label">Giorni Lav.</div>
                </div>
            </div>

            <!-- Quote Widget (Integrated) -->
            <div class="quote-widget fade-in" style="margin-top:10px; border:none; padding-top:0;">
                <p id="daily-quote" class="quote-text">${quoteText}</p>
                <div id="quote-author" class="quote-author">${quoteAuthor}</div>
            </div>
        `;

        // Trigger quote interaction if "Loading..."
        if (!cloudQuote) this.loadQuote();
    }

    // --- Sync Logic ---

    async sync() {
        const btn = document.getElementById('cloud-btn');
        if (btn) btn.classList.add('syncing');
        this.updateCloudStatus('syncing');

        const cloudData = await API.fetchCloudData();
        console.log('[sync] Cloud data received:', cloudData ? {
            users: cloudData?.users?.length,
            reports: cloudData?.reports?.length,
            contacts: cloudData?.contacts?.length
        } : null);

        if (cloudData) {
            Store.mergeCloudData(cloudData);
            this.showToast('Dati Cloud scaricati');

            if (this.currentView === 'contacts') this.renderContacts();
            if (this.currentView === 'history') this.renderHistory();
            if (this.currentView === 'salary' && !this.showAnnual) this.renderSalary(document.getElementById('salary-month')?.value);
            // REFRESH HOME TO SHOW NEW QUOTE IMMEDIATELY
            if (this.currentView === 'home') this.loadQuote();

        } else {
            console.warn("Sync returned null or failed");
        }

        if (btn) btn.classList.remove('syncing');
        this.updateCloudStatus();
    }

    updateCloudStatus(forceState) {
        const container = document.getElementById('cloud-status');
        const icon = document.getElementById('cloud-icon');

        if (forceState === 'syncing') {
            container.className = 'cloud-indicator syncing';
            icon.className = 'ph ph-arrows-clockwise ph-spin';
            return;
        }

        API.checkHealth().then(online => {
            container.className = `cloud-indicator ${online ? 'synced' : 'error'}`;
            icon.className = online ? 'ph ph-cloud-check' : 'ph ph-cloud-slash';
        });
    }

    showToast(msg, type = 'success', duration = 3000) {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.style.setProperty('position', 'fixed');
            container.style.setProperty('top', '100px');
            container.style.setProperty('left', '50%');
            container.style.setProperty('transform', 'translateX(-50%)');
            container.style.setProperty('z-index', '2147483647');
            container.style.setProperty('display', 'flex');
            container.style.setProperty('flex-direction', 'column');
            container.style.setProperty('align-items', 'center');
            container.style.setProperty('gap', '8px');
            container.style.setProperty('pointer-events', 'none');
            container.style.setProperty('padding', '12px');
            document.body.appendChild(container);
        }
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.style.setProperty('pointer-events', 'auto');
        toast.style.setProperty('background', type === 'success' ? '#22c55e' : type === 'info' ? '#3b82f6' : '#ef4444');
        toast.style.setProperty('border-left', '4px solid');
        toast.style.setProperty('padding', '12px 16px');
        toast.style.setProperty('border-radius', '8px');
        toast.style.setProperty('box-shadow', '0 4px 12px rgba(0,0,0,0.15)');
        toast.style.setProperty('font-size', '0.85rem');
        toast.style.setProperty('max-width', '420px');
        toast.style.setProperty('color', 'white');
        const icon = type === 'success' ? 'check-circle' : type === 'info' ? 'info' : 'warning-circle';
        toast.innerHTML = `<i class="ph ph-${icon}"></i> <span>${msg}</span>`;
        container.insertBefore(toast, container.firstChild);
        setTimeout(() => toast.remove(), duration);
    }

    // --- Components logic ---
    async loadQuote() {
        const el = document.getElementById('daily-quote');
        const authorEl = document.getElementById('quote-author');
        if (!el) return;

        // Try getting from Cloud Sync first
        const cloudQuote = Store.get(Store.KEYS.DAILY_QUOTE);

        if (cloudQuote && cloudQuote.text) {
            el.textContent = `"${cloudQuote.text}"`;
            authorEl.textContent = cloudQuote.author ? `- ${cloudQuote.author}` : '';
            return;
        }

        // Fallback (Offline/First Load)
        el.textContent = "\"Caricamento ispirazione...\"";
        authorEl.textContent = "";
    }

    // --- Report Page ---

    initReportForm(reportToEdit = null) {
        const list = document.getElementById('contacts-list');
        if (list) {
            list.innerHTML = '';
            Store.getContacts().forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.company;
                list.appendChild(opt);
            });
        }

        const inputs = ['field-start', 'field-end', 'field-lunch', 'field-type', 'field-date', 'field-absence'];
        inputs.forEach(id => {
            document.getElementById(id)?.addEventListener('change', () => this.calculateHours());
        });

        // Dedicated listener for absence selection (auto-presets 8h for ferie)
        const absenceSelect = document.getElementById('field-absence');
        if (absenceSelect) {
            absenceSelect.addEventListener('change', (e) => {
                const val = e.target.value;
                if (val === 'ferie') {
                    const startEl = document.getElementById('field-start');
                    const endEl = document.getElementById('field-end');
                    const typeEl = document.getElementById('field-type');
                    const locEl = document.getElementById('field-location');
                    if (!startEl.value || !endEl.value) {
                        startEl.value = '08:00';
                        endEl.value = '16:00';
                        document.getElementById('field-lunch').checked = false;
                    }
                    if (!typeEl.value) typeEl.value = 'sede';
                    if (!locEl.value) locEl.value = 'Ferie';
                }
                this.calculateHours();
            });
        }

        if (reportToEdit && reportToEdit.id) {
            this.editReportId = reportToEdit.id;
            document.getElementById('report-title').innerText = "Modifica Report";
            document.getElementById('field-id').value = reportToEdit.id;
            document.getElementById('field-date').value = reportToEdit.date;
            document.getElementById('field-type').value = reportToEdit.type || '';
            document.getElementById('field-absence').value = reportToEdit.absence || '';
            document.getElementById('field-start').value = reportToEdit.startTime || '';
            document.getElementById('field-end').value = reportToEdit.endTime || '';
            document.getElementById('field-lunch').checked = !!reportToEdit.lunchBreak;
            document.getElementById('field-location').value = reportToEdit.location || '';
            document.getElementById('field-notes').value = reportToEdit.notes || '';
            this.calculateHours();
        } else {
            this.editReportId = null;
            document.getElementById('report-title').innerText = "Nuovo Report";
            document.getElementById('field-id').value = '';

            let targetDate = '';
            if (typeof reportToEdit === 'string') {
                targetDate = reportToEdit;
            } else if (reportToEdit && reportToEdit.date) {
                targetDate = reportToEdit.date;
            }

            if (targetDate) {
                document.getElementById('field-date').value = targetDate;
            } else {
                const now = new Date();
                const ly = now.getFullYear();
                const lm = String(now.getMonth() + 1).padStart(2, '0');
                const ld = String(now.getDate()).padStart(2, '0');
                document.getElementById('field-date').value = `${ly}-${lm}-${ld}`;
            }

            document.getElementById('field-type').value = '';
            document.getElementById('field-absence').value = '';
            document.getElementById('field-start').value = '';
            document.getElementById('field-end').value = '';
            document.getElementById('field-lunch').checked = false;
            document.getElementById('field-location').value = '';
            document.getElementById('field-notes').value = '';
            this.calculateHours();
        }
    }

    handleTypeChange(type) {
        if (type === 'sede') {
            document.getElementById('field-start').value = '08:00';
            document.getElementById('field-end').value = '17:00';
            document.getElementById('field-lunch').checked = true;
            document.getElementById('field-location').value = 'Tecnosistem';
            this.calculateHours();
        }
    }

    calculateHours() {
        const start = document.getElementById('field-start').value;
        const end = document.getElementById('field-end').value;
        const lunch = document.getElementById('field-lunch').checked;
        const absenceVal = document.getElementById('field-absence')?.value || '';

        if (!start || !end) return;

        const d1 = new Date(`2000-01-01T${start}`);
        const d2 = new Date(`2000-01-01T${end}`);

        let diffMs = d2 - d1;
        if (diffMs < 0) diffMs += 24 * 60 * 60 * 1000;

        let diffHrs = diffMs / (1000 * 60 * 60);
        if (lunch) diffHrs -= 1;
        if (diffHrs < 0) diffHrs = 0;

        const dateVal = document.getElementById('field-date').value;
        let day = 0;
        let isWeekend = false;
        if (dateVal) {
            const parts = dateVal.split('-').map(Number);
            if (parts.length === 3) {
                const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
                day = dateObj.getDay(); // 0=Sun, 6=Sat
                isWeekend = (day === 0 || day === 6);
            }
        }

        let overtime25 = 0;
        let overtime50 = 0;

        // No overtime for absences (ferie, malattia, permesso)
        const isAbsence = (absenceVal !== '');

        if (!isAbsence) {
            if (isWeekend) {
                overtime50 = diffHrs;
            } else {
                overtime25 = Math.max(0, diffHrs - 8);
            }
        }

        document.getElementById('calc-total').textContent = diffHrs.toFixed(1) + 'h';

        let otString = '';
        if (overtime25 > 0) otString += `<span class="text-gold">${overtime25.toFixed(1)}h (25%)</span> `;
        if (overtime50 > 0) otString += `<span style="color:#f87171;">${overtime50.toFixed(1)}h (50%)</span>`;
        if (otString === '') otString = '0h';

        document.getElementById('calc-overtime').innerHTML = otString;

        document.getElementById('field-ot25').value = overtime25.toFixed(2);
        document.getElementById('field-ot50').value = overtime50.toFixed(2);
    }

    async handleReportSubmit(e) {
        e.preventDefault();
        const btn = document.getElementById('save-btn');
        btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Salvataggio...';

        const fd = new FormData(e.target);
        const report = Object.fromEntries(fd.entries());
        report.lunchBreak = !!report.lunchBreak;
        report.totalHours = document.getElementById('calc-total').textContent;
        report.overtime = document.getElementById('calc-overtime').innerText;
        report.overtime25 = document.getElementById('field-ot25').value;
        report.overtime50 = document.getElementById('field-ot50').value;
        report.timestamp = new Date().toISOString();

        if (!report.id) report.id = Date.now().toString();

        if (this.editReportId) {
            Store.updateReport(report);
        } else {
            Store.addReport(report);
        }

        const result = await API.saveReport(report);

        btn.innerHTML = '<i class="ph ph-floppy-disk"></i> Salva Report';

        if (result.success) {
            this.showToast('Report salvato!');
        } else {
            this.showToast('Salvato Offline: ' + (result.error || 'Network'), 'warning');
        }

        const locationName = report.location;
        if (locationName && locationName.toLowerCase() !== 'tecnosistem') {
            const exists = Store.getContacts().find(c => c.company.toLowerCase() === locationName.toLowerCase());
            if (!exists) {
                const newContact = {
                    id: Date.now().toString() + '_auto',
                    company: locationName,
                    city: '', street: '', number: '', person: '', phone: ''
                };
                Store.addContact(newContact);
                API.saveContact(newContact);
                this.showToast('Luogo aggiunto in Rubrica', 'success');
            }
        }

        setTimeout(() => this.navigate('home'), 1000);
    }

    // --- Contacts Page ---

    renderContacts() {
        const container = document.getElementById('contacts-list-view');
        const contacts = Store.getContacts();

        if (contacts.length === 0) {
            container.innerHTML = '<p class="text-center text-muted">Nessun contatto.</p>';
            return;
        }

        container.innerHTML = contacts.map(c => {
            const fullAddress = [c.street, c.number, c.city].filter(Boolean).join(', ');
            return `
            <div class="card" style="display:flex; justify-content:space-between; align-items:center;">
                <div style="flex:1;">
                    <strong>${c.company}</strong>
                    <div style="font-size:0.85rem; color:#aaa;">${fullAddress || 'Nessun indirizzo'}</div>
                    <!-- Highlighted Contact Person -->
                    <div class="contact-highlight">
                        <i class="ph ph-user"></i> ${c.person || 'Nessun referente'}
                    </div>
                </div>
                <div style="display:flex; gap:8px;">
                     <button class="btn btn-icon-only text-white" style="background:#3b82f6;" onclick="app.editContact('${c.id}')">
                        <i class="ph ph-pencil-simple" style="color:white; font-weight:bold;"></i>
                    </button>
                    ${fullAddress ? `<a href="https://maps.apple.com/?q=${encodeURIComponent(fullAddress)}" target="_blank" class="btn btn-icon-only btn-primary"><i class="ph ph-map-pin"></i></a>` : ''}
                    ${c.phone ? `<a href="tel:${c.phone}" class="btn btn-icon-only btn-primary"><i class="ph ph-phone"></i></a>` : ''}
                    <button class="btn btn-icon-only" style="background:#ef4444;" onclick="app.deleteContact('${c.id}')">
                        <i class="ph ph-trash"></i>
                    </button>
                </div>
            </div>
        `}).join('');
    }

    editContact(id) {
        const c = Store.getContacts().find(x => String(x.id) === String(id));
        if (!c) return;

        document.getElementById('contact-form-title').innerText = "Modifica Contatto";
        document.getElementById('contact-id').value = c.id;
        document.getElementById('contact-company').value = c.company;
        document.getElementById('contact-city').value = c.city || '';
        document.getElementById('contact-street').value = c.street || '';
        document.getElementById('contact-number').value = c.number || '';
        document.getElementById('contact-person').value = c.person;
        document.getElementById('contact-phone').value = c.phone;

        document.getElementById('contact-cancel-edit').classList.remove('hidden');
        document.getElementById('contact-form-card').scrollIntoView({ behavior: 'smooth' });
    }

    cancelContactEdit() {
        document.getElementById('contact-form').reset();
        document.getElementById('contact-id').value = '';
        document.getElementById('contact-form-title').innerText = "Nuovo Contatto";
        document.getElementById('contact-cancel-edit').classList.add('hidden');
    }

    async handleContactSubmit(e) {
        e.preventDefault();
        const fd = new FormData(e.target);
        const contact = Object.fromEntries(fd.entries());

        if (contact.id) {
            Store.updateContact(contact);
            this.showToast('Contatto aggiornato');
        } else {
            Store.addContact(contact);
            this.showToast('Contatto aggiunto');
        }

        this.renderContacts();
        this.cancelContactEdit();

        const res = await API.saveContact(contact);
        if (res && res.success) {
            const contacts = Store.getContacts().map(c =>
                String(c.id) === String(contact.id) ? { ...c, synced: true } : c
            );
            Store.set(Store.KEYS.CONTACTS, contacts);
        }
    }

    deleteContact(id) {
        if (confirm('Eliminare contatto?')) {
            Store.deleteContact(id);
            this.renderContacts();
            API.deleteContact(id);
        }
    }

    // --- PDF Generation Helper ---
    generatePDFDoc(scope) {
        const reports = Store.getReports();
        if (reports.length === 0) {
            alert("Nessun dato da esportare.");
            return null;
        }

        const picker = document.getElementById('export-month') || document.getElementById('salary-month');
        const selectedValue = picker ? picker.value : new Date().toISOString().slice(0, 7);

        // Scope Logic
        let filtered = [];
        let title = '';
        let filename = '';
        let monthName = '';
        let year = '';

        const monthsIt = [
            'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
            'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'
        ];

        if (scope === 'month') {
            const parts = selectedValue.split('-');
            year = parts[0];
            const monthIdx = parseInt(parts[1], 10) - 1;
            monthName = monthsIt[monthIdx] || parts[1];

            filtered = reports.filter(r => r.date && r.date.startsWith(selectedValue));
            title = `Report Mensile: ${monthName} ${year}`;
            filename = `Report ${monthName} ${year}.pdf`;
        } else {
            year = selectedValue.split('-')[0];
            monthName = '';
            filtered = reports.filter(r => r.date && r.date.startsWith(year));
            title = `Report Annuale: ${year}`;
            filename = `Report Anno ${year}.pdf`;
        }

        // Chronological order
        filtered.sort((a, b) => new Date(a.date) - new Date(b.date));

        if (filtered.length === 0) {
            alert(`Nessun report trovato per il periodo: ${title}`);
            return null;
        }

        // --- PDF Generation ---
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // Title
        doc.setFontSize(18);
        doc.setTextColor(40);
        doc.text("Resoconto Interventi - Tecnosistem", 14, 22);

        doc.setFontSize(11);
        doc.setTextColor(100);
        doc.text(title, 14, 30);
        doc.text(`Generato il: ${new Date().toLocaleDateString('it-IT')}`, 14, 36);

        // Prepare Table Data & Calculate Hours Breakdown
        const parseNum = (v) => {
            if (v === undefined || v === null || v === '') return 0;
            const n = parseFloat(String(v).replace(',', '.'));
            return isNaN(n) ? 0 : n;
        };

        let totaleOrdinarie = 0;
        let totaleFerie = 0;
        let totaleOt25 = 0;
        let totaleOt50 = 0;
        let totaleAltreAssenze = 0;

        const tableBody = filtered.map(r => {
            const dateStr = r.date ? r.date.split('-').reverse().join('/') : '';
            const type = r.type ? r.type.toUpperCase() : '';
            let displayType = type;
            let displayLoc = r.location || '';
            const noteLower = (r.notes || '').toLowerCase();
            const locLower = (r.location || '').toLowerCase();
            const typeLower = (r.type || '').toLowerCase();
            const absenceVal = r.absence ? String(r.absence).trim().toLowerCase() : '';

            // Detect Ferie vs Other Absences
            const isFerie = (absenceVal === 'ferie' || 
                             typeLower === 'ferie' || 
                             locLower === 'ferie' || 
                             (!absenceVal && noteLower.includes('ferie')));

            const isOtherAbsence = !isFerie && (
                absenceVal === 'malattia' || absenceVal === 'permesso' ||
                typeLower === 'assenza' || r.absence === true || String(r.absence) === 'true' ||
                noteLower.includes('malattia') || noteLower.includes('permesso') || noteLower.includes('mutua')
            );

            const isAbsence = isFerie || isOtherAbsence;

            if (isAbsence) {
                if (isFerie) {
                    displayType = 'FERIE';
                    displayLoc = r.notes || r.location || 'Ferie';
                } else if (absenceVal) {
                    displayType = absenceVal.toUpperCase();
                    displayLoc = r.notes || r.location || `(${absenceVal})`;
                } else {
                    displayType = 'ASSENZA';
                    displayLoc = r.notes || r.location || '(Assenza)';
                }
            }

            const rawHours = parseNum(r.totalHours);
            let rHours = 0;
            let rOt25 = 0;
            let rOt50 = 0;
            let rOrdinarie = 0;
            let strText = '';

            if (isFerie) {
                rHours = rawHours > 0 ? rawHours : 8.0;
                totaleFerie += rHours;
            } else if (isOtherAbsence) {
                rHours = rawHours > 0 ? rawHours : 8.0;
                totaleAltreAssenze += rHours;
            } else {
                rHours = rawHours;

                // Check Weekend
                let isWeekend = false;
                if (r.date) {
                    const parts = r.date.split('-').map(Number);
                    if (parts.length === 3) {
                        const d = new Date(parts[0], parts[1] - 1, parts[2]);
                        const dow = d.getDay();
                        isWeekend = (dow === 0 || dow === 6);
                    }
                }

                // Overtime calculation
                const savedOt25 = parseNum(r.overtime25);
                const savedOt50 = parseNum(r.overtime50);

                if (savedOt25 > 0 || savedOt50 > 0) {
                    rOt25 = savedOt25;
                    rOt50 = savedOt50;
                } else if (rHours > 0) {
                    if (isWeekend) {
                        rOt50 = rHours;
                    } else if (rHours > 8) {
                        rOt25 = rHours - 8;
                    }
                }

                rOrdinarie = Math.max(0, rHours - rOt25 - rOt50);

                totaleOrdinarie += rOrdinarie;
                totaleOt25 += rOt25;
                totaleOt50 += rOt50;

                const partsStr = [];
                if (rOt25 > 0) partsStr.push(`${rOt25.toFixed(1)}h (25%)`);
                if (rOt50 > 0) partsStr.push(`${rOt50.toFixed(1)}h (50%)`);
                strText = partsStr.join(' ') || (r.overtime && r.overtime !== '0h' ? r.overtime : '');
            }

            const hoursDisplay = rHours > 0 ? rHours.toFixed(1) : (r.totalHours || '');
            const timeDisplay = (r.startTime && r.endTime) ? `${r.startTime}-${r.endTime}` : (isAbsence ? 'Giornata' : '');

            return [
                dateStr,
                displayType,
                displayLoc,
                timeDisplay,
                hoursDisplay,
                strText,
                r.notes || ''
            ];
        });

        doc.autoTable({
            head: [['Data', 'Tipo', 'Luogo/Motivo', 'Orario', 'Ore', 'Str.', 'Note']],
            body: tableBody,
            startY: 44,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 2 },
            headStyles: { fillColor: [22, 163, 74] }, // Greenish header
            alternateRowStyles: { fillColor: [240, 240, 240] }
        });

        // Totals Calculations
        const totaleComplessivo = totaleOrdinarie + totaleFerie + totaleOt25 + totaleOt50 + totaleAltreAssenze;

        let finalY = doc.lastAutoTable.finalY + 8;
        const pageHeight = doc.internal.pageSize.getHeight();
        const boxHeight = totaleAltreAssenze > 0 ? 44 : 38;
        const requiredSpace = boxHeight + 8;

        if (finalY + requiredSpace > pageHeight - 15) {
            doc.addPage();
            finalY = 20;
        }

        // Totals Box Layout
        const boxX = 14;
        const boxY = finalY;
        const boxWidth = 115;

        // Background Box
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.3);
        doc.roundedRect(boxX, boxY, boxWidth, boxHeight, 2, 2, 'FD');

        // Header inside Box
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(22, 163, 74);
        const periodTitle = scope === 'month' ? 'Riepilogo Ore Mese' : 'Riepilogo Ore Anno';
        doc.text(periodTitle, boxX + 4, boxY + 6);

        // Overall Total Hours
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(15, 23, 42);
        doc.text("Totale Ore:", boxX + 4, boxY + 12.5);
        doc.text(`${totaleComplessivo.toFixed(1)} h`, boxX + 110, boxY + 12.5, { align: 'right' });

        // Divider Line
        doc.setDrawColor(226, 232, 240);
        doc.line(boxX + 4, boxY + 15, boxX + 111, boxY + 15);

        // Breakdown items
        doc.setFontSize(8.5);

        // 1. Ore Ordinarie
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(51, 65, 85);
        doc.text("• Ore Ordinarie:", boxX + 6, boxY + 20);
        doc.setFont('helvetica', 'bold');
        doc.text(`${totaleOrdinarie.toFixed(1)} h`, boxX + 110, boxY + 20, { align: 'right' });

        // 2. Ore di Ferie
        doc.setFont('helvetica', 'normal');
        doc.text("• Ore di Ferie:", boxX + 6, boxY + 25);
        doc.setFont('helvetica', 'bold');
        doc.text(`${totaleFerie.toFixed(1)} h`, boxX + 110, boxY + 25, { align: 'right' });

        // 3. Straordinari al 25%
        doc.setFont('helvetica', 'normal');
        doc.text("• Ore Straordinarie al 25%:", boxX + 6, boxY + 30);
        doc.setFont('helvetica', 'bold');
        doc.text(`${totaleOt25.toFixed(1)} h`, boxX + 110, boxY + 30, { align: 'right' });

        // 4. Straordinari al 50%
        doc.setFont('helvetica', 'normal');
        doc.text("• Ore Straordinarie al 50%:", boxX + 6, boxY + 35);
        doc.setFont('helvetica', 'bold');
        doc.text(`${totaleOt50.toFixed(1)} h`, boxX + 110, boxY + 35, { align: 'right' });

        if (totaleAltreAssenze > 0) {
            doc.setFont('helvetica', 'normal');
            doc.text("• Altre Assenze (Malattia/Permessi):", boxX + 6, boxY + 40);
            doc.setFont('helvetica', 'bold');
            doc.text(`${totaleAltreAssenze.toFixed(1)} h`, boxX + 110, boxY + 40, { align: 'right' });
        }

        // Signature Area (Right side)
        const signX = 145;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text("Firma dipendente:", signX, boxY + 8);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        const _signUser = Auth.getCurrentUser(); doc.text(_signUser ? _signUser.name : "Fabio Sandrini", signX, boxY + 20);

        doc.setDrawColor(148, 163, 184);
        doc.setLineWidth(0.4);
        doc.line(signX, boxY + 23, signX + 48, boxY + 23);

        return { doc, filename, title, monthName, year, selectedValue };
    }

    // --- Export Logic (PDF) ---
    exportPDF(scope) {
        const result = this.generatePDFDoc(scope);
        if (!result) return;
        result.doc.save(result.filename);
    }

    // --- Send PDF via Native Email / Mail App (Apertura Immediata Diretta) ---
    async sendPDFViaEmail(scope = 'month') {
        const result = this.generatePDFDoc(scope);
        if (!result) return;

        const { doc, filename, monthName, year } = result;

        const emailTo = 'amministrazione@tecnosistem.com';
        const emailSubject = scope === 'month'
            ? `Report ${monthName} ${year}`
            : `Report Anno ${year}`;
        
        const currentUser = Auth.getCurrentUser();
        const senderName = currentUser ? currentUser.name : 'Sandrini Fabio';
        const emailBody = `ciao Simona ti inoltro il Report del mese di ${monthName} ${year}, buona giornata.

${senderName}`;

        const pdfBlob = doc.output('blob');
        const pdfFile = new File([pdfBlob], filename, { type: 'application/pdf' });

        // Copia destinatario negli appunti per comodità immediata
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(emailTo);
            }
        } catch (e) {
            console.warn("Clipboard access:", e);
        }

        // Su iPhone/iOS Safari e dispositivi che supportano la condivisione diretta di file:
        // Apre direttamente il pannello nativo con l'app Mail e il PDF già allegato!
        if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
            try {
                this.showToast(`Apertura Mail... (Destinatario copiato: ${emailTo})`, 'success');
                await navigator.share({
                    files: [pdfFile],
                    title: emailSubject,
                    text: `A: ${emailTo}
Oggetto: ${emailSubject}

${emailBody}`
                });
                return;
            } catch (err) {
                if (err.name === 'AbortError') return;
                console.warn("Share fallback:", err);
            }
        }

        // Fallback immediato con mailto per PC Desktop / browser senza file sharing:
        // Scarica subito il PDF e apre immediatamente il client mail con destinatario e oggetto già compilati!
        doc.save(filename);
        const mailtoUrl = `mailto:${emailTo}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
        window.location.href = mailtoUrl;
        this.showToast('Mail aperta con destinatario e oggetto! Il PDF è nei file.', 'success');
    }

    // --- History Page ---
    // Pagination state for History view
    getPaginationState() {
        const key = Store.getUserKey('history_pagination');
        const saved = localStorage.getItem(key);
        if (saved) {
            try {
                return JSON.parse(saved);
            } catch (e) { /* ignore */ }
        }
        return { currentPage: 1, pageSize: 10 };
    }

    savePaginationState(state) {
        const key = Store.getUserKey('history_pagination');
        localStorage.setItem(key, JSON.stringify(state));
    }

    // Helper: render a single report card
    renderReportCard(r) {
        let dateDisplay = r.date;
        if (r.date && r.date.includes('-')) {
            const parts = r.date.split('-');
            if (parts.length === 3) {
                dateDisplay = `${parts[2]}/${parts[1]}/${parts[0]}`;
            }
        }

        // Determine Status/Badge (Case Insensitive & Smart Detection)
        const typeNorm = (r.type || '').trim().toUpperCase();
        const noteLower = (r.notes || '').toLowerCase();

        // Treat as Absence if:
        // 1. Explicitly marked as absence (boolean)
        // 2. Absence field contains a string (e.g., 'ferie', 'malattia')
        // 3. Type is 'Assenza'
        // 4. Notes contain keywords like 'ferie', 'malattia', 'permesso', 'mutua'
        let isAbsence = r.absence === true || String(r.absence) === 'true' || (r.absence && r.absence !== '') || typeNorm === 'ASSENZA';
        if (!isAbsence && (noteLower.includes('ferie') || noteLower.includes('malattia') || noteLower.includes('permesso') || noteLower.includes('mutua') || noteLower.includes('lutto') || noteLower.includes('infortunio'))) {
            isAbsence = true;
        }

        // Badge Class Helper
        const getBadgeClass = (t, isAbs) => {
            if (isAbs) return 'badge-assenza';
            if (t === 'SEDE') return 'badge-sede';
            if (t.includes('TRASFERTA')) return 'badge-trasferta';
            if (t.includes('SMART')) return 'badge-smart';
            return 'badge';
        };

        const badgeClass = getBadgeClass(typeNorm, isAbsence);
        // If detected via notes or absence field, show specific label if possible
        let badgeLabel = typeNorm;
        if (isAbsence) {
            // Use the concrete absence type if available, otherwise fallback to "ASSENZA"
            badgeLabel = (r.absence && typeof r.absence === 'string' && r.absence !== 'true') ? r.absence.toUpperCase() : 'ASSENZA';
        }

        // Border Color Logic
        let borderColor = '#eab308'; // Default Yellow
        if (isAbsence) borderColor = '#ef4444'; // Red
        else if (typeNorm === 'SEDE') borderColor = '#3b82f6'; // Blue
        else if (typeNorm.includes('TRASFERTA')) borderColor = '#eab308'; // Yellow
        else if (typeNorm.includes('SMART')) borderColor = '#10b981'; // Green

        // Main Title Logic: If Absence, show the Note (Reason). If Work, show Location.
        const mainTitle = isAbsence ? (r.notes || 'Assenza Generica') : r.location;
        const mainTitleColor = isAbsence ? '#f87171' : 'inherit'; // Red title for absence

        return `
            <div class="card" style="border-left: 4px solid ${borderColor};">
                <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <strong class="text-gold" style="font-size:1.1rem;">${dateDisplay}</strong>
                         ${r.synced ? '<i class="ph ph-check-circle" style="color:#22c55e; font-size:0.8rem"></i>' : '<i class="ph ph-circle" style="color:#aaa; font-size:0.8rem"></i>'}
                    </div>
                    <span class="badge ${badgeClass}">${badgeLabel}</span>
                </div>

                <!-- Main Title: Location OR Absence Reason -->
                <div style="font-weight:600; font-size:1rem; margin-bottom:4px; color:${mainTitleColor}; text-transform: capitalize;">
                    ${isAbsence ? '<i class="ph ph-warning-circle"></i> ' : ''}${mainTitle}
                </div>

                ${isAbsence ?
                    /* Absence Layout: Simplified (Title is enough usually, maybe show hours if > 0) */
                    (r.totalHours && r.totalHours !== '0' && r.totalHours !== '0.0' ? `<div style="font-size:0.9rem; color:#aaa;">Ore segnate: <strong>${r.totalHours}</strong></div>` : '')
                    :
                    /* Regular Work Layout: Hours + Notes if any */
                    `<div style="font-size:0.9rem; color:#aaa;">
                        ${r.startTime} - ${r.endTime} &nbsp;|&nbsp; Tot: <strong>${r.totalHours}</strong>
                        ${r.overtime && r.overtime !== '0.0h' ? `<span style="color:#fbbf24; margin-left:5px;">(Str: ${r.overtime})</span>` : ''}
                     </div>
                     ${r.notes ? `<div style="font-size:0.85rem; color:#888; margin-top:5px; font-style:italic;">"${r.notes}"</div>` : ''}`
                }

                <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:10px; padding-top:10px; border-top:1px solid rgba(255,255,255,0.05);">
                    <button class="btn btn-icon-only text-white" style="background:#3b82f6; width:auto; padding:6px 12px; color:white !important;" onclick="app.editReport('${r.id}')">
                        <i class="ph ph-pencil-simple" style="color:white !important;"></i> Modifica
                    </button>
                    <button class="btn btn-icon-only text-white" style="background:#ef4444; width:auto; padding:6px 12px; color:white !important;" onclick="app.deleteReport('${r.id}')">
                        <i class="ph ph-trash" style="color:white !important;"></i> Elimina
                    </button>
                </div>
            </div>
        `;
    }

    renderHistory() {
        const container = document.getElementById('history-list');
        const paginationState = this.getPaginationState();
        const currentPage = paginationState.currentPage;
        const pageSize = paginationState.pageSize;

        // SORT REPORTS: Most recent first
        const reports = Store.getReports().sort((a, b) => new Date(b.date) - new Date(a.date));

        if (reports.length === 0) {
            container.innerHTML = '<p class="text-center text-muted">Nessun report.</p>';
            this.savePaginationState({ currentPage: 1, pageSize });
            return;
        }

        // Reset pagination if it exceeds available items
        const totalPages = Math.ceil(reports.length / pageSize);
        if (currentPage > totalPages) {
            paginationState.currentPage = totalPages;
            this.savePaginationState(paginationState);
        }

        // Paginate
        const startIndex = (currentPage - 1) * pageSize;
        const paginatedReports = reports.slice(startIndex, startIndex + pageSize);

        container.innerHTML = paginatedReports.map(r => this.renderReportCard(r)).join('');

        // Add pagination controls if needed
        const paginationControls = document.getElementById('pagination-controls');
        if (totalPages > 1) {
            const paginationHtml = this.renderPaginationControls(currentPage, totalPages);
            container.innerHTML += paginationHtml;
            if (paginationControls) paginationControls.style.display = 'flex';
        } else {
            if (paginationControls) paginationControls.style.display = 'none';
        }

        this.savePaginationState({ currentPage, pageSize });
    }

    renderPaginationControls(currentPage, totalPages) {
        const prevDisabled = currentPage <= 1;
        const nextDisabled = currentPage >= totalPages;

        let pageButtons = '';
        const maxVisiblePages = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
        let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
        if (endPage - startPage < maxVisiblePages - 1) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            const isCurrent = i === currentPage;
            pageButtons += `<button class="btn ${isCurrent ? 'btn-primary' : 'btn-secondary'}" style="margin:0; ${isCurrent ? 'font-weight:600;' : ''}" onclick="app.goToPage(${i})">${i}</button>`;
        }

        return `
            <div style="display:flex; justify-content:center; align-items:center; gap:8px; margin-top:20px; padding:10px 0;">
                <button class="btn btn-sm" style="padding:6px 12px;" onclick="app.prevPage()" ${prevDisabled ? 'disabled' : ''}>
                    <i class="ph ph-chevron-left"></i>
                </button>
                ${pageButtons}
                <button class="btn btn-sm" style="padding:6px 12px;" onclick="app.nextPage()" ${nextDisabled ? 'disabled' : ''}>
                    <i class="ph ph-chevron-right"></i>
                </button>
                <span style="font-size:0.85rem; color:#888; margin-left:8px;">
                    ${currentPage} / ${totalPages}
                </span>
            </div>
        `;
    }

    prevPage() {
        const paginationState = this.getPaginationState();
        if (paginationState.currentPage > 1) {
            paginationState.currentPage--;
            this.savePaginationState(paginationState);
            this.renderHistory();
        }
    }

    nextPage() {
        const paginationState = this.getPaginationState();
        const reports = Store.getReports().sort((a, b) => new Date(b.date) - new Date(a.date));
        const totalPages = Math.ceil(reports.length / paginationState.pageSize);
        if (paginationState.currentPage < totalPages) {
            paginationState.currentPage++;
            this.savePaginationState(paginationState);
            this.renderHistory();
        }
    }

    goToPage(page) {
        const paginationState = this.getPaginationState();
        const reports = Store.getReports().sort((a, b) => new Date(b.date) - new Date(a.date));
        const totalPages = Math.ceil(reports.length / paginationState.pageSize);
        if (page >= 1 && page <= totalPages) {
            paginationState.currentPage = page;
            this.savePaginationState(paginationState);
            this.renderHistory();
        }
    }

    setPageSize(size) {
        const paginationState = this.getPaginationState();
        paginationState.pageSize = size;
        paginationState.currentPage = 1;
        this.savePaginationState(paginationState);
        this.renderHistory();
    }

    editReport(id) {
        const r = Store.getReports().find(x => x.id === id);
        if (r) {
            this.navigate('report', r);
        }
    }

    deleteReport(id) {
        if (confirm('Eliminare report definitivamente?')) {
            Store.deleteReport(id);
            this.renderHistory();
            API._post('deleteReport', { id });
        }
    }

    // --- Salary Page ---

    toggleSettings() {
        document.getElementById('settings-modal').classList.toggle('hidden');
    }

    saveSettings(e) {
        e.preventDefault();
        const fd = new FormData(e.target);
        const settings = Object.fromEntries(fd.entries());
        Object.keys(settings).forEach(k => {
            let val = parseFloat(settings[k]);
            settings[k] = isNaN(val) ? 0 : val;
        });

        const currentMonth = document.getElementById('salary-month').value || new Date().toISOString().slice(0, 7);
        Store.saveSettings(settings, currentMonth); // Save to specific month!

        const currentUser = Auth.getCurrentUser();
        if (!currentUser || currentUser.isPrimary) {
            API._post('saveSettings', { month: currentMonth, ...settings });
        } else {
            // Aggiorna i parametri base anche sul profilo utente locale
            currentUser.baseSalary = settings.baseSalary;
            currentUser.hourlyRate = settings.hourlyRate;
            Auth.setCurrentUser(currentUser);
            const users = Auth.getUsers().map(u => u.id === currentUser.id ? { ...u, baseSalary: settings.baseSalary, hourlyRate: settings.hourlyRate } : u);
            Auth.saveUsers(users);
        }

        this.toggleSettings();
        this.renderSalary(currentMonth);
        this.showToast(`Impostazioni salvate per ${currentMonth}`);
    }

    // Helper to calculate stats for a given month
    calculateSalaryStats(monthStr) {
        const settings = Store.getSettings(monthStr);
        const reports = Store.getReports().filter(r => r.date.startsWith(monthStr));

        let daysWorked = { sede: 0, rientro: 0, notte: 0, estero: 0, totale: 0 };
        let totalHours = 0;
        let ot25 = 0;
        let ot50 = 0;

        reports.forEach(r => {
            const parseNum = (v) => {
                const n = parseFloat(String(v).replace(',', '.'));
                return isNaN(n) ? 0 : n;
            };

            const hrs = parseNum(r.totalHours);
            const o25 = parseNum(r.overtime25);
            const o50 = parseNum(r.overtime50);

            if (hrs > 0) daysWorked.totale++;
            totalHours += hrs;

            const type = (r.type || '').toLowerCase();
            if (type === 'sede') daysWorked.sede++;
            if (type === 'trasferta_rientro') daysWorked.rientro++;
            if (type === 'trasferta_notte') daysWorked.notte++;
            if (type === 'trasferta_estero') daysWorked.estero++;

            ot25 += o25;
            ot50 += o50;
        });

        // CALCULATION ENGINE
        const base = settings.baseSalary;
        const rate = settings.hourlyRate;

        const extra25 = ot25 * (rate * 1.25);
        const extra50 = ot50 * (rate * 1.50);

        const allowanceReturnTotal = daysWorked.rientro * settings.allowanceReturn;
        const allowanceOvernightTotal = daysWorked.notte * settings.allowanceOvernight;
        const allowanceForeignTotal = daysWorked.estero * settings.allowanceForeign;

        const allowance = allowanceReturnTotal + allowanceOvernightTotal + allowanceForeignTotal;

        const lordo = base + extra25 + extra50 + allowance;

        // NETTO ESTIMATION
        const inps = lordo * 0.0919;
        const taxable = lordo - inps;

        // IRPEF (Monthly Brackets Approx)
        let irpef = 0;
        if (taxable <= 2333) {
            irpef = taxable * 0.23;
        } else if (taxable <= 4166) {
            irpef = (2333 * 0.23) + ((taxable - 2333) * 0.35);
        } else {
            irpef = (2333 * 0.23) + ((4166 - 2333) * 0.35) + ((taxable - 4166) * 0.43);
        }

        // Deductions: 150€ max personal allowance, phased out as taxable increases above 2000€
        // Only apply deduction when there's actual taxable income (not when lordo = 0)
        let deductions = 0;
        if (taxable > 0 && taxable <= 2000) {
            deductions = 150;
        } else if (taxable > 2000) {
            deductions = Math.max(0, 150 - ((taxable - 2000) * 0.05));
        }
        const addizionali = taxable * 0.02;
        const netto = taxable - irpef - addizionali + deductions;

        return {
            month: monthStr,
            daysWorked,
            ot25,
            ot50,
            base,
            extra25,
            extra50,
            allowance,
            allowanceReturnTotal,
            allowanceOvernightTotal,
            allowanceForeignTotal,
            lordo,
            netto,
            settings
        };
    }

    formatMoney(amount) {
        if (amount === undefined || amount === null || isNaN(amount)) return '0,00';
        return amount.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    renderSalary(monthStr) {
        try {
            // Default to current month if null/empty
            if (!monthStr) monthStr = new Date().toISOString().slice(0, 7);

            // Ensure Date Picker has the value
            const picker = document.getElementById('salary-month');
            if (picker && picker.value !== monthStr) {
                picker.value = monthStr;
            }

            if (this.showAnnual) {
                const year = monthStr.split('-')[0];
                this.renderAnnualSalary(year);
                return;
            }

            const container = document.getElementById('salary-stats');
            const stats = this.calculateSalaryStats(monthStr);

            container.innerHTML = `
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:20px;">
                    <div class="card text-center" style="margin:0; padding:10px;">
                        <div style="font-size:0.9rem; color:#aaa;">Giorni Lavorati</div>
                        <div style="font-size:1.2rem; font-weight:bold;">${stats.daysWorked.totale}</div>
                        <div style="font-size:0.7rem; color:#888;">${stats.daysWorked.sede} Sede / ${stats.daysWorked.rientro + stats.daysWorked.notte} Trasf.</div>
                    </div>
                    <div class="card text-center" style="margin:0; padding:10px;">
                        <div style="font-size:0.9rem; color:#aaa;">Straordinari</div>
                        <div style="font-size:1.1rem; font-weight:bold;">${stats.ot25.toFixed(1)}h <span style="font-size:0.8rem; font-weight:normal;">(25%)</span></div>
                        <div style="font-size:1.1rem; font-weight:bold;">${stats.ot50.toFixed(1)}h <span style="font-size:0.8rem; font-weight:normal; color:#f87171;">(50%)</span></div>
                    </div>
                </div>
                
                <div class="card mb-4">
                    <h4 style="border-bottom:1px solid rgba(255,255,255,0.1); padding-bottom:5px; margin-bottom:10px;">Dettaglio Lordo</h4>
                    <div class="data-row"><span>Base Mensile</span> <strong>€ ${this.formatMoney(stats.base)}</strong></div>
                    <div class="data-row"><span>Str. 25%</span> <strong>€ ${this.formatMoney(stats.extra25)}</strong></div>
                    <div class="data-row"><span>Str. 50%</span> <strong>€ ${this.formatMoney(stats.extra50)}</strong></div>
                    
                    ${stats.allowanceReturnTotal > 0 ? `<div class="data-row"><span style="color:#aaa; padding-left:10px;">- Ind. Rientro</span> <span>€ ${this.formatMoney(stats.allowanceReturnTotal)}</span></div>` : ''}
                    ${stats.allowanceOvernightTotal > 0 ? `<div class="data-row"><span style="color:#aaa; padding-left:10px;">- Ind. Pernott.</span> <span>€ ${this.formatMoney(stats.allowanceOvernightTotal)}</span></div>` : ''}
                    ${stats.allowanceForeignTotal > 0 ? `<div class="data-row"><span style="color:#aaa; padding-left:10px;">- Ind. Estero</span> <span>€ ${this.formatMoney(stats.allowanceForeignTotal)}</span></div>` : ''}
                    ${stats.allowance === 0 ? `<div class="data-row"><span>Indennità</span> <strong>€ 0,00</strong></div>` : ''}

                    <div class="data-row" style="border-top:1px solid rgba(255,255,255,0.1); margin-top:5px; padding-top:5px;">
                        <span>TOTALE LORDO</span> <strong class="text-white">€ ${this.formatMoney(stats.lordo)}</strong>
                    </div>
                </div>

                <div class="card" style="background: linear-gradient(135deg, rgba(30,41,59,1) 0%, rgba(15,23,42,1) 100%); border:1px solid var(--primary-dim);">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <span>NETTO STIMATO <small style="display:block; font-size:0.7rem; color:#aaa; font-weight:normal;">(CCNL Met. + Coniuge)</small></span>
                        <strong class="text-gold" style="font-size:1.5rem;">€ ${this.formatMoney(stats.netto)}</strong>
                    </div>
                </div>
            `;

            // Populate settings form with stats.settings (which includes defaults if needed)
            const form = document.querySelector('#settings-modal form');
            document.querySelector('#settings-modal h3').innerHTML = `Impostazioni <span class="text-gold">${monthStr}</span>`;
            if (form && stats.settings) {
                Object.keys(stats.settings).forEach(k => {
                    if (form.elements[k]) form.elements[k].value = stats.settings[k];
                });
            }
        } catch (e) {
            console.error("Render Salary Error:", e);
            document.getElementById('salary-stats').innerHTML = `<p class="text-center" style="color:#ef4444;">Errore caricamento dati: ${e.message}</p>`;
        }
    }

    toggleAnnual() {
        this.showAnnual = !this.showAnnual;
        // Don't lose context of current month picker value
        const currentVal = document.getElementById('salary-month')?.value || new Date().toISOString().slice(0, 7);
        this.renderSalary(currentVal);
    }

    renderAnnualSalary(year) {
        const container = document.getElementById('salary-stats');

        let monthsData = [];
        let totalBase = 0;
        let totalLordo = 0;
        let totalNetto = 0;

        // Always iterate 1-12
        for (let i = 1; i <= 12; i++) {
            const m = `${year}-${String(i).padStart(2, '0')}`;
            const stats = this.calculateSalaryStats(m);

            // For annual totals, we only sum if the month actually has REPORTS (work done)
            // OR should we sum base salary regardless? 
            // "13ma è media stipendio base mensile di tutti i mesi" -> Implies we average the base of months available?
            // User says: "voglio comunque vedere tutti i mesi dell'anno e la tredicesima"
            // Let's sum stats.base for the 13th calc (assuming 12 months full year for now)
            // But only sum Lordo/Netto if work was done (stats.lordo > base?) 
            // Actually, if no work, Lordo is just Base? No, if no reports, stats.daysWorked.totale is 0. 
            // CCNL: usually you are paid base even if sick/holiday... but this app tracks REPORTS.
            // If no report, we assume 0 pay?? 
            // User context is "Work Reports". Likely no report = no pay (freelance style logic?) 
            // BUT defaults imply "Stipendio" (Salary). 
            // Let's assume: If 0 reports, we display 0 values but show the Base setting for reference.

            const hasActivity = stats.daysWorked.totale > 0;

            totalBase += stats.base; // Sum base for average (assuming full employment)
            if (hasActivity) {
                totalLordo += stats.lordo;
                totalNetto += stats.netto;
            }

            monthsData.push({ ...stats, hasActivity });
        }

        const tredicesimaLordo = totalBase / 12;
        // Estimate Net for 13th
        const avgTaxRate = totalLordo > 0 ? (1 - (totalNetto / totalLordo)) : 0.30;
        const tredicesimaNetto = tredicesimaLordo * (1 - avgTaxRate);

        const annualLordo = totalLordo + tredicesimaLordo;
        const annualNetto = totalNetto + tredicesimaNetto;

        container.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px;">
                <h3 class="text-gold" style="margin:0;">Riepilogo ${year}</h3>
                <button class="btn btn-sm" onclick="app.toggleAnnual()">
                    <i class="ph ph-arrow-left"></i> Torna al Mese
                </button>
            </div>

            <div class="card mb-4" style="background: linear-gradient(135deg, rgba(30,41,59,1) 0%, rgba(15,23,42,1) 100%);">
                 <div class="data-row"><span>Totale Annuo Lordo (+13ma)</span> <strong>€ ${this.formatMoney(annualLordo)}</strong></div>
                 <div class="data-row"><span>Totale Annuo Netto (+13ma)</span> <strong class="text-gold">€ ${this.formatMoney(annualNetto)}</strong></div>
                 <div class="data-row" style="margin-top:10px; padding-top:10px; border-top:1px solid rgba(255,255,255,0.1); font-size:0.85rem; color:#aaa;">
                    <span>Di cui 13ma (Lordo / Netto)</span> <span>€ ${this.formatMoney(tredicesimaLordo)} / € ${this.formatMoney(tredicesimaNetto)}</span>
                 </div>
            </div>
            
            <div style="max-height:400px; overflow-y:auto; padding-right:5px;">
                ${monthsData.map(d => `
                    <div style="display:flex; justify-content:space-between; padding:12px 0; border-bottom:1px solid rgba(255,255,255,0.05); align-items:center;">
                        <span style="font-weight:bold; width:20%; color:${d.hasActivity ? 'white' : '#777'};">${d.month}</span>
                        <div style="text-align:right; width:80%;">
                            ${d.hasActivity ? `
                                <div style="font-size:0.9rem; display:flex; justify-content:space-between; margin-left:10%;">
                                    <span>Lord: € ${this.formatMoney(d.lordo)}</span>
                                    <span style="color:#fbbf24;">Net: € ${this.formatMoney(d.netto)}</span>
                                </div>
                            ` : `
                                <div style="font-size:0.8rem; color:#555; text-align:right;">(Base: € ${this.formatMoney(d.base)})</div>
                            `}
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }


    // --- Assistente AI Tecnosistem ---
    toggleAIAssistant() {
        const existing = document.getElementById('ai-modal-overlay');
        if (existing) {
            this.closeAIAssistant();
            return;
        }

        const user = Auth.getCurrentUser();
        const userName = user ? user.name.split(' ')[0] : 'Fabio';

        const modalDiv = document.createElement('div');
        modalDiv.id = 'ai-modal-overlay';
        modalDiv.className = 'modal-overlay';
        modalDiv.onclick = () => this.closeAIAssistant();

        modalDiv.innerHTML = `
            <div class="modal-card fade-in ai-modal-card" onclick="event.stopPropagation()">
                <!-- Header Chat AI -->
                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid rgba(255,255,255,0.1); padding-bottom:14px; margin-bottom:12px;">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <div class="ai-icon-pulse" style="width:36px; height:36px; font-size:1.2rem;">
                            <i class="ph ph-sparkle"></i>
                        </div>
                        <div style="text-align:left;">
                            <h3 style="margin:0; font-size:1.15rem; color:var(--text); font-weight:700;">Assistente AI</h3>
                            <span style="font-size:0.75rem; color:var(--primary);">Tecnosistem Intelligence</span>
                        </div>
                    </div>
                    <button type="button" class="btn btn-icon-only" style="padding:4px 8px; font-size:1.1rem; background:rgba(255,255,255,0.1);" onclick="app.closeAIAssistant()">
                        <i class="ph ph-x"></i>
                    </button>
                </div>

                <!-- Chips Domande Rapide -->
                <div class="ai-chips-scroll" style="display:flex; gap:6px; overflow-x:auto; padding-bottom:8px; margin-bottom:10px;">
                    <button type="button" class="ai-chip" onclick="app.sendAIMessage('Come recupero i miei dati dal database?')">☁️ Recupero dati Cloud</button>
                    <button type="button" class="ai-chip" onclick="app.sendAIMessage('Come funziona l''accesso per altri utenti?')">👥 Altri Utenti & Login</button>
                    <button type="button" class="ai-chip" onclick="app.sendAIMessage('Riepilogo ore questo mese')">📊 Riepilogo ore</button>
                    <button type="button" class="ai-chip" onclick="app.sendAIMessage('A quanto ammonta il mio stipendio netto?')">💰 Stima stipendio</button>
                    <button type="button" class="ai-chip" onclick="app.sendAIMessage('Ci sono giorni lavorativi mancanti?')">⚠️ Giorni mancanti</button>
                    <button type="button" class="ai-chip" onclick="app.sendAIMessage('Tariffe indennità trasferte')">🚗 Diarie e tariffe</button>
                </div>

                <!-- Chat Messages Container -->
                <div id="ai-chat-messages" class="ai-chat-body" style="max-height:360px; min-height:220px; overflow-y:auto; display:flex; flex-direction:column; gap:10px; padding:6px 2px; margin-bottom:12px;">
                    <div class="ai-bubble ai-bubble-bot">
                        Ciao <strong>${userName}</strong>! 👋 Sono il tuo assistente virtuale per Orari TS.<br><br>
                        Posso analizzare le tue ore lavorate, calcolare gli straordinari e lo stipendio, verificare se mancano giorni o compilare un report con testo libero!<br><br>
                        <em>Tocca uno dei suggerimenti in alto o scrivi una domanda qui sotto:</em>
                    </div>
                </div>

                <!-- Form Invio Domanda -->
                <form onsubmit="app.handleAISubmit(event)" style="display:flex; gap:8px;">
                    <input type="text" id="ai-user-input" placeholder="Chiedi all'AI (es. Quante ore ho fatto?)" autocomplete="off" style="flex:1; padding:10px 14px; font-size:0.92rem; border-radius:10px; background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.15); color:white;">
                    <button type="submit" class="btn btn-primary btn-icon-only" style="width:46px; height:44px; padding:0; border-radius:10px; flex-shrink:0;">
                        <i class="ph ph-paper-plane-right" style="font-size:1.2rem;"></i>
                    </button>
                </form>

                <!-- Footer Opzionale Chiave API -->
                <div style="margin-top:10px; text-align:center;">
                    <details style="font-size:0.75rem; color:var(--text-muted); cursor:pointer;">
                        <summary>⚙️ Configurazione Chiave API (Opzionale Gemini)</summary>
                        <div style="margin-top:8px; display:flex; gap:6px;">
                            <input type="password" id="ai-api-key-input" placeholder="Incolla chiave Google Gemini API" value="${AI.getApiKey()}" style="font-size:0.75rem; padding:6px; flex:1; border-radius:6px; border:1px solid #444; background:#222; color:white;">
                            <button type="button" class="btn btn-sm" style="font-size:0.75rem; padding:6px 10px; background:rgba(255,255,255,0.15);" onclick="app.saveAIApiKey()">Salva</button>
                        </div>
                    </details>
                </div>
            </div>
        `;

        document.body.appendChild(modalDiv);
        const input = document.getElementById('ai-user-input');
        if (input) input.focus();
    }

    closeAIAssistant() {
        const modal = document.getElementById('ai-modal-overlay');
        if (modal) modal.remove();
    }

    saveAIApiKey() {
        const input = document.getElementById('ai-api-key-input');
        if (input) {
            AI.setApiKey(input.value);
            this.showToast('Chiave API salvata!', 'success');
        }
    }

    handleAISubmit(event) {
        event.preventDefault();
        const input = document.getElementById('ai-user-input');
        if (!input) return;
        const text = input.value.trim();
        if (!text) return;
        input.value = '';
        this.sendAIMessage(text);
    }

    async sendAIMessage(text) {
        const chat = document.getElementById('ai-chat-messages');
        if (!chat) return;

        // Bubble utente
        const userDiv = document.createElement('div');
        userDiv.className = 'ai-bubble ai-bubble-user';
        userDiv.textContent = text;
        chat.appendChild(userDiv);

        // Indicatore di digitazione / thinking
        const botDiv = document.createElement('div');
        botDiv.className = 'ai-bubble ai-bubble-bot';
        botDiv.innerHTML = '<i class="ph ph-spinner ph-spin text-gold"></i> Elaborazione in corso...';
        chat.appendChild(botDiv);
        chat.scrollTop = chat.scrollHeight;

        try {
            const res = await AI.ask(text, Store, Auth);
            
            // Format risposta con markdown pulito e sicuro
            let rawText = res.text || '';
            let formatted = rawText
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/\*\*(.+?)\*\*/gs, '<strong>$1</strong>')
                .replace(/\*([^\*\n]+?)\*/g, '<em>$1</em>')
                .replace(/\n/g, '<br>');

            botDiv.innerHTML = formatted;

            // Se l'AI propone un'azione rapida
            if (res.action) {
                const actionBtn = document.createElement('button');
                actionBtn.className = 'btn btn-primary btn-sm';
                actionBtn.style.marginTop = '10px';
                actionBtn.style.display = 'inline-flex';
                actionBtn.style.width = 'auto';
                actionBtn.style.padding = '8px 14px';
                actionBtn.style.fontSize = '0.85rem';
                actionBtn.innerHTML = res.action.label;
                actionBtn.onclick = () => this.handleAIAction(res.action);
                botDiv.appendChild(document.createElement('br'));
                botDiv.appendChild(actionBtn);
            }

        } catch (err) {
            botDiv.innerHTML = `<span style="color:#ef4444;">Si è verificato un errore nell'elaborazione. Riprova.</span>`;
        }

        chat.scrollTop = chat.scrollHeight;
    }

    async handleAIAction(action) {
        if (action.type === 'navigate') {
            this.closeAIAssistant();
            this.navigate(action.view);
        } else if (action.type === 'save_report') {
            const report = {
                ...action.payload,
                id: Date.now().toString(),
                synced: false
            };
            Store.addReport(report);
            this.showToast('Report inserito con successo!', 'success');
            this.closeAIAssistant();
            this.navigate('history');
            this.sync();
        }
    }

    // --- Metodi Gestione Password & Utenti ---

    showResetPasswordRequestModal() {
        const container = document.getElementById('user-modal-container') || document.body;
        document.getElementById('reset-request-modal-overlay')?.remove();

        const modalDiv = document.createElement('div');
        modalDiv.id = 'reset-request-modal-overlay';
        modalDiv.className = 'modal-overlay';
        modalDiv.onclick = () => modalDiv.remove();

        modalDiv.innerHTML = `
            <div class="modal-card fade-in" onclick="event.stopPropagation()">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
                    <div style="display:flex; align-items:center; gap:8px;">
                        <i class="ph ph-shield-warning text-gold" style="font-size:1.6rem;"></i>
                        <h3 style="margin:0; font-size:1.15rem; color:var(--text); font-weight:700;">Richiedi Reset Password</h3>
                    </div>
                    <button type="button" class="btn btn-icon-only" style="padding:4px 8px; font-size:1.1rem; background:rgba(255,255,255,0.1);" onclick="document.getElementById('reset-request-modal-overlay').remove()">
                        <i class="ph ph-x"></i>
                    </button>
                </div>
                <p style="font-size:0.84rem; color:var(--text-muted); margin-bottom:16px; text-align:left;">
                    Inserisci il tuo username registrato. L'amministratore riceverà la richiesta e ti fornirà una password temporanea per accedere e cambiarla.
                </p>
                <form onsubmit="app.handleSubmitResetRequest(event)">
                    <div class="form-group" style="text-align:left;">
                        <label style="font-size:0.85rem; color:var(--text-muted);">Username</label>
                        <input type="text" id="reset-req-identifier" required placeholder="es. mario.rossi" style="font-size:0.95rem; padding:10px;">
                    </div>
                    <div style="display:flex; gap:10px; margin-top:18px;">
                        <button type="button" class="btn" style="flex:1; background:rgba(255,255,255,0.1);" onclick="document.getElementById('reset-request-modal-overlay').remove()">Annulla</button>
                        <button type="submit" class="btn btn-primary" style="flex:1.4;">
                            <i class="ph ph-paper-plane-right"></i> Invia Richiesta all'Admin
                        </button>
                    </div>
                </form>
            </div>
        `;
        container.appendChild(modalDiv);
    }

    async handleSubmitResetRequest(e) {
        e.preventDefault();
        const identifier = document.getElementById('reset-req-identifier')?.value;
        if (!identifier) return;

        const users = Auth.getUsers();
        const user = users.find(u => u.email === identifier || u.username === identifier);
        if (!user) {
            this.showToast('Utente non trovato.', 'error');
            return;
        }

        // Genera codice OTP per il reset
        const code = String(Math.floor(100000 + Math.random() * 900000));
        const expiresAt = Date.now() + (15 * 60 * 1000); // 15 min

        // Salva richiesta nel Cloud (Google Sheets) - visibile a tutti i dispositivi admin
        const requestData = {
            id: 'req_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
            userId: user.id,
            userName: user.name,
            userEmail: user.email,
            username: user.username,
            code: code,
            expiresAt: expiresAt,
            status: 'pending',
            createdAt: new Date().toISOString(),
            requestedAt: new Date().toISOString()
        };

        if (window.API && typeof window.API.saveResetRequest === 'function') {
            try {
                await window.API.saveResetRequest(requestData);
            } catch (err) {
                console.warn('Errore salvataggio richiesta reset su cloud:', err);
            }
        }

        // Backup locale per compatibilità (non sincronizzato tra dispositivi)
        const localRequests = JSON.parse(localStorage.getItem('tecnosistem_reset_requests') || '[]');
        localRequests.push(requestData);
        localStorage.setItem('tecnosistem_reset_requests', JSON.stringify(localRequests));

        document.getElementById('reset-request-modal-overlay')?.remove();
        this.showToast('Richiesta inviata all\'amministratore. Riceverai una password temporanea.', 'success');
    }

    // Configurazione guidata parametri stipendio per nuovi utenti (default 0)
    showSalaryOnboardingModal(user) {
        if (!user || user.isPrimary) return;

        // Recupera i valori di default dall'admin
        const adminSettings = Store.getSettings('default');
        const adminBaseSalary = adminSettings?.baseSalary || 0;
        const adminHourlyRate = adminSettings?.hourlyRate || 0;

        document.getElementById('salary-onboarding-modal-overlay')?.remove();
        const container = document.getElementById('user-modal-container') || document.body;
        const modalDiv = document.createElement('div');
        modalDiv.id = 'salary-onboarding-modal-overlay';
        modalDiv.className = 'modal-overlay';

        modalDiv.innerHTML = `
            <div class="modal-card fade-in" style="max-width:440px;" onclick="event.stopPropagation()">
                <div style="text-align:center; margin-bottom:14px;">
                    <div style="font-size:2.2rem; color:var(--primary); margin-bottom:6px;">
                        <i class="ph ph-currency-eur"></i>
                    </div>
                    <h3 style="margin:0; font-size:1.2rem; color:var(--text); font-weight:700;">Configurazione Stipendio</h3>
                    <p style="font-size:0.82rem; color:var(--text-muted); margin-top:4px;">
                        Benvenuto <strong>${user.name || user.username}</strong>! Inserisci i tuoi parametri di calcolo orario. Le altre indennità prenderanno il valore impostato dall'amministratore.
                    </p>
                </div>

                <form onsubmit="app.handleSaveOnboardingSalary(event)">
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; text-align:left;">
                        <div class="form-group" style="margin-bottom:10px;">
                            <label style="font-size:0.78rem; color:var(--text-muted);">Paga Base Mensile (€)</label>
                            <input type="number" id="onb-base-salary" step="0.01" min="0" placeholder="es. 1800.00" value="" style="font-size:0.9rem; padding:8px;">
                        </div>
                        <div class="form-group" style="margin-bottom:10px;">
                            <label style="font-size:0.78rem; color:var(--text-muted);">Paga Oraria Base (€/h)</label>
                            <input type="number" id="onb-hourly-rate" step="0.01" min="0" placeholder="es. 12.50" value="" style="font-size:0.9rem; padding:8px;">
                        </div>
                    </div>

                    <div style="display:flex; flex-direction:column; gap:8px; margin-top:16px;">
                        <button type="submit" class="btn btn-primary" style="padding:11px; font-size:0.95rem;">
                            <i class="ph ph-check-circle"></i> Salva Parametri Personali
                        </button>
                        <button type="button" class="btn" style="background:rgba(255,255,255,0.08); font-size:0.85rem; padding:9px;" onclick="document.getElementById('salary-onboarding-modal-overlay').remove()">
                            Salta per ora (usa valori 0.00 €)
                        </button>
                    </div>
                </form>
            </div>
        `;
        container.appendChild(modalDiv);
    }

    async applyUserSalarySettings(baseSalary, hourlyRate) {
        const currentSettings = Store.getSettings('default');
        const newSettings = {
            baseSalary: Number(baseSalary) || 0,
            hourlyRate: Number(hourlyRate) || 0,
            allowanceReturn: currentSettings?.allowanceReturn ?? 30.00,
            allowanceOvernight: currentSettings?.allowanceOvernight ?? 60.00,
            allowanceForeign: currentSettings?.allowanceForeign ?? 105.00,
            taxRate: currentSettings?.taxRate ?? 27
        };

        // 1. Salva su localStorage (per accesso istantaneo)
        Store.saveSettings(newSettings, 'default');
        const currentMonth = new Date().toISOString().slice(0, 7);
        Store.saveSettings(newSettings, currentMonth);

        // 2. Salva su cloud con ID utente associato
        const currentUser = Auth.getCurrentUser();
        if (currentUser) {
            const cloudSettings = {
                ...newSettings,
                month: 'default',
                userId: currentUser.id,
                userEmail: currentUser.email
            };
            try {
                await API.saveSettings(cloudSettings);
                console.log('✅ Stipendio salvato su cloud per utente:', currentUser.id);
            } catch (err) {
                console.warn('⚠️ Errore salvataggio cloud stipendio:', err);
            }
        }

        if (currentUser && !currentUser.isPrimary) {
            currentUser.baseSalary = newSettings.baseSalary;
            currentUser.hourlyRate = newSettings.hourlyRate;
            Auth.setCurrentUser(currentUser);
            const users = Auth.getUsers().map(u =>
                u.id === currentUser.id
                    ? { ...u, baseSalary: newSettings.baseSalary, hourlyRate: newSettings.hourlyRate }
                    : u
            );
            Auth.saveUsers(users);
        }

        if (this.currentView === 'salary' && !this.showAnnual) {
            this.renderSalary(document.getElementById('salary-month')?.value || currentMonth);
        }
    }

    handleSaveOnboardingSalary(e) {
        e.preventDefault();
        const parseVal = (id) => {
            const raw = document.getElementById(id)?.value;
            const n = parseFloat(String(raw || '0').replace(',', '.'));
            return isNaN(n) || n < 0 ? 0 : n;
        };
        const baseSalary = parseVal('onb-base-salary');
        const hourlyRate = parseVal('onb-hourly-rate');

        this.applyUserSalarySettings(baseSalary, hourlyRate);

        document.getElementById('salary-onboarding-modal-overlay')?.remove();
        this.showToast('Parametri stipendio configurati con successo!', 'success');
        this.sync();
    }

    async confirmDeleteUser(userId, userName) {
        if (!confirm(`Sei sicuro di voler eliminare definitivamente l'utente "${userName}"?\n\nNon potrà più accedere con questo account.`)) {
            return;
        }

        const res = await Auth.deleteUser(userId);
        if (!res.success) {
            this.showToast(res.error, 'error');
            return;
        }

        this.showToast(`Utente "${userName}" eliminato con successo.`, 'success');
        this.refreshAdminUserList();
    }

    async adminResetUserPassword(userId, userName) {
        const newPwd = prompt(`Inserisci la nuova password per "${userName}":`, "Brescia1-");
        if (!newPwd) return;

        const users = Auth.getUsers();
        const target = users.find(u => u.id === userId);
        if (!target) return;

        const res = await Auth.resetPassword(target.email || target.username, newPwd);
        if (!res.success) {
            this.showToast(res.error, 'error');
            return;
        }

        this.showToast(`Password di "${userName}" aggiornata con successo!`, 'success');
    }

    // Sincronizza gli utenti dal cloud e aggiorna il menu
    async syncUsersFromCloud() {
        const currentUser = Auth.getCurrentUser();
        if (!currentUser || !currentUser.isPrimary) {
            this.showToast('Solo l\'amministratore può sincronizzare gli utenti.', 'error');
            return;
        }

        const syncBtn = document.getElementById('sync-btn');
        const syncIcon = document.getElementById('sync-icon');
        const syncText = document.getElementById('sync-text');

        syncBtn.disabled = true;
        syncBtn.textContent = 'Sincronizzazione...';
        syncIcon.className = 'ph ph-spinner ph-spin text-gold';

        try {
            const cloudUsers = await API.fetchUsers();
            if (cloudUsers && cloudUsers.length > 0) {
                Auth.mergeCloudUsers(cloudUsers);
                this.showToast(`Sincronizzati ${cloudUsers.length} utenti dal cloud.`, 'success');
            } else {
                this.showToast('Nessun utente trovato sul cloud.', 'info');
            }
            this.renderUsersManagement();
        } catch (e) {
            console.error('Sync users error:', e);
            this.showToast('Errore sincronizzazione: ' + (e.message || 'Errore'), 'error');
        } finally {
            syncBtn.disabled = false;
            syncBtn.textContent = 'Aggiorna Utenti';
            syncIcon.className = 'ph ph-arrow-ralign-left text-gold';
        }
    }

    // Renderizza la vista gestione utenti
    async renderUsersManagement() {
        const container = document.getElementById('users-list');
        const loadingState = document.getElementById('loading-state');
        const usersContainer = document.getElementById('users-container');

        const users = await Auth.getAllUsers();

        if (loadingState) loadingState.style.display = 'none';
        if (usersContainer) usersContainer.style.display = 'block';
        if (!container) return;

        if (users.length === 0) {
            container.innerHTML = '<p class="text-center text-muted" style="padding:20px;">Nessun utente registrato.</p>';
            return;
        }

        const adminUser = users.find(u => u.isPrimary);
        const otherUsers = users.filter(u => !u.isPrimary);

        let html = '';

        // Sezione Amministratore
        if (adminUser) {
            html += `
                <div class="card" style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,215,0,0.3); border-radius:12px; padding:14px; margin-bottom:20px;">
                    <h3 style="margin:0 0 10px 0; font-size:1rem; color:var(--primary); display:flex; align-items:center; gap:8px;">
                        <i class="ph ph-shield-check"></i>
                        Utente Principale
                    </h3>
                    <div style="display:flex; gap:15px; flex-wrap:wrap; font-size:0.85rem; color:var(--text-muted);">
                        <div><strong>Nome:</strong> ${adminUser.name}</div>
                        <div><strong>Username:</strong> ${adminUser.username}</div>
                        <div class="flex-shrink-0"><a href="mailto:${adminUser.email}">${adminUser.email}</a></div>
                        <div><strong>Telefono:</strong> ${adminUser.phone || '-'}</div>
                        <div><strong>Ruolo:</strong> <span style="color:#FFD700;">ADMIN ★</span></div>
                    </div>
                </div>
            `;
        }

        // Sezione Utenti Registrazione
        if (otherUsers.length > 0) {
            html += `
                <h4 style="margin:0 0 12px 0; color:var(--text-muted); font-size:0.85rem;">Utenti Registrati (${otherUsers.length})</h4>
            `;

            html += otherUsers.map(u => `
                <div class="card" style="margin-bottom:10px; border-left: 4px solid #3b82f6;">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <div>
                            <div style="font-weight:600; color:var(--text);">${u.name}</div>
                            <div style="font-size:0.75rem; color:var(--text-muted);">
                                <span>${u.email || u.username}</span>
                                ${u.phone ? `<br><span>${u.phone}</span>` : ''}
                            </div>
                        </div>
                        <div style="display:flex; gap:6px; flex-shrink:0;">
                            <button class="btn btn-sm" style="padding:4px 8px; font-size:0.75rem; background:#3b82f6; color:white;" onclick="app.adminResetUserPassword('${u.id}', '${(u.name || '').replace(/'/g, "\\'")}')" title="Reimposta Password">
                                <i class="ph ph-key"></i> Reset
                            </button>
                            <button class="btn btn-sm" style="padding:4px 8px; font-size:0.75rem; background:#ef4444; color:white;" onclick="app.confirmDeleteUser('${u.id}', '${(u.name || '').replace(/'/g, "\\'")}')" title="Elimina Utente">
                                <i class="ph ph-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `).join('');
        } else {
            html += '<p class="text-center text-muted" style="padding:20px;">Nessun altro utente registrato.</p>';
        }

        container.innerHTML = html;
    }

    goBack() {
        // Torna alla pagina precedente o all'home
        if (document.referrer.includes('user-management.html')) {
            window.history.back();
        } else {
            window.location.href = 'index.html';
        }
    }

}

window.app = new App();
window.Auth = Auth;
window.API = API;
window.Store = Store;
