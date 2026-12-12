const BASE_URL = 'http://localhost:3000/api/v1';

async function step1_upload() {
  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@proppilot.ae', password: 'password123' }),
  });
  const { token } = await loginRes.json();

  const uploadPayload = {
    fileName: 'Persistent_Ejari_Certificate_PreRestart.pdf',
    fileType: 'application/pdf',
    dataUrl: 'data:application/pdf;base64,JVBERi0xLjQKJcTl8uXrp/Og0MTGCjQgMCBvYmoKPDwKL0ZpbHRlciAvRmxhdGVEZWNvZGUKL0xlbmd0aCA2NAo+PgpzdHJlYW0KeJwr5HLy9ff3cfR2cXRRcPb2BwAFzAN+CmVuZHN0cmVhbQplbmRvYmoKdHJhaWxlcgo8PAovUm9vdCAxIDAgUgo+PgolJUVPRgo=',
    category: 'Tenancy Contracts',
  };

  const uploadRes = await fetch(`${BASE_URL}/storage/upload`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(uploadPayload),
  });

  const data = await uploadRes.json();
  console.log(`UPLOADED_FILE_ID:${data.fileId}`);
}

async function step2_verify(fileId: string) {
  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@proppilot.ae', password: 'password123' }),
  });
  const { token } = await loginRes.json();

  const downloadRes = await fetch(`${BASE_URL}/storage/files/${fileId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (downloadRes.status === 200) {
    const text = await downloadRes.text();
    console.log(`PERSISTENCE_VERIFIED: File size ${text.length} bytes successfully retrieved after restart.`);
  } else {
    console.error(`PERSISTENCE_FAILED: HTTP ${downloadRes.status}`);
    process.exit(1);
  }
}

const arg = process.argv[2];
if (arg === 'upload') {
  step1_upload().catch(console.error);
} else {
  step2_verify(arg).catch(console.error);
}
