import React, { useState } from 'react';


const uid = () => Math.random().toString(36).slice(2, 9);


const ELEMENT_TEMPLATES = {
  header: { text: 'Site Title', level: 1, align: 'center', color: '#111827' },
  text: { text: 'Editable paragraph. Click to configure.', align: 'left', color: '#374151' },
  image: { src: 'https://via.placeholder.com/800x200', alt: 'Placeholder image', width: '100%' },
  button: { text: 'Click Me', href: '#', style: 'primary' },
  container: { background: 'transparent', padding: 16 }
};

function RenderElement({ el }) {
  const p = el.props;
  switch (el.type) {
    case 'header':
      if (p.level === 1) return <h1 style={{ color: p.color, textAlign: p.align }} className="text-3xl font-bold">{p.text}</h1>;
      if (p.level === 2) return <h2 style={{ color: p.color, textAlign: p.align }} className="text-2xl font-semibold">{p.text}</h2>;
      return <h3 style={{ color: p.color, textAlign: p.align }} className="text-xl font-medium">{p.text}</h3>;
    case 'text':
      return <p style={{ color: p.color, textAlign: p.align }}>{p.text}</p>;
    case 'image':
      return <img src={p.src} alt={p.alt} style={{ width: p.width }} className="rounded" />;
    case 'button':
      return (
        <a href={p.href} className={`inline-block px-4 py-2 rounded ${p.style === 'primary' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-800'}`}>{p.text}</a>
      );
    case 'container':
      return <div style={{ background: p.background, padding: `${p.padding}px` }} className="w-full">{el.children && el.children.map((c) => <RenderElement el={c} key={c.id} />)}</div>;
    default:
      return null;
  }
}

