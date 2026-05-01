fetch('http://127.0.0.1:8000/classify_standard', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ complaint_text: "There is a persistent issue of hospital negligence in my locality. People are facing a lot of inconvenience because of this problem. Authorities need to take quick action as this has been going on for days." })
})
.then(r => r.json())
.then(console.log)
.catch(console.error);
