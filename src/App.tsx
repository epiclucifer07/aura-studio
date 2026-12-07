import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type ChangeEvent } from 'react';
import {
  Activity, Archive, ArrowDownUp, AudioLines, Bell, BookOpen, Check, ChevronDown,
  ChevronLeft, ChevronRight, CircleHelp, Clock3, Code2, Command, Copy, Download,
  File, FileArchive, FileAudio, FileCode2, FileImage, FileJson, FileSpreadsheet,
  FileText, FileVideo, Folder, FolderOpen, Grid2X2, HardDrive, Heart, Home, Image,
  LayoutGrid, List, Menu, MoreHorizontal, Music2, Pin, Plus, Search, Settings2,
  ShieldCheck, SlidersHorizontal, Sparkles, Star, Table2, Upload, Video, X,
} from 'lucide-react';
import { classifyFile, formatBytes, formatDate, type Area, type LocalFile } from './lib/filetypes';
import { exportLocalFile, getExportOptions, type ExportFormat } from './lib/exportFile';
import { DeviceDownloadControl } from './DownloadControl';

const NAV: { label: string; icon: typeof Home; section?: string }[] = [
  { label: 'Home', icon: Home }, { label: 'Files', icon: FolderOpen },
  { label: 'Documents', icon: FileText, section: 'WORKSPACES' }, { label: 'Sheets', icon: Table2 },
  { label: 'Slides', icon: LayoutGrid }, { label: 'PDF', icon: FileText },
  { label: 'Photos', icon: Image }, { label: 'Video', icon: FileVideo },
  { label: 'Audio', icon: AudioLines }, { label: 'Code', icon: Code2, section: 'MORE' },
  { label: 'Convert', icon: ArrowDownUp }, { label: 'Tools', icon: SlidersHorizontal },
  { label: 'Projects', icon: Folder }, { label: 'Templates', icon: Copy },
  { label: 'AURA AI', icon: Sparkles },
];
const navView = (label: string): Area | 'Home' | 'Files' | 'Convert' | 'Tools' | 'Projects' | 'Templates' | 'AURA AI' => label as never;
const areaIcon: Record<string, typeof File> = {
  Photos: FileImage, Video: FileVideo, Audio: FileAudio, Sheets: FileSpreadsheet,
  Slides: LayoutGrid, PDF: FileText, Code: FileCode2, Documents: FileText, Files: File,
};