export default function DragDropBuilderPrototype() {
  const [page, setPage] = useState({
    id: uid(),
    title: 'Untitled Page',
    elements: []
  });

  const [selectedId, setSelectedId] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

 
  const palette = [
    { id: 'p1', type: 'header', label: 'Header' },
    { id: 'p2', type: 'text', label: 'Text' },
    { id: 'p3', type: 'image', label: 'Image' },
    { id: 'p4', type: 'button', label: 'Button' },
    { id: 'p5', type: 'container', label: 'Container' },
  ];

 
  function onPaletteDragStart(e, type) {
    e.dataTransfer.setData('application/x-builder-item', type);
    e.dataTransfer.effectAllowed = 'copy';
  }

  
  function onCanvasElementDragStart(e, index) {
    e.dataTransfer.setData('application/x-builder-reorder', index);
    e.dataTransfer.effectAllowed = 'move';
    e.currentTarget.style.opacity = '0.4';
  }

  function onCanvasElementDragEnd(e) {
    e.currentTarget.style.opacity = '1';
    setDragOverIndex(null);
  }

  
  function onCanvasDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }

  function onCanvasDrop(e, index = null) {
    e.preventDefault();
    const newElements = [...page.elements];

    
    const reorderIndex = e.dataTransfer.getData('application/x-builder-reorder');
    if (reorderIndex !== '') {
      const from = Number(reorderIndex);
      const moving = newElements.splice(from, 1)[0];
      const to = index === null ? newElements.length : index;
      newElements.splice(to, 0, moving);
      setPage({ ...page, elements: newElements });
      return;
    }

    
    const type = e.dataTransfer.getData('application/x-builder-item');
    if (type) {
      const el = { id: uid(), type, props: JSON.parse(JSON.stringify(ELEMENT_TEMPLATES[type])), children: [] };
      const to = index === null ? newElements.length : index;
      newElements.splice(to, 0, el);
      setPage({ ...page, elements: newElements });
    }
  }

  
  function selectElement(id) {
    setSelectedId(id);
  }

  function updateSelectedProps(patch) {
    setPage((prev) => {
      const elements = prev.elements.map((el) => (el.id === selectedId ? { ...el, props: { ...el.props, ...patch } } : el));
      return { ...prev, elements };
    });
  }

  function removeSelected() {
    setPage((prev) => ({ ...prev, elements: prev.elements.filter((el) => el.id !== selectedId) }));
    setSelectedId(null);
  }

  function exportJSON() {
    const json = JSON.stringify(page, null, 2);
    navigator.clipboard.writeText(json).then(() => alert('Page JSON copied to clipboard'));
  }

  function importJSON(raw) {
    try {
      const parsed = JSON.parse(raw);
      setPage(parsed);
    } catch {
      alert('Invalid JSON');
    }
  }

  const selected = page.elements.find((el) => el.id === selectedId) || null;

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto grid grid-cols-12 gap-4">
        
        <aside className="col-span-12 md:col-span-2 bg-white p-3 rounded shadow-sm">
          <h3 className="font-semibold text-gray-800 mb-3">Palette</h3>
          <div className="space-y-2">
            {palette.map((p) => (
              <div
                key={p.id}
                draggable
                onDragStart={(e) => onPaletteDragStart(e, p.type)}
                className="cursor-grab select-none rounded border border-dashed border-gray-200 p-2 bg-white hover:bg-gray-50"
              >
                {p.label}
              </div>
            ))}
          </div>

          <div className="mt-6">
            <h4 className="text-sm font-medium text-gray-700">Page</h4>
            <input className="w-full mt-2 p-2 border rounded" value={page.title} onChange={(e) => setPage({ ...page, title: e.target.value })} />
            <div className="flex gap-2 mt-3">
              <button onClick={exportJSON} className="px-3 py-1 border rounded text-sm">Export JSON</button>
              <button onClick={() => {
                const raw = prompt('Paste page JSON here');
                if (raw) importJSON(raw);
              }} className="px-3 py-1 border rounded text-sm">Import JSON</button>
            </div>
          </div>

          <div className="mt-6 text-xs text-gray-500">
            <p><strong>Notes:</strong></p>
            <ul className="list-disc ml-5">
              <li>Drag items from Palette → Canvas to add.</li>
              <li>Drag elements inside Canvas to reorder.</li>
              <li>Click an element to edit its properties.</li>
            </ul>
          </div>
        </aside>

        
        <main className="col-span-12 md:col-span-7">
          <div className="bg-white rounded shadow-sm">
            <div className="border-b p-3 flex items-center justify-between">
              <h2 className="font-semibold">Canvas — {page.title}</h2>
              <div className="text-sm text-gray-500">Preview / Arrange</div>
            </div>

            <div
              className="p-6 min-h-[420px]"
              onDragOver={onCanvasDragOver}
              onDrop={(e) => onCanvasDrop(e, null)}
            >
              
              {page.elements.length === 0 && (
                <div className="p-8 border-2 border-dashed border-gray-200 rounded text-center text-gray-400">
                  Drag items from the palette here to start building your page.
                </div>
              )}

              <div>
                {page.elements.map((el, idx) => (
                  <div key={el.id} className="mb-4">
                    
                    <div
                      className={`h-3 ${dragOverIndex === idx ? 'bg-blue-100' : ''}`}
                      onDragOver={(e) => { e.preventDefault(); setDragOverIndex(idx); }}
                      onDrop={(e) => { setDragOverIndex(null); onCanvasDrop(e, idx); }}
                    />

                    <div
                      draggable
                      onDragStart={(e) => onCanvasElementDragStart(e, idx)}
                      onDragEnd={onCanvasElementDragEnd}
                      onClick={() => selectElement(el.id)}
                      className={`p-4 rounded border ${selectedId === el.id ? 'border-blue-500 ring-1 ring-blue-200' : 'border-gray-100'} bg-white cursor-pointer`}
                    >
                      <RenderElement el={el} />
                    </div>
                  </div>
                ))}

                
                <div
                  className={`h-6 ${dragOverIndex === page.elements.length ? 'bg-blue-100' : ''}`}
                  onDragOver={(e) => { e.preventDefault(); setDragOverIndex(page.elements.length); }}
                  onDrop={(e) => { setDragOverIndex(null); onCanvasDrop(e, page.elements.length); }}
                />
              </div>
            </div>
          </div>
        </main>

        
        <aside className="col-span-12 md:col-span-3">
          <div className="bg-white p-4 rounded shadow-sm">
            <h3 className="font-semibold mb-3">Inspector</h3>
            {!selected && (
              <div className="text-sm text-gray-500">Select an element on the canvas to edit its properties.</div>
            )}

            {selected && (
              <div className="space-y-3">
                <div className="text-xs text-gray-600">Type: <strong className="capitalize">{selected.type}</strong></div>

                
                {selected.type !== 'image' && selected.type !== 'container' && (
                  <div>
                    <label className="block text-sm text-gray-600">Text</label>
                    <input className="w-full p-2 border rounded" value={selected.props.text || ''} onChange={(e) => updateSelectedProps({ text: e.target.value })} />
                  </div>
                )}

                {selected.type === 'header' && (
                  <>
                    <label className="block text-sm text-gray-600">Header Level</label>
                    <select className="w-full p-2 border rounded" value={selected.props.level} onChange={(e) => updateSelectedProps({ level: Number(e.target.value) })}>
                      <option value={1}>H1</option>
                      <option value={2}>H2</option>
                      <option value={3}>H3</option>
                    </select>
                  </>
                )}

                {selected.type === 'text' && (
                  <>
                    <label className="block text-sm text-gray-600">Alignment</label>
                    <select className="w-full p-2 border rounded" value={selected.props.align} onChange={(e) => updateSelectedProps({ align: e.target.value })}>
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                  </>
                )}

                {selected.type === 'image' && (
                  <>
                    <label className="block text-sm text-gray-600">Image URL</label>
                    <input className="w-full p-2 border rounded" value={selected.props.src} onChange={(e) => updateSelectedProps({ src: e.target.value })} />
                    <label className="block text-sm text-gray-600 mt-2">Width (CSS)</label>
                    <input className="w-full p-2 border rounded" value={selected.props.width} onChange={(e) => updateSelectedProps({ width: e.target.value })} />
                  </>
                )}

                {selected.type === 'button' && (
                  <>
                    <label className="block text-sm text-gray-600">Link (href)</label>
                    <input className="w-full p-2 border rounded" value={selected.props.href} onChange={(e) => updateSelectedProps({ href: e.target.value })} />
                    <label className="block text-sm text-gray-600 mt-2">Style</label>
                    <select className="w-full p-2 border rounded" value={selected.props.style} onChange={(e) => updateSelectedProps({ style: e.target.value })}>
                      <option value="primary">Primary</option>
                      <option value="secondary">Secondary</option>
                    </select>
                  </>
                )}

                {selected.type === 'container' && (
                  <>
                    <label className="block text-sm text-gray-600">Background (CSS color)</label>
                    <input className="w-full p-2 border rounded" value={selected.props.background} onChange={(e) => updateSelectedProps({ background: e.target.value })} />
                    <label className="block text-sm text-gray-600 mt-2">Padding (px)</label>
                    <input className="w-full p-2 border rounded" type="number" value={selected.props.padding} onChange={(e) => updateSelectedProps({ padding: Number(e.target.value) })} />
                  </>
                )}

                
                {selected.type === 'text' || selected.type === 'header' ? (
                  <div>
                    <label className="block text-sm text-gray-600">Color</label>
                    <input className="w-full p-2 border rounded" value={selected.props.color} onChange={(e) => updateSelectedProps({ color: e.target.value })} />
                  </div>
                ) : null}

                <div className="flex gap-2 mt-2">
                  <button onClick={removeSelected} className="px-3 py-1 border rounded text-sm text-red-600">Delete</button>
                  <button onClick={() => { setSelectedId(null); }} className="px-3 py-1 border rounded text-sm">Deselect</button>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 bg-white p-3 rounded shadow-sm">
            <h4 className="font-medium">Quick Preview</h4>
            <div className="mt-2 border rounded p-2">
              <RenderElement el={{ id: 'preview', type: 'header', props: ELEMENT_TEMPLATES.header }} />
              <RenderElement el={{ id: 'preview2', type: 'text', props: ELEMENT_TEMPLATES.text }} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}





