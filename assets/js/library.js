// Données globales chargées via assets/data/library_data.js
const getLibraryData = () => window.libraryData || {};

let currentLevel = 'TSA 1';
let currentCategoryFilter = 'all';
let currentSearchTerm = '';
let currentSubject = null;
let currentModalFilter = 'all';
let modalSearchTerm = '';
let currentPage = 1;
const itemsPerPage = 25;

function escapeHtml(value = '') {
    return String(value).replace(/[&<>'"]/g, (character) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[character]));
}

function startLibrary() {
    initTabs();
    initFilters();
    initSearch();
    initModal();
    renderSubjects();
}

window.addEventListener('library-data-updated', () => {
    if (document.readyState !== 'loading') renderSubjects();
});

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startLibrary);
} else {
    startLibrary();
}

// Gestion des onglets TSA 1 / TSA 2
function initTabs() {
    const tabButtons = document.querySelectorAll('.level-tab-btn');
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            tabButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentLevel = btn.dataset.level;
            currentCategoryFilter = 'all';
            document.querySelectorAll('.filter-btn').forEach(fb => fb.classList.toggle('active', fb.dataset.category === 'all'));
            renderSubjects();
        });
    });
}

// Filtres de catégories
function initFilters() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentCategoryFilter = btn.dataset.category;
            renderSubjects();
        });
    });
}

// Recherche instantanée
function initSearch() {
    const searchInput = document.getElementById('librarySearch');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            currentSearchTerm = e.target.value.toLowerCase().trim();
            renderSubjects();
        });
    }
}

// Catégories mapping
const categoryLabels = {
    'bio': 'Végétal & Vivant',
    'exact': 'Sciences Exactes',
    'agro': 'Agronomie & Sol',
    'eco': 'Éco & Humaines'
};

