const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbxSaXufUiBRqRBUHW68erKaomLvzN8Hoxaelby4Dnq4_X3wKPsuS92Ueavor9uOYU6Xiw/exec";

// Gestione universale dell'icona Cloud (Colori e Animazioni)
function updateSyncStatus(status) {
    const icon = document.getElementById('sync-icon');
    if (!icon) return;
    
    icon.className = "fas"; // Reset classi
    
    if (status === 'working') {
        icon.classList.add('fa-sync', 'fa-spin');
        icon.style.color = "#FFCC00"; // GIALLO
    } else if (status === 'success') {
        icon.classList.add('fa-cloud');
        icon.style.color = "#34C759"; // VERDE
    } else {
        icon.classList.add('fa-exclamation-triangle');
        icon.style.color = "#FF3B30"; // ROSSO
    }
}
