'use strict';
const byId = id => document.getElementById(id);
const status = byId('status'), input = byId('url'), result = byId('result'), canvas = byId('preview');
function generate() {
  result.hidden = true;
  let url;
  try {
    if (!/^https:\/\//i.test(input.value.trim())) throw new Error();
    url = new URL(input.value.trim());
    if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) throw new Error();
  } catch {
    status.textContent = 'Enter a valid HTTPS link without sign-in credentials.';
    input.setAttribute('aria-invalid','true'); return;
  }
  if (url.href.length > 1000) { status.textContent = 'Use up to 1,000 characters to keep the QR code easy to scan.'; input.setAttribute('aria-invalid','true'); return; }
  input.removeAttribute('aria-invalid');
  try {
    const qr = new globalThis.JuanoQRCode(-1,0);
    qr.addData(url.href); qr.make();
    const count = qr.getModuleCount(), margin = 4, scale = Math.max(5,Math.floor(768/(count+2*margin)));
    canvas.width = canvas.height = (count+2*margin)*scale;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = '#000';
    for (let row = 0; row < count; row++) for (let col = 0; col < count; col++) if (qr.isDark(row,col)) ctx.fillRect((col+margin)*scale,(row+margin)*scale,scale,scale);
    byId('link-text').textContent = url.href;
    result.hidden = false;
    status.textContent = 'QR code ready to scan or download.';
  } catch {
    status.textContent = 'Could not generate a QR code. Try a shorter link.';
  }
}
input.addEventListener('input',()=>{ if(input.hasAttribute('aria-invalid') || !result.hidden) { input.removeAttribute('aria-invalid'); result.hidden=true; status.textContent='Generate a QR code for the new link.'; } });
byId('qr-form').addEventListener('submit',event=>{event.preventDefault();generate();});
byId('example').addEventListener('click',()=>{input.value='https://example.com/';generate();});
byId('download').addEventListener('click',()=>{
  if (result.hidden) return;
  canvas.toBlob(blob=>{
    if (!blob) {status.textContent='Could not export the QR code.'; return;}
    const url=URL.createObjectURL(blob), link=document.createElement('a');
    link.href=url; link.download='quickqr.png'; document.body.append(link); link.click(); link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    status.textContent='Download ready: quickqr.png';
  },'image/png');
});
