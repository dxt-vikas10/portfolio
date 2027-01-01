// Git trees accept text content. Create binary blobs with explicit base64 encoding.
export async function createCertificateBlob(github, file) {
  const blob = await github('git/blobs', {method:'POST',body:JSON.stringify({
    content:file.base64, encoding:'base64'
  })});
  if (!/^[a-f0-9]{40}$/i.test(blob.sha || '')) throw Error('Invalid Git blob response.');
  return blob.sha;
}
