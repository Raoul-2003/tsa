import { db, firebaseEnabled } from './firebase-config.js';
import { collection, onSnapshot } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

const subjectKey = (subject) => `${subject.level}::${subject.id}`;
const staticLibraryData = Object.fromEntries(
    Object.entries(window.libraryData || {}).map(([level, subjects]) => [
        level,
        subjects.map((subject) => ({ ...subject }))
    ])
);

function applyRemoteSubjects(remoteSubjects) {
    const remoteByKey = new Map(remoteSubjects.map((subject) => [subjectKey(subject), subject]));

    window.libraryData = Object.fromEntries(Object.entries(staticLibraryData).map(([level, subjects]) => {
        const mergedSubjects = subjects.reduce((merged, subject) => {
            const remote = remoteByKey.get(subjectKey({ ...subject, level }));
            if (remote?.deleted) return merged;
            merged.push(remote ? { ...subject, ...remote } : subject);
            return merged;
        }, []);

        remoteSubjects
            .filter((subject) => subject.level === level && !subject.deleted && !subjects.some((item) => item.id === subject.id))
            .forEach((subject) => mergedSubjects.push(subject));

        return [level, mergedSubjects];
    }));

    remoteSubjects
        .filter((subject) => !subject.deleted && !Object.prototype.hasOwnProperty.call(staticLibraryData, subject.level))
        .forEach((subject) => {
            window.libraryData[subject.level] ||= [];
            window.libraryData[subject.level].push(subject);
        });

    window.dispatchEvent(new CustomEvent('library-data-updated'));
}

if (firebaseEnabled) {
    onSnapshot(collection(db, 'librarySubjects'), (snapshot) => {
        const remoteSubjects = snapshot.docs.map((subject) => subject.data());
        applyRemoteSubjects(remoteSubjects);
    }, (error) => {
        console.error('Impossible de charger les ressources administrées.', error);
    });
}