function App() {
  const [view, setView] = useState<string>('Home');
  const [files, setFiles] = useState<LocalFile[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [listMode, setListMode] = useState(false);
  const [simpleMode, setSimpleMode] = useState(true);
  const [customizing, setCustomizing] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [hiddenNav, setHiddenNav] = useState<string[]>([]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [toast, setToast] = useState('');
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const activeFile = files.find((file) => file.id === activeId) ?? null;
  const visibleNav = NAV.filter((item) => !hiddenNav.includes(item.label));
  const filteredFiles = useMemo(() => files.filter((file) => file.name.toLowerCase().includes(query.toLowerCase())), [files, query]);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2800);
  }, []);

  const openFiles = useCallback(async (selected: FileList | File[]) => {
    const incoming = Array.from(selected);
    const newFiles: LocalFile[] = await Promise.all(incoming.map(async (file) => {
      const info = classifyFile(file);
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const objectUrl = info.preview === 'image' || info.preview === 'video' || info.preview === 'audio' || info.preview === 'pdf'
        ? URL.createObjectURL(file) : undefined;
      let text: string | undefined;
      if (info.preview === 'text' && file.size < 2_000_000) {
        try { text = await file.text(); } catch { text = undefined; }
      }
      return { ...info, id, file, size: file.size, modified: file.lastModified, objectUrl, text, pinned: false, dirty: false };
    }));
    if (newFiles.length) {
      setFiles((existing) => [...newFiles, ...existing]);
      setActiveId(newFiles[0].id);
      setView(newFiles[0].area);
      notify(`${newFiles.length} ${newFiles.length === 1 ? 'file' : 'files'} opened locally`);
    }
  }, []);

  const onPick = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) void openFiles(event.target.files);
    event.target.value = '';
  };

  const startPicker = useCallback(() => {
    if (!window.auraDesktop) {
      fileInput.current?.click();
      return;
    }
    void window.auraDesktop.openFiles().then((selected) => {
      if (!selected.length) return;
      const localFiles = selected.map((entry) => {
        const buffer = entry.bytes.buffer.slice(
          entry.bytes.byteOffset,
          entry.bytes.byteOffset + entry.bytes.byteLength,
        ) as ArrayBuffer;
        return new globalThis.File([buffer], entry.name, { type: entry.mimeType, lastModified: entry.lastModified });
      });
      return openFiles(localFiles);
    }).catch((error: unknown) => {
      notify(error instanceof Error ? `Could not open files: ${error.message}` : 'Could not open the selected files.');
    });
  }, [notify, openFiles]);

  const closeTab = (id: string) => {
    const closing = files.find((file) => file.id === id);
    if (closing?.objectUrl) URL.revokeObjectURL(closing.objectUrl);
    const remaining = files.filter((file) => file.id !== id);
    setFiles(remaining);
    if (activeId === id) {
      setActiveId(remaining[0]?.id ?? null);
      setView(remaining[0]?.area ?? 'Home');
    }
  };

  const openTab = (file: LocalFile) => {
    setActiveId(file.id);
    setView(file.area);
  };

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length) void openFiles(event.dataTransfer.files);
  };

  const togglePinned = (id: string) => setFiles((current) => current.map((file) => file.id === id ? { ...file, pinned: !file.pinned } : file));
  const toggleDirty = (id: string) => setFiles((current) => current.map((file) => file.id === id ? { ...file, dirty: !file.dirty } : file));
  const reorder = (draggedId: string, targetId: string) => setFiles((current) => {
    const from = current.findIndex((file) => file.id === draggedId);
    const to = current.findIndex((file) => file.id === targetId);
    if (from < 0 || to < 0 || from === to) return current;
    const copy = [...current];
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved);
    return copy;
  });

  const onGlobalKey = useCallback((event: KeyboardEvent) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault(); setSearchOpen(true); window.setTimeout(() => searchRef.current?.focus(), 0);
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'o') {
      event.preventDefault(); startPicker();
    }
    if (event.key === 'Escape') setSearchOpen(false);
  }, [startPicker]);
  useEffect(() => { window.addEventListener('keydown', onGlobalKey); return () => window.removeEventListener('keydown', onGlobalKey); }, [onGlobalKey]);

  const title = activeFile?.name ?? view;

  return (
    <div className={`app-shell ${dragging ? 'is-dragging' : ''}`} onDragEnter={(event) => { event.preventDefault(); setDragging(true); }} onDragOver={(event) => event.preventDefault()} onDragLeave={(event) => { if (event.currentTarget === event.target) setDragging(false); }} onDrop={handleDrop}>
      <input ref={fileInput} className="sr-only" type="file" multiple onChange={onPick} aria-label="Choose local files to open" />
      <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="brand-row">
          <div className="brand-mark"><span /></div>
          <div className="brand-copy"><strong>AURA</strong><span>STUDIO</span></div>
          <button className="icon-button sidebar-collapse" title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setSidebarCollapsed(!sidebarCollapsed)}>{sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}</button>
        </div>
      <button className="open-file-button" onClick={startPicker}><Plus size={17} strokeWidth={2.2} /><span>Open a file</span><kbd>Ctrl O</kbd></button>
        <div className="sidebar-search" onClick={() => { setSearchOpen(true); window.setTimeout(() => searchRef.current?.focus(), 0); }} role="button" tabIndex={0} onKeyDown={(event) => { if (event.key === 'Enter') setSearchOpen(true); }}><Search size={15} /><span>Search</span><kbd>⌘ K</kbd></div>
        <div className="sidebar-scroll">
          <div className="nav-group">
            <p className="nav-caption">YOUR SPACE</p>
            {visibleNav.map((item) => <div key={item.label}>
              {item.section && <p className="nav-caption section-caption">{item.section}</p>}
              <button className={`nav-item ${view === item.label ? 'active' : ''}`} onClick={() => { setView(navView(item.label)); setActiveId(null); }} title={item.label}>
                <item.icon size={17} strokeWidth={1.8} /><span>{item.label}</span>{item.label === 'Files' && files.length > 0 && <em>{files.length}</em>}
              </button>
            </div>)}
          </div>
          <div className="sidebar-projects">
            <div className="projects-head"><p className="nav-caption">QUICK ACCESS</p><button className="tiny-icon" onClick={() => setCustomizing(!customizing)} title="Customize sidebar"><MoreHorizontal size={17} /></button></div>
            {files.filter((file) => file.pinned).slice(0, 3).map((file) => <button key={file.id} className="quick-file" onClick={() => openTab(file)}><Star size={14} /><span>{file.name}</span></button>)}
            {!files.some((file) => file.pinned) && <button className="quick-empty" onClick={() => setView('Files')}><Plus size={13} /> Pin favorite files</button>}
          </div>
        </div>
        <div className="sidebar-footer">
          {customizing && <div className="customize-panel"><div className="customize-title">Show in sidebar</div>{NAV.map((item) => <label key={item.label}><input type="checkbox" checked={!hiddenNav.includes(item.label)} onChange={() => setHiddenNav((list) => list.includes(item.label) ? list.filter((value) => value !== item.label) : [...list, item.label])} /><span>{item.label}</span></label>)}</div>}
          <div className="mode-row"><div className="mode-copy"><Sparkles size={15} /><span>{simpleMode ? 'Simple mode' : 'Advanced mode'}</span></div><button className={`switch ${!simpleMode ? 'on' : ''}`} aria-label="Toggle simple mode" onClick={() => setSimpleMode(!simpleMode)}><span /></button></div>
          <button className="profile-row" onClick={() => notify('Settings are a prototype view')}><div className="avatar">L</div><div className="profile-copy"><strong>Local workspace</strong><span>Files stay on this device</span></div><MoreHorizontal size={16} /></button>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="crumb"><span className="crumb-home"><Home size={15} /></span><ChevronRight size={13} /><span>{activeFile ? activeFile.area : view}</span>{activeFile && <><ChevronRight size={13} /><strong>{activeFile.name}</strong></>}</div>
          <div className="top-actions">
            <button className="top-icon" title="Help" onClick={() => notify('Tip: use Ctrl/⌘ + O to open files')}><CircleHelp size={17} /></button>
            <button className="top-icon" title="Notifications" onClick={() => notify('You’re all caught up')}><Bell size={17} /></button>
            <div className="top-divider" />
            {!window.auraDesktop && <DeviceDownloadControl />}
            <button className="top-action" onClick={startPicker}><Upload size={15} /><span>Open</span></button>
            <button className="top-action primary" onClick={() => notify("New document creation is not active in this prototype yet.")}><Plus size={16} /><span>Create</span></button>
          </div>
        </header>

        <div className="tabbar" role="tablist" aria-label="Open workspace files">
          <div className="tab-scroll">
            {files.map((file) => {
              const Icon = areaIcon[file.area] ?? File;
              return <div key={file.id} className={`workspace-tab ${activeId === file.id ? 'selected' : ''} ${file.pinned ? 'pinned' : ''}`} role="tab" aria-selected={activeId === file.id} draggable onDragStart={(event) => event.dataTransfer.setData('text/plain', file.id)} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); reorder(event.dataTransfer.getData('text/plain'), file.id); }} onClick={() => openTab(file)}>
                {file.pinned ? <Pin size={12} className="tab-pin" /> : <Icon size={14} />}
                <span className="tab-name">{file.name}</span>
                {file.dirty && <i className="unsaved-dot" title="Unsaved changes" />}
                <button className="tab-close" title="Close tab" onClick={(event) => { event.stopPropagation(); closeTab(file.id); }}><X size={13} /></button>
                {!simpleMode && <button className="tab-more" title="Tab options" onClick={(event) => { event.stopPropagation(); togglePinned(file.id); notify(file.pinned ? 'Tab unpinned' : 'Tab pinned'); }}><MoreHorizontal size={14} /></button>}
              </div>;
            })}
          </div>
          <button className="tab-add" title="Open another file" onClick={startPicker}><Plus size={16} /></button>
          <div className="tab-spacer" />
          {files.length > 0 && <button className="tab-tool" title="Toggle unsaved-state indicator" onClick={() => activeFile && toggleDirty(activeFile.id)}><Activity size={15} /></button>}
          <button className="tab-tool" title="Workspace options" onClick={() => notify('Split screen is planned for a future build')}><MoreHorizontal size={17} /></button>
        </div>

        <section className="content-area" onDragOver={(event) => event.preventDefault()}>
          {activeFile ? <FilePreview file={activeFile} simpleMode={simpleMode} advanced={showAdvanced} onAdvanced={() => setShowAdvanced((value) => !value)} onToast={notify} /> : <WorkspaceHome
            view={view} files={filteredFiles} allFiles={files} listMode={listMode} query={query} onQuery={setQuery} onOpen={startPicker} onOpenFile={openTab} onListMode={setListMode} onNavigate={setView} onToast={notify} onPin={togglePinned}
          />}
          {dragging && <div className="drop-overlay"><div className="drop-card"><Upload size={27} /><strong>Drop to open in Aura</strong><span>Your files stay in this {window.auraDesktop ? 'desktop' : 'browser'} session.</span></div></div>}
        </section>

        <footer className="statusbar"><div className="status-left"><span><span className="status-green" /> {window.auraDesktop ? 'Offline desktop' : 'Local session'}</span><span className="status-sep">·</span><span>{activeFile ? `${activeFile.ext.toUpperCase() || 'FILE'} · ${formatBytes(activeFile.size)}` : 'Ready when you are'}</span></div><div className="status-right"><ShieldCheck size={13} /><span>Files are not uploaded</span><span className="status-sep">·</span><span>{activeFile ? formatDate(activeFile.modified) : window.auraDesktop ? 'Aura Studio' : 'Aura Studio Preview'}</span></div></footer>
      </main>

      {searchOpen && <div className="search-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) setSearchOpen(false); }}><div className="search-dialog"><div className="search-input-row"><Search size={18} /><input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search open files…" autoFocus /><kbd>ESC</kbd></div><div className="search-results"><p className="nav-caption">{query ? 'MATCHING LOCAL FILES' : 'QUICK ACTIONS'}</p>{query ? filteredFiles.map((file) => <button key={file.id} onClick={() => { openTab(file); setSearchOpen(false); }}><FileText size={16} /><span>{file.name}</span><small>{file.area}</small></button>) : <><button onClick={() => { startPicker(); setSearchOpen(false); }}><Upload size={16} /><span>Open a local file</span><small>Ctrl + O</small></button>{['Files', 'Documents', 'Photos', 'Tools'].map((name) => <button key={name} onClick={() => { setView(name); setActiveId(null); setSearchOpen(false); }}><Search size={16} /><span>Go to {name}</span><small>Workspace</small></button>)}</>}</div><div className="search-bottom"><span>Search your open files and workspaces</span><span><kbd>ESC</kbd> to close</span></div></div></div>}
      {toast && <div className="toast"><Check size={15} />{toast}</div>}
    </div>
  );
}

