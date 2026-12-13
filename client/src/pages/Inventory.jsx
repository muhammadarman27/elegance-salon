import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, ArrowDownUp, ClipboardList, Package, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Badge, Empty, Field, Modal, PageHeader, PageLoader, StatCard } from '../components/ui';
import { INVENTORY_CATEGORIES, ROLES } from '../utils/constants';
import { fmtDate, money } from '../utils/format';

const EMPTY = {
  name: '', sku: '', category: 'Consumables', quantity: 0, unit: 'pcs', unitCost: 0, sellingPrice: 0, isRetail: false,
  lowStockThreshold: 5, reorderQuantity: 20, supplier: { name: '', contactPerson: '', phone: '', email: '' },
};

function ItemForm({ item, onClose, onSaved }) {
  const editing = !!item?._id;
  const [form, setForm] = useState(editing ? { ...EMPTY, ...item, supplier: { ...EMPTY.supplier, ...item.supplier } } : EMPTY);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const setSup = (k) => (e) => setForm({ ...form, supplier: { ...form.supplier, [k]: e.target.value } });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const { quantity, ...rest } = form;
    const payload = {
      ...rest, sku: form.sku || undefined,
      unitCost: Number(form.unitCost), sellingPrice: Number(form.sellingPrice),
      lowStockThreshold: Number(form.lowStockThreshold), reorderQuantity: Number(form.reorderQuantity),
      ...(editing ? {} : { quantity: Number(quantity) }), // quantity of existing items changes only via "Adjust"
    };
    delete payload._id; delete payload.__v; delete payload.createdAt; delete payload.updatedAt; delete payload.isLowStock; delete payload.id;
    try {
      if (editing) await api.put(`/inventory/${item._id}`, payload);
      else await api.post('/inventory', payload);
      toast.success(editing ? 'Item updated' : 'Item added');
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={editing ? 'Edit item' : 'Add inventory item'} size="lg">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Item name" className="sm:col-span-2"><input required className="input" value={form.name} onChange={set('name')} /></Field>
          <Field label="SKU"><input className="input" value={form.sku || ''} onChange={set('sku')} /></Field>
          <Field label="Category"><select className="input" value={form.category} onChange={set('category')}>{INVENTORY_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          {!editing && <Field label="Opening quantity"><input type="number" min="0" className="input" value={form.quantity} onChange={set('quantity')} /></Field>}
          <Field label="Unit"><input className="input" value={form.unit} onChange={set('unit')} placeholder="pcs, bottle, ml" /></Field>
          <Field label="Unit cost (Rs.)"><input type="number" min="0" required className="input" value={form.unitCost} onChange={set('unitCost')} /></Field>
          <Field label="Selling price (Rs.)"><input type="number" min="0" className="input" value={form.sellingPrice} onChange={set('sellingPrice')} /></Field>
          <Field label="Low-stock threshold"><input type="number" min="0" className="input" value={form.lowStockThreshold} onChange={set('lowStockThreshold')} /></Field>
          <Field label="Reorder quantity"><input type="number" min="1" className="input" value={form.reorderQuantity} onChange={set('reorderQuantity')} /></Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={form.isRetail} onChange={set('isRetail')} /> Sold to clients (retail)</label>
        </div>
        <div className="rounded-xl bg-gray-50 p-4">
          <p className="mb-3 text-sm font-bold text-ink">Supplier</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <input className="input" placeholder="Supplier name" value={form.supplier.name || ''} onChange={setSup('name')} />
            <input className="input" placeholder="Contact person" value={form.supplier.contactPerson || ''} onChange={setSup('contactPerson')} />
            <input className="input" placeholder="Phone" value={form.supplier.phone || ''} onChange={setSup('phone')} />
            <input type="email" className="input" placeholder="Email" value={form.supplier.email || ''} onChange={setSup('email')} />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save item'}</button>
        </div>
      </form>
    </Modal>
  );
}

function AdjustModal({ item, onClose, onSaved }) {
  const [delta, setDelta] = useState('');
  const [reason, setReason] = useState('Restock');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.patch(`/inventory/${item._id}/adjust`, { delta: Number(delta), reason });
      toast.success('Stock updated');
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={`Adjust stock: ${item.name}`} size="sm">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-gray-600">Current stock: <b>{item.quantity} {item.unit}</b></p>
        <Field label="Change (use a minus for usage, e.g. -3)"><input type="number" required className="input" value={delta} onChange={(e) => setDelta(e.target.value)} autoFocus /></Field>
        <Field label="Reason">
          <select className="input" value={reason} onChange={(e) => setReason(e.target.value)}>
            {['Restock', 'Service Usage', 'Retail Sale', 'Wastage', 'Adjustment'].map((r) => <option key={r}>{r}</option>)}
          </select>
        </Field>
        {delta !== '' && <p className="text-sm text-gray-500">New quantity: <b>{item.quantity + Number(delta)}</b></p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy || !Number(delta)}>Update stock</button>
        </div>
      </form>
    </Modal>
  );
}

const PO_TONE = { Pending: 'gold', Ordered: 'brand', Received: 'green', Cancelled: 'red' };