function getFileAction(file) {
    const rawPath = String(file.path || '').trim().replace(/\\/g, '/');
    const isExternal = /^https?:\/\//i.test(rawPath);
    const isSafePath = (isExternal || !/^[a-z][a-z\d+.-]*:/i.test(rawPath))
        && !rawPath.startsWith('//');
    if (!isSafePath) return '<span class="btn-file-open" aria-disabled="true">Lien indisponible</span>';
    const isFolder = file.kind === 'folder';
    if (isFolder) {
        return `
            <a href="${escapeHtml(encodeURI(rawPath))}" class="btn-file-open" target="_blank" rel="noopener noreferrer">
                <i class="fa-solid fa-folder-open"></i> Voir le dossier
            </a>
        `;
    }

    const driveFileMatch = rawPath.match(/^https:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (driveFileMatch) {
        const fileId = driveFileMatch[1];
        const viewUrl = `https://drive.google.com/file/d/${fileId}/view?usp=sharing`;
        const downloadUrl = `https://drive.google.com/uc?export=download&id=${fileId}`;
        return `
            <a href="${escapeHtml(viewUrl)}" class="btn-file-open" target="_blank" rel="noopener noreferrer" title="Aperçu dans Google Drive">
                <i class="fa-solid fa-arrow-up-right-from-square"></i> Ouvrir
            </a>
            <a href="${escapeHtml(downloadUrl)}" class="btn-file-open" target="_blank" rel="noopener noreferrer" title="Téléchargement direct">
                <i class="fa-solid fa-download"></i> Télécharger
            </a>
        `;
    }

    const label = isExternal ? 'Ouvrir' : 'Télécharger';
    const icon = isExternal ? 'fa-arrow-up-right-from-square' : 'fa-download';
    const downloadAttribute = isExternal ? '' : ' download';

    return `
        <a href="${escapeHtml(encodeURI(rawPath))}" class="btn-file-open"${downloadAttribute} target="_blank" rel="noopener noreferrer">
            <i class="fa-solid ${icon}"></i> ${label}
        </a>
    `;
}

// Affichage des cartes de matières ou des résultats de fichiers directs
function renderSubjects() {
    const grid = document.getElementById('subjectsGrid');
    if (!grid) return;

    const libraryData = getLibraryData();
    const subjects = libraryData[currentLevel] || [];
    
    // Si l'utilisateur tape une recherche, on vérifie si des fichiers correspondent directement
    const isSearching = Boolean(currentSearchTerm);
    
    // 1. Filtrer les matières
    const filteredSubjects = subjects.filter(sub => {
        const matchesCategory = currentCategoryFilter === 'all' || sub.category === currentCategoryFilter;
        if (!matchesCategory) return false;
        if (!isSearching) return true;
        
        return sub.title.toLowerCase().includes(currentSearchTerm) ||
            sub.desc.toLowerCase().includes(currentSearchTerm) ||
            (sub.files && sub.files.some(f => f.name.toLowerCase().includes(currentSearchTerm) || f.type.toLowerCase().includes(currentSearchTerm)));
    });

    // 2. Si on cherche un mot-clé précis (comme "TD", "cours", "examen", "maths"), rassembler aussi les fichiers correspondants
    let directMatchingFiles = [];
    if (isSearching) {
        subjects.forEach(sub => {
            if (currentCategoryFilter === 'all' || sub.category === currentCategoryFilter) {
                (sub.files || []).forEach(f => {
                    const nameMatch = f.name.toLowerCase().includes(currentSearchTerm);
                    const typeMatch = f.type.toLowerCase() === currentSearchTerm || (currentSearchTerm === 'td' && f.type === 'td');
                    if (nameMatch || typeMatch) {
                        directMatchingFiles.push({ ...f, subjectTitle: sub.title, subjectIcon: sub.icon });
                    }
                });
            }
        });
    }

    if (filteredSubjects.length === 0 && directMatchingFiles.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px;">
                <i class="fa-solid fa-folder-open" style="font-size: 3rem; color: #374151; margin-bottom: 16px;"></i>
                <p style="color: #9ca3af; font-size: 1.15rem;">Aucun document ni matière ne correspond à « <strong style="color: #72ba20;">${escapeHtml(currentSearchTerm)}</strong> ».</p>
                <button onclick="document.getElementById('librarySearch').value=''; document.getElementById('librarySearch').dispatchEvent(new Event('input'));" class="pag-btn" style="margin-top: 15px;">
                    <i class="fa-solid fa-rotate-left"></i> Réinitialiser la recherche
                </button>
            </div>
        `;
        return;
    }

    let html = '';

    // Si on a des fichiers directs trouvés (ex: recherche "TD")
    if (isSearching && directMatchingFiles.length > 0) {
        const previewFiles = directMatchingFiles.slice(0, 15);
        html += `
            <div style="grid-column: 1 / -1; margin-bottom: 25px; background: #151d17; border: 1px solid rgba(114, 186, 32, 0.3); border-radius: 18px; padding: 22px;">
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 15px;">
                    <h3 style="color: #ffffff; font-size: 1.25rem; font-family: 'Playfair Display', serif;">
                        <i class="fa-solid fa-bolt" style="color: #72ba20; margin-right: 8px;"></i> ${directMatchingFiles.length} document(s) trouvé(s) pour « <span style="color: #8edc34;">${escapeHtml(currentSearchTerm)}</span> »
                    </h3>
                    <span style="font-size: 0.85rem; color: #9ca3af;">Cliquez sur Télécharger ou ouvrez la matière</span>
                </div>
                <div class="files-list">
                    ${previewFiles.map(f => {
                        const ext = f.name.split('.').pop().toLowerCase();
                        let icon = f.kind === 'folder' ? 'fa-folder-open' : 'fa-file-pdf';
                        let badgeColor = '#5a9e1a';
                        if (f.kind === 'folder') { badgeColor = '#72ba20'; }
                        else if (['xlsx', 'xls', 'csv'].includes(ext)) { icon = 'fa-file-excel'; badgeColor = '#217346'; }
                        else if (['pptx', 'ppt'].includes(ext)) { icon = 'fa-file-powerpoint'; badgeColor = '#b7472a'; }
                        else if (['docx', 'doc'].includes(ext)) { icon = 'fa-file-word'; badgeColor = '#2b579a'; }
                        return `
                            <div class="file-row">
                                <div class="file-info">
                                    <i class="fa-solid ${icon} file-icon" style="color: ${badgeColor};"></i>
                                    <div style="overflow: hidden;">
                                        <span class="file-title" title="${escapeHtml(f.name)}">${escapeHtml(f.name)}</span>
                                        <div style="font-size: 0.75rem; color: #6b7280; margin-top: 2px;">
                                            <span style="color: #72ba20; font-weight: 600;">${escapeHtml(f.subjectTitle)}</span> • Dossier : ${escapeHtml(f.folder || 'Général')}
                                        </div>
                                    </div>
                                </div>
                                <div class="file-actions">
                                    ${getFileAction(f)}
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
                ${directMatchingFiles.length > 15 ? `
                    <div style="text-align: center; margin-top: 15px; color: #9ca3af; font-size: 0.85rem;">
                        ... et <strong>${directMatchingFiles.length - 15} autres documents</strong> disponibles dans les matières ci-dessous :
                    </div>
                ` : ''}
            </div>
        `;
    }

    // Affichage des cartes de matières
    html += filteredSubjects.map(sub => {
        const allFolders = sub.files?.length && sub.files.every(file => file.kind === 'folder');
        const resourceLabel = allFolders
            ? `${Number(sub.files_count) || 0} dossier${sub.files_count > 1 ? 's' : ''}`
            : `${Number(sub.files_count) || 0} documents`;

        return `
        <div class="subject-card" data-id="${escapeHtml(sub.id)}">
            <div>
                <div class="subject-card-top">
                    <div class="subject-icon-box">
                        <i class="fa-solid ${escapeHtml(sub.icon)}"></i>
                    </div>
                    <span class="badge-category">${escapeHtml(categoryLabels[sub.category] || sub.category)}</span>
                </div>
                <h3>${escapeHtml(sub.title)}</h3>
                <p>${escapeHtml(sub.desc)}</p>
            </div>
            <div class="subject-card-footer">
                <span class="files-count-badge">
                    <i class="fa-solid ${allFolders ? 'fa-folder-open' : 'fa-file-circle-check'}"></i> ${escapeHtml(resourceLabel)}
                </span>
                <button class="btn-open-subject">
                    Consulter <i class="fa-solid fa-arrow-right"></i>
                </button>
            </div>
        </div>
    `;
    }).join('');

    grid.innerHTML = html;

    // Événement clic sur une carte
    grid.querySelectorAll('.subject-card').forEach(card => {
        card.addEventListener('click', () => {
            const id = card.dataset.id;
            const libraryData = getLibraryData();
            const subjects = libraryData[currentLevel] || [];
            const subject = subjects.find(s => s.id === id);
            if (subject) openModal(subject);
        });
    });
}

// Gestion du Modal
function initModal() {
    const modal = document.getElementById('subjectModal');
    const closeBtn = document.getElementById('modalCloseBtn');
    
    if (closeBtn && modal) {
        closeBtn.addEventListener('click', closeModal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
    }

    document.querySelectorAll('.modal-type-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.modal-type-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentModalFilter = tab.dataset.type;
            currentPage = 1;
            renderModalFiles();
        });
    });

    const modalSearch = document.getElementById('modalSearchInput');
    if (modalSearch) {
        modalSearch.addEventListener('input', (e) => {
            modalSearchTerm = e.target.value.toLowerCase().trim();
            currentPage = 1;
            renderModalFiles();
        });
    }
}

function openModal(subject) {
    currentSubject = subject;
    currentModalFilter = 'all';
    modalSearchTerm = '';
    currentPage = 1;

    const modalSearch = document.getElementById('modalSearchInput');
    if (modalSearch) modalSearch.value = '';
    
    document.querySelectorAll('.modal-type-tab').forEach(t => {
        t.classList.toggle('active', t.dataset.type === 'all');
    });

    const allFolders = subject.files?.length && subject.files.every(file => file.kind === 'folder');
    const totalLabel = allFolders ? 'dossier' : 'fichier';
    document.getElementById('modalTitle').textContent = subject.title;
    document.getElementById('modalDesc').textContent = `${subject.desc} • Niveau : ${currentLevel} • Total : ${subject.files_count} ${totalLabel}(s)`;

    renderModalFiles();

    const modal = document.getElementById('subjectModal');
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    const modal = document.getElementById('subjectModal');
    modal.classList.remove('active');
    document.body.style.overflow = '';
}

function renderModalFiles() {
    const container = document.getElementById('modalFilesList');
    const paginationContainer = document.getElementById('modalPagination');
    if (!container || !currentSubject) return;

    const files = currentSubject.files || [];
    
    // Filtrage par type et par recherche interne
    const filteredFiles = files.filter(f => {
        const matchesType = currentModalFilter === 'all' || f.type === currentModalFilter;
        const matchesSearch = !modalSearchTerm || f.name.toLowerCase().includes(modalSearchTerm);
        return matchesType && matchesSearch;
    });

    if (filteredFiles.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fa-regular fa-folder-open"></i>
                <p>Aucun document ne correspond à ce filtre.</p>
            </div>
        `;
        if (paginationContainer) paginationContainer.innerHTML = '';
        return;
    }

    // Pagination
    const totalPages = Math.ceil(filteredFiles.length / itemsPerPage);
    if (currentPage > totalPages) currentPage = totalPages;
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedFiles = filteredFiles.slice(startIndex, startIndex + itemsPerPage);

    container.innerHTML = paginatedFiles.map(f => {
        const ext = f.name.split('.').pop().toLowerCase();
        let icon = f.kind === 'folder' ? 'fa-folder-open' : 'fa-file-pdf';
        let badgeColor = '#5a9e1a';
        if (f.kind === 'folder') { badgeColor = '#72ba20'; }
        else if (['xlsx', 'xls', 'csv'].includes(ext)) { icon = 'fa-file-excel'; badgeColor = '#217346'; }
        else if (['pptx', 'ppt'].includes(ext)) { icon = 'fa-file-powerpoint'; badgeColor = '#b7472a'; }
        else if (['docx', 'doc'].includes(ext)) { icon = 'fa-file-word'; badgeColor = '#2b579a'; }
        else if (['jpg', 'jpeg', 'png', 'webp'].includes(ext)) { icon = 'fa-file-image'; badgeColor = '#a855f7'; }
        else if (['mp4', 'avi', 'mkv'].includes(ext)) { icon = 'fa-file-video'; badgeColor = '#06b6d4'; }
        else if (['zip', 'rar'].includes(ext)) { icon = 'fa-file-zipper'; badgeColor = '#eab308'; }

        // Badge type
        let typeLabel = 'Support de cours';
        if (f.type === 'td') typeLabel = 'TD / Exercice';
        else if (f.type === 'corrige') typeLabel = 'Corrigé / Devoir';
        else if (f.type === 'livre') typeLabel = 'Livre / Manuel';

        return `
            <div class="file-row">
                <div class="file-info">
                    <i class="fa-solid ${icon} file-icon" style="color: ${badgeColor};"></i>
                    <div style="overflow: hidden;">
                        <span class="file-title" title="${escapeHtml(f.name)}">${escapeHtml(f.name)}</span>
                        <div style="font-size: 0.75rem; color: #6b7280; margin-top: 2px;">
                            <span style="color: #8edc34;">[${typeLabel}]</span> • Dossier : ${escapeHtml(f.folder || 'Général')}
                        </div>
                    </div>
                </div>
                <div class="file-actions">
                    ${getFileAction(f)}
                </div>
            </div>
        `;
    }).join('');

    // Rendu pagination si plus d'une page
    if (paginationContainer) {
        if (totalPages > 1) {
            paginationContainer.innerHTML = `
                <div class="pagination-wrapper">
                    <button class="pag-btn" ${currentPage === 1 ? 'disabled' : ''} id="pagPrev">
                        <i class="fa-solid fa-chevron-left"></i> Précédent
                    </button>
                    <span class="pag-info">Page <strong>${currentPage}</strong> sur <strong>${totalPages}</strong> (${filteredFiles.length} docs)</span>
                    <button class="pag-btn" ${currentPage === totalPages ? 'disabled' : ''} id="pagNext">
                        Suivant <i class="fa-solid fa-chevron-right"></i>
                    </button>
                </div>
            `;
            const prev = document.getElementById('pagPrev');
            const next = document.getElementById('pagNext');
            if (prev) prev.onclick = () => { currentPage--; renderModalFiles(); container.scrollTop = 0; };
            if (next) next.onclick = () => { currentPage++; renderModalFiles(); container.scrollTop = 0; };
        } else {
            paginationContainer.innerHTML = `
                <div class="pag-info" style="text-align: center; color: #6b7280; font-size: 0.85rem; padding: 10px 0;">
                    Affichage de <strong>${filteredFiles.length}</strong> document(s)
                </div>
            `;
        }
    }
}
