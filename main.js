const STORAGE_KEY = 'depo-items';
    let items = [];
    let loaded = false;

    function toast(msg) {
      const t = document.getElementById('toast');
      t.textContent = msg;
      t.classList.add('show');
      clearTimeout(t._timer);
      t._timer = setTimeout(() => t.classList.remove('show'), 1600);
    }

    async function loadItems() {
      try {
        const res = await window.storage.get(STORAGE_KEY, false);
        items = res ? JSON.parse(res.value) : [];
      } catch (e) {
        items = [];
      }
      loaded = true;
      render();
    }

    async function saveItems() {
      try {
        await window.storage.set(STORAGE_KEY, JSON.stringify(items), false);
      } catch (e) {
        toast('Kayıt hatası, tekrar dene');
      }
    }

    function uid() {
      return 'i_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    }

    function render() {
      const listEl = document.getElementById('list');
      const searchVal = document.getElementById('search').value.trim().toLocaleLowerCase('tr');
      const filtered = items
        .filter(it => it.name.toLocaleLowerCase('tr').includes(searchVal))
        .sort((a, b) => a.name.localeCompare(b.name, 'tr'));

      document.getElementById('item-count').textContent = items.length ? items.length + ' ürün' : '';

      if (!loaded) {
        listEl.innerHTML = '<div class="loading">Yükleniyor...</div>';
        return;
      }

      if (filtered.length === 0) {
        listEl.innerHTML = items.length === 0
          ? '<div class="empty">Henüz ürün eklenmedi.<br>Yukarıdan depodaki ürünleri ekleyerek başla.</div>'
          : '<div class="empty">Aramanla eşleşen ürün yok.</div>';
        return;
      }

      listEl.innerHTML = filtered.map(it => {
        const isLow = it.min != null && it.qty <= it.min;
        return `
    <div class="item ${isLow ? 'low' : ''}" data-id="${it.id}">
      <div class="item-top">
        <div class="item-name">${escapeHtml(it.name)} ${isLow ? '<span class="tag">AZALDI</span>' : ''}</div>
        <button class="del-btn" data-action="delete" data-id="${it.id}" title="Sil">✕</button>
      </div>
      <div class="item-top" style="margin-bottom:12px;">
        <div class="item-qty">${it.qty} <small>depoda ${it.min != null ? '· min ' + it.min : ''}</small></div>
      </div>
      <div class="item-actions">
        <input type="number" min="1" placeholder="adet" data-role="take-input" data-id="${it.id}">
        <button class="take-btn" data-action="take" data-id="${it.id}">Aldım, düş</button>
      </div>
    </div>`;
      }).join('');
    }

    function escapeHtml(s) {
      return s.replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
    }

    document.getElementById('add-btn').addEventListener('click', async () => {
      const nameEl = document.getElementById('new-name');
      const qtyEl = document.getElementById('new-qty');
      const minEl = document.getElementById('new-min');
      const name = nameEl.value.trim();
      const qty = parseInt(qtyEl.value, 10);
      const min = minEl.value.trim() === '' ? null : parseInt(minEl.value, 10);

      if (!name) {toast('Ürün adı gir'); nameEl.focus(); return;}
      if (isNaN(qty) || qty < 0) {toast('Geçerli bir adet gir'); qtyEl.focus(); return;}

      items.push({id: uid(), name, qty, min: (min != null && !isNaN(min)) ? min : null});
      nameEl.value = ''; qtyEl.value = ''; minEl.value = '';
      render();
      await saveItems();
      toast(name + ' eklendi');
      nameEl.focus();
    });

    document.getElementById('search').addEventListener('input', render);

    document.getElementById('list').addEventListener('click', async (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      const item = items.find(i => i.id === id);
      if (!item) return;

      if (action === 'delete') {
        if (!confirm(item.name + ' silinsin mi?')) return;
        items = items.filter(i => i.id !== id);
        render();
        await saveItems();
        toast('Silindi');
      }

      if (action === 'take') {
        const input = document.querySelector(`input[data-role="take-input"][data-id="${id}"]`);
        const amount = parseInt(input.value, 10);
        if (isNaN(amount) || amount <= 0) {toast('Kaç adet aldığını gir'); input.focus(); return;}
        if (amount > item.qty) {
          if (!confirm(`Depoda sadece ${item.qty} tane var. Yine de ${amount} düşülsün mü?`)) return;
        }
        item.qty = Math.max(0, item.qty - amount);
        render();
        await saveItems();
        toast(`${item.name}: ${amount} düşüldü, kalan ${item.qty}`);
      }
    });

    // Enter tuşuyla ekleme
    ['new-name', 'new-qty', 'new-min'].forEach(id => {
      document.getElementById(id).addEventListener('keydown', (e) => {
        if (e.key === 'Enter') document.getElementById('add-btn').click();
      });
    });

    loadItems();