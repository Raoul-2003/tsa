import { auth, db, firebaseEnabled } from './firebase-config.js';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { collection, deleteDoc, doc, getDoc, onSnapshot, serverTimestamp, setDoc } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

const loginPanel = document.getElementById('loginPanel');
const dashboard = document.getElementById('dashboard');
const loginForm = document.getElementById('loginForm');
const subjectForm = document.getElementById('subjectForm');
const subjectList = document.getElementById('subjectList');
const subjectSearch = document.getElementById('subjectSearch');
const loginMessage = document.getElementById('loginMessage');
const dashboardMessage = document.getElementById('dashboardMessage');
const deleteButton = document.getElementById('deleteBtn');
const resetFormButton = document.getElementById('resetFormBtn');
const logoutButton = document.getElementById('logoutBtn');
const adminIdentity = document.getElementById('adminIdentity');
const resourceTotal = document.getElementById('resourceTotal');
const formHeading = document.getElementById('formHeading');

const fields = {
    level: document.getElementById('subjectLevel'),
    category: document.getElementById('subjectCategory'),
    id: document.getElementById('subjectId'),
    title: document.getElementById('subjectTitle'),
    icon: document.getElementById('subjectIcon'),
    description: document.getElementById('subjectDescription'),
    keywords: document.getElementById('subjectKeywords'),
    files: document.getElementById('subjectFiles')
};

const keyFor = (subject) => `${subject.level}::${subject.id}`;
const documentIdFor = (subject) => `${subject.level.toLowerCase().replace(/\s+/g, '-') }__${subject.id}`;
const staticSubjects = Object.entries(window.libraryData || {}).flatMap(([level, subjects]) =>
    subjects.map((subject) => ({ ...subject, level, source: 'static' }))
);
const staticKeys = new Set(staticSubjects.map(keyFor));

let currentAdmin = null;
let editingSubject = null;
let remoteSubjects = [];
let mergedSubjects = [];
let unsubscribeSubjects = null;

