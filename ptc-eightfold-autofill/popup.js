// Reads files, stores test-data and base64-encoded files in chrome.storage

async function readFileAsBase64(file){
  return new Promise((res, rej)=>{
    const r = new FileReader();
    r.onload = ()=> res(r.result.split(',')[1]);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

document.getElementById('saveBtn').addEventListener('click', async ()=>{
  const jsonInput = document.getElementById('jsonFile').files[0];
  const resume = document.getElementById('resumeFile').files[0];
  const cover = document.getElementById('coverFile').files[0];
  const status = document.getElementById('status');
  if(!jsonInput){ status.textContent = 'Please select test-data.json'; return; }
  try{
    const text = await jsonInput.text();
    const parsed = JSON.parse(text);
    const store = { testData: parsed };
    if(resume) store.resume = { name: resume.name, type: resume.type, base64: await readFileAsBase64(resume) };
    if(cover) store.cover = { name: cover.name, type: cover.type, base64: await readFileAsBase64(cover) };
    await chrome.storage.local.set(store);
    status.textContent = 'Saved test-data and files.';
  }catch(e){ status.textContent = 'Error: ' + e.message }
});

// Tell content script to run autofill on active tab

document.getElementById('autofillBtn').addEventListener('click', async ()=>{
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if(!tab){ document.getElementById('status').textContent = 'No active tab.'; return; }
  chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => { window.__RUN_EIGHTFOLD_AUTOFILL__ && window.__RUN_EIGHTFOLD_AUTOFILL__(); } },
    ()=>{ document.getElementById('status').textContent = 'Autofill triggered (if on an Eightfold job apply page).'; });
});