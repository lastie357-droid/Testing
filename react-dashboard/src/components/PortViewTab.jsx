import React, { useCallback, useEffect, useRef, useState } from 'react';

const emptyForm = () => ({
  label: '',
  host: '',
  port: '',
});

const formForAddress = address => address
  ? { label: address.label, host: address.host, port: String(address.port) }
  : emptyForm();

async function adminRequest(url, options = {}) {
  const token = localStorage.getItem('admin_token');
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
    cache: 'no-store',
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.success) {
    throw new Error(result.error || 'Request failed');
  }
  return result;
}

export default function PortViewTab() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const formInitialized = useRef(false);
  const formAddressId = useRef(null);

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const next = await adminRequest('/api/admin/ports/status');
      setData(next);
      const nextAddressId = next.address?.id || '';
      if (!formInitialized.current || nextAddressId !== formAddressId.current) {
        formInitialized.current = true;
        formAddressId.current = nextAddressId;
        setEditingId(nextAddressId);
        setForm(formForAddress(next.address));
      }
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(() => load(), 5000);
    return () => clearInterval(id);
  }, [load]);

  const address = data?.address || null;
  const addressCount = Number(data?.addressCount || 0);

  async function saveAddress(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    const wasEditing = Boolean(editingId);
    try {
      const result = await adminRequest(
        editingId ? `/api/admin/tcp-addresses/${encodeURIComponent(editingId)}` : '/api/admin/tcp-addresses',
        {
          method: editingId ? 'PUT' : 'POST',
          body: JSON.stringify({
            label: form.label,
            host: form.host,
            port: Number(form.port),
          }),
        },
      );
      setData(current => ({
        ...(current || {}),
        address: result.address,
        addressCount: result.addressCount,
      }));
      const nextAddressId = result.address?.id || '';
      formAddressId.current = nextAddressId;
      setEditingId(nextAddressId);
      setForm(formForAddress(result.address));
      setNotice(wasEditing ? 'TCP address updated.' : 'TCP address saved.');
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteAddress() {
    if (!address) return;
    if (!window.confirm(`Delete the saved TCP address ${address.endpoint}?`)) return;
    setError('');
    setNotice('');
    try {
      const result = await adminRequest(`/api/admin/tcp-addresses/${encodeURIComponent(address.id)}`, {
        method: 'DELETE',
      });
      setData(current => ({
        ...(current || {}),
        address: result.address,
        addressCount: result.addressCount,
      }));
      const nextAddressId = result.address?.id || '';
      formAddressId.current = nextAddressId;
      setEditingId(nextAddressId);
      setForm(formForAddress(result.address));
      setNotice(result.addressCount > 0
        ? 'Address deleted. Another previously saved record is now shown.'
        : 'TCP address deleted.');
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div style={{ color: '#e2e8f0', maxWidth: 1100 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 18 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 19 }}>Ports</h2>
          <p style={{ color: '#94a3b8', fontSize: 12, margin: '6px 0 0' }}>
            Manage the TCP address devices use, and inspect this server’s local listeners.
          </p>
        </div>
        <button onClick={() => load(true)} disabled={loading || refreshing} style={{
          background: 'rgba(14,165,233,.12)', border: '1px solid rgba(14,165,233,.35)',
          borderRadius: 8, color: '#7dd3fc', padding: '7px 12px', cursor: loading || refreshing ? 'wait' : 'pointer',
        }}>{loading || refreshing ? '⏳' : '↻ Refresh'}</button>
      </div>

      {error && <div role="alert" style={errorStyle}>{error}</div>}
      {notice && <div role="status" style={noticeStyle}>{notice}</div>}

      <section style={sectionStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 15 }}>Device TCP address</h3>
            <p style={{ margin: '6px 0 0', color: '#94a3b8', fontSize: 11, lineHeight: 1.5 }}>
              One shared address is saved at a time. Edit or delete it here; a second address cannot be created.
            </p>
          </div>
          <span style={{
            color: address?.active ? '#86efac' : '#fbbf24',
            background: address?.active ? 'rgba(34,197,94,.1)' : 'rgba(251,191,36,.1)',
            borderRadius: 20, padding: '5px 10px', fontSize: 10, fontWeight: 700,
          }}>{address?.active ? 'ACTIVE ADDRESS' : address ? 'SAVE TO ACTIVATE' : 'NOT CONFIGURED'}</span>
        </div>

        <div style={{
          marginTop: 13, padding: '10px 12px', borderRadius: 8, background: '#020617',
          border: '1px solid #1e293b', color: address?.active ? '#86efac' : '#94a3b8',
          fontFamily: 'monospace', fontSize: 14, wordBreak: 'break-all',
        }}>
          {address?.endpoint || 'No TCP address saved'}
        </div>
        {!address?.active && (
          <div style={{ color: '#fbbf24', fontSize: 11, marginTop: 8 }}>
            Device address lookup will return “not configured” until this address is saved.
          </div>
        )}
        {addressCount > 1 && (
          <div role="alert" style={{ ...errorStyle, marginTop: 10, marginBottom: 0 }}>
            {addressCount - 1} extra record{addressCount === 2 ? '' : 's'} remain from the earlier multi-address setup.
            New addresses are blocked; delete this record to reveal and review the next one.
          </div>
        )}

        <form onSubmit={saveAddress} style={{ marginTop: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
            <Field label="Label">
              <input
                value={form.label}
                onChange={event => setForm(current => ({ ...current, label: event.target.value }))}
                placeholder="Production TCP"
                maxLength={80}
                style={inputStyle}
              />
            </Field>
            <Field label="Host or IP">
              <input
                value={form.host}
                onChange={event => setForm(current => ({ ...current, host: event.target.value }))}
                placeholder="app.example.com"
                required
                maxLength={253}
                autoCapitalize="none"
                spellCheck="false"
                style={inputStyle}
              />
            </Field>
            <Field label="Port">
              <input
                type="number"
                value={form.port}
                onChange={event => setForm(current => ({ ...current, port: event.target.value }))}
                placeholder="17700"
                min="1"
                max="65535"
                step="1"
                required
                style={inputStyle}
              />
            </Field>
          </div>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 14 }}>
            {address && (
              <button type="button" onClick={deleteAddress} disabled={saving} style={deleteButtonStyle}>
                Delete address
              </button>
            )}
            <button type="submit" disabled={saving} style={primaryButtonStyle}>
              {saving ? 'Saving…' : address ? 'Save changes' : 'Save address'}
            </button>
          </div>
        </form>
      </section>

      {data && (
        <>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
            <Badge label="Platform" value={data.platform} />
            <Badge label="Public base" value={data.publicBaseUrl || 'Not detected'} />
            <Badge label="Updated" value={new Date(data.refreshedAt).toLocaleTimeString()} />
          </div>
          <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 10, overflow: 'hidden' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr .7fr .7fr 1.6fr 1fr', gap: 10, padding: '11px 14px', color: '#64748b', fontSize: 10, textTransform: 'uppercase', letterSpacing: '.06em', borderBottom: '1px solid #1e293b' }}>
              <span>Listener</span><span>Internal</span><span>Status</span><span>Public endpoint</span><span>Exposure</span>
            </div>
            {(data.ports || []).map(port => (
              <div key={`${port.kind}:${port.internalPort}`} style={{ display: 'grid', gridTemplateColumns: '1.2fr .7fr .7fr 1.6fr 1fr', gap: 10, alignItems: 'center', padding: '13px 14px', borderBottom: '1px solid #172033', fontSize: 12 }}>
                <div><strong>{port.label}</strong><div style={{ color: '#64748b', fontSize: 10, marginTop: 3 }}>{port.kind.toUpperCase()} / {port.protocol}</div></div>
                <code style={{ color: '#c4b5fd' }}>:{port.internalPort}</code>
                <span style={{ color: port.listening ? '#86efac' : '#94a3b8' }}>{port.listening ? '● listening' : '○ configured'}</span>
                <div style={{ color: port.publicPort ? '#7dd3fc' : '#64748b', wordBreak: 'break-all' }}>
                  {port.publicPort ? `${port.publicHost || 'public'}:${port.publicPort}` : 'Not reported by platform'}
                  {port.mappingSource && <div style={{ color: '#64748b', fontSize: 10, marginTop: 3 }}>{port.mappingSource}</div>}
                </div>
                <span style={{ color: port.exposure === 'internal-only' ? '#fbbf24' : '#86efac' }}>
                  {port.exposure === 'internal-only' ? 'Internal only' : port.exposure.replaceAll('-', ' ')}
                </span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 14, color: '#64748b', fontSize: 11, lineHeight: 1.6 }}>
            {data.notes?.map(note => <div key={note}>• {note}</div>)}
          </div>
        </>
      )}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label style={{ display: 'block', color: '#94a3b8', fontSize: 10 }}>
      <span style={{ display: 'block', marginBottom: 5 }}>{label}</span>
      {children}
    </label>
  );
}

function Badge({ label, value }) {
  return <div style={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 8, padding: '8px 11px', minWidth: 150 }}>
    <div style={{ color: '#64748b', fontSize: 10, textTransform: 'uppercase' }}>{label}</div>
    <div style={{ color: '#cbd5e1', fontSize: 11, marginTop: 3, wordBreak: 'break-all' }}>{value}</div>
  </div>;
}

const sectionStyle = {
  background: '#0f172a',
  border: '1px solid #1e293b',
  borderRadius: 10,
  padding: 16,
  marginBottom: 16,
};
const inputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  background: '#020617',
  border: '1px solid #334155',
  borderRadius: 7,
  padding: '9px 10px',
  color: '#e2e8f0',
  fontSize: 12,
  outline: 'none',
};
const primaryButtonStyle = {
  background: '#0284c7',
  border: 'none',
  borderRadius: 7,
  color: '#fff',
  padding: '8px 14px',
  fontSize: 11,
  fontWeight: 700,
  cursor: 'pointer',
};
const deleteButtonStyle = {
  ...primaryButtonStyle,
  padding: '6px 9px',
  fontSize: 10,
  color: '#fca5a5',
  background: 'rgba(239,68,68,.08)',
  border: '1px solid rgba(239,68,68,.3)',
};
const errorStyle = {
  background: 'rgba(239,68,68,.1)',
  border: '1px solid rgba(239,68,68,.3)',
  color: '#fca5a5',
  borderRadius: 8,
  padding: 12,
  marginBottom: 14,
  fontSize: 12,
};
const noticeStyle = {
  background: 'rgba(34,197,94,.08)',
  border: '1px solid rgba(34,197,94,.28)',
  color: '#86efac',
  borderRadius: 8,
  padding: 10,
  marginBottom: 14,
  fontSize: 11,
};
