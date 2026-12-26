(function() {
  const SUPABASE_URL = 'https://supabase.co';
  const SUPABASE_KEY = 'sb_publishable_jVpCDZUMgS40S5awrGFGsg_rLQ1QzJb';

  const origSetItem = localStorage.setItem.bind(localStorage);
  const origRemoveItem = localStorage.removeItem.bind(localStorage);

  async function initCloudSync() {
    if (!window.supabase) return;
    const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    // 1. Ambil data terbaru dari Supabase saat halaman dibuka
    try {
      const { data, error } = await sb.from('app_storage').select('key, value');
      if (!error && data && data.length > 0) {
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
      console.error('Gagal memuat data cloud:', e);
    }

    // 2. Otomatis kirim ke Supabase setiap kali ada data disimpan/diubah
    localStorage.setItem = function(key, value) {
      origSetItem(key, value);
      sb.from('app_storage').upsert({
        key: key,
        value: String(value),
        updated_at: new Date().toISOString()
      }).then(({ error }) => {
        if (error) console.error('Gagal simpan ke cloud:', error);
      });
    };

    localStorage.removeItem = function(key) {
      origRemoveItem(key);
      sb.from('app_storage').delete().eq('key', key);
    };
  }

  window.addEventListener('DOMContentLoaded', initCloudSync);
})();
