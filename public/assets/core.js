(function () {
  const C = window.EVRON_CONFIG || {};
  const KEYS = {
    orders: 'evron_v3_demo_orders',
    expenses: 'evron_v3_demo_expenses',
    settings: 'evron_v3_demo_settings',
    cart: 'evron_v3_cart'
  };
  const money = (value) => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(Number(value || 0));
  const dateTime = (value) => {
    try { return new Date(value).toLocaleString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch { return '—'; }
  };
  const dateOnly = (value) => {
    try { return new Date(value).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' }); }
    catch { return '—'; }
  };
  const read = (key, fallback) => {
    try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
    catch { return fallback; }
  };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const statusNames = {
    new: 'Yeni sipariş', awaiting_payment: 'Ödeme bekleniyor', confirmed: 'Onaylandı',
    preparing: 'Hazırlanıyor', shipped: 'Kargoda', completed: 'Tamamlandı', cancelled: 'İptal'
  };
  const paymentNames = { waiting: 'Bekliyor', paid: 'Ödendi', refunded: 'İade edildi' };
  const statusClass = (status) => ({new:'new', awaiting_payment:'pending', confirmed:'confirmed', preparing:'preparing', shipped:'shipped', completed:'done', cancelled:'cancelled'}[status] || 'new');

  function makeSeedOrders() {
    const now = Date.now();
    const demo = [
      ['EV-D-26001', 'Örnek Müşteri 01', 1, 6490, 'paid', 'completed', 20],
      ['EV-D-26002', 'Örnek Müşteri 02', 2, 6490, 'waiting', 'new', 14],
      ['EV-D-26003', 'Örnek Müşteri 03', 1, 6490, 'paid', 'shipped', 11],
      ['EV-D-26004', 'Örnek Müşteri 04', 3, 6490, 'waiting', 'confirmed', 8],
      ['EV-D-26005', 'Örnek Müşteri 05', 1, 6490, 'paid', 'preparing', 4]
    ];
    return demo.map((item, i) => ({
      id: `demo-${i + 1}`, order_no: item[0], created_at: new Date(now - item[6] * 86400000).toISOString(),
      order_type: 'retail', product_id: C.PRODUCT?.id || 'evron-night-hawk', product_name: C.PRODUCT?.name || 'EVRON NIGHT HAWK',
      quantity: item[2], customer_name: item[1], phone: '05XX XXX XX XX', email: '', company: '', shipping_address: 'Örnek adres · Bursa', customer_note: 'Bu kayıt yalnızca panel tasarımını göstermek içindir.',
      unit_price: item[3], unit_cost: 4750, shipping_fee: 0, shipping_cost: 0, packaging_cost: 0, discount_total: 0,
      subtotal: item[2] * item[3], total: item[2] * item[3], amount_paid: item[4] === 'paid' ? item[2] * item[3] : 0,
      payment_method: 'bank_transfer', payment_status: item[4], status: item[5], is_test: true
    }));
  }
  function getOrders() {
    let orders = read(KEYS.orders, null);
    if (!Array.isArray(orders)) { orders = makeSeedOrders(); write(KEYS.orders, orders); }
    return orders;
  }
  function saveOrders(orders) { write(KEYS.orders, orders); }
  function getExpenses() {
    let expenses = read(KEYS.expenses, null);
    if (!Array.isArray(expenses)) {
      expenses = [
        { id:'demo-exp-1', created_at:new Date(Date.now() - 9 * 86400000).toISOString(), category:'Prototip', note:'Örnek prototip gideri', amount:2800 },
        { id:'demo-exp-2', created_at:new Date(Date.now() - 3 * 86400000).toISOString(), category:'Paketleme', note:'Örnek ambalaj gideri', amount:650 }
      ];
      write(KEYS.expenses, expenses);
    }
    return expenses;
  }
  function saveExpenses(expenses) { write(KEYS.expenses, expenses); }
  function getSettings() {
    return read(KEYS.settings, {
      price: Number(C.PRODUCT?.price || 6999),
      unitCost: Number(C.PRODUCT?.unitCost || 4750),
      shippingFee: Number(C.PRODUCT?.shippingFee || 0),
      packagingCost: Number(C.PRODUCT?.packagingCost || 0),
      productName: C.PRODUCT?.name || 'EVRON NIGHT HAWK',
      bankName: C.BANK_TRANSFER?.bankName || '',
      accountHolder: C.BANK_TRANSFER?.accountHolder || '',
      iban: C.BANK_TRANSFER?.iban || ''
    });
  }
  function saveSettings(settings) { write(KEYS.settings, settings); }
  function getCart() { const cart = read(KEYS.cart, []); return Array.isArray(cart) ? cart : []; }
  function saveCart(cart) { write(KEYS.cart, cart); }
  function calcOrderProfit(order) {
    return (Number(order.total || 0) - Number(order.unit_cost || 0) * Number(order.quantity || 0)
      - Number(order.shipping_cost || 0) - Number(order.packaging_cost || 0) - Number(order.discount_total || 0));
  }
  function isExcluded(order) { return order.status === 'cancelled'; }
  function newOrderNo() {
    const d = new Date();
    const yy = String(d.getFullYear()).slice(-2);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
    return `EV-D-${yy}${mm}-${rand}`;
  }
  window.EVRON = {
    config: C, keys: KEYS, money, dateTime, dateOnly, read, write, esc,
    statusNames, paymentNames, statusClass,
    getOrders, saveOrders, getExpenses, saveExpenses, getSettings, saveSettings,
    getCart, saveCart, calcOrderProfit, isExcluded, newOrderNo
  };
})();
