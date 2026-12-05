// Storico page functionality
document.addEventListener('DOMContentLoaded', async () => {
    // Load reports using Storage API
    await loadReports();
});

// Helper to get field value supporting both naming conventions (legacy and new)
function getField(report, ...aliases) {
    for (const a of aliases) {
        if (report[a] !== undefined && report[a] !== null && report[a] !== '') {
            return report[a];
        }
    }
    return null;
}

async function loadReports() {
    const reportsList = document.getElementById('reportsList');

    try {
        const reports = Storage.getReports();

        if (reports.length === 0) {
            reportsList.innerHTML = '<p style="color: #666;">Nessun report salvato</p>';
            return;
        }

        // Sort by date (most recent first)
        reports.sort((a, b) => {
            const dateA = new Date(getField(a, 'date', 'data', 'createdAt') || 0);
            const dateB = new Date(getField(b, 'date', 'data', 'createdAt') || 0);
            return dateB - dateA;
        });

        reportsList.innerHTML = reports.map(report => {
            // Get date supporting both 'data' (legacy) and 'date' (new)
            const rawDate = getField(report, 'data', 'date');
            let date;
            if (rawDate && rawDate.includes('-')) {
                const [y, m, d] = rawDate.split('-').map(Number);
                date = new Date(y, m - 1, d);
            } else {
                date = new Date(rawDate || report.createdAt || 0);
            }
            const formattedDate = date.toLocaleDateString('it-IT', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            });

            // Get field values with both naming conventions
            const tipoLavoro = getField(report, 'tipoLavoro', 'type');
            const assenza = getField(report, 'assenza', 'absence');
            const oraInizio = getField(report, 'oraInizio', 'startTime');
            const oraFine = getField(report, 'oraFine', 'endTime');
            const oreTotali = getField(report, 'oreTotali', 'totalHours');
            const oreStraordinarie = getField(report, 'oreStraordinarie', 'overtime', 'overtime25', 'overtime50');
            const luogoIntervento = getField(report, 'luogoIntervento', 'location');
            const note = getField(report, 'note', 'notes');

            const tipoLavoroLabels = {
                'in sede': 'In sede',
                'sede': 'In sede',
                'trasferta con rientro': 'Trasferta con rientro',
                'trasferta_rientro': 'Trasferta con rientro',
                'trasferta con pernottamento': 'Trasferta con pernottamento',
                'trasferta_notte': 'Trasferta con pernottamento',
                'trasferta estero': 'Trasferta estero',
                'trasferta_estero': 'Trasferta estero'
            };

            const assenzaLabels = {
                'ferie': 'Ferie',
                'malattia': 'Malattia',
                'permesso': 'Permesso'
            };

            return `
                <div class="list-item">
                    <div class="list-item-header">
                        <div class="list-item-title">${formattedDate}</div>
                        <div class="list-item-actions">
                            <button onclick="editReport('${report.id}')" class="btn-icon btn-edit" title="Modifica">✏️</button>
                            <button onclick="deleteReport('${report.id}')" class="btn-icon btn-delete" title="Elimina">🗑️</button>
                        </div>
                    </div>
                    <div class="list-item-details">
                        ${assenza ?
                            `<strong>Assenza:</strong> ${assenzaLabels[assenza] || assenza}<br>` :
                            `<strong>Tipo lavoro:</strong> ${tipoLavoroLabels[tipoLavoro] || tipoLavoro}<br>
                             <strong>Orario:</strong> ${oraInizio || ''} - ${oraFine || ''}<br>
                             <strong>Ore totali:</strong> ${oreTotali || 0}h<br>
                             ${oreStraordinarie > 0 ? `<strong>Ore straordinarie:</strong> ${oreStraordinarie}h<br>` : ''}`}
                        ${luogoIntervento ? `<strong>Luogo:</strong> ${luogoIntervento}<br>` : ''}
                        ${note ? `<strong>Note:</strong> ${note}` : ''}
                    </div>
                </div>
            `;
        }).join('');

    } catch (error) {
        reportsList.innerHTML = '<p style="color: var(--error-color);">Errore nel caricamento dei report</p>';
    }
}

async function editReport(id) {
    window.location.href = `report.html?id=${id}`;
}

async function deleteReport(id) {
    if (!confirm('Sei sicuro di voler eliminare questo report?')) {
        return;
    }

    try {
        const result = Storage.deleteReport(id);
        if (result.success) {
            showNotification('Report eliminato', 'success');
            await loadReports();
        } else {
            showNotification('Errore nell\'eliminazione: ' + (result.error || 'Errore sconosciuto'), 'error');
        }
    } catch (error) {
        console.error('Delete error:', error);
        showNotification('Errore nell\'eliminazione. Riprova.', 'error');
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

// Make functions global for onclick handlers
window.editReport = editReport;
window.deleteReport = deleteReport;