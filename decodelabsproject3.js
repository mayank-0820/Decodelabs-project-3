// ══════════════════════════════════════════
//  FIREBASE INIT
// ══════════════════════════════════════════
const firebaseConfig = {
  apiKey: "AIzaSyBRQTfR55yyeYd1J9Dd1a-vDCMOmTYUVY0",
  authDomain: "decodelabsproject3.firebaseapp.com",
  databaseURL: "https://decodelabsproject3-default-rtdb.firebaseio.com",
  projectId: "decodelabsproject3",
  storageBucket: "decodelabsproject3.firebasestorage.app",
  messagingSenderId: "584496832513",
  appId: "1:584496832513:web:b1aa193e43f9593b3aa000"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.database();

// ══════════════════════════════════════════
//  LOCAL CACHE (for display/filtering)
// ══════════════════════════════════════════
let cache = { users: {}, products: {}, orders: {} };
let logs = [];

// ══════════════════════════════════════════
//  CONNECTION STATUS
// ══════════════════════════════════════════
db.ref('.info/connected').on('value', snap => {
  const connected = snap.val();
  document.getElementById('conn-dot').className = 'status-dot' + (connected ? ' connected' : '');
  document.getElementById('conn-label').textContent = connected ? 'Firebase Connected' : 'Disconnected';
  if(connected) showToast('🔥 Firebase connected!', 'info');
});

// ══════════════════════════════════════════
//  REAL-TIME LISTENERS
// ══════════════════════════════════════════
db.ref('users').on('value', snap => {
  cache.users = snap.val() || {};
  updateStats();
  if(document.getElementById('page-users').classList.contains('active')) renderUsers();
  addLog('GET', '/users', 'real-time sync', 200);
});

db.ref('products').on('value', snap => {
  cache.products = snap.val() || {};
  updateStats();
  if(document.getElementById('page-products').classList.contains('active')) renderProducts();
  addLog('GET', '/products', 'real-time sync', 200);
});

db.ref('orders').on('value', snap => {
  cache.orders = snap.val() || {};
  updateStats();
  if(document.getElementById('page-orders').classList.contains('active')) renderOrders();
  addLog('GET', '/orders', 'real-time sync', 200);
});

// ══════════════════════════════════════════
//  STATS
// ══════════════════════════════════════════
function updateStats() {
  const uc = Object.keys(cache.users).length;
  const pc = Object.keys(cache.products).length;
  const oc = Object.keys(cache.orders).length;
  document.getElementById('stat-users').textContent = uc;
  document.getElementById('stat-products').textContent = pc;
  document.getElementById('stat-orders').textContent = oc;
  document.getElementById('stat-logs').textContent = logs.length;
  document.getElementById('user-count-nav').textContent = uc;
  document.getElementById('prod-count-nav').textContent = pc;
  document.getElementById('order-count-nav').textContent = oc;
  document.getElementById('log-count-nav').textContent = logs.length;
  if(document.getElementById('fb-user-count')) {
    document.getElementById('fb-user-count').textContent = uc + ' records';
    document.getElementById('fb-prod-count').textContent = pc + ' records';
    document.getElementById('fb-order-count').textContent = oc + ' records';
  }
}

// ══════════════════════════════════════════
//  LOG
// ══════════════════════════════════════════
function addLog(method, path, status, code) {
  const skip = ['real-time sync'];
  const entry = { method: method.toUpperCase(), path: '🔥 ' + path, status, code, time: new Date().toLocaleTimeString() };
  logs.unshift(entry);
  if(logs.length > 100) logs.pop();
  document.getElementById('stat-logs').textContent = logs.length;
  document.getElementById('log-count-nav').textContent = logs.length;
  renderRecentLog();
  if(document.getElementById('page-logs').classList.contains('active')) renderLogs();
}

function renderLogs() {
  const el = document.getElementById('full-log');
  if(logs.length === 0) { el.innerHTML = '<div style="color:var(--text3);font-family:var(--mono);font-size:12px">No requests yet.</div>'; return; }
  el.innerHTML = logs.map(l => `<div class="log-entry">
    <span class="log-time">${l.time}</span>
    <span class="log-method ${l.method}">${l.method}</span>
    <span class="log-path">${l.path}</span>
    <span class="log-status ${l.code < 300 ? 'ok':'err'}">${l.code} ${l.status}</span>
  </div>`).join('');
}

function renderRecentLog() {
  const el = document.getElementById('recent-log');
  const recent = logs.filter(l => l.status !== 'real-time sync').slice(0, 5);
  if(recent.length === 0) { el.innerHTML = '<div style="color:var(--text3)">No activity yet.</div>'; return; }
  el.innerHTML = recent.map(l => `<div style="display:flex;gap:8px;align-items:center">
    <span class="log-method ${l.method}" style="font-size:11px;font-weight:700;font-family:var(--mono)">${l.method}</span>
    <span style="color:var(--text2);font-size:12px">${l.path}</span>
    <span style="margin-left:auto;font-size:11px;color:${l.code<300?'var(--accent)':'var(--danger)'}">${l.code}</span>
  </div>`).join('');
}

function clearLogs() { logs = []; renderLogs(); updateStats(); showToast('Logs cleared', 'success'); }

// ══════════════════════════════════════════
//  NAVIGATION
// ══════════════════════════════════════════
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-'+name).classList.add('active');
  event && event.currentTarget && event.currentTarget.classList.add('active');
  if(name === 'users') renderUsers();
  if(name === 'products') renderProducts();
  if(name === 'orders') renderOrders();
  if(name === 'logs') renderLogs();
}

