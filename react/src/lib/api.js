// Praat met de API van het dealerportaal (zie server/app.js).
export async function api(path, body) {
  let response;
  try {
    response = await fetch('api/' + path, body === undefined ? undefined : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Geen verbinding. Probeer het opnieuw.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw Object.assign(new Error(data?.error || 'Er ging iets mis. Probeer het later opnieuw.'), { status: response.status });
  }
  return data;
}
