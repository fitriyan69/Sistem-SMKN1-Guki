(function() {
  const SUPABASE_URL = 'https://' + 'fslryzhavftwumwglek.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_jVpCDZUMgS40S5awrGFGsg_rLQ1QzJb';
  const API_ENDPOINT = SUPABASE_URL + '/rest/v1/app_storage';

  const headers = {
    'apikey': SUPABASE_KEY,
    'Authorization': 'Bearer ' + SUPABASE_KEY,
    'Content-Type': 'application/json',
    'Prefer': 'resolution=merge-duplicates'
  };

  const origSetItem = localStorage.setItem.bind(localStorage);
  const origRemoveItem = localStorage.removeItem.bind(localStorage);

  async function initCloudSync() {
    try {
      const res = await fetch(API_ENDPOINT + '?select=key,value', { headers });
      if (res.ok) {
        const data = await res.json();
        let changed = false;
        data.forEach(row => {
          if (localStorage.getItem(row.key) !== row.value) {
            origSetItem(row.key, row.value);
            changed = true;
          }
        });
        if (changed && !sessionStorage.getItem('cloud_reloaded')) {
          sessionStorage.setItem('cloud_reloaded', '1');
          window.location.reload();
          return;
        }
      }
    } catch (e) {
      console.error('Gagal memuat data Supabase:', e);
    }

    localStorage.setItem = function(key, value) {
      origSetItem(key, value);
      fetch(API_ENDPOINT, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          key: key,
          value: String(value),
          updated_at: new Date().toISOString()
        })
      }).catch(err => console.error('Gagal simpan ke Supabase:', err));
    };

    localStorage.removeItem = function(key) {
      origRemoveItem(key);
      fetch(API_ENDPOINT + '?key=eq.' + encodeURIComponent(key), {
        method: 'DELETE',
        headers: headers
      }).catch(err => console.error('Gagal hapus di Supabase:', err));
    };
  }

  window.addEventListener('DOMContentLoaded', initCloudSync);
})();