// ══════════════════════════════════════════
//  RENDER TABLES
// ══════════════════════════════════════════
function renderUsers() {
  const search = document.getElementById('user-search').value.toLowerCase();
  const role = document.getElementById('user-role-filter').value;
  const tbody = document.getElementById('users-tbody');
  let rows = Object.entries(cache.users).filter(([k,u]) =>
    (!search || u.name.toLowerCase().includes(search) || u.email.toLowerCase().includes(search)) &&
    (!role || u.role === role)
  );
  if(rows.length === 0) { tbody.innerHTML = '<tr><td colspan="6" class="loading-row">No users found</td></tr>'; return; }
  tbody.innerHTML = rows.map(([key, u]) => `<tr>
    <td class="td-mono" style="color:var(--firebase);font-size:10px">${key}</td>
    <td style="font-weight:600">${u.name}</td>
    <td class="td-mono" style="color:var(--accent2)">${u.email}</td>
    <td><span class="badge ${u.role==='admin'?'badge-purple':'badge-green'}">${u.role}</span></td>
    <td class="td-mono" style="color:var(--text3);font-size:11px">${u.created_at||''}</td>
    <td>
      <button class="btn btn-secondary btn-xs" onclick="editUser('${key}')">Edit</button>
      <button class="btn btn-danger btn-xs" style="margin-left:4px" onclick="deleteUser('${key}')">Del</button>
    </td>
  </tr>`).join('');
}

function filterUsers() { renderUsers(); }

function renderProducts() {
  const search = document.getElementById('prod-search').value.toLowerCase();
  const cat = document.getElementById('prod-cat-filter').value;
  const cats = [...new Set(Object.values(cache.products).map(p => p.category).filter(Boolean))];
  const cf = document.getElementById('prod-cat-filter');
  const cur = cf.value;
  cf.innerHTML = '<option value="">All Categories</option>' + cats.map(c => `<option value="${c}"${c===cur?' selected':''}>${c}</option>`).join('');
  const tbody = document.getElementById('products-tbody');
  let rows = Object.entries(cache.products).filter(([k,p]) =>
    (!search || p.name.toLowerCase().includes(search)) && (!cat || p.category === cat)
  );
  if(rows.length === 0) { tbody.innerHTML = '<tr><td colspan="7" class="loading-row">No products found</td></tr>'; return; }
  tbody.innerHTML = rows.map(([key, p]) => `<tr>
    <td class="td-mono" style="color:var(--firebase);font-size:10px">${key}</td>
    <td style="font-weight:600">${p.name}</td>
    <td class="td-mono" style="color:var(--accent)">₹${Number(p.price).toLocaleString()}</td>
    <td><span class="badge ${p.stock>20?'badge-green':p.stock>5?'badge-amber':'badge-red'}">${p.stock}</span></td>
    <td><span class="badge badge-cyan">${p.category}</span></td>
    <td class="td-mono" style="color:var(--text3);font-size:11px">${p.created_at||''}</td>
    <td>
      <button class="btn btn-secondary btn-xs" onclick="editProduct('${key}')">Edit</button>
      <button class="btn btn-danger btn-xs" style="margin-left:4px" onclick="deleteProduct('${key}')">Del</button>
    </td>
  </tr>`).join('');
}

