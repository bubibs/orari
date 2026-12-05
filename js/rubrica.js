// Rubrica page functionality
document.addEventListener('DOMContentLoaded', async () => {
    await caricaRubrica();
    setupContactForm();
});

async function caricaRubrica() {
    updateSyncStatus('working');
    const container = document.getElementById('contactsList');

    try {
        const contacts = Storage.getContacts();

        if (contacts.length === 0) {
            container.innerHTML = '<p style="text-align:center; padding:20px;">Nessun contatto trovato.</p>';
        } else {
            container.innerHTML = contacts.map(c => `
                <div class="contatto-card">
                    <div class="main-row">
                        <div class="info">
                            <strong>${c.company || c.azienda || 'Senza nome'}</strong>
                            <span>${c.person || c.referente || 'Dipendente'}</span>
                        </div>
                        <a href="tel:${c.phone || c.tel || ''}" class="btn-call">
                            <i class="fas fa-phone"></i>
                        </a>
                    </div>

                    <div class="details">
                        <p><i class="fas fa-map-marker-alt"></i> ${c.city || c.indirizzo || 'Nessun indirizzo'}</p>
                        <p><i class="fas fa-user-tie"></i> Rif: ${c.person || c.referente || 'Nessun referente'}</p>
                    </div>
                </div>
            `).join('');
        }
        updateSyncStatus('success');
    } catch (error) {
        console.error("Errore:", error);
        updateSyncStatus('error');
        container.innerHTML = '<p style="text-align:center; color:red; padding:20px;">Errore nel caricamento dei contatti.</p>';
    }
}

function setupContactForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const contactData = {
            company: document.getElementById('azienda').value,
            city: document.getElementById('citta').value,
            street: document.getElementById('via').value,
            person: document.getElementById('referente').value,
            phone: document.getElementById('telefono').value
        };

        try {
            const result = Storage.saveContact(contactData);
            if (result.success) {
                showNotification('Contatto salvato con successo!', 'success');
                form.reset();
                await caricaRubrica();
            } else {
                showNotification('Errore nel salvataggio: ' + (result.error || 'Errore sconosciuto'), 'error');
            }
        } catch (error) {
            console.error('Error saving contact:', error);
            showNotification('Errore nel salvataggio del contatto', 'error');
        }
    });
}

// Funzione di ricerca istantanea (ottimizzata iPhone)
function filtraContatti() {
    const query = document.getElementById('search-input').value.toLowerCase();
    const cards = document.querySelectorAll('.contatto-card');
    cards.forEach(card => {
        const testo = card.innerText.toLowerCase();
        card.style.display = testo.includes(query) ? 'flex' : 'none';
    });
}

function updateSyncStatus(status) {
    const icon = document.getElementById('statusIcon');
    const text = document.getElementById('statusText');

    if (status === 'working') {
        if (icon) icon.textContent = '⏳';
        if (text) text.textContent = 'Caricamento...';
    } else if (status === 'success') {
        if (icon) {
            icon.textContent = '💾';
            icon.classList.add('synced');
        }
        if (text) text.textContent = 'Salvataggio Locale';
    } else if (status === 'error') {
        if (icon) icon.textContent = '⚠️';
        if (text) text.textContent = 'Errore';
    }
}

function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.remove();
    }, 3000);
}