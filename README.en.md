# Page Layout Editor

[简体中文](README.md) | **English**

A Chrome / Edge extension that lets you select page elements, drag, resize, reorder or pin them to the screen, and save your layout. The editor interface supports Chinese and English.

No build step or third-party runtime dependencies. It edits the original elements' CSS, preserving DOM nodes, event listeners and form state. Compatibility depends on each website's structure and styles.

## Installation

1. Download and extract this repository's ZIP, or clone the repository.
2. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge.
3. Enable Developer mode, select **Load unpacked**, and choose the folder containing `manifest.json`.
4. Refresh the website and click the extension icon or press **Alt+Shift+L**.
5. To test the local `demo.html`, enable file URL access in the extension's settings.

After updating the code, reload the extension and refresh your pages.

## Usage

- Click an element to select it. Use Parent, Child and sibling buttons to refine the selection.
- Drag the blue handle to move it. Drag the bottom-right handle to resize, or enter X/Y and dimensions.
- Snapping to viewport edges and center is enabled by default. Hold Alt while dragging to disable it temporarily.
- Reorder elements within the same Flex / Grid container.
- Select **Pin to current screen position** to keep the element in place while scrolling. Pinned X/Y values are pixel coordinates from the viewport's top-left corner.
- Unpinning restores normal flow and the previous offsets. Pinning releases the original space and may cause other content to reflow.
- Undo, redo and reset individual elements. Shortcuts: Ctrl+Z, Ctrl+Shift+Z / Ctrl+Y. Toolbar inputs retain normal text-editing shortcuts.
- Select **Save layout** to persist changes. Exit or press Esc to interact with page buttons and forms. Exiting does not save automatically.
- **Reset page** restores styles and deletes the current page's saved layout. This reset can be undone.
- Use **语言 / Language** at the top to switch between Chinese and English immediately. The choice is saved across pages and survives Reset page.
- The ⇄ button moves the toolbar to the other side.

## Storage, privacy and deletion

Data stays in the extension's local `chrome.storage.local`. The extension has no server, telemetry or network requests. It does not store input values or page body content. Stored data includes page paths, element selectors and fingerprints, positions and dimensions; paths, IDs, classes or ARIA labels may contain private information.

Layouts are scoped by origin, path, hash route and viewport width category (below 768, 768–1199, at least 1200). Query parameters and ordinary #anchors do not distinguish layouts. Changing routes or width categories discards unsaved adjustments and loads the corresponding layout.

Reset page deletes only the current page's layout. To delete all layouts and the language preference, run the following in the extension's service worker console, then refresh your pages:

```js
await chrome.storage.local.clear();
```

Undo/redo history stays in page memory, with up to 60 entries. Reloads, route changes and width category changes clear it.

## Permissions and limitations

- Content scripts run on HTTP / HTTPS and permitted file pages to restore saved layouts. Restrict site access in your browser's extension settings if desired.
- `storage` saves preferences; `activeTab` / `scripting` inject scripts into existing tabs as needed. No cookies or webRequest permissions.
- Browser internal pages and extension stores cannot be edited.
- Only the top-level document is editable. An iframe can be moved as a whole, but iframe contents and Shadow DOM contents are not editable.
- Free dragging retains the original space and does not reparent DOM nodes. Reordering changes visual order, not keyboard Tab order.
- Existing CSS translate, elements without independent layout boxes, complex animations, virtual lists and framework style rewrites can affect editing.
- Pinning rejects rotated/scaled elements and ancestors with transforms, filters, containment or similar styles, and suggests selecting an outer element.
- Fixed coordinates use absolute pixels and are not automatically corrected when resizing within one width category. Content may overflow fixed dimensions; resize manually.
- Saved layouts use selectors and element fingerprints. Unmatched elements are skipped. Similar list items can still be mismatched; prefer selecting the list container.
- Replaced nodes are matched again when possible. Test compatibility on each website.
- After disabling or reloading the extension, refresh pages to remove injected scripts and styles.

## Development and verification

Requires Node.js 20 or later and a locally installed Chrome:

```sh
npm ci
npm test
npm run check
node tests/browser.cjs
```

Unit tests cover layout scopes, snapping, saved-data validation and element fingerprints. Browser tests cover real DOM interactions, forms, dragging, resizing, pinning, persistence, reset and language switching. They use a temporary browser context and mocked extension APIs; actual extension loading, permissions and the service worker require separate manual checks. Screenshots go to the Git-ignored `artifacts/` folder.

`demo.html` provides a counter, form, dynamic node replacement, hash navigation and scrolling.

## License

[MIT](LICENSE): freely use, modify and distribute, including commercially. Include the copyright and permission notices in all copies or substantial portions of the software. Provided as is, without warranty. Development dependencies retain their own licenses.
