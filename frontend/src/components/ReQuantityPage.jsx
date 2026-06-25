import React, { useState, useRef } from 'react';
import { Trash2, Printer, RefreshCw, PlusCircle } from 'lucide-react';

const getQRImageUrl = (text, size = 150) => {
  const encoded = encodeURIComponent(text);
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encoded}`;
};

const parsePigmentQR = (raw) => {
  const parts = raw.split(',').map(p => p.trim());
  if (parts.length < 7) return null;
  return {
    raw,
    barcodeType: parts[0],
    vendorCode: parts[1],
    partNumber: parts[2],
    lotNumber: parts[3],
    mfgDate: parts[4],
    qty: parts[5],
    pack: parts[6],
  };
};

const buildQRString = (item, newQty) =>
  [item.barcodeType, item.vendorCode, item.partNumber,
  item.lotNumber, item.mfgDate, String(newQty), item.pack].join(',');

const buildQRStringFull = (fields) =>
  [fields.barcodeType, fields.vendorCode, fields.partNumber,
  fields.lotNumber, fields.mfgDate, fields.qty, fields.pack].join(',');

// ── QR Preview (แค่ QR + ชื่อ) ───────────────────────────────────────────────
const QRPreview = ({ item, newQty }) => {
  if (!item) return <p className="text-gray-400 text-sm text-center">คลิกแถวเพื่อดู QR</p>;
  if (!item.qrGenerated) return <p className="text-gray-400 text-sm text-center">กด "Gen All" หรือ Enter ในช่อง Qty</p>;
  return (
    <div className="flex flex-col items-center gap-1">
      <img src={getQRImageUrl(item.qrString, 180)} alt="QR" width={180} height={180} className="rounded" />
      <p className="text-xs text-gray-500 font-semibold">{item.partNumber}</p>
      <p className="text-xs text-green-600 font-bold">Qty: {parseInt(item.newQty || item.qty, 10).toLocaleString('en-US')}</p>
    </div>
  );
};

// ── Print Window ──────────────────────────────────────────────────────────────
const openPrintWindow = (itemsToPrint) => {
  const printWindow = window.open('', '_blank');
  const labelsHTML = itemsToPrint.map(item => `
    <div class="label">
      <div class="info">
        <div class="row1">
          <span class="partnum">${item.partNumber}</span>
          <span class="qty">Q: ${parseInt(item.newQty || item.qty, 10).toLocaleString('en-US')}</span>
        </div>
        <div class="row2">LOT : ${item.lotNumber}</div>
        <div class="row2">MFG : ${item.mfgDate}</div>
        <div class="row2">PACK# : ${item.pack}</div>
      </div>
      <img src="${getQRImageUrl(item.qrString, 180)}" width="180" height="180" />
    </div>
  `).join('');

  printWindow.document.write(`
    <html>
      <head>
        <title>Print Labels</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: 'Courier New', monospace; background: white; padding: 10px; }
          .label { display: flex; align-items: center; justify-content: space-between; border: 2px solid #000; padding: 12px 16px; width: 480px; margin-bottom: 10px; page-break-inside: avoid; background: white; }
          .info { flex: 1; padding-right: 14px; }
          .row1 { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 8px; }
          .partnum { font-size: 20px; font-weight: bold; }
          .qty     { font-size: 20px; font-weight: bold; }
          .row2    { font-size: 16px; font-weight: bold; line-height: 2; }
          img { display: block; flex-shrink: 0; }
          @media print { body { padding: 4px; } .label { margin-bottom: 6px; } }
        </style>
      </head>
      <body>
        ${labelsHTML}
        <script>
          var imgs = document.querySelectorAll('img');
          var loaded = 0;
          function tryPrint() { loaded++; if (loaded >= imgs.length) window.print(); }
          if (imgs.length === 0) { window.print(); }
          else { imgs.forEach(function(img) { if (img.complete) tryPrint(); else { img.onload = tryPrint; img.onerror = tryPrint; } }); }
        <\/script>
      </body>
    </html>
  `);
  printWindow.document.close();
};

// ════════════════════════════════════════════════════════════════════════════
// Mode A: Re-Quantity
// ════════════════════════════════════════════════════════════════════════════
const ReQuantityMode = () => {
  const [scanInput, setScanInput] = useState('');
  const [items, setItems] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState('');
  const scanRef = useRef(null);

  const handleScan = (value) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    const parsed = parsePigmentQR(trimmed);
    if (!parsed) { setError('รูปแบบ QR Code ไม่ถูกต้อง (ต้องมี 7 fields คั่นด้วย ,)'); setScanInput(''); return; }
    setError('');
    const newItem = { id: Date.now(), ...parsed, newQty: parsed.qty, qrGenerated: false, qrString: '' };
    setItems(prev => [...prev, newItem]);
    setScanInput('');
    setSelectedId(newItem.id);
  };

  const handleQtyChange = (id, value) => {
    setItems(prev => prev.map(item => item.id === id ? { ...item, newQty: value, qrGenerated: false, qrString: '' } : item));
  };

  const handleGenAll = () => {
    setItems(prev => prev.map(item => {
      const qty = parseInt(item.newQty, 10);
      if (!item.newQty || isNaN(qty) || qty <= 0) return item;
      return { ...item, qrGenerated: true, qrString: buildQRString(item, qty) };
    }));
  };

  const handleGenOne = (id) => {
    setItems(prev => prev.map(item => {
      if (item.id !== id) return item;
      const qty = parseInt(item.newQty, 10);
      if (!item.newQty || isNaN(qty) || qty <= 0) return item;
      return { ...item, qrGenerated: true, qrString: buildQRString(item, qty) };
    }));
    setSelectedId(id);
  };

  const handleDelete = (id) => { setItems(prev => prev.filter(i => i.id !== id)); if (selectedId === id) setSelectedId(null); };
  const handleClear = () => { setItems([]); setSelectedId(null); setError(''); setScanInput(''); setTimeout(() => scanRef.current?.focus(), 50); };
  const handlePrintOne = (item) => { if (item.qrGenerated) openPrintWindow([item]); };
  const handlePrintAll = () => { const g = items.filter(i => i.qrGenerated); if (g.length > 0) openPrintWindow(g); };

  const generatedCount = items.filter(i => i.qrGenerated).length;
  const selectedItem = items.find(i => i.id === selectedId);

  return (
    <div>
      {/* Scan Input */}
      <div className="mb-4">
        <label className="block text-sm font-semibold text-gray-700 mb-1">สแกน QR Code สี</label>
        <input ref={scanRef} type="text" value={scanInput}
          onChange={(e) => setScanInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleScan(scanInput)}
          placeholder="สแกน QR Code แล้วกด Enter..."
          className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg text-lg focus:outline-none focus:border-[#112140]"
          autoFocus />
        {error && <p className="text-red-600 text-sm mt-1">{error}</p>}
      </div>

      {/* Action Buttons */}
      {items.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          <button onClick={handleGenAll} className="flex items-center gap-2 px-5 py-2 bg-[#112140] text-white rounded-lg font-semibold hover:bg-[#0D1A33] transition">⚡ Gen All ({items.length})</button>
          <button onClick={handlePrintAll} disabled={generatedCount === 0} className="flex items-center gap-2 px-5 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition disabled:opacity-40 disabled:cursor-not-allowed"><Printer size={18} /> Print All ({generatedCount})</button>
          <button onClick={handleClear} className="flex items-center gap-2 px-5 py-2 bg-red-500 text-white rounded-lg font-semibold hover:bg-red-600 transition">Clear ทั้งหมด</button>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Table */}
        <div className="flex-1">
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-3 py-3 text-left font-semibold text-gray-700">Part Number</th>
                  <th className="px-3 py-3 text-left font-semibold text-gray-700">Lot</th>
                  <th className="px-3 py-3 text-left font-semibold text-gray-700">Mfg Date</th>
                  <th className="px-3 py-3 text-left font-semibold text-gray-700">Pack</th>
                  <th className="px-3 py-3 text-left font-semibold text-gray-700">Qty เดิม</th>
                  <th className="px-3 py-3 text-left font-semibold text-gray-700">Qty ใหม่</th>
                  <th className="px-3 py-3 text-left font-semibold text-gray-700">สถานะ</th>
                  <th className="px-3 py-3 text-left font-semibold text-gray-700">Action</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">สแกน QR Code เพื่อเพิ่มรายการ</td></tr>
                ) : items.map(item => (
                  <tr key={item.id} onClick={() => setSelectedId(item.id)}
                    className={`border-t cursor-pointer transition ${selectedId === item.id ? 'bg-indigo-50 border-l-4 border-l-[#112140]' : 'hover:bg-gray-50'}`}>
                    <td className="px-3 py-2 font-semibold whitespace-nowrap">{item.partNumber}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{item.lotNumber}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{item.mfgDate}</td>
                    <td className="px-3 py-2">{item.pack}</td>
                    <td className="px-3 py-2 text-gray-400 line-through whitespace-nowrap">{parseInt(item.qty, 10).toLocaleString('en-US')}</td>
                    <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                      <div className="flex gap-1 items-center">
                        <input type="number" value={item.newQty}
                          onChange={(e) => handleQtyChange(item.id, e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && handleGenOne(item.id)}
                          className="w-24 px-2 py-1 border-2 border-gray-300 rounded focus:outline-none focus:border-[#112140] text-sm" min="1" />
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      {item.qrGenerated
                        ? <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold">✓ Ready</span>
                        : <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-semibold">Pending</span>}
                    </td>
                    <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                      <div className="flex gap-1">
                        <button onClick={() => handlePrintOne(item)} disabled={!item.qrGenerated} className="p-1 text-green-600 hover:text-green-800 disabled:opacity-30 disabled:cursor-not-allowed" title="Print"><Printer size={16} /></button>
                        <button onClick={() => handleDelete(item.id)} className="p-1 text-red-400 hover:text-red-600" title="Delete"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* QR Preview */}
        <div className="w-full lg:w-56 shrink-0">
          <p className="text-sm font-semibold text-gray-700 mb-2">QR Preview</p>
          <div className="border-2 border-gray-200 rounded-lg bg-gray-50 p-4 flex items-center justify-center" style={{ minHeight: 220 }}>
            <QRPreview item={selectedItem} />
          </div>
        </div>
      </div>
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// Mode B: Create New QR
// ════════════════════════════════════════════════════════════════════════════
const EMPTY_FORM = { vendorCode: '', partNumber: '', lotNumber: '', mfgDate: '', qty: '', pack: '1' };

const Field = ({ label, field, placeholder, type = 'text', value, onChange, onEnter }) => (
  <div>
    <label className="block text-xs font-semibold text-gray-600 mb-1">{label}</label>
    <input type={type} value={value} onChange={(e) => onChange(field, e.target.value)}
      onKeyPress={(e) => e.key === 'Enter' && onEnter()}
      placeholder={placeholder}
      className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-[#112140] text-sm" />
  </div>
);

const CreateNewMode = () => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [items, setItems] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState('');

  const handleChange = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  const handleAdd = () => {
    if (!form.vendorCode || !form.partNumber || !form.lotNumber || !form.mfgDate || !form.qty || !form.pack) {
      setError('กรุณากรอกข้อมูลให้ครบทุกช่อง'); return;
    }
    const qty = parseInt(form.qty, 10);
    if (isNaN(qty) || qty <= 0) { setError('Qty ต้องเป็นตัวเลขที่มากกว่า 0'); return; }
    setError('');
    const fullItem = { ...form, barcodeType: '1' };
    const qrString = buildQRStringFull(fullItem);
    const newItem = { id: Date.now(), ...fullItem, newQty: form.qty, qrGenerated: true, qrString };
    setItems(prev => [...prev, newItem]);
    setSelectedId(newItem.id);
    setForm(prev => ({ ...prev, qty: '', lotNumber: '' })); // reset เฉพาะ qty + lot
  };

  const handleDelete = (id) => { setItems(prev => prev.filter(i => i.id !== id)); if (selectedId === id) setSelectedId(null); };
  const handleClear = () => { setItems([]); setSelectedId(null); setForm(EMPTY_FORM); setError(''); };
  const handlePrintOne = (item) => { if (item.qrGenerated) openPrintWindow([item]); };
  const handlePrintAll = () => { const g = items.filter(i => i.qrGenerated); if (g.length > 0) openPrintWindow(g); };

  const selectedItem = items.find(i => i.id === selectedId);

  return (
    <div>
      {/* Form */}
      <div className="bg-gray-50 rounded-xl border border-gray-200 p-5 mb-5">
        <h3 className="text-sm font-bold text-gray-700 mb-4">กรอกข้อมูล QR ใหม่</h3>

        {/* Barcode Type — lock */}
        <div className="mb-3">
          <label className="block text-xs font-semibold text-gray-600 mb-1">Barcode Type <span className="text-gray-400">(ล็อค)</span></label>
          <input value="1" className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg bg-gray-200 text-gray-500 text-sm cursor-not-allowed" />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <Field label="Vendor Code" field="vendorCode" placeholder="000000" value={form.vendorCode} onChange={handleChange} onEnter={handleAdd} />
          <Field label="Part Number" field="partNumber" placeholder="0030-5284M" value={form.partNumber} onChange={handleChange} onEnter={handleAdd} />
          <Field label="Lot Number" field="lotNumber" placeholder="6404004" value={form.lotNumber} onChange={handleChange} onEnter={handleAdd} />
          <Field label="Mfg Date" field="mfgDate" placeholder="02042564" value={form.mfgDate} onChange={handleChange} onEnter={handleAdd} />
          <Field label="Qty" field="qty" placeholder="5000" value={form.qty} onChange={handleChange} onEnter={handleAdd} />
          <Field label="Pack" field="pack" placeholder="1" value={form.pack} onChange={handleChange} onEnter={handleAdd} />
        </div>

        {error && <p className="text-red-600 text-sm mt-2">{error}</p>}

        <button onClick={handleAdd}
          className="mt-4 w-full flex items-center justify-center gap-2 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition">
          <PlusCircle size={18} /> เพิ่มรายการ
        </button>
      </div>

      {/* Action Buttons */}
      {items.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          <button onClick={handlePrintAll} className="flex items-center gap-2 px-5 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition"><Printer size={18} /> Print All ({items.length})</button>
          <button onClick={handleClear} className="flex items-center gap-2 px-5 py-2 bg-red-500 text-white rounded-lg font-semibold hover:bg-red-600 transition">Clear ทั้งหมด</button>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* List */}
        <div className="flex-1">
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-3 py-3 text-left font-semibold text-gray-700">Part Number</th>
                  <th className="px-3 py-3 text-left font-semibold text-gray-700">Vendor</th>
                  <th className="px-3 py-3 text-left font-semibold text-gray-700">Lot</th>
                  <th className="px-3 py-3 text-left font-semibold text-gray-700">Mfg Date</th>
                  <th className="px-3 py-3 text-left font-semibold text-gray-700">Qty</th>
                  <th className="px-3 py-3 text-left font-semibold text-gray-700">Pack</th>
                  <th className="px-3 py-3 text-left font-semibold text-gray-700">Action</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">กรอกข้อมูลและกด "เพิ่มรายการ"</td></tr>
                ) : items.map(item => (
                  <tr key={item.id} onClick={() => setSelectedId(item.id)}
                    className={`border-t cursor-pointer transition ${selectedId === item.id ? 'bg-blue-50 border-l-4 border-l-blue-600' : 'hover:bg-gray-50'}`}>
                    <td className="px-3 py-2 font-semibold whitespace-nowrap">{item.partNumber}</td>
                    <td className="px-3 py-2">{item.vendorCode}</td>
                    <td className="px-3 py-2">{item.lotNumber}</td>
                    <td className="px-3 py-2">{item.mfgDate}</td>
                    <td className="px-3 py-2 font-bold text-blue-600">{parseInt(item.qty, 10).toLocaleString('en-US')}</td>
                    <td className="px-3 py-2">{item.pack}</td>
                    <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                      <div className="flex gap-1">
                        <button onClick={() => handlePrintOne(item)} className="p-1 text-green-600 hover:text-green-800" title="Print"><Printer size={16} /></button>
                        <button onClick={() => handleDelete(item.id)} className="p-1 text-red-400 hover:text-red-600" title="Delete"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* QR Preview */}
        <div className="w-full lg:w-56 shrink-0">
          <p className="text-sm font-semibold text-gray-700 mb-2">QR Preview</p>
          <div className="border-2 border-gray-200 rounded-lg bg-gray-50 p-4 flex items-center justify-center" style={{ minHeight: 220 }}>
            <QRPreview item={selectedItem} />
          </div>
        </div>
      </div>
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// Main Page — Mode Toggle
// ════════════════════════════════════════════════════════════════════════════
const ReQuantityPage = () => {
  const [mode, setMode] = useState('reQty'); // 'reQty' | 'createNew'

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      {/* Mode Toggle */}
      <div className="flex items-center gap-3 mb-6">
        <div className="flex rounded-xl border-2 border-gray-200 overflow-hidden">
          <button
            onClick={() => setMode('reQty')}
            className={`flex items-center gap-2 px-5 py-2.5 font-semibold text-sm transition ${mode === 'reQty'
              ? 'bg-[#112140] text-white'
              : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
          >
            <RefreshCw size={16} />
            Re-Quantity
          </button>
          <button
            onClick={() => setMode('createNew')}
            className={`flex items-center gap-2 px-5 py-2.5 font-semibold text-sm transition ${mode === 'createNew'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
          >
            <PlusCircle size={16} />
            Create New QR
          </button>
        </div>
        <span className="text-xs text-gray-400 bg-gray-100 px-3 py-1 rounded-full">PIM only</span>
      </div>

      {/* Mode Content */}
      {mode === 'reQty' && <ReQuantityMode />}
      {mode === 'createNew' && <CreateNewMode />}
    </div>
  );
};

export default ReQuantityPage;