function filterProducts() { renderProducts(); }

function renderOrders() {
  const statusFilter = document.getElementById('order-status-filter').value;
  const tbody = document.getElementById('orders-tbody');
  const statusColors = { pending:'badge-amber', shipped:'badge-cyan', delivered:'badge-green', cancelled:'badge-red' };
  let rows = Object.entries(cache.orders).filter(([k,o]) => !statusFilter || o.status === statusFilter);
  if(rows.length === 0) { tbody.innerHTML = '<tr><td colspan="8" class="loading-row">No orders found</td></tr>'; return; }
  tbody.innerHTML = rows.map(([key, o]) => {
    const user = cache.users[o.user_id];
    const prod = cache.products[o.product_id];
    return `<tr>
      <td class="td-mono" style="color:var(--firebase);font-size:10px">${key}</td>
      <td style="font-weight:600">${user ? user.name : '<span style="color:var(--danger)">Deleted</span>'}</td>
      <td>${prod ? prod.name : '<span style="color:var(--danger)">Deleted</span>'}</td>
      <td class="td-mono">${o.quantity}</td>
      <td class="td-mono" style="color:var(--accent)">₹${Number(o.total_price).toLocaleString()}</td>
      <td><span class="badge ${statusColors[o.status]||'badge-amber'}">${o.status}</span></td>
      <td class="td-mono" style="color:var(--text3);font-size:11px">${o.created_at||''}</td>
      <td>
        <button class="btn btn-secondary btn-xs" onclick="editOrder('${key}')">Edit</button>
        <button class="btn btn-danger btn-xs" style="margin-left:4px" onclick="deleteOrder('${key}')">Del</button>
      </td>
    </tr>`;
  }).join('');
}

function filterOrders() { renderOrders(); }

// ══════════════════════════════════════════
//  MODALS
// ══════════════════════════════════════════
function openModal(type) {
  document.getElementById('modal-'+type).classList.add('open');
  if(type === 'order') populateOrderDropdowns();
}
function closeModal(type) {
  document.getElementById('modal-'+type).classList.remove('open');
  clearForm(type);
}
function clearForm(type) {
  if(type==='user') { ['user-edit-id','user-name','user-email'].forEach(id => document.getElementById(id).value=''); document.getElementById('user-role').value='user'; document.getElementById('modal-user-title').textContent='Add User'; }
  if(type==='product') { ['product-edit-id','product-name','product-price','product-stock','product-category'].forEach(id => document.getElementById(id).value=''); document.getElementById('modal-product-title').textContent='Add Product'; }
  if(type==='order') { document.getElementById('order-edit-id').value=''; document.getElementById('order-quantity').value=1; document.getElementById('order-total').value=''; document.getElementById('order-status').value='pending'; document.getElementById('modal-order-title').textContent='New Order'; }
}

// ══════════════════════════════════════════
//  USERS CRUD → FIREBASE
// ══════════════════════════════════════════
async function saveUser() {
  const editId = document.getElementById('user-edit-id').value;
  const name = document.getElementById('user-name').value.trim();
  const email = document.getElementById('user-email').value.trim();
  const role = document.getElementById('user-role').value;
  if(!name || !email) { showToast('Name and email are required', 'error'); return; }
  if(!email.includes('@')) { showToast('Invalid email format', 'error'); return; }
  // UNIQUE check
  const duplicate = Object.entries(cache.users).find(([k,u]) => u.email === email && k !== editId);
  if(duplicate) { showToast('Email already exists (UNIQUE)', 'error'); return; }
  try {
    if(editId) {
      await db.ref('users/' + editId).update({ name, email, role });
      addLog('PUT', '/users/' + editId, 'OK', 200);
      showToast('User updated in Firebase ✓', 'success');
    } else {
      await db.ref('users').push({ name, email, role, created_at: new Date().toLocaleString('en-IN') });
      addLog('POST', '/users', 'Created', 201);
      showToast('User saved to Firebase ✓', 'success');
    }
    closeModal('user');
  } catch(e) { showToast('Firebase error: ' + e.message, 'error'); }
}