function WorkspaceHome({ view, files, allFiles, listMode, query, onQuery, onOpen, onOpenFile, onListMode, onNavigate, onToast, onPin }: {
  view: string; files: LocalFile[]; allFiles: LocalFile[]; listMode: boolean; query: string;
  onQuery: (value: string) => void; onOpen: () => void; onOpenFile: (file: LocalFile) => void;
  onListMode: (value: boolean) => void; onNavigate: (value: string) => void; onToast: (message: string) => void; onPin: (id: string) => void;
}) {
  const [sortMode, setSortMode] = useState<'recent' | 'name'>('recent');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const isHome = view === 'Home';
  const isFiles = view === 'Files';
  const isKnownWorkspace = ['Documents', 'Sheets', 'Slides', 'PDF', 'Photos', 'Video', 'Audio', 'Code'].includes(view);
  const scopedFiles = isKnownWorkspace ? files.filter((file) => file.area === view) : files;
  const filesForView = [...scopedFiles.filter((file) => !favoritesOnly || file.pinned)].sort((a, b) => sortMode === 'recent' ? b.modified - a.modified : a.name.localeCompare(b.name));
  const viewIcon = areaIcon[view] ?? (view === 'Home' ? Home : view === 'Files' ? FolderOpen : File);
  const ViewIcon = viewIcon;

  if (isHome) return <div className="home-scroll page-wrap">
    <div className="hero-row">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-dot" /> YOUR CREATIVE WORKSPACE</div>
        <h1>Make room for <span>what’s next.</span></h1>
        <p className="hero-sub">A calmer place for all the things you create, read, and make.</p>
        <div className="hero-actions">
          <a className="hero-release-link" href="https://github.com/epiclucifer07/aura-studio/releases/tag/v0.1.0" aria-label="View Aura Studio release v0.1.0 on GitHub">
            <Download size={15} aria-hidden="true" />
            <span>Get Aura Studio</span>
            <span className="hero-release-version">Windows · v0.1.0</span>
          </a>
        </div>
      </div>
      <div className="hero-art"><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-core"><div className="brand-mark big"><span /></div></div><div className="art-spark spark-one">✦</div><div className="art-spark spark-two">✧</div></div>
    </div>
    <div className="quick-action-row"><button className="quick-primary" onClick={onOpen}><span className="quick-icon"><Upload size={17} /></span><span><strong>Open a file</strong><small>Bring in something from your device</small></span><ChevronRight size={16} /></button><button className="quick-secondary" onClick={() => onNavigate('Files')}><span className="quick-icon lilac"><FolderOpen size={17} /></span><span><strong>Browse files</strong><small>Your open files, all together</small></span><ChevronRight size={16} /></button><button className="quick-secondary" onClick={() => onToast('Create a new file is coming soon')}><span className="quick-icon mint"><Plus size={17} /></span><span><strong>Start something new</strong><small>Choose a workspace to begin</small></span><ChevronRight size={16} /></button></div>
    <div className="section-heading"><div><h2>Pick up where you left off</h2><p>Recently opened in this session</p></div><button className="text-link" onClick={() => onNavigate('Files')}>View all <ChevronRight size={14} /></button></div>
    {allFiles.length ? <div className="recent-list">{allFiles.slice(0, 5).map((file) => <FileRow key={file.id} file={file} onOpen={onOpenFile} onPin={onPin} />)}</div> : <div className="empty-recent"><div className="empty-icon"><Clock3 size={20} /></div><div><strong>Your recent files will show up here</strong><p>Open a file to see it in your workspace. Files stay in this {window.auraDesktop ? 'desktop' : 'browser'} session.</p></div><button onClick={onOpen}>Choose a file <ChevronRight size={14} /></button></div>}
    <div className="section-heading workspaces-heading"><div><h2>Find your flow</h2><p>Jump into a workspace made for the task</p></div></div>
    <div className="workspace-cards">{[
      { name: 'Documents', sub: 'Write & organize', icon: FileText, color: 'coral' }, { name: 'Sheets', sub: 'Make sense of data', icon: Table2, color: 'green' },
      { name: 'Slides', sub: 'Bring ideas to life', icon: LayoutGrid, color: 'violet' }, { name: 'Photos', sub: 'Polish your images', icon: Image, color: 'blue' },
      { name: 'Video', sub: 'Shape a story', icon: Video, color: 'amber' }, { name: 'Audio', sub: 'Work with sound', icon: Music2, color: 'rose' },
    ].map((item) => <button key={item.name} className="workspace-card" onClick={() => onNavigate(item.name)}><span className={`workspace-icon ${item.color}`}><item.icon size={18} /></span><strong>{item.name}</strong><small>{item.sub}</small><ChevronRight className="workspace-arrow" size={15} /></button>)}</div>
    <div className="local-note"><div className="local-note-icon"><HardDrive size={16} /></div><div><strong>Your files stay yours</strong><span>Previews run {window.auraDesktop ? 'on this device' : 'in your browser'}. Nothing is uploaded or saved between refreshes.</span></div><button title="More information" onClick={() => onToast('This prototype keeps selected files only in tab memory.')}><CircleHelp size={15} /></button></div>
  </div>;

  return <div className="page-wrap workspace-page">
    <div className="workspace-page-head"><div className="workspace-head-icon"><ViewIcon size={20} /></div><div><div className="eyebrow">AURA STUDIO · WORKSPACE</div><h1>{view === 'Files' ? 'Your files' : view}</h1><p>{isFiles ? 'A simple view of the files you’ve opened in this session.' : isKnownWorkspace ? workspaceDescription(view) : workspaceDescription(view)}</p></div><div className="head-actions"><button className="secondary-button" onClick={() => onToast('More options are planned for a future build')}><MoreHorizontal size={16} /> Options</button><button className="primary-button" onClick={onOpen}><Plus size={16} /> Open files</button></div></div>
    {isKnownWorkspace && !allFiles.some((file) => file.area === view) && <div className="workspace-hint"><Sparkles size={15} /><span>This area is ready for your {view.toLowerCase()} files. Open one to see a browser-supported preview.</span></div>}
    <div className="file-toolbar"><div className="local-search"><Search size={15} /><input value={query} onChange={(event) => onQuery(event.target.value)} placeholder="Search this workspace…" /></div><div className="toolbar-actions"><button className={`filter-button ${favoritesOnly ? 'is-filtered' : ''}`} onClick={() => setFavoritesOnly(!favoritesOnly)}><Star size={14} /> {favoritesOnly ? 'Favorites' : 'Filter'}</button><button className="filter-button" onClick={() => setSortMode(sortMode === 'recent' ? 'name' : 'recent')}><ArrowDownUp size={14} /> {sortMode === 'recent' ? 'Recent' : 'Name'} <ChevronDown size={13} /></button><div className="view-toggle"><button className={!listMode ? 'selected' : ''} title="Grid view" onClick={() => onListMode(false)}><Grid2X2 size={15} /></button><button className={listMode ? 'selected' : ''} title="List view" onClick={() => onListMode(true)}><List size={16} /></button></div></div></div>
    {filesForView.length ? <div className={listMode ? 'file-list list-layout' : 'file-grid'}>{filesForView.map((file) => <FileCard key={file.id} file={file} onOpen={onOpenFile} onPin={onPin} />)}</div> : <div className="workspace-empty"><div className="workspace-empty-art"><div className="empty-folder"><FolderOpen size={29} /></div><span className="empty-star star-a">✦</span><span className="empty-star star-b">✧</span></div><h2>{query ? 'No matches found' : isFiles ? 'Nothing opened just yet' : `Your ${view.toLowerCase()} space is ready`}</h2><p>{query ? 'Try a different search, or clear the search field.' : 'Open a file from your device to get started. The preview stays in this browser session.'}</p><button className="primary-button" onClick={onOpen}><Upload size={15} /> Choose a local file</button></div>}
  </div>;
}


