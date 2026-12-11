async function toggle(tab) {
  if (!tab?.id) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'PLE_TOGGLE' });
  } catch {
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['core.js', 'content.js'] });
      await chrome.tabs.sendMessage(tab.id, { type: 'PLE_TOGGLE' });
    } catch {
      await chrome.action.setBadgeText({ tabId: tab.id, text: '!' });
      await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: '#b45309' });
      await chrome.action.setTitle({ tabId: tab.id, title: '此页面不允许编辑。请打开普通网页；本地文件需开启“允许访问文件网址”。' });
    }
  }
}
chrome.action.onClicked.addListener(toggle);
chrome.commands.onCommand.addListener(async command => {
  if (command === 'toggle-editor') {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    await toggle(tab);
  }
});