function Orders() {
  const [orders, setOrders] = useState(null);
  const load = useCallback(() => api.get('/inventory/orders').then((r) => setOrders(r.data.orders)).catch((e) => toast.error(getErrorMessage(e))), []);
  useEffect(() => { load(); }, [load]);

  const setStatus = async (o, status) => {
    try {
      await api.patch(`/inventory/orders/${o._id}`, { status });
      toast.success(`Order marked ${status.toLowerCase()}`);
      load();
    } catch (e) { toast.error(getErrorMessage(e)); }
  };

  if (!orders) return <PageLoader />;
  if (!orders.length) return <Empty icon={ClipboardList} title="No purchase orders" text="Orders are generated automatically when an item falls to its low-stock threshold." />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px]">
        <thead className="border-b border-gray-100 bg-gray-50/70"><tr>{['PO #', 'Item', 'Supplier', 'Qty', 'Total', 'Created', 'Status', ''].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-gray-100">
          {orders.map((o) => (
            <tr key={o._id}>
              <td className="td font-mono text-xs">{o.poNumber}{o.triggeredBy === 'auto' && <span className="ml-1 text-[10px] text-brand-600">AUTO</span>}</td>
              <td className="td font-semibold text-ink">{o.itemName}</td>
              <td className="td text-gray-600">{o.supplier?.name || '—'}</td>
              <td className="td">{o.quantity}</td>
              <td className="td">{money(o.totalCost)}</td>
              <td className="td text-gray-500">{fmtDate(o.createdAt)}</td>
              <td className="td"><Badge tone={PO_TONE[o.status]}>{o.status}</Badge></td>
              <td className="td">
                <div className="flex justify-end gap-1">
                  {o.status === 'Pending' && <button className="btn-outline btn-sm" onClick={() => setStatus(o, 'Ordered')}>Mark ordered</button>}
                  {['Pending', 'Ordered'].includes(o.status) && <button className="btn-primary btn-sm" onClick={() => setStatus(o, 'Received')}>Receive</button>}
                  {['Pending', 'Ordered'].includes(o.status) && <button className="btn-outline btn-sm text-red-600" onClick={() => setStatus(o, 'Cancelled')}>Cancel</button>}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Inventory() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole(ROLES.ADMIN);
  const [tab, setTab] = useState('items');
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [adjusting, setAdjusting] = useState(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/inventory', { params: { q: q || undefined, low: lowOnly || undefined } });
      setItems(data.items);
    } catch (e) { toast.error(getErrorMessage(e)); }
    finally { setLoading(false); }
  }, [q, lowOnly]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const remove = async (i) => {
    if (!window.confirm(`Remove ${i.name} from inventory?`)) return;
    try { await api.delete(`/inventory/${i._id}`); toast.success('Item removed'); load(); }
    catch (e) { toast.error(getErrorMessage(e)); }
  };

  const lowCount = items.filter((i) => i.isLowStock).length;
  const stockValue = items.reduce((a, i) => a + i.quantity * i.unitCost, 0);

  return (
    <>
      <PageHeader title="Inventory" subtitle="Supplies, retail products and automatic reorders.">
        <button className="btn-primary" onClick={() => setEditing({})}><Plus className="h-4 w-4" /> Add item</button>
      </PageHeader>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard icon={Package} label="Items tracked" value={items.length} />
        <StatCard icon={AlertTriangle} label="Low stock" value={lowCount} tone={lowCount ? 'red' : 'green'} />
        <StatCard icon={ArrowDownUp} label="Stock value (at cost)" value={money(stockValue)} tone="gold" />
      </div>

      <div className="mb-4 flex gap-2 border-b border-gray-200">
        {[['items', 'Products & supplies'], ['orders', 'Purchase orders']].map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${tab === k ? 'border-brand-600 text-brand-700' : 'border-transparent text-gray-500 hover:text-gray-800'}`}>{label}</button>
        ))}
      </div>

      <div className="card overflow-hidden p-0">
        {tab === 'orders' ? <Orders /> : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-4">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                <input className="input w-64 pl-9" placeholder="Search items" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} /> Low stock only</label>
            </div>
            {loading ? <PageLoader /> : !items.length ? <Empty icon={Package} title="No items found" /> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[800px]">
                  <thead className="border-b border-gray-100 bg-gray-50/70"><tr>{['Item', 'Category', 'Stock', 'Unit cost', 'Price', 'Supplier', ''].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
                  <tbody className="divide-y divide-gray-100">
                    {items.map((i) => (
                      <tr key={i._id} className="hover:bg-gray-50/60">
                        <td className="td font-semibold text-ink">{i.name}<span className="block text-xs font-normal text-gray-400">{i.sku}</span></td>
                        <td className="td text-gray-600">{i.category}</td>
                        <td className="td">
                          <Badge tone={i.isLowStock ? 'red' : 'green'}>{i.quantity} {i.unit}</Badge>
                          <span className="ml-2 text-xs text-gray-400">min {i.lowStockThreshold}</span>
                        </td>
                        <td className="td">{money(i.unitCost)}</td>
                        <td className="td">{i.isRetail ? money(i.sellingPrice) : '—'}</td>
                        <td className="td text-gray-600">{i.supplier?.name || '—'}</td>
                        <td className="td">
                          <div className="flex justify-end gap-1">
                            <button className="btn-outline btn-sm" onClick={() => setAdjusting(i)}><ArrowDownUp className="h-3.5 w-3.5" /> Adjust</button>
                            <button className="rounded-lg p-2 text-gray-500 hover:bg-gray-100" title="Edit" onClick={() => setEditing(i)}><Pencil className="h-4 w-4" /></button>
                            {isAdmin && <button className="rounded-lg p-2 text-red-500 hover:bg-red-50" title="Remove" onClick={() => remove(i)}><Trash2 className="h-4 w-4" /></button>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      {editing && <ItemForm item={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
      {adjusting && <AdjustModal item={adjusting} onClose={() => setAdjusting(null)} onSaved={() => { setAdjusting(null); load(); }} />}
    </>
  );
}