function FilePreview({ file, simpleMode, advanced, onAdvanced, onToast }: { file: LocalFile; simpleMode: boolean; advanced: boolean; onAdvanced: () => void; onToast: (message: string) => void }) {
  const Icon = areaIcon[file.area] ?? File;
  const [imageDecodeFailed, setImageDecodeFailed] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const exportOptions = getExportOptions(file);
  useEffect(() => {
    if (!exportMenuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setExportMenuOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [exportMenuOpen]);
  const runExport = async (format: ExportFormat) => {
    setExportMenuOpen(false); setExporting(true);
    try { const filename = await exportLocalFile(file, format); if (filename) onToast(`Exported ${filename}`); }
    catch (error) { onToast(error instanceof Error ? `Export unavailable: ${error.message}` : 'Export failed. The original file is unchanged.'); }
    finally { setExporting(false); }
  };
  return <div className="preview-page">
    <div className="preview-toolbar"><div className="preview-file-title"><span className={`mini-file-icon ${file.area.toLowerCase()}`}><Icon size={16} /></span><div><strong>{file.name}</strong><small>{file.area} · {formatBytes(file.size)}</small></div></div><div className="preview-actions"><button className="subtle-button" onClick={onAdvanced}><Settings2 size={15} /> {advanced ? 'Hide details' : 'File details'}</button><div className="export-control"><button className="primary-button export-trigger" aria-haspopup="menu" aria-expanded={exportMenuOpen} disabled={exporting} onClick={() => setExportMenuOpen((open) => !open)}><Download size={15} /> {exporting ? 'Exporting…' : 'Export'} <ChevronDown size={13} /></button>{exportMenuOpen && <div className="export-menu" role="menu" aria-label="Choose export format"><div className="export-menu-heading"><strong>Export this file</strong><span>{window.auraDesktop ? 'Saved through the native Save As dialog' : 'Processed locally in your browser'}</span></div>{exportOptions.map((option) => <button key={option.format} role="menuitem" onClick={() => void runExport(option.format)}><span className="export-option-icon">{option.format === 'pdf' ? <FileText size={15} /> : option.format === 'original' ? <Download size={15} /> : <FileCode2 size={15} />}</span><span className="export-option-copy"><strong>{option.label}</strong><small>{option.detail}</small></span><ChevronRight size={14} /></button>)}</div>}</div></div></div>
    {advanced && <div className="details-banner"><span><strong>File type</strong>{file.ext.toUpperCase() || 'Unknown'}</span><span><strong>Size</strong>{formatBytes(file.size)}</span><span><strong>Last modified</strong>{formatDate(file.modified)}</span><span><strong>Preview mode</strong>Read-only</span></div>}
    {file.preview === 'image' && file.objectUrl ? <div className="media-stage image-stage"><div className="image-preview-frame">{imageDecodeFailed ? <div className="image-fallback"><Image size={24} /><strong>This image format could not be decoded here.</strong><span>You can still download the original file.</span></div> : <img src={file.objectUrl} alt={file.name} onError={() => setImageDecodeFailed(true)} />}</div><div className="media-caption"><span>{file.name}</span><span>Local image preview</span></div></div>
      : file.preview === 'video' && file.objectUrl ? <div className="media-stage"><div className="video-preview-frame"><video controls src={file.objectUrl}>Your browser can’t play this video codec.</video></div><div className="codec-note"><ShieldCheck size={15} /><span>Video playback depends on your browser and the file’s codec.</span></div></div>
      : file.preview === 'audio' && file.objectUrl ? <div className="audio-preview-card"><div className="audio-art"><AudioLines size={33} /></div><div className="audio-info"><span className="eyebrow">LOCAL AUDIO PREVIEW</span><h2>{file.name}</h2><p>{file.ext.toUpperCase()} · {formatBytes(file.size)}</p><audio controls src={file.objectUrl}>Audio preview isn’t supported in this browser.</audio></div><div className="waveform">{Array.from({ length: 44 }, (_, index) => <i key={index} style={{ height: `${16 + ((index * 37 + 19) % 61)}%` }} />)}</div><p className="prototype-caption">Waveform illustration · editing tools are not active in this prototype</p></div>
      : file.preview === 'pdf' && file.objectUrl ? <div className="pdf-stage"><iframe title={`PDF preview: ${file.name}`} src={file.objectUrl} /><div className="pdf-fallback"><FileText size={18} /> If the preview doesn’t appear, use Download copy to open this PDF.</div></div>
      : file.preview === 'text' && file.text !== undefined ? <div className={`text-preview ${['js', 'jsx', 'ts', 'tsx', 'py', 'json', 'html', 'css', 'sql'].includes(file.ext) ? 'code-preview' : ''}`}><div className="text-preview-top"><span><FileCode2 size={14} /> {file.name}</span><span>Read-only preview</span></div><pre>{file.text || 'This file is empty.'}</pre></div>
      : <div className="unsupported-card"><div className="unsupported-icon"><Icon size={24} /></div><span className="eyebrow">PREVIEW ONLY</span><h2>This format needs a compatible viewer</h2><p>{file.preview === 'text' && file.size >= 2_000_000 ? 'This text file is larger than the prototype’s 2 MB in-browser preview limit.' : <>Aura has identified this as a <strong>{file.ext.toUpperCase() || 'file'}</strong> file. This browser prototype can’t render it directly yet; the file has stayed local.</>}</p><button className="primary-button" onClick={() => { const url = URL.createObjectURL(file.file); const link = document.createElement('a'); link.href = url; link.download = file.name; link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); }}><Download size={15} /> Download copy</button><div className="unsupported-foot"><ShieldCheck size={14} /> Not uploaded · No conversion performed</div></div>}
    {!simpleMode && <div className="advanced-footer"><button onClick={onAdvanced}><SlidersHorizontal size={14} /> {advanced ? 'Hide' : 'Show'} technical details</button><span>Advanced mode · preview only</span></div>}
  </div>;
}

function FileCard({ file, onOpen, onPin }: { file: LocalFile; onOpen: (file: LocalFile) => void; onPin: (id: string) => void }) {
  const Icon = areaIcon[file.area] ?? File;
  return <div className="file-card" role="button" tabIndex={0} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onOpen(file); } }} onClick={() => onOpen(file)}><div className={`file-card-visual ${file.area.toLowerCase()}`}><Icon size={25} /><span className="file-badge">{file.ext.toUpperCase() || 'FILE'}</span><button className={`favorite-toggle ${file.pinned ? 'active' : ''}`} title={file.pinned ? 'Remove from favorites' : 'Add to favorites'} onClick={(event) => { event.stopPropagation(); onPin(file.id); }}><Star size={14} fill={file.pinned ? 'currentColor' : 'none'} /></button></div><div className="file-card-meta"><strong title={file.name}>{file.name}</strong><span>{formatBytes(file.size)} <i>·</i> {formatDate(file.modified)}</span></div></div>;
}

