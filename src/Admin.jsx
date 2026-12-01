import { useEffect, useRef, useState } from 'react';
import FabricDetailsEditor, { detailsForm, detailsPayload } from './FabricDetailsEditor.jsx';
import { ArrowUpRight, ImagePlus, Layers, LogOut, Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { catalogRequest, formatPrice, request } from './catalog.js';

const emptyCategory = { name: '', description: '' };
const emptyFabric = { name: '', description: '', categoryId: '', tags: '', price: '', unit: 'yard', published: false };

async function preparePhoto(file) {
  if (file.size > 30 * 1024 * 1024) throw new Error('Choose a photo smaller than 30 MB.');
  const source = await createImageBitmap(file).catch(() => {
    throw new Error('This photo could not be opened. Choose a JPEG, PNG or WebP.');
  });
  const canvas = document.createElement('canvas');
  const ratio = Math.min(1, 1500 / Math.max(source.width, source.height));
  canvas.width = Math.max(1, Math.round(source.width * ratio));
  canvas.height = Math.max(1, Math.round(source.height * ratio));
  try {
    canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
    const image = canvas.toDataURL('image/webp', 0.86);
    if (image.length > 2_800_000) throw new Error('Choose a smaller photo.');
    return image;
  } finally {
    source.close();
  }
}

function readPrice(value) {
  if (!value.trim()) return null;
  if (!/^\d+(?:\.\d{1,2})?$/.test(value.trim())) throw new Error('Enter a price in naira with up to two decimal places.');
  const kobo = Math.round(Number(value) * 100);
  if (kobo > 1000000000) throw new Error('Enter a price of ₦10,000,000 or less.');
  return kobo;
}

function SignIn({ needsSetup, onSuccess }) {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setError('');
    const data = new FormData(event.currentTarget);
    const password = data.get('password');
    try {
      if (needsSetup && password !== data.get('confirm')) throw new Error('The passwords do not match.');
      const account = await request('account', {
        method: 'POST', data: { action: needsSetup ? 'setup' : 'login', email: data.get('email'), setupCode: data.get('code'), password },
      });
      onSuccess(account);
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="login-card">
      <p className="eyebrow">D’fauzy Fabrics</p>
      <h1>{needsSetup ? 'Set up your dashboard' : 'Sign in'}</h1>
      <p>{needsSetup ? 'Use your admin email and one-time setup code to choose a password.' : 'Use your admin email and password to sign in.'}</p>
      <form onSubmit={submit} className="editor-form">
        <label>Admin email
          <input name="email" type="email" required maxLength={254} autoComplete="username" autoCapitalize="none" spellCheck={false} />
        </label>
        {needsSetup && <label>Setup code <input name="code" required autoComplete="off" spellCheck="false" /></label>}
        <label>{needsSetup ? 'New password' : 'Password'}
          <input name="password" type="password" required minLength={needsSetup ? 12 : undefined} maxLength={128} autoComplete={needsSetup ? 'new-password' : 'current-password'} />
          {needsSetup && <small>Use at least 12 characters.</small>}
        </label>
        {needsSetup && <label>Confirm password <input name="confirm" type="password" required maxLength={128} autoComplete="new-password" /></label>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="button button-primary" disabled={pending}>{pending ? 'Please wait…' : needsSetup ? 'Set password and sign in' : 'Sign in'}</button>
      </form>
    </section>
  );
}

function CatalogEditor({ kind, item, categories, onCancel, onSave }) {
  const isFabric = kind === 'fabric';
  const [form, setForm] = useState(() => {
    if (!item) return isFabric ? { ...emptyFabric, categoryId: categories[0]?.id || '' } : emptyCategory;
    if (!isFabric) return item;
    return { ...item, tags: (item.tags || []).join(', '), price: item.priceKobo === null ? '' : String(item.priceKobo / 100) };
  });
  const [photo, setPhoto] = useState(null);
  const [details, setDetails] = useState(() => detailsForm(item?.details));
  const [preparing, setPreparing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const editorHeading = useRef(null);
  useEffect(() => editorHeading.current?.focus(), [item, kind]);

  function change(event) {
    const { name, value, checked, type } = event.target;
    setForm((previous) => ({ ...previous, [name]: type === 'checkbox' ? checked : value }));
  }

  async function choosePhoto(event) {
    const input = event.currentTarget;
    const file = input.files[0];
    if (!file) return;
    setPreparing(true);
    setError('');
    try {
      setPhoto(await preparePhoto(file));
    } catch (err) {
      input.value = '';
      setError(err.message);
    } finally {
      setPreparing(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setPending(true);
    try {
      const data = { kind, id: item?.id, revision: item?.revision, name: form.name, description: form.description };
      if (isFabric) {
        if (!item && !photo) throw new Error('Upload a photo of this fabric.');
        Object.assign(data, {
          categoryId: form.categoryId, tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
          unit: form.unit, priceKobo: readPrice(form.price),
          published: form.published, photo: photo?.split(',')[1], details: detailsPayload(details, readPrice),
        });
      }
      const { item: saved } = await request('catalog', { method: item ? 'PATCH' : 'POST', data });
      onSave(saved);
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="admin-panel editor" aria-labelledby="editor-title">
      <h2 id="editor-title" ref={editorHeading} tabIndex="-1">{(item ? 'Edit ' : 'Add ') + kind}</h2>
      <form className="editor-form" onSubmit={submit}>
        <label>{isFabric ? 'Fabric name' : 'Category name'}
          <input name="name" value={form.name} onChange={change} maxLength={isFabric ? 100 : 80} required />
        </label>
        {isFabric && (
          <>
            <label><span id="editor-category-label">Category</span>
              <select aria-labelledby="editor-category-label" name="categoryId" value={form.categoryId} onChange={change} required>
                <option value="" disabled>Choose a category</option>
                {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
            <label>Tags
              <input name="tags" value={form.tags} onChange={change} maxLength={260} placeholder="e.g. Burgundy, Wedding" aria-describedby="editor-tags-hint" />
            </label>
            <small className="tags-hint" id="editor-tags-hint">Separate tags with commas. Add up to eight.</small>
            <div className="field-row">
              <label>Price (₦)
                <input name="price" type="text" inputMode="decimal" value={form.price} onChange={change} maxLength="12" placeholder="e.g. 15000" />
                <small>Leave blank for price on request.</small>
              </label>
              <label>Selling unit
                <input name="unit" value={form.unit} onChange={change} placeholder="e.g. 6 yards" maxLength={50} required />
              </label>
            </div>
          </>
        )}
        <label>Description <textarea name="description" value={form.description} onChange={change} rows="3" maxLength={isFabric ? 600 : 200} /></label>
        {isFabric && (
          <>
            <label className="photo-field">
              <span id="editor-photo-label"><ImagePlus size={17} aria-hidden="true" /> Fabric photo</span>
              {(photo || item?.image) && <img className="photo-preview" src={photo || item.image} alt="Fabric photo preview" />}
              <input type="file" aria-labelledby="editor-photo-label" aria-describedby="editor-photo-hint" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto} disabled={preparing || pending} />
              <small id="editor-photo-hint" aria-live="polite">{preparing ? 'Preparing photo…' : 'JPEG, PNG or WebP. Phone photos are resized automatically.'}</small>
            </label>
            <FabricDetailsEditor form={details} onChange={setDetails} />
            <label className="checkbox-label">
              <input name="published" type="checkbox" checked={form.published} onChange={change} /> Show on the website
            </label>
          </>
        )}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="actions">
          <button type="submit" className="button button-primary" disabled={pending || preparing}>{pending ? 'Saving…' : 'Save ' + kind}</button>
          <button type="button" className="button button-outline" onClick={onCancel} disabled={pending}>Cancel</button>
        </div>
      </form>
    </section>
  );
}

function DeleteFabricDialog({ fabric, onCancel, onDeleted }) {
  const dialog = useRef(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const modal = dialog.current;
    modal.showModal();
    return () => modal.close();
  }, []);

  async function confirm(event) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      await request('catalog', { method: 'DELETE', data: { id: fabric.id, revision: fabric.revision } });
      onDeleted(fabric);
    } catch (err) {
      setError(err.message);
      setPending(false);
    }
  }

  return (
    <dialog className="delete-dialog" ref={dialog} aria-labelledby="delete-fabric-title" aria-describedby="delete-fabric-description"
      onCancel={(event) => { event.preventDefault(); if (!pending) onCancel(); }}>
      <h2 id="delete-fabric-title">Delete fabric?</h2>
      <p id="delete-fabric-description"><strong>{fabric.name}</strong> will be removed from the catalogue and dashboard.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <form className="actions" onSubmit={confirm}>
        <button type="button" className="button button-outline" onClick={onCancel} disabled={pending}>Cancel</button>
        <button type="submit" className="button button-danger" disabled={pending}>{pending ? 'Deleting…' : 'Delete fabric'}</button>
      </form>
    </dialog>
  );
}

function Dashboard({ onLogout }) {
  const [catalog, setCatalog] = useState(null);
  const [kind, setKind] = useState('fabric');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const addButton = useRef(null);
  useEffect(() => {
    const controller = new AbortController();
    catalogRequest({ admin: true, signal: controller.signal }).then(setCatalog).catch((err) => {
      if (err.name !== 'AbortError') setError(err.message);
    });
    return () => controller.abort();
  }, []);

  function edit(item) {
    setNotice('');
    setEditing({ item });
  }

  function saved(item) {
    const key = kind === 'fabric' ? 'fabrics' : 'categories';
    setCatalog((previous) => ({
      ...previous,
      [key]: editing.item
        ? previous[key].map((record) => record.id === item.id ? item : record)
        : kind === 'fabric' ? [item, ...previous[key]] : [...previous[key], item],
    }));
    setEditing((current) => current === editing ? null : current);
    setNotice(item.name + ' saved.');
  }

  function switchTo(next) {
    setKind(next);
    setEditing(null);
    setNotice('');
  }

  function deleted(item) {
    setCatalog((previous) => ({ ...previous, fabrics: previous.fabrics.filter(({ id }) => id !== item.id) }));
    setEditing((current) => current?.item?.id === item.id ? null : current);
    setDeleting(null);
    setNotice(item.name + ' deleted.');
    requestAnimationFrame(() => addButton.current?.focus());
  }

  if (!catalog) return <div className="container admin-message" role={error ? 'alert' : 'status'}>{error || 'Loading the dashboard…'}</div>;
  const isFabric = kind === 'fabric';
  const items = isFabric ? catalog.fabrics : catalog.categories;
  return (
    <main className="container admin-main">
      <div className="admin-heading">
        <div><p className="eyebrow">Store administration</p><h1>Fabric dashboard</h1></div>
        <button className="button button-outline" onClick={onLogout}><LogOut size={17} /> Sign out</button>
      </div>
      <div className="admin-tabs" aria-label="Manage catalogue">
        <button type="button" className="admin-tab" aria-pressed={isFabric} onClick={() => switchTo('fabric')}><Package size={18} /> Fabrics</button>
        <button type="button" className="admin-tab" aria-pressed={!isFabric} onClick={() => switchTo('category')}><Layers size={18} /> Categories</button>
      </div>
      <div className="admin-layout">
        <section className="admin-panel records" aria-labelledby="records-title">
          <div className="records-heading">
            <h2 id="records-title">{isFabric ? 'Fabrics' : 'Categories'}</h2>
            <button type="button" className="button button-primary" ref={addButton} onClick={() => edit(null)} disabled={isFabric && !catalog.categories.length}>
              <Plus size={17} /> Add {kind}
            </button>
          </div>
          {items.length > 0 ? (
            <ul className="record-list">
              {items.map((item) => (
                <li key={item.id}>
                  {isFabric && <img src={item.image} alt="" width="64" height="64" loading="lazy" />}
                  <div className="record-text">
                    <strong>{item.name}</strong>
                    {isFabric ? (
                      <small>{catalog.categories.find(({ id }) => id === item.categoryId)?.name} · {formatPrice(item.priceKobo)}{item.priceKobo !== null && ' / ' + item.unit} · {item.published ? 'Published' : 'Draft'}</small>
                    ) : item.description && <small>{item.description}</small>}
                  </div>
                  <div className="record-actions">
                    <button type="button" className="record-action" onClick={() => edit(item)} aria-label={'Edit ' + item.name}>
                      <Pencil size={17} aria-hidden="true" /> <span>Edit</span>
                    </button>
                    {isFabric && (
                      <button type="button" className="record-action record-delete" onClick={() => setDeleting(item)} aria-label={'Delete ' + item.name}>
                        <Trash2 size={17} aria-hidden="true" /> <span>Delete</span>
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : <p>{isFabric ? 'Add your first fabric with a photo and price.' : 'Add a category to organise your fabrics.'}</p>}
          {notice && <p className="success" role="status">{notice}</p>}
        </section>
        {editing && (
          <CatalogEditor key={kind + ':' + (editing.item?.id || 'new')} kind={kind} item={editing.item} categories={catalog.categories} onCancel={() => setEditing(null)} onSave={saved} />
        )}
      </div>
      {deleting && <DeleteFabricDialog fabric={deleting} onCancel={() => setDeleting(null)} onDeleted={deleted} />}
    </main>
  );
}

export default function Admin() {
  const [account, setAccount] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    request('account', { signal: controller.signal }).then(setAccount).catch((err) => {
      if (err.name !== 'AbortError') setError(err.message);
    });
    return () => controller.abort();
  }, []);

  async function logout() {
    setError('');
    try {
      setAccount(await request('account', { method: 'POST', data: { action: 'logout' } }));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div className="container">
          <a href="/" className="brand"><img src="/images/dfauzy-logo.webp" alt="D’Fauzy Ventures" width="615" height="194" /></a>
          <a href="/" className="text-link">View the storefront <ArrowUpRight size={16} /></a>
        </div>
      </header>
      {error && <p className="container form-error" role="alert">{error}</p>}
      {account?.signedIn ? <Dashboard onLogout={logout} /> : (
        <main className="container">
          {account ? <SignIn needsSetup={account.needsSetup} onSuccess={setAccount} /> : !error && <p className="admin-message" role="status">Loading sign-in…</p>}
        </main>
      )}
    </div>
  );
}