function escapeHtml(value = '') {
    return String(value).replace(/[&<>'"]/g, (character) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[character]));
}

function showMessage(element, message = '', kind = '') {
    element.textContent = message;
    element.className = `admin-message ${kind}`.trim();
}

function resetForm() {
    editingSubject = null;
    subjectForm.reset();
    fields.level.value = 'TSA 3';
    fields.category.value = 'agro';
    fields.icon.value = 'fa-book-open';
    fields.files.value = '[]';
    fields.id.readOnly = false;
    fields.level.disabled = false;
    deleteButton.hidden = true;
    formHeading.textContent = 'Ajouter une matière';
}

function mergeSubjects() {
    const remoteByKey = new Map(remoteSubjects.map((subject) => [keyFor(subject), subject]));
    const merged = staticSubjects.reduce((result, subject) => {
        const remote = remoteByKey.get(keyFor(subject));
        if (remote?.deleted) return result;
        result.push({ ...subject, ...(remote || {}), isStatic: true });
        return result;
    }, []);

    remoteSubjects
        .filter((subject) => !subject.deleted && !staticKeys.has(keyFor(subject)))
        .forEach((subject) => merged.push({ ...subject, source: 'firebase', isStatic: false }));

    mergedSubjects = merged.sort((a, b) => a.level.localeCompare(b.level) || a.title.localeCompare(b.title, 'fr'));
    renderSubjects();
}

function renderSubjects() {
    const search = subjectSearch.value.trim().toLocaleLowerCase('fr');
    const visibleSubjects = mergedSubjects.filter((subject) => {
        const searchable = `${subject.level} ${subject.title} ${subject.description || ''} ${(subject.filter_keys || []).join(' ')}`.toLocaleLowerCase('fr');
        return !search || searchable.includes(search);
    });

    resourceTotal.textContent = String(mergedSubjects.length);
    if (!visibleSubjects.length) {
        subjectList.innerHTML = '<p class="resource-empty">Aucune matière ne correspond à cette recherche.</p>';
        return;
    }

    subjectList.innerHTML = visibleSubjects.map((subject) => `
        <article class="resource-item">
            <div>
                <h3>${escapeHtml(subject.title)}</h3>
                <p>${escapeHtml(subject.level)} · ${escapeHtml(subject.category)} · ${subject.files_count || 0} ressource(s)</p>
            </div>
            <button type="button" data-subject-key="${escapeHtml(keyFor(subject))}">Modifier</button>
        </article>
    `).join('');

    subjectList.querySelectorAll('[data-subject-key]').forEach((button) => {
        button.addEventListener('click', () => editSubject(button.dataset.subjectKey));
    });
}

function editSubject(subjectKey) {
    const subject = mergedSubjects.find((item) => keyFor(item) === subjectKey);
    if (!subject) return;

    editingSubject = subject;
    fields.level.value = subject.level;
    fields.category.value = subject.category;
    fields.id.value = subject.id;
    fields.title.value = subject.title;
    fields.icon.value = subject.icon || 'fa-book-open';
    fields.description.value = subject.desc || '';
    fields.keywords.value = (subject.filter_keys || []).join(', ');
    fields.files.value = JSON.stringify(subject.files || [], null, 2);
    fields.id.readOnly = true;
    fields.level.disabled = true;
    deleteButton.hidden = false;
    formHeading.textContent = `Modifier : ${subject.title}`;
    subjectForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function validateFiles(value) {
    let files;
    try {
        files = JSON.parse(value);
    } catch {
        throw new Error('Les ressources doivent être au format JSON valide.');
    }

    if (!Array.isArray(files)) throw new Error('Les ressources doivent être une liste JSON.');
    const validTypes = new Set(['cours', 'td', 'corrige', 'livre']);
    if (!files.every((file) =>
        file && (() => {
            const path = typeof file.path === 'string' ? file.path.trim() : '';
            const isHttpsUrl = /^https:\/\//i.test(path);
            let validPath = !/^[a-z][a-z\d+.-]*:/i.test(path) && !path.startsWith('//');
            if (isHttpsUrl) {
                try {
                    const url = new URL(path);
                    validPath = url.protocol === 'https:' && Boolean(url.hostname);
                } catch {
                    validPath = false;
                }
            }

            return typeof file.name === 'string' && file.name.trim()
                && validPath
                && typeof file.type === 'string' && validTypes.has(file.type)
                && (!file.kind || file.kind === 'folder');
        })()
    )) {
        throw new Error('Chaque ressource doit avoir un nom, un lien local ou HTTPS, et un type valide (cours, td, corrige ou livre).');
    }
    return files;
}

async function saveSubject(event) {
    event.preventDefault();
    if (!currentAdmin) return;

    try {
        const files = validateFiles(fields.files.value);
        const subject = {
            level: fields.level.value,
            category: fields.category.value,
            id: fields.id.value.trim(),
            title: fields.title.value.trim(),
            icon: fields.icon.value.trim(),
            desc: fields.description.value.trim(),
            filter_keys: fields.keywords.value.split(',').map((item) => item.trim()).filter(Boolean),
            files,
            files_count: files.length,
            deleted: false,
            updatedAt: serverTimestamp(),
            updatedBy: currentAdmin.uid
        };

        if (!subject.id) throw new Error('L’identifiant technique est obligatoire.');
        if (!editingSubject || editingSubject.source === 'static') subject.createdAt = serverTimestamp();

        await setDoc(doc(db, 'librarySubjects', documentIdFor(subject)), subject, { merge: true });
        showMessage(dashboardMessage, 'La matière a été enregistrée. La bibliothèque publique est mise à jour.', 'success');
        resetForm();
    } catch (error) {
        showMessage(dashboardMessage, error.message || 'Impossible d’enregistrer cette matière.', 'error');
    }
}

async function removeSubject() {
    if (!editingSubject || !currentAdmin) return;
    const confirmed = window.confirm(`Supprimer « ${editingSubject.title} » de la bibliothèque ?`);
    if (!confirmed) return;

    try {
        const reference = doc(db, 'librarySubjects', documentIdFor(editingSubject));
        if (editingSubject.isStatic) {
            await setDoc(reference, {
                level: editingSubject.level,
                id: editingSubject.id,
                deleted: true,
                updatedAt: serverTimestamp(),
                updatedBy: currentAdmin.uid
            });
        } else {
            await deleteDoc(reference);
        }
        showMessage(dashboardMessage, 'La matière a été supprimée de la bibliothèque.', 'success');
        resetForm();
    } catch (error) {
        showMessage(dashboardMessage, 'Impossible de supprimer cette matière.', 'error');
    }
}

function listenToSubjects() {
    if (unsubscribeSubjects) unsubscribeSubjects();
    unsubscribeSubjects = onSnapshot(collection(db, 'librarySubjects'), (snapshot) => {
        remoteSubjects = snapshot.docs.map((item) => ({ ...item.data(), source: 'firebase' }));
        mergeSubjects();
    }, () => {
        showMessage(dashboardMessage, 'Impossible de charger les ressources administrées. Vérifie les règles Firestore.', 'error');
    });
}

async function handleAuthState(user) {
    if (unsubscribeSubjects) {
        unsubscribeSubjects();
        unsubscribeSubjects = null;
    }

    if (!user) {
        currentAdmin = null;
        loginPanel.hidden = false;
        dashboard.hidden = true;
        return;
    }

    try {
        // Mode direct : tout utilisateur authentifié dans Firebase Auth avec succès accède à l'administration
        currentAdmin = user;
        adminIdentity.textContent = user.email || 'Administrateur TSA';
        loginPanel.hidden = true;
        dashboard.hidden = false;
        showMessage(loginMessage, '');
        listenToSubjects();
    } catch (err) {
        console.error(err);
        showMessage(loginMessage, 'Erreur lors du chargement des données.', 'error');
    }
}

if (!firebaseEnabled) {
    showMessage(loginMessage, 'Firebase n’est pas encore configuré. Renseigne assets/js/firebase-config.js puis applique les règles Firestore.', 'error');
    loginForm.querySelector('button[type="submit"]').disabled = true;
} else {
    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        showMessage(loginMessage, 'Connexion en cours…');
        try {
            await signInWithEmailAndPassword(auth, document.getElementById('loginEmail').value, document.getElementById('loginPassword').value);
        } catch (error) {
            console.error('Erreur Firebase Auth:', error);
            let msg = 'Adresse e-mail ou mot de passe incorrect.';
            if (error.code === 'auth/network-request-failed') {
                msg = 'Erreur réseau : vérifiez votre connexion Internet.';
            } else if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
                msg = 'Identifiants invalides : vérifiez l\'email et le mot de passe.';
            } else if (error.message) {
                msg = error.message;
            }
            showMessage(loginMessage, msg, 'error');
        }
    });

    logoutButton.addEventListener('click', () => signOut(auth));
    onAuthStateChanged(auth, handleAuthState);
}

subjectForm.addEventListener('submit', saveSubject);
deleteButton.addEventListener('click', removeSubject);
resetFormButton.addEventListener('click', resetForm);
subjectSearch.addEventListener('input', renderSubjects);
resetForm();