function FileRow({ file, onOpen, onPin }: { file: LocalFile; onOpen: (file: LocalFile) => void; onPin: (id: string) => void }) {
  const Icon = areaIcon[file.area] ?? File;
  return <div className="file-row" role="button" tabIndex={0} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onOpen(file); } }} onClick={() => onOpen(file)}><span className={`row-file-icon ${file.area.toLowerCase()}`}><Icon size={17} /></span><span className="row-file-name"><strong>{file.name}</strong><small>{file.area} · {formatBytes(file.size)}</small></span><span className="row-date">{formatDate(file.modified)}</span><button className={`row-favorite ${file.pinned ? 'active' : ''}`} title={file.pinned ? 'Remove from favorites' : 'Add to favorites'} onClick={(event) => { event.stopPropagation(); onPin(file.id); }}><Star size={14} fill={file.pinned ? 'currentColor' : 'none'} /></button><ChevronRight size={15} /></div>;
}

function workspaceDescription(view: string) {
  const descriptions: Record<string, string> = {
    Files: 'A simple view of the files you’ve opened in this session.', Documents: 'A quiet place for writing, reading, and collecting ideas.', Sheets: 'Bring your tables and numbers together.', Slides: 'A home for presentations and visual stories.', PDF: 'Open and review PDFs in one focused space.', Photos: 'A place to view your local images.', Video: 'Preview video files supported by your browser.', Audio: 'Listen to MP3 and WAV files in your browser.', Code: 'A lightweight space for reading code files.', Convert: 'Choose a format and explore conversion workflows.', Tools: 'Small utilities, gathered in one place.', Projects: 'Keep related work organized together.', Templates: 'A starting point for your next project.', 'AURA AI': 'Optional assistance for your documents and projects.', Settings: 'Make your workspace feel like yours.',
  };
  return descriptions[view] ?? 'A focused workspace for your files and ideas.';
}

export default App;