function editUser(key) {
  const u = cache.users[key];
  document.getElementById('user-edit-id').value = key;
  document.getElementById('user-name').value = u.name;
  document.getElementById('user-email').value = u.email;
  document.getElementById('user-role').value = u.role;
  document.getElementById('modal-user-title').textContent = 'Edit User';
  addLog('GET', '/users/' + key, 'OK', 200);
  openModal('user');
}

async function deleteUser(key) {
  if(!confirm('Delete this user from Firebase?')) return;
  try {
    await db.ref('users/' + key).remove();
    addLog('DELETE', '/users/' + key, 'No Content', 204);
    showToast('User deleted from Firebase ✓', 'success');
  } catch(e) { showToast('Error: ' + e.message, 'error'); }
}

// ══════════════════════════════════════════
//  PRODUCTS CRUD → FIREBASE
// ══════════════════════════════════════════
async function saveProduct() {
  const editId = document.getElementById('product-edit-id').value;
  const name = document.getElementById('product-name').value.trim();
  const price = parseFloat(document.getElementById('product-price').value);
  const stock = parseInt(document.getElementById('product-stock').value);
  const category = document.getElementById('product-category').value.trim();
  if(!name || isNaN(price) || isNaN(stock) || !category) { showToast('All fields required (NOT NULL)', 'error'); return; }
  if(price < 0) { showToast('Price must be >= 0 (CHECK)', 'error'); return; }
  if(stock < 0) { showToast('Stock must be >= 0 (CHECK)', 'error'); return; }
  try {
    if(editId) {
      await db.ref('products/' + editId).update({ name, price, stock, category });
      addLog('PUT', '/products/' + editId, 'OK', 200);
      showToast('Product updated in Firebase ✓', 'success');
    } else {
      await db.ref('products').push({ name, price, stock, category, created_at: new Date().toLocaleString('en-IN') });
      addLog('POST', '/products', 'Created', 201);
      showToast('Product saved to Firebase ✓', 'success');
    }
    closeModal('product');
  } catch(e) { showToast('Firebase error: ' + e.message, 'error'); }
}

function editProduct(key) {
  const p = cache.products[key];
  document.getElementById('product-edit-id').value = key;
  document.getElementById('product-name').value = p.name;
  document.getElementById('product-price').value = p.price;
  document.getElementById('product-stock').value = p.stock;
  document.getElementById('product-category').value = p.category;
  document.getElementById('modal-product-title').textContent = 'Edit Product';
  addLog('GET', '/products/' + key, 'OK', 200);
  openModal('product');
}

async function deleteProduct(key) {
  if(!confirm('Delete this product from Firebase?')) return;
  try {
    await db.ref('products/' + key).remove();
    addLog('DELETE', '/products/' + key, 'No Content', 204);
    showToast('Product deleted from Firebase ✓', 'success');
  } catch(e) { showToast('Error: ' + e.message, 'error'); }
}

// ══════════════════════════════════════════
//  ORDERS CRUD → FIREBASE
// ══════════════════════════════════════════
function populateOrderDropdowns() {
  const us = document.getElementById('order-user-id');
  const ps = document.getElementById('order-product-id');
  const uKeys = Object.keys(cache.users);
  const pKeys = Object.keys(cache.products);
  us.innerHTML = uKeys.length === 0 ? '<option>No users – add one first</option>' :
    uKeys.map(k => `<option value="${k}">${cache.users[k].name}</option>`).join('');
  ps.innerHTML = pKeys.length === 0 ? '<option>No products – add one first</option>' :
    pKeys.map(k => `<option value="${k}" data-price="${cache.products[k].price}">${cache.products[k].name} (₹${Number(cache.products[k].price).toLocaleString()})</option>`).join('');
  calcOrderTotal();
}

function calcOrderTotal() {
  const ps = document.getElementById('order-product-id');
  const qty = parseInt(document.getElementById('order-quantity').value) || 1;
  if(ps.options.length && ps.selectedOptions[0]) {
    const price = parseFloat(ps.selectedOptions[0].dataset.price) || 0;
    document.getElementById('order-total').value = '₹' + (price * qty).toLocaleString();
  }
}

