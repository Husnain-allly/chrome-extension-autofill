// Runs in page context and exposes a function on window to trigger autofill.
// It fetches data from chrome.storage, then attempts to fill known inputs.

(async function(){

  // Helper: robust query by label text, placeholder, name, aria-label
  function findInputByLabelText(root, labelTexts){
    labelTexts = Array.isArray(labelTexts) ? labelTexts : [labelTexts];
    const inputs = [...root.querySelectorAll('input,textarea,select')];
    for(const text of labelTexts){
      // 1) inputs with name or id containing
      const byName = inputs.find(i => (i.name||'').toLowerCase().includes(text.toLowerCase()));
      if(byName) return byName;
      // 2) inputs with placeholder
      const byPlaceholder = inputs.find(i => (i.placeholder||'').toLowerCase().includes(text.toLowerCase()));
      if(byPlaceholder) return byPlaceholder;
      // 3) label elements
      const labels = [...root.querySelectorAll('label')].filter(l => (l.innerText||'').toLowerCase().includes(text.toLowerCase()));
      for(const l of labels){
        if(l.control) return l.control;
        const child = l.querySelector('input,textarea,select');
        if(child) return child;
        const forId = l.getAttribute('for');
        if(forId){ const el = root.getElementById(forId); if(el) return el; }
      }
      // 4) aria-label
      const byAria = inputs.find(i => (i.getAttribute('aria-label')||'').toLowerCase().includes(text.toLowerCase()));
      if(byAria) return byAria;
    }
    return null;
  }

  // Set native value (for React/reactive forms)
  function setNativeValue(element, value){
    const lastValue = element.value;
    element.value = value;
    const event = new Event('input', { bubbles: true });
    const tracker = element._valueTracker;
    if(tracker) tracker.setValue(lastValue);
    element.dispatchEvent(event);
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // Set file input value
  async function setFileInput(fileInput, fileObj){
    try{
      const res = await fetch('data:' + (fileObj.type||'application/octet-stream') + ';base64,' + fileObj.base64);
      const blob = await res.blob();
      const file = new File([blob], fileObj.name, { type: fileObj.type });
      const dt = new DataTransfer();
      dt.items.add(file);
      fileInput.files = dt.files;
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }catch(e){ console.warn('file set failed', e); return false; }
  }

  // Attempt to click Next/Continue buttons
  async function clickNextButtons(){
    const nextLabels = ['Next', 'Continue', 'Save & Continue', 'Review', 'Submit & Continue'];
    for(let i=0;i<10;i++){
      await new Promise(r=>setTimeout(r, 500));
      const btn = [...document.querySelectorAll('button, input[type=button], input[type=submit], a')]
        .find(el => (el.innerText||el.value||'').trim().length && nextLabels.some(lbl => (el.innerText||el.value||'').toLowerCase().includes(lbl.toLowerCase())));
      if(btn){ btn.focus(); btn.click(); continue; }
      break;
    }
  }

  // --- Resume Upload Helper (Option 1: outside fillAll) ---
  async function setResumeFile(resumeObj) {
    if (!resumeObj) return false;

    // 1) Try standard file input
    let resumeInput = findInputByLabelText(document, ['resume', 'cv', 'curriculum']);
    if (resumeInput) {
      await setFileInput(resumeInput, resumeObj);
      return true;
    }

    // 2) Try drag-and-drop container
    const dropArea = document.querySelector('[class*="dropzone"], [class*="drag-drop"], [aria-label*="resume"], [aria-label*="CV"]');
    if (dropArea) {
      try {
        const res = await fetch('data:' + (resumeObj.type || 'application/octet-stream') + ';base64,' + resumeObj.base64);
        const blob = await res.blob();
        const file = new File([blob], resumeObj.name, { type: resumeObj.type });

        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(file);

        const dropEvent = new DragEvent('drop', {
          dataTransfer,
          bubbles: true,
          cancelable: true
        });

        dropArea.dispatchEvent(dropEvent);
        console.log('Resume drop event triggered');
        return true;
      } catch (e) {
        console.warn('Drag-drop resume failed', e);
      }
    }

    console.warn('No resume input or drop area found');
    return false;
  }

  // --- Fill all inputs on page ---
  // --- Fill all inputs on PTC page using your JSON ---
async function fillAll(testData, resumeObj, coverObj){
  const root = document;

  // Helper to find inputs by label text, placeholder, name, aria-label
  function findInputByLabelText(root, labelTexts){
    labelTexts = Array.isArray(labelTexts) ? labelTexts : [labelTexts];
    const inputs = [...root.querySelectorAll('input,textarea,select')];
    for(const text of labelTexts){
      const byName = inputs.find(i => (i.name||'').toLowerCase().includes(text.toLowerCase()));
      if(byName) return byName;

      const byPlaceholder = inputs.find(i => (i.placeholder||'').toLowerCase().includes(text.toLowerCase()));
      if(byPlaceholder) return byPlaceholder;

      const labels = [...root.querySelectorAll('label')].filter(l => (l.innerText||'').toLowerCase().includes(text.toLowerCase()));
      for(const l of labels){
        if(l.control) return l.control;
        const child = l.querySelector('input,textarea,select');
        if(child) return child;
        const forId = l.getAttribute('for');
        if(forId){ const el = root.getElementById(forId); if(el) return el; }
      }

      const byAria = inputs.find(i => (i.getAttribute('aria-label')||'').toLowerCase().includes(text.toLowerCase()));
      if(byAria) return byAria;
    }
    return null;
  }

  // Set input value for React forms
  function setNativeValue(element, value){
    const lastValue = element.value;
    element.value = value;
    const event = new Event('input', { bubbles: true });
    const tracker = element._valueTracker;
    if(tracker) tracker.setValue(lastValue);
    element.dispatchEvent(event);
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // File input
  async function setFileInput(fileInput, fileObj){
    try{
      const res = await fetch('data:' + (fileObj.type||'application/octet-stream') + ';base64,' + fileObj.base64);
      const blob = await res.blob();
      const file = new File([blob], fileObj.name, { type: fileObj.type });
      const dt = new DataTransfer();
      dt.items.add(file);
      fileInput.files = dt.files;
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }catch(e){ console.warn('file set failed', e); return false; }
  }

  // Resume upload
  if(resumeObj){
    const resumeInput = findInputByLabelText(root, ['resume', 'cv', 'curriculum']);
    if(resumeInput) await setFileInput(resumeInput, resumeObj);
  }

  // Cover letter
  if(coverObj){
    const coverInput = findInputByLabelText(root, ['cover letter', 'coverletter']);
    if(coverInput) await setFileInput(coverInput, coverObj);
  }

  // Contact info
  const first = findInputByLabelText(root, ['first name','given name','firstname']);
  const last = findInputByLabelText(root, ['last name','surname','lastname']);
  const email = findInputByLabelText(root, ['email','email address']);
  const phone = findInputByLabelText(root, ['phone','telephone','phone number','mobile']);

  if(first && testData.firstName) setNativeValue(first, testData.firstName);
  if(last && testData.lastName) setNativeValue(last, testData.lastName);
  if(email && testData.email) setNativeValue(email, testData.email);
  if(phone && testData.phoneNumber) setNativeValue(phone, testData.phoneNumber);

  // Source / How did you hear
  const source = findInputByLabelText(root, ['how did you hear','source','referral']);
  if(source && testData.commonQuestions?.howDidYouHear){
    if(source.tagName === 'SELECT'){
      const opt = [...source.options].find(o => o.text.toLowerCase().includes(testData.commonQuestions.howDidYouHear.toLowerCase())) || source.options[0];
      source.value = opt.value;
      source.dispatchEvent(new Event('change',{bubbles:true}));
    } else setNativeValue(source, testData.commonQuestions.howDidYouHear);
  }

  // Disability / Veteran / Relocate
  const disability = findInputByLabelText(root, ['disability','voluntary self-identification']);
  if(disability && testData.disabilityStatus){
    if(disability.tagName==='SELECT'){
      const opt = [...disability.options].find(o => o.text.toLowerCase().includes(testData.disabilityStatus.toLowerCase())) || disability.options[0];
      disability.value = opt.value;
      disability.dispatchEvent(new Event('change',{bubbles:true}));
    } else setNativeValue(disability, testData.disabilityStatus);
  }

  const veteran = findInputByLabelText(root, ['veteran','veteran self-identification']);
  if(veteran && testData.veteranStatus){
    if(veteran.tagName==='SELECT'){
      const opt = [...veteran.options].find(o => o.text.toLowerCase().includes(testData.veteranStatus.toLowerCase())) || veteran.options[0];
      veteran.value = opt.value;
      veteran.dispatchEvent(new Event('change',{bubbles:true}));
    } else setNativeValue(veteran, testData.veteranStatus);
  }

  const relocate = findInputByLabelText(root, ['relocate','willing to relocate']);
  if(relocate){
    if(relocate.tagName==='SELECT'){
      const opt = [...relocate.options].find(o => o.text.toLowerCase().includes(testData.willingToRelocate?'yes':'no')) || relocate.options[0];
      relocate.value = opt.value;
      relocate.dispatchEvent(new Event('change',{bubbles:true}));
    } else setNativeValue(relocate, testData.willingToRelocate?'Yes':'No');
  }

  // Address
  const street = findInputByLabelText(root, ['street','address line','address1']);
  const city = findInputByLabelText(root, ['city','town']);
  const state = findInputByLabelText(root, ['state','province','region']);
  const zip = findInputByLabelText(root, ['zip','postal','postcode']);
  const country = findInputByLabelText(root, ['country']);

  if(street && testData.currentAddress?.street) setNativeValue(street, testData.currentAddress.street);
  if(city && testData.currentAddress?.city) setNativeValue(city, testData.currentAddress.city);
  if(state && testData.currentAddress?.state) setNativeValue(state, testData.currentAddress.state);
  if(zip && testData.currentAddress?.zipCode) setNativeValue(zip, testData.currentAddress.zipCode);
  if(country && testData.currentAddress?.country){
    if(country.tagName==='SELECT'){
      const opt = [...country.options].find(o => o.text.toLowerCase().includes(testData.currentAddress.country.toLowerCase())) || country.options[0];
      country.value = opt.value;
      country.dispatchEvent(new Event('change',{bubbles:true}));
    } else setNativeValue(country, testData.currentAddress.country);
  }

  // Application questions
  const salary = findInputByLabelText(root, ['salary','expected salary','salary expectations']);
  if(salary && testData.desiredSalary) setNativeValue(salary, testData.desiredSalary);

  const remote = findInputByLabelText(root, ['remote','remote work','work remotely']);
  if(remote && testData.remoteWorkPreference){
    if(remote.tagName==='SELECT'){
      const opt = [...remote.options].find(o => o.text.toLowerCase().includes(testData.remoteWorkPreference.toLowerCase())) || remote.options[0];
      remote.value = opt.value;
      remote.dispatchEvent(new Event('change',{bubbles:true}));
    } else setNativeValue(remote, testData.remoteWorkPreference);
  }

  // Work permit / sponsorship
  const permit = findInputByLabelText(root, ['work permit','legal permit','authorized to work']);
  if(permit){
    if(permit.type==='checkbox' || permit.type==='radio'){ 
      permit.checked = testData.authorizedToWork; 
      permit.dispatchEvent(new Event('change',{bubbles:true})); 
    } else setNativeValue(permit, testData.authorizedToWork?'Yes':'No');
  }

  const sponsorship = findInputByLabelText(root, ['sponsor','sponsorship']);
  if(sponsorship){
    if(sponsorship.tagName==='SELECT'){
      const opt = [...sponsorship.options].find(o => o.text.toLowerCase().includes(testData.requireSponsorship?'yes':'no')) || sponsorship.options[0];
      sponsorship.value = opt.value;
      sponsorship.dispatchEvent(new Event('change',{bubbles:true}));
    } else setNativeValue(sponsorship, testData.requireSponsorship?'Yes':'No');
  }

  // Click Next/Continue buttons if needed
  async function clickNextButtons(){
    const nextLabels = ['Next','Continue','Save & Continue','Review','Submit & Continue'];
    for(let i=0;i<10;i++){
      await new Promise(r=>setTimeout(r,500));
      const btn = [...document.querySelectorAll('button,input[type=button],input[type=submit],a')]
        .find(el => (el.innerText||el.value||'').trim().length && nextLabels.some(lbl => (el.innerText||el.value||'').toLowerCase().includes(lbl.toLowerCase())));
      if(btn){ btn.focus(); btn.click(); continue; }
      break;
    }
  }
  await clickNextButtons();
  return true;
}

  // Expose function on window
  window.__RUN_EIGHTFOLD_AUTOFILL__ = async function(){
    try{
      const data = await chrome.storage.local.get(['testData','resume','cover']);
      if(!data.testData){ alert('No test-data found in extension. Open popup and upload test-data.json'); return; }
      const ok = await fillAll(data.testData, data.resume, data.cover);
      if(ok) console.log('Autofill attempted');
    }catch(e){ console.error('Autofill failed', e); }
  };

  // In-page indicator for Eightfold
  try{
    if(location.hostname.includes('eightfold.ai')){
      const badge = document.createElement('div');
      badge.textContent = 'PTC Autofill available';
      Object.assign(badge.style,{position:'fixed',right:'12px',bottom:'12px',background:'#0b63d4',color:'white',padding:'6px 10px',borderRadius:'6px',zIndex:999999,fontSize:'12px',cursor:'pointer'});
      badge.onclick = ()=> window.__RUN_EIGHTFOLD_AUTOFILL__();
      document.body.appendChild(badge);
    }
  }catch(e){}

})();
