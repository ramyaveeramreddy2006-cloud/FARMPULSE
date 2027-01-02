const DB_NAME = 'farmpulse-offline';
const STORE = 'mutations';

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function enqueueMutation(path, body) {
  const db = await openDb();
  const mutation = { id: crypto.randomUUID(), path, body, createdAt: Date.now() };
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).add(mutation);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  return mutation;
}

export async function flushMutations(apiBase, token) {
  if (!navigator.onLine || !token) return 0;
  const db = await openDb();
  const rows = await new Promise((resolve, reject) => {
    const request = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
    request.onsuccess = () => resolve(request.result.sort((a, b) => a.createdAt - b.createdAt));
    request.onerror = () => reject(request.error);
  });
  let sent = 0;
  for (const item of rows) {
    const response = await fetch(apiBase + item.path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(item.body) }).catch(() => null);
    if (!response?.ok) break;
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(item.id);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    sent += 1;
  }
  db.close();
  return sent;
}

export async function pendingMutations(path) {
  const db = await openDb();
  const rows = await new Promise((resolve, reject) => {
    const request = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
    request.onsuccess = () => resolve(request.result.filter(row => row.path === path).sort((a, b) => b.createdAt - a.createdAt));
    request.onerror = () => reject(request.error);
  });
  db.close();
  return rows.map(row => ({ _id: row.id, _offlinePending: true, ...row.body }));
}