async function saveOrder() {
  const editId = document.getElementById('order-edit-id').value;
  const userId = document.getElementById('order-user-id').value;
  const productId = document.getElementById('order-product-id').value;
  const qty = parseInt(document.getElementById('order-quantity').value);
  const status = document.getElementById('order-status').value;
  if(!userId || !productId || qty < 1) { showToast('All fields required. Qty > 0', 'error'); return; }
  const prod = cache.products[productId];
  const total = prod ? prod.price * qty : 0;
  try {
    if(editId) {
      await db.ref('orders/' + editId).update({ user_id: userId, product_id: productId, quantity: qty, total_price: total, status });
      addLog('PUT', '/orders/' + editId, 'OK', 200);
      showToast('Order updated in Firebase ✓', 'success');
    } else {
      await db.ref('orders').push({ user_id: userId, product_id: productId, quantity: qty, total_price: total, status, created_at: new Date().toLocaleString('en-IN') });
      addLog('POST', '/orders', 'Created', 201);
      showToast('Order saved to Firebase ✓', 'success');
    }
    closeModal('order');
  } catch(e) { showToast('Firebase error: ' + e.message, 'error'); }
}

function editOrder(key) {
  const o = cache.orders[key];
  populateOrderDropdowns();
  document.getElementById('order-edit-id').value = key;
  document.getElementById('order-user-id').value = o.user_id;
  document.getElementById('order-product-id').value = o.product_id;
  document.getElementById('order-quantity').value = o.quantity;
  document.getElementById('order-status').value = o.status;
  document.getElementById('modal-order-title').textContent = 'Edit Order';
  addLog('GET', '/orders/' + key, 'OK', 200);
  calcOrderTotal();
  openModal('order');
}

async function deleteOrder(key) {
  if(!confirm('Delete this order from Firebase?')) return;
  try {
    await db.ref('orders/' + key).remove();
    addLog('DELETE', '/orders/' + key, 'No Content', 204);
    showToast('Order deleted from Firebase ✓', 'success');
  } catch(e) { showToast('Error: ' + e.message, 'error'); }
}

// ══════════════════════════════════════════
//  SEED DATA
// ══════════════════════════════════════════
async function seedFirebase() {
  if(!confirm('Seed sample data into Firebase? This will add demo users, products, and orders.')) return;
  showToast('Seeding Firebase...', 'info');
  try {
    const u1 = await db.ref('users').push({ name:'Alice Sharma', email:'alice@decodelabs.tech', role:'admin', created_at: new Date().toLocaleString('en-IN') });
    const u2 = await db.ref('users').push({ name:'Bob Kumar', email:'bob@gmail.com', role:'user', created_at: new Date().toLocaleString('en-IN') });
    const p1 = await db.ref('products').push({ name:'MacBook Pro M3', price:159999, stock:12, category:'Electronics', created_at: new Date().toLocaleString('en-IN') });
    const p2 = await db.ref('products').push({ name:'Clean Code Book', price:899, stock:85, category:'Books', created_at: new Date().toLocaleString('en-IN') });
    await db.ref('orders').push({ user_id: u1.key, product_id: p2.key, quantity:2, total_price:1798, status:'delivered', created_at: new Date().toLocaleString('en-IN') });
    await db.ref('orders').push({ user_id: u2.key, product_id: p1.key, quantity:1, total_price:159999, status:'shipped', created_at: new Date().toLocaleString('en-IN') });
    showToast('Sample data seeded to Firebase ✓', 'success');
  } catch(e) { showToast('Seed error: ' + e.message, 'error'); }
}

// ══════════════════════════════════════════
//  SNAPSHOT VIEWER
// ══════════════════════════════════════════
async function fetchSnapshot() {
  const el = document.getElementById('snapshot-view');
  el.textContent = 'Fetching from Firebase...';
  try {
    const snap = await db.ref('/').get();
    el.textContent = JSON.stringify(snap.val(), null, 2);
  } catch(e) { el.textContent = 'Error: ' + e.message; }
}

// ══════════════════════════════════════════
//  TOAST
// ══════════════════════════════════════════
function showToast(msg, type) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'show ' + (type || 'success');
  clearTimeout(window._tt);
  window._tt = setTimeout(() => t.className = '', 3500);
}