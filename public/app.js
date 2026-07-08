const scanForm = document.querySelector('#scanForm');
const folderPathInput = document.querySelector('#folderPath');
const scanButton = document.querySelector('#scanButton');
const executeButton = document.querySelector('#executeButton');
const statusText = document.querySelector('#statusText');
const previewBody = document.querySelector('#previewBody');
const resultPanel = document.querySelector('#resultPanel');

let currentPlan = [];

function setStatus(message, kind = '') {
  statusText.textContent = message;
  statusText.className = kind;
}

function renderEmpty(message) {
  previewBody.innerHTML = `<tr><td colspan="4" class="empty">${message}</td></tr>`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderPlan(plan) {
  if (plan.length === 0) {
    renderEmpty('没有需要整理的第一层文件。');
    return;
  }

  previewBody.innerHTML = plan.map((item) => `
    <tr>
      <td>${escapeHtml(item.sourceName)}</td>
      <td>${escapeHtml(item.category)}</td>
      <td>${escapeHtml(item.targetFolder)}</td>
      <td>${escapeHtml(item.targetName)}</td>
    </tr>
  `).join('');
}

async function postJson(url, payload) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const body = await response.json();

  if (!response.ok) {
    throw new Error(body.error || '请求失败。');
  }

  return body;
}

scanForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const folderPath = folderPathInput.value.trim();
  currentPlan = [];
  executeButton.disabled = true;
  resultPanel.textContent = '';
  renderEmpty('正在扫描...');
  setStatus('正在扫描...');
  scanButton.disabled = true;

  try {
    const body = await postJson('/api/scan', { folderPath });
    currentPlan = body.plan;
    renderPlan(currentPlan);
    executeButton.disabled = currentPlan.length === 0;
    setStatus(`扫描完成：${currentPlan.length} 个文件待整理。`, 'success');
  } catch (error) {
    renderEmpty('扫描失败。');
    setStatus(error.message, 'error');
  } finally {
    scanButton.disabled = false;
  }
});

executeButton.addEventListener('click', async () => {
  const folderPath = folderPathInput.value.trim();
  executeButton.disabled = true;
  resultPanel.textContent = '';
  setStatus('正在整理...');

  try {
    const body = await postJson('/api/execute', { folderPath, plan: currentPlan });
    resultPanel.innerHTML = `
      <span class="success">完成：</span>
      已移动 ${body.summary.moved} 个，跳过 ${body.summary.skipped} 个，失败 ${body.summary.failed} 个。
    `;
    currentPlan = [];
    renderEmpty('整理完成。再次扫描可查看剩余文件。');
    setStatus('整理完成。', 'success');
  } catch (error) {
    resultPanel.textContent = error.message;
    resultPanel.className = 'result-panel error';
    setStatus('整理失败。', 'error');
    executeButton.disabled = currentPlan.length === 0;
  }
});
