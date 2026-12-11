(() => {
  if (globalThis.__PLE_LOADED__) return;
  globalThis.__PLE_LOADED__ = true;
  const C = globalThis.PLECore;
  const HOST_ID = 'ple-layout-editor-host';
  let editing = false, selected = null, hovered = null, drag = null;
  let rules = [], undo = [], redo = [], dirty = false, key = '', generation = 0;
  let host, shadow, observer, mutationTimer, frame = 0, missing = 0;
  const originals = new Map();
  const bindings = new Map();
  const originalsKeys = ['translate', 'width', 'height', 'min-width', 'max-width', 'min-height', 'max-height', 'box-sizing', 'order', 'transition', 'flex-grow', 'flex-shrink', 'flex-basis'];
  originalsKeys.push('position', 'top', 'right', 'bottom', 'left', 'z-index',
    'margin-top', 'margin-right', 'margin-bottom', 'margin-left');
  const copy = value => JSON.parse(JSON.stringify(value));
  const q = s => shadow.querySelector(s);
  const own = el => el === host || host?.contains(el);
  const isElement = el => el instanceof Element;
  function eligible(el) {
    return isElement(el) && el instanceof HTMLElement && !own(el) && el !== document.body && el !== document.documentElement &&
      !['SCRIPT','STYLE','LINK','META','BR'].includes(el.tagName) && el.getRootNode() === document;
  }
  const LANGUAGE_KEY = 'ple:settings:language';
  const translations = {
  "页面布局编辑器": "Page Layout Editor",
  "工具栏左右换边": "Move toolbar to the other side",
  "退出编辑（Esc）": "Exit editing (Esc)",
  "退出": "Exit",
  "选择模块 → 拖动蓝色手柄 → 保存": "Select an element → Drag the blue handle → Save",
  "尚未选择模块": "No element selected",
  "固定在屏幕当前位置": "Pin to current screen position",
  "取消固定到屏幕": "Unpin from screen",
  "X / Y 为相对原位置的偏移。": "X / Y are offsets from the original position.",
  "已固定：X / Y 为距屏幕左边／顶部的像素。": "Pinned: X / Y are pixels from the left / top of the screen.",
  "选父级 ↑": "Parent ↑",
  "选子级 ↓": "Child ↓",
  "上个同级": "Previous sibling",
  "下个同级": "Next sibling",
  "水平偏移": "Horizontal offset",
  "垂直偏移": "Vertical offset",
  "距屏幕左边": "Distance from screen left",
  "距屏幕顶部": "Distance from screen top",
  "宽": "Width",
  "高": "Height",
  "模块宽度": "Element width",
  "模块高度": "Element height",
  "同容器前移": "Move earlier",
  "同容器后移": "Move later",
  "吸附窗口边缘／中线": "Snap to screen edges / center",
  "自由拖动保留原占位；固定到屏幕后原占位会释放。顺序调整仅支持 Flex／Grid。退出编辑后可正常点击页面。": "Dragging keeps the original space; pinning releases it. Reordering requires Flex / Grid. Exit editing to interact with the page.",
  "撤销": "Undo",
  "重做": "Redo",
  "恢复选中": "Reset selected",
  "保存布局": "Save layout",
  "恢复整页": "Reset page",
  "正在读取布局…": "Loading layout…",
  "拖动选中模块": "Drag selected element",
  "✥ 拖动": "✥ Drag",
  "拖动调整尺寸": "Drag to resize",
  "布局编辑": "Edit layout",
  "有未保存的修改；退出编辑不会自动保存。": "Unsaved changes. Exiting does not save automatically.",
  "可点击页面中的模块。": "Click an element on the page.",
  "该模块已有独立 translate 动画。请改选父模块，避免覆盖原效果。": "This element already uses CSS translate. Select its parent to preserve the original effect.",
  "该元素不是独立布局盒，请使用“选父级”。": "This element has no independent layout box. Use Parent.",
  "该元素有旋转／缩放变换，请选择没有变换的外层模块固定。": "This element is rotated or scaled. Select an outer element without transforms to pin.",
  "父容器有变换或布局隔离，无法直接锁定到屏幕。请“选父级”后固定该外层模块。": "An ancestor has transforms or layout containment. Use Parent and pin an outer element.",
  "已固定在屏幕当前位置。可拖动或输入 X/Y 调整；保存后刷新仍生效。": "Pinned to the screen. Drag or enter X/Y to adjust; save to keep it after reloading.",
  "已取消固定，恢复到原布局位置（保留固定前的偏移）。": "Unpinned. Original layout position and previous offsets restored.",
  "已修改。可继续调整，完成后点“保存布局”。": "Changes made. Continue adjusting, then select Save layout.",
  "前后排序仅适用于同一个 Flex／Grid 容器。其他模块请用自由拖动。": "Reordering requires the same Flex / Grid container. Drag other elements instead.",
  "已调整视觉顺序；键盘 Tab 顺序仍由原网页决定。": "Visual order updated. Keyboard Tab order is still controlled by the page.",
  "已撤销；保存后生效于下次访问。": "Undone. Save to apply on your next visit.",
  "已重做。": "Redone.",
  "保存失败，可能是存储配额或扩展已重载。请检查扩展并刷新页面。": "Save failed. Storage may be full or the extension reloaded. Check the extension and refresh the page.",
  "已恢复原页面，并删除本页保存的布局。可撤销恢复。": "Original page restored and its saved layout deleted. You can undo this reset.",
  "页面已恢复，但删除保存配置失败；请稍后重试。": "Page restored, but deleting its saved layout failed. Try again later.",
  "页面或尺寸档位已变化，未保存调整已撤回。": "Page or screen size category changed. Unsaved adjustments were discarded.",
  "当前页面没有保存布局。": "No saved layout for this page.",
  "无法读取布局配置；可编辑但需重新加载扩展后保存。": "Cannot read layout settings. You can edit, but reload the extension before saving.",
  "当前布局：{bucket} 屏幕档位。{detail}": "Current layout: {bucket} screen size. {detail}",
  "{count} 个模块未匹配，请重新选择。": "{count} elements could not be matched. Select them again.",
  "布局已保存于本机。{detail}": "Layout saved locally. {detail}",
  "{count} 个模块未匹配。": "{count} elements could not be matched.",
  "恢复了 {restored}/{total} 个模块。": "Restored {restored}/{total} elements.",
  "语言设置保存失败，请重试。": "Could not save the language setting. Try again."
};
  let language = 'zh', statusMessage = () => t('正在读取布局…');
  const localizedNodes = [];
  function t(message, values = {}) {
    return (language === 'en' ? translations[message] || message : message)
      .replace(/\{(\w+)\}/g, (_, key) => values[key] ?? '');
  }
  function notify(message) {
    statusMessage = typeof message === 'function' ? message : () => message;
    if (shadow) q('#status').textContent = statusMessage();
  }
  function applyLanguage() {
    for (const {node, attribute, original} of localizedNodes) {
      if (attribute) node.setAttribute(attribute, t(original));
      else node.textContent = t(original);
    }
    q('#toolbar').lang = language === 'en' ? 'en' : 'zh-CN';
    q('#language').value = language;
    syncFields();
    q('#status').textContent = statusMessage();
  }
  async function loadLanguage() {
    try {
      const saved = await chrome.storage.local.get(LANGUAGE_KEY);
      language = saved[LANGUAGE_KEY] === 'en' ? 'en' : 'zh';
    } catch { /* Keep the default Chinese interface when storage is unavailable. */ }
    applyLanguage();
    q('#language').disabled = false;
  }
  function mount() {
    host = document.createElement('div'); host.id = HOST_ID;
    host.style.cssText = 'all:initial!important;position:fixed!important;inset:0!important;z-index:2147483647!important;pointer-events:none!important;display:block!important;';
    shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
      :host{font:13px/1.5 system-ui,sans-serif;color:#e6edf7;color-scheme:dark}
      *{box-sizing:border-box} [hidden]{display:none!important}
      #toolbar,#toggle,.outline{font:13px/1.5 system-ui,sans-serif;color:#e6edf7;color-scheme:dark}
      #toolbar{position:fixed;top:16px;left:16px;width:340px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);overflow:auto;background:#111c30f5;border:1px solid #344964;border-radius:16px;padding:16px;box-shadow:0 12px 45px #0005;pointer-events:auto;backdrop-filter:blur(16px)}
      header{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px} strong{font-size:16px} small{color:#96abc5}
      .row{display:flex;gap:6px;flex-wrap:wrap;margin:9px 0} button{font:inherit;color:inherit;border:1px solid #3a516e;background:#24354f;border-radius:7px;padding:7px 10px;cursor:pointer} button:hover{background:#354c6c} button:disabled{opacity:.4;cursor:default} button.primary{background:#286dca;border-color:#619cea}button.danger{color:#ffbeb8}
      #selection{display:block;color:#9dd5ff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:8px;background:#0a1525;border-radius:7px}
      select{font:inherit;color:inherit;background:#0a1525;border:1px solid #3a516e;border-radius:5px;padding:5px}label{display:flex;align-items:center;gap:5px}input[type=number]{width:76px;font:inherit;padding:5px;background:#0a1525;border:1px solid #3a516e;border-radius:5px;color:#fff}input[type=checkbox]{accent-color:#5a9cff}
      #status{color:#b9c9de;border-top:1px solid #344964;padding-top:10px;min-height:48px;overflow-wrap:anywhere}p{margin:8px 0;color:#b9c9de}
      .outline{position:fixed;pointer-events:none;border:2px solid #5a9cff;border-radius:3px;box-shadow:0 0 0 1px #12213d80}
      #hover{border:1px dashed #91d5ff;background:#5a9cff10}
      #move{position:absolute;top:0;left:0;pointer-events:auto;cursor:move;touch-action:none;background:#286dca;border:0;border-radius:0 0 6px 0;min-width:70px}
      #size{position:absolute;bottom:-7px;right:-7px;width:18px;height:18px;border:2px solid white;border-radius:5px;background:#286dca;pointer-events:auto;cursor:nwse-resize;touch-action:none}
      #ghost{border:2px dashed #7de5d0;background:#7de5d012}
      #toggle{position:fixed;right:18px;bottom:18px;border-radius:24px;pointer-events:auto;box-shadow:0 4px 18px #0004}
      @media(max-width:600px){#toolbar{width:285px;font-size:12px}}
      </style>
      <section id="toolbar" aria-label="页面布局编辑器" hidden>
        <header><strong>页面布局编辑器</strong><button data-action="dock" title="工具栏左右换边">⇄</button><button data-action="exit" title="退出编辑（Esc）">退出</button></header>
        <div class="row"><label>语言 / Language <select id="language" aria-label="语言 / Language" disabled><option value="zh">中文</option><option value="en">English</option></select></label></div>
        <small>选择模块 → 拖动蓝色手柄 → 保存</small>
        <span id="selection">尚未选择模块</span>
        <div class="row"><button id="pin" data-action="pin" aria-pressed="false" disabled>固定在屏幕当前位置</button></div>
        <small id="position-help">X / Y 为相对原位置的偏移。</small>
        <div class="row"><button data-action="parent">选父级 ↑</button><button data-action="child">选子级 ↓</button><button data-action="previous">上个同级</button><button data-action="next">下个同级</button></div>
        <div class="row"><label>X <input id="dx" type="number" step="1" aria-label="水平偏移"></label><label>Y <input id="dy" type="number" step="1" aria-label="垂直偏移"></label></div>
        <div class="row"><label>宽 <input id="width" type="number" min="40" aria-label="模块宽度"></label><label>高 <input id="height" type="number" min="24" aria-label="模块高度"></label></div>
        <div class="row"><button data-action="before">同容器前移</button><button data-action="after">同容器后移</button></div>
        <div class="row"><label><input id="snap" type="checkbox" checked>吸附窗口边缘／中线</label></div>
        <p>自由拖动保留原占位；固定到屏幕后原占位会释放。顺序调整仅支持 Flex／Grid。退出编辑后可正常点击页面。</p>
        <div class="row"><button id="undo" data-action="undo">撤销</button><button id="redo" data-action="redo">重做</button><button data-action="restore">恢复选中</button></div>
        <div class="row"><button class="primary" data-action="save">保存布局</button><button class="danger" data-action="reset">恢复整页</button></div>
        <div id="status" role="status" aria-live="polite">正在读取布局…</div>
      </section>
      <div id="hover" class="outline" hidden></div>
      <div id="selected" class="outline" hidden><button id="move" title="拖动选中模块">✥ 拖动</button><div id="size" title="拖动调整尺寸"></div></div>
      <div id="ghost" class="outline" hidden></div>
      <button id="toggle" hidden>布局编辑</button>`;
    // Capture only our shadow UI strings; never translate website content.
    const walker = document.createTreeWalker(shadow, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode, original = node.textContent.trim();
      if (translations[original]) localizedNodes.push({node, original});
    }
    shadow.querySelectorAll('[title], [aria-label]').forEach(node => {
      for (const attribute of ['title', 'aria-label']) {
        const original = node.getAttribute(attribute);
        if (translations[original]) localizedNodes.push({node, attribute, original});
      }
    });
    document.documentElement.append(host);
    q('#language').addEventListener('change', async () => {
      language = q('#language').value === 'en' ? 'en' : 'zh';
      applyLanguage();
      q('#language').disabled = true;
      try { await chrome.storage.local.set({[LANGUAGE_KEY]:language}); }
      catch { notify(() => t('语言设置保存失败，请重试。')); }
      finally { q('#language').disabled = false; }
    });
    chrome.storage.onChanged?.addListener((changes, area) => {
      if (area !== 'local' || !changes[LANGUAGE_KEY]) return;
      language = changes[LANGUAGE_KEY].newValue === 'en' ? 'en' : 'zh';
      applyLanguage();
    });
    q('#toggle').onclick = () => setEditing(true);
    shadow.addEventListener('click', e => {
      const action = e.target.closest('[data-action]')?.dataset.action;
      if (action) runAction(action);
    });
    ['dx','dy','width','height'].forEach(field => q('#'+field).addEventListener('change', () => {
      if (!selected || !Number.isFinite(q('#'+field).valueAsNumber)) return;
      if (!canAdjust(selected)) return;
      const before = copy(rules), rule = getRule(selected);
      const targetField = rule.fixed && field === 'dx' ? 'fixedX' : rule.fixed && field === 'dy' ? 'fixedY' : field;
      rule[targetField] = C.clamp(q('#'+field).valueAsNumber, ['width','height'].includes(field) ? 40 : -10000, 10000);
      commit(before);
    }));
    q('#move').addEventListener('pointerdown', e => startDrag(e, 'move'));
    q('#size').addEventListener('pointerdown', e => startDrag(e, 'resize'));
  }
  function targetFrom(e) {
    if (e.composedPath().includes(host)) return null;
    return eligible(e.target) ? e.target : null;
  }
  document.addEventListener('pointermove', e => {
    if (!editing || drag) return;
    hovered = targetFrom(e); scheduleOverlay();
  }, true);
  document.addEventListener('click', e => {
    if (!editing || e.composedPath().includes(host)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const el = targetFrom(e); if(el) select(el);
  }, true);
  // Avoid triggering input focus, drag handlers and submit controls while selecting.
  document.addEventListener('pointerdown', e => {
    if (editing && !e.composedPath().includes(host)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  document.addEventListener('keydown', e => {
    if (editing && e.key === 'Escape') { e.preventDefault(); setEditing(false); }
    if (!editing || e.composedPath().includes(host) || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable) return;
    if ((e.ctrlKey || e.metaKey) && ['z','y'].includes(e.key.toLowerCase())) {
      e.preventDefault(); e.stopImmediatePropagation(); runAction(e.key.toLowerCase() === 'y' || e.shiftKey ? 'redo' : 'undo');
    }
  }, true);
  window.addEventListener('scroll', scheduleOverlay, true);
  window.addEventListener('resize', () => { scheduleOverlay(); scheduleRoute(); });
  function setEditing(value) {
    if (!host?.isConnected) document.documentElement.append(host);
    if (drag) cancelDrag();
    editing = value;
    q('#toolbar').hidden = !value;
    q('#toggle').hidden = value || !dirty;
    if (!value) hovered = null;
    notify(() => dirty ? t('有未保存的修改；退出编辑不会自动保存。') : t('当前布局：{bucket} 屏幕档位。{detail}', {bucket:C.bucket(innerWidth),detail:missing?t('{count} 个模块未匹配，请重新选择。',{count:missing}):t('可点击页面中的模块。')}));
    scheduleOverlay();
  }
  function select(el) { selected = el; syncFields(); scheduleOverlay(); }
  function rectOverlay(node, rect) {
    Object.assign(node.style, { left: rect.left+'px', top:rect.top+'px', width:rect.width+'px', height:rect.height+'px' });
  }
  function scheduleOverlay() {
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      q('#hover').hidden = !editing || !hovered?.isConnected || hovered === selected || !!drag;
      q('#selected').hidden = !editing || !selected?.isConnected;
      if (!q('#hover').hidden) rectOverlay(q('#hover'), hovered.getBoundingClientRect());
      if (!q('#selected').hidden) rectOverlay(q('#selected'), selected.getBoundingClientRect());
    });
  }
  function fingerprint(el) {
    return { tag:el.tagName.toLowerCase(), id:el.id, role:el.getAttribute('role') || '', label:el.getAttribute('aria-label') || '', classes:[...el.classList].slice(0,12) };
  }
  function selectorFor(el) {
    if (el.id && document.querySelectorAll('#'+CSS.escape(el.id)).length === 1) return '#'+CSS.escape(el.id);
    for (const attr of ['data-testid','data-test','aria-label']) {
      const value=el.getAttribute(attr);
      if(value) {
        const s = `${el.tagName.toLowerCase()}[${attr}="${CSS.escape(value)}"]`;
        if(document.querySelectorAll(s).length===1) return s;
      }
    }
    const parts=[];
    for(let node=el; node && node !== document.documentElement; node=node.parentElement) {
      if(node.id && document.querySelectorAll('#'+CSS.escape(node.id)).length===1) { parts.unshift('#'+CSS.escape(node.id)); break; }
      const siblings = [...node.parentElement.children].filter(s=>s.tagName===node.tagName);
      parts.unshift(`${node.tagName.toLowerCase()}:nth-of-type(${siblings.indexOf(node)+1})`);
    }
    return parts.join(' > ');
  }
  function findRule(el) { return rules.find(r => bindings.get(r.selector) === el); }
  function getRule(el) {
    let r=findRule(el);
    if(!r) { r={selector:selectorFor(el),fingerprint:fingerprint(el),dx:0,dy:0,width:null,height:null,order:null}; rules.push(r); bindings.set(r.selector,el); }
    return r;
  }
  function remember(el) {
    if(originals.has(el)) return;
    const style={}; originalsKeys.forEach(p=>style[p]=[el.style.getPropertyValue(p),el.style.getPropertyPriority(p)]);
    originals.set(el,style);
  }
  function restore(el) {
    const original=originals.get(el); if(!original) return;
    for(const [p,[value,priority]] of Object.entries(original)) {
      if(value) el.style.setProperty(p,value,priority); else el.style.removeProperty(p);
    }
    originals.delete(el);
  }
  function restoreAll() { for(const el of [...originals.keys()]) restore(el); }
  function canAdjust(el) {
    const style=getComputedStyle(el);
    if(!originals.has(el) && style.translate !== 'none' && style.translate !== '0px') {
      notify(() => t('该模块已有独立 translate 动画。请改选父模块，避免覆盖原效果。')); return false;
    }
    if(style.display === 'contents' || (style.display === 'inline' && !['IMG','VIDEO','IFRAME','CANVAS'].includes(el.tagName))) {
      notify(() => t('该元素不是独立布局盒，请使用“选父级”。')); return false;
    }
    return true;
  }
  function applyRule(el,r) {
    if(!canAdjust(el)) return false;
    if(r.fixed && !canPin(el)) return false;
    remember(el);
    const set=(p,v)=>el.style.setProperty(p,v,'important');
    if(r.fixed) {
      set('position','fixed');set('translate','none');
      set('left',r.fixedX+'px');set('top',r.fixedY+'px');set('right','auto');set('bottom','auto');
      ['top','right','bottom','left'].forEach(side=>set('margin-'+side,'0px'));
      set('z-index','2147483000');set('box-sizing','border-box');
      const rect=el.getBoundingClientRect();
      set('width',(r.width ?? r.fixedWidth ?? rect.width)+'px');
      set('height',(r.height ?? r.fixedHeight ?? rect.height)+'px');
      set('min-width','0');set('max-width','none');set('min-height','0');set('max-height','none');
    } else if(r.dx || r.dy) set('translate', `${r.dx}px ${r.dy}px`);
    if(r.width !== null || r.height !== null) set('box-sizing','border-box');
    if(r.width !== null) {set('width',r.width+'px');set('min-width','0');set('max-width','none');}
    if(r.height !== null) {set('height',r.height+'px');set('min-height','0');set('max-height','none');}
    if((r.width !== null || r.height !== null) && /flex/.test(getComputedStyle(el.parentElement).display)) {
      set('flex-grow','0');set('flex-shrink','0');set('flex-basis','auto');
    }
    if(r.order !== null) set('order',String(r.order));
    set('transition','none');
    return true;
  }
  // Transformed/contained ancestors create their own fixed-position containing block.
  // Do not reparent the node or modify ancestor styles: that can break framework events.
  function canPin(el) {
    const ownStyle=getComputedStyle(el);
    if(ownStyle.transform!=='none' || (ownStyle.rotate && ownStyle.rotate!=='none') || (ownStyle.scale && ownStyle.scale!=='none')) {
      notify(() => t('该元素有旋转／缩放变换，请选择没有变换的外层模块固定。'));return false;
    }
    for(let p=el.parentElement;p;p=p.parentElement) {
      const s=getComputedStyle(p);
      if(s.transform!=='none' || s.perspective!=='none' || s.filter!=='none' ||
        (s.backdropFilter && s.backdropFilter!=='none') ||
        (s.translate && s.translate!=='none') || (s.rotate && s.rotate!=='none') || (s.scale && s.scale!=='none') ||
        /layout|paint|strict|content/.test(s.contain) || /transform|translate|rotate|scale|perspective|filter|contain/.test(s.willChange) ||
        s.contentVisibility==='auto') {
        notify(() => t('父容器有变换或布局隔离，无法直接锁定到屏幕。请“选父级”后固定该外层模块。'));return false;
      }
    }
    return true;
  }
  function togglePin() {
    if(!selected || !canAdjust(selected)) return;
    const existing=findRule(selected);
    if(!existing?.fixed && !canPin(selected))return;
    const before=copy(rules),rect=selected.getBoundingClientRect(),r=getRule(selected);
    r.fixed=!r.fixed;
    if(r.fixed){r.fixedX=rect.left;r.fixedY=rect.top;r.fixedWidth=rect.width;r.fixedHeight=rect.height;}
    commit(before);
    notify(() => r.fixed?t('已固定在屏幕当前位置。可拖动或输入 X/Y 调整；保存后刷新仍生效。'):t('已取消固定，恢复到原布局位置（保留固定前的偏移）。'));
  }
  function resolve(rule) {
    const bound=bindings.get(rule.selector);
    if(bound?.isConnected && C.matchesFingerprint(bound,rule.fingerprint)) return bound;
    try {
      const matches=[...document.querySelectorAll(rule.selector)].filter(el=>eligible(el)&&C.matchesFingerprint(el,rule.fingerprint));
      if(matches.length===1) {bindings.set(rule.selector,matches[0]);return matches[0];}
    } catch { /* stale or invalid selector: skip, never guess */ }
    return null;
  }
  function reconcile(full=false) {
    if(full) restoreAll();
    for(const el of [...originals.keys()]) if(!el.isConnected) {originals.delete(el); for(const [s,b] of bindings) if(b===el) bindings.delete(s);}
    missing=0;
    rules.forEach(r=>{const el=resolve(r); if(!el) missing++; else if(full || !originals.has(el)) {if(!applyRule(el,r)) missing++;}});
    if(selected && !selected.isConnected) selected=null;
    syncFields();scheduleOverlay();
  }
  function syncFields() {
    q('#undo').disabled=!undo.length;q('#redo').disabled=!redo.length;
    const r=selected?findRule(selected):null, rect=selected?.getBoundingClientRect();
    q('#pin').disabled=!selected;
    q('#pin').textContent=r?.fixed?t('取消固定到屏幕'):t('固定在屏幕当前位置');
    q('#pin').setAttribute('aria-pressed',String(!!r?.fixed));
    q('#position-help').textContent=r?.fixed?t('已固定：X / Y 为距屏幕左边／顶部的像素。'):t('X / Y 为相对原位置的偏移。');
    q('#dx').setAttribute('aria-label',r?.fixed?t('距屏幕左边'):t('水平偏移'));
    q('#dy').setAttribute('aria-label',r?.fixed?t('距屏幕顶部'):t('垂直偏移'));
    q('[data-action="before"]').disabled=!!r?.fixed;
    q('[data-action="after"]').disabled=!!r?.fixed;
    q('#selection').textContent=selected ? `${selected.tagName.toLowerCase()}${selected.id?' #'+selected.id:''} · ${Math.round(rect.width)} × ${Math.round(rect.height)}` : t('尚未选择模块');
    for(const p of ['dx','dy','width','height']) {
      q('#'+p).disabled=!selected;
      const field=r?.fixed && p==='dx'?'fixedX':r?.fixed && p==='dy'?'fixedY':p;
      q('#'+p).value = selected ? Math.round(r?.[field] ?? (p==='width'?rect.width:p==='height'?rect.height:0)) : '';
    }
  }
  function commit(before) {
    rules=C.sanitizeRules(rules);
    if(JSON.stringify(before)===JSON.stringify(rules)) return;
    undo.push(before);if(undo.length>60) undo.shift();redo=[];dirty=true;
    reconcile(true);notify(() => t('已修改。可继续调整，完成后点“保存布局”。'));
  }
  function startDrag(e,mode) {
    if(!selected || e.button!==0 || !canAdjust(selected)) return;
    e.preventDefault();
    const rect=selected.getBoundingClientRect();
    drag={mode,pointer:e.pointerId,button:e.currentTarget,startX:e.clientX,startY:e.clientY,rect,deltaX:0,deltaY:0};
    drag.button.setPointerCapture(e.pointerId);
    q('#ghost').hidden=false;rectOverlay(q('#ghost'),rect);
    drag.button.addEventListener('pointermove',moveDrag);
    drag.button.addEventListener('pointerup',finishDrag);
    drag.button.addEventListener('pointercancel',cancelDrag);
    drag.button.addEventListener('lostpointercapture',cancelDrag);
  }
  function moveDrag(e) {
    if(!drag || e.pointerId!==drag.pointer) return;
    let dx=e.clientX-drag.startX,dy=e.clientY-drag.startY;
    if(drag.mode==='move') {
      dx=C.snapOffset(drag.rect.left,drag.rect.width,dx,innerWidth,q('#snap').checked&&!e.altKey);
      dy=C.snapOffset(drag.rect.top,drag.rect.height,dy,innerHeight,q('#snap').checked&&!e.altKey);
      rectOverlay(q('#ghost'),{...drag.rect.toJSON(),left:drag.rect.left+dx,top:drag.rect.top+dy});
    } else {
      dx=Math.max(40-drag.rect.width,dx);dy=Math.max(24-drag.rect.height,dy);
      rectOverlay(q('#ghost'),{...drag.rect.toJSON(),width:drag.rect.width+dx,height:drag.rect.height+dy});
    }
    drag.deltaX=dx;drag.deltaY=dy;
  }
  function clearDrag() {
    const d=drag;drag=null;q('#ghost').hidden=true;
    if(d){d.button.removeEventListener('pointermove',moveDrag);d.button.removeEventListener('pointerup',finishDrag);d.button.removeEventListener('pointercancel',cancelDrag);d.button.removeEventListener('lostpointercapture',cancelDrag);if(d.button.hasPointerCapture(d.pointer))d.button.releasePointerCapture(d.pointer);}
  }
  function cancelDrag(){clearDrag();scheduleOverlay();}
  function finishDrag(e) {
    if(!drag || e.pointerId!==drag.pointer) return;
    moveDrag(e); const d=drag;clearDrag();
    if(!selected?.isConnected || (Math.abs(d.deltaX)<1 && Math.abs(d.deltaY)<1)) return;
    const before=copy(rules),r=getRule(selected);
    if(d.mode==='move'){
      if(r.fixed){r.fixedX+=d.deltaX;r.fixedY+=d.deltaY;}else{r.dx+=d.deltaX;r.dy+=d.deltaY;}
    }else{r.width=d.rect.width+d.deltaX;r.height=d.rect.height+d.deltaY;}
    commit(before);
  }
  function reorder(direction) {
    if(!selected) return;
    if(findRule(selected)?.fixed)return;
    const parent=selected.parentElement,display=getComputedStyle(parent).display;
    if(!/flex|grid/.test(display)){notify(() => t('前后排序仅适用于同一个 Flex／Grid 容器。其他模块请用自由拖动。'));return;}
    const siblings=[...parent.children].filter(eligible).sort((a,b)=>(parseInt(getComputedStyle(a).order)||0)-(parseInt(getComputedStyle(b).order)||0));
    const from=siblings.indexOf(selected),to=from+direction;
    if(to<0||to>=siblings.length)return;
    if(!siblings.every(canAdjust)) return;
    const before=copy(rules);
    [siblings[from],siblings[to]]=[siblings[to],siblings[from]];
    siblings.forEach((el,i)=>getRule(el).order=i);
    commit(before);notify(() => t('已调整视觉顺序；键盘 Tab 顺序仍由原网页决定。'));
  }
  async function runAction(action) {
    if(action==='exit')return setEditing(false);
    if(action==='pin')return togglePin();
    if(action==='dock'){
      const right=q('#toolbar').style.right==='16px';
      q('#toolbar').style.left=right?'16px':'auto';q('#toolbar').style.right=right?'auto':'16px';return;
    }
    if(action==='parent' && eligible(selected?.parentElement))select(selected.parentElement);
    if(action==='child' && selected){const child=[...selected.children].find(el=>eligible(el)&&el.getBoundingClientRect().width>0);if(child)select(child);}
    if(action==='previous' && eligible(selected?.previousElementSibling))select(selected.previousElementSibling);
    if(action==='next' && eligible(selected?.nextElementSibling))select(selected.nextElementSibling);
    if(action==='before')reorder(-1);if(action==='after')reorder(1);
    if(action==='undo' && undo.length){redo.push(copy(rules));rules=undo.pop();dirty=true;reconcile(true);notify(() => t('已撤销；保存后生效于下次访问。'));}
    if(action==='redo' && redo.length){undo.push(copy(rules));rules=redo.pop();dirty=true;reconcile(true);notify(() => t('已重做。'));}
    if(action==='restore' && selected){const before=copy(rules),r=findRule(selected);if(r){rules=rules.filter(x=>x!==r);commit(before);}}
    if(action==='save') {
      const savingKey=key,snapshot=copy(rules);
      try{await chrome.storage.local.set({[savingKey]:{version:1,rules:snapshot,updatedAt:Date.now()}});if(key===savingKey){dirty=JSON.stringify(snapshot)!==JSON.stringify(rules);notify(() => t('布局已保存于本机。{detail}',{detail:missing?t('{count} 个模块未匹配。',{count:missing}):''}));}}
      catch{notify(() => t('保存失败，可能是存储配额或扩展已重载。请检查扩展并刷新页面。'));}
    }
    if(action==='reset') {
      const before=copy(rules);rules=[];commit(before);bindings.clear();selected=null;syncFields();
      const resetKey=key;
      try{await chrome.storage.local.remove(resetKey);if(key===resetKey){dirty=rules.length>0;notify(() => t('已恢复原页面，并删除本页保存的布局。可撤销恢复。'));}}
      catch{notify(() => t('页面已恢复，但删除保存配置失败；请稍后重试。'));}
    }
  }
  async function loadPage() {
    const newKey=C.pageKey(location.href,innerWidth);
    if(newKey===key)return;
    const hadDirty=dirty;
    key=newKey;const token=++generation;
    if(drag)cancelDrag();restoreAll();bindings.clear();rules=[];undo=[];redo=[];dirty=false;selected=null;
    try {
      const result=await chrome.storage.local.get(newKey);
      if(token!==generation)return;
      rules=C.sanitizeRules(result[newKey]?.rules);
      reconcile(true);
      notify(() => (hadDirty?t('页面或尺寸档位已变化，未保存调整已撤回。'):'')+(rules.length?t('恢复了 {restored}/{total} 个模块。',{restored:rules.length-missing,total:rules.length}):t('当前页面没有保存布局。')));
    }catch{notify(() => t('无法读取布局配置；可编辑但需重新加载扩展后保存。'));}
  }
  function scheduleRoute(){clearTimeout(mutationTimer);mutationTimer=setTimeout(()=>{loadPage();reconcile();},200);}
  mount();loadLanguage();loadPage();
  observer=new MutationObserver(records=>{
    if(records.some(r=>!own(r.target)))scheduleRoute();
  });
  observer.observe(document.documentElement,{childList:true,subtree:true});
  // Isolated worlds cannot reliably patch a page's history methods. Check only the route key.
  setInterval(()=>{if(C.pageKey(location.href,innerWidth)!==key)loadPage();},800);
  window.addEventListener('popstate',scheduleRoute);window.addEventListener('hashchange',scheduleRoute);
  chrome.runtime.onMessage.addListener(message=>{if(message.type==='PLE_TOGGLE')setEditing(!editing);});
})();
