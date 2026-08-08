(() => {
  'use strict';

  const SUPABASE_URL = 'https://ibrmvmlgxmkwkmevwttg.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_upTQ5vs7Qk-OwQaY0xCoNA_21fpJMBs';
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const money = n => new Intl.NumberFormat('en-NZ', { style: 'currency', currency: 'NZD' }).format(Number(n || 0));
  const esc = (v = '') => String(v).replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
  const fmtDateTime = iso => iso ? new Intl.DateTimeFormat('en-NZ', { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso)) : '—';
  const fmtAgo = iso => {
    if (!iso) return '';
    const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (seconds < 60) return 'now';
    if (seconds < 3600) return Math.floor(seconds / 60) + 'm ago';
    if (seconds < 86400) return Math.floor(seconds / 3600) + 'h ago';
    return Math.floor(seconds / 86400) + 'd ago';
  };
  const initials = name => String(name || '').split(/\s+/).filter(Boolean).slice(0, 2).map(v => v[0]).join('').toUpperCase() || 'GS';

  const ICONS = {
    home:'<path d="M3.7 10.5 12 3.8l8.3 6.7"/><path d="M5.5 9.7v9.1a1.4 1.4 0 0 0 1.4 1.4h10.2a1.4 1.4 0 0 0 1.4-1.4V9.7"/><path d="M9.5 20.2v-6h5v6"/>',
    basket:'<path d="M4.2 9.2h15.6l-1.35 9.05a1.7 1.7 0 0 1-1.68 1.45H7.23a1.7 1.7 0 0 1-1.68-1.45L4.2 9.2Z"/><path d="m8.25 9.2 3.75-5.1 3.75 5.1"/><path d="M9.2 13.2v2.7M14.8 13.2v2.7"/>',
    chat:'<path d="M12 4.75c-4.56 0-8.25 3.18-8.25 7.1 0 2.1 1.06 4 2.74 5.3L5.2 20.2l4.25-1.35c.8.2 1.66.3 2.55.3 4.56 0 8.25-3.18 8.25-7.1S16.56 4.75 12 4.75Z"/><path d="M8.9 11.95h.01M12 11.95h.01M15.1 11.95h.01"/>',
    settings:'<circle cx="12" cy="12" r="3.1"/><path d="M19.3 13.6a7.7 7.7 0 0 0 .05-3.15l2-1.55-2-3.45-2.45 1a7.4 7.4 0 0 0-2.75-1.6L13.8 2h-4l-.35 2.85A7.4 7.4 0 0 0 6.7 6.45l-2.45-1-2 3.45 2 1.55a7.7 7.7 0 0 0 .05 3.15l-2 1.55 2 3.45 2.45-1a7.4 7.4 0 0 0 2.7 1.55L9.8 22h4l.35-2.85a7.4 7.4 0 0 0 2.7-1.55l2.45 1 2-3.45-2-1.55Z"/>',
    plus:'<path d="M12 6v12M6 12h12"/>',
    x:'<path d="m6 6 12 12M18 6 6 18"/>',
    send:'<path d="m21 3-7.7 18-3.2-7.1L3 10.7 21 3Z"/><path d="m10.1 13.9 4.25-4.25"/>',
    list:'<path d="M8.5 6h11M8.5 12h11M8.5 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    share:'<circle cx="18" cy="5" r="2.3"/><circle cx="6" cy="12" r="2.3"/><circle cx="18" cy="19" r="2.3"/><path d="m8.05 10.85 7.9-4.7M8.05 13.15l7.9 4.7"/>',
    check:'<path d="m6.2 12.3 3.35 3.4 8.15-8.05"/>',
    checkCircle:'<circle cx="12" cy="12" r="8.5"/><path d="m8.2 12.25 2.2 2.25 5.2-5.15"/>',
    message:'<path d="M12 4.75c-4.56 0-8.25 3.18-8.25 7.1 0 2.1 1.06 4 2.74 5.3L5.2 20.2l4.25-1.35c.8.2 1.66.3 2.55.3 4.56 0 8.25-3.18 8.25-7.1S16.56 4.75 12 4.75Z"/><path d="M8.9 11.95h6.2"/><path d="M8.9 9.4h4.4"/>',
    edit:'<path d="M3 21h3.6L18.2 9.4l-3.6-3.6L3 17.4V21Z"/><path d="m13.5 6.9 3.6 3.6"/>',
    bag:'<path d="M6.5 8.5h11l-.8 11H7.3l-.8-11Z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/>',
    user:'<circle cx="12" cy="8" r="3"/><path d="M5.5 20a6.5 6.5 0 0 1 13 0"/>',
    closeList:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 2.7 2.7L16.5 9"/>',
    reopen:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    eye:'<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.75"/>',
    image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-4.5-4.5L8 19"/>',
    trash:'<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="m6 7 1 13h10l1-13"/><path d="M10 11v5M14 11v5"/>',
    search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
    login:'<path d="M14 4h5v16h-5"/><path d="M10 8l4 4-4 4M14 12H4"/>',
    userPlus:'<circle cx="9" cy="8" r="3"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0M18 8v6M15 11h6"/>',
    logout:'<path d="M10 4H5v16h5"/><path d="m14 8 4 4-4 4M18 12H8"/>',
    copy:'<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    link:'<path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.2 1.2"/><path d="M14 11a5 5 0 0 0-7.1 0l-2 2A5 5 0 0 0 12 20.1l1.2-1.2"/>'
  };
  const icon = (name, cls = 'app-icon') => `<span class="${cls}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.bag}</svg></span>`;
  function hydrateIcons(root = document) {
    root.querySelectorAll('[data-icon]').forEach(el => {
      const name = el.dataset.icon;
      el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.bag}</svg>`;
      el.classList.add('app-icon');
    });
  }

  const state = {
    session: null,
    authUser: null,
    profile: null,
    users: new Map(),
    lists: [],
    activity: [],
    personalChats: [],
    selectedListId: null,
    chatListId: null,
    personalChatId: null,
    groceryMode: 'active',
    chatMode: 'grocery',
    historyDetailOpenId: null,
    realtimeChannel: null,
    loadSeq: 0,
    joinHandled: false
  };

  const currentUserId = () => state.authUser?.id || null;
  const currentUserCode = () => state.profile?.user_code || '';
  const currentName = () => state.profile?.display_name || 'User';
  const getList = id => state.lists.find(l => l.id === id);
  const getPersonalChat = id => state.personalChats.find(c => c.id === id);
  const isCreator = list => !!list && list.creatorUserId === currentUserId();
  const userForId = id => state.users.get(id) || (id === currentUserId() ? {
    id,
    userId: id,
    code: currentUserCode(),
    name: currentName(),
    photo: state.profile ? avatarUrl(state.profile.avatar_path) : null
  } : null);

  function avatarUrl(path) {
    if (!path) return null;
    if (/^https?:\/\//i.test(path)) return path;
    return db.storage.from('avatars').getPublicUrl(path).data.publicUrl;
  }

  function toast(message) {
    const el = $('#toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove('show'), 2300);
  }

  function friendlyError(error, fallback = 'Something went wrong') {
    const msg = error?.message || fallback;
    if (/Invalid login credentials/i.test(msg)) return 'Incorrect email or password';
    if (/User already registered/i.test(msg)) return 'An account already exists for this email';
    if (/Email not confirmed/i.test(msg)) return 'Confirm your email first, then log in';
    if (/duplicate key/i.test(msg)) return 'That value is already in use';
    if (/not found or already closed/i.test(msg)) return 'List not found or already closed';
    if (/Could not find the function|schema cache/i.test(msg)) return 'Supabase setup is incomplete. Run final_schema.sql in the Supabase SQL Editor.';
    if (/relation .* does not exist|does not exist/i.test(msg)) return 'A Supabase table or function is missing. Run final_schema.sql.';
    if (/row-level security|violates row-level security|permission denied/i.test(msg)) return 'Supabase permission setup needs repair. Re-run final_schema.sql.';
    return msg;
  }

  function openModal(html, locked = false) {
    $('#modal').innerHTML = html;
    $('#modal').dataset.locked = locked ? 'true' : 'false';
    hydrateIcons($('#modal'));
    $('#modalBackdrop').classList.add('open');
  }
  function closeModal(force = false) {
    if ($('#modal').dataset.locked === 'true' && !force) return;
    $('#modalBackdrop').classList.remove('open');
    $('#modal').dataset.locked = 'false';
  }

  function totals(list) {
    const items = list?.items || [];
    const bought = items.filter(i => i.status === 'bought');
    return {
      total: items.length,
      bought: bought.length,
      left: items.length - bought.length,
      expected: items.reduce((s, i) => s + Number(i.expected || 0), 0),
      actual: bought.reduce((s, i) => s + Number(i.actual || 0), 0)
    };
  }

  function buyerTotals(list) {
    const map = new Map();
    (list?.items || []).filter(i => i.status === 'bought' && i.buyerId).forEach(i => {
      const current = map.get(i.buyerId) || { id: i.buyerId, name: i.buyer || 'Buyer', total: 0, count: 0 };
      current.total += Number(i.actual || 0);
      current.count += 1;
      map.set(i.buyerId, current);
    });
    return [...map.values()].sort((a, b) => b.total - a.total);
  }

  function sortedLists(status) {
    return state.lists.filter(l => l.status === status).sort((a, b) => {
      const aDate = status === 'complete' ? (a.completedAt || a.updatedAt) : a.updatedAt;
      const bDate = status === 'complete' ? (b.completedAt || b.updatedAt) : b.updatedAt;
      return new Date(bDate) - new Date(aDate);
    });
  }

  function activityPresentation(row, listName) {
    const actor = row.actorName || 'User';
    const m = row.metadata || {};
    switch (row.action_type) {
      case 'list_created':
        return { type: 'created', text: `Gumawa si ${actor} ng bagong list: ${m.list_name || listName}`, detail: 'Bagong grocery list' };
      case 'member_joined':
        return { type: 'joined', text: `Sumali si ${actor} sa list: ${listName}`, detail: 'Sumali gamit ang reference code' };
      case 'item_added':
        return { type: 'added', text: `Nagdagdag ng item si ${actor}: ${m.item_name || 'Item'}`, detail: `Inaasahan ${money(m.expected_price || 0)}${m.planned_store ? ` · Bilhin sa ${m.planned_store}` : ''}` };
      case 'item_updated':
        return { type: 'updated', text: `Binago ni ${actor} ang ${m.item_name || 'item'}`, detail: 'Na-update ang detalye ng item' };
      case 'item_bought':
        return { type: 'bought', text: `Nabili na ni ${actor} ang ${m.item_name || 'item'}`, detail: `Aktwal ${money(m.actual_price || 0)}${m.actual_store ? ` · ${m.actual_store}` : ''}` };
      case 'item_unbought':
        return { type: 'updated', text: `Binalik ni ${actor} ang ${m.item_name || 'item'} sa hindi pa nabili`, detail: 'Na-clear ang purchase record' };
      case 'list_closed':
        return { type: 'closed', text: `Isinara ni ${actor} ang list: ${m.list_name || listName}`, detail: 'Inilipat sa History' };
      case 'list_reopened':
        return { type: 'reopened', text: `Binuksan ulit ni ${actor} ang list: ${m.list_name || listName}`, detail: 'Binalik sa Active Grocery' };
      case 'message_sent':
        return { type: 'message', text: `Nagpadala ng mensahe si ${actor}`, detail: 'Grocery chat' };
      default:
        return { type: 'updated', text: `May in-update si ${actor} sa list`, detail: '' };
    }
  }

  async function queryData(query) {
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  async function loadAppData({ silent = false } = {}) {
    const seq = ++state.loadSeq;
    if (!currentUserId()) {
      state.profile = null;
      state.users = new Map();
      state.lists = [];
      state.activity = [];
      state.personalChats = [];
      renderAll();
      return;
    }

    try {
      const { error: ensureProfileError } = await db.rpc('ensure_my_profile', {
        p_display_name: state.authUser?.user_metadata?.display_name || null
      });
      if (ensureProfileError) throw ensureProfileError;

      const [profileRows, listRows, memberRows, itemRows, groceryMessageRows, activityRows, privateChatRows, privateMemberRows, privateMessageRows] = await Promise.all([
        queryData(db.from('profiles').select('*')),
        queryData(db.from('grocery_lists').select('*')),
        queryData(db.from('grocery_members').select('*')),
        queryData(db.from('grocery_items').select('*')),
        queryData(db.from('grocery_messages').select('*').order('created_at', { ascending: true })),
        queryData(db.from('activities').select('*').order('created_at', { ascending: false }).limit(200)),
        queryData(db.from('private_chats').select('*').order('updated_at', { ascending: false })),
        queryData(db.from('private_chat_members').select('*')),
        queryData(db.from('private_messages').select('*').order('created_at', { ascending: true }))
      ]);
      if (seq !== state.loadSeq) return;

      const profileMap = new Map();
      profileRows.forEach(p => profileMap.set(p.id, {
        id: p.id,
        userId: p.id,
        code: p.user_code,
        name: p.display_name,
        email: p.id === currentUserId() ? state.authUser?.email : '',
        photo: avatarUrl(p.avatar_path),
        avatarPath: p.avatar_path
      }));
      state.users = profileMap;
      state.profile = profileRows.find(p => p.id === currentUserId()) || null;

      const membersByList = new Map();
      memberRows.forEach(m => {
        if (!membersByList.has(m.list_id)) membersByList.set(m.list_id, []);
        membersByList.get(m.list_id).push(m);
      });
      const itemsByList = new Map();
      itemRows.forEach(i => {
        if (!itemsByList.has(i.list_id)) itemsByList.set(i.list_id, []);
        const buyer = userForId(i.bought_by);
        itemsByList.get(i.list_id).push({
          id: i.id,
          name: i.name,
          qty: i.quantity,
          expected: Number(i.expected_price || 0),
          plannedStore: i.planned_store || '',
          status: i.status,
          actual: i.actual_price == null ? null : Number(i.actual_price),
          purchaseStore: i.actual_store || null,
          buyerId: i.bought_by,
          buyer: buyer?.name || null,
          createdBy: i.created_by,
          createdAt: i.created_at,
          updatedAt: i.updated_at,
          boughtAt: i.bought_at
        });
      });
      const groceryMessagesByList = new Map();
      groceryMessageRows.forEach(m => {
        if (!groceryMessagesByList.has(m.list_id)) groceryMessagesByList.set(m.list_id, []);
        const sender = userForId(m.sender_id);
        groceryMessagesByList.get(m.list_id).push({
          id: m.id,
          senderId: m.sender_id,
          sender: sender?.name || 'User',
          senderPhoto: sender?.photo || null,
          text: m.message,
          createdAt: m.created_at
        });
      });

      state.lists = listRows.map(l => {
        const creator = userForId(l.creator_id);
        return {
          id: l.id,
          reference: l.reference_code,
          creatorUserId: l.creator_id,
          creatorName: creator?.name || 'Creator',
          name: l.name,
          note: l.note || '',
          status: l.status === 'closed' ? 'complete' : 'active',
          createdAt: l.created_at,
          updatedAt: l.updated_at,
          completedAt: l.closed_at,
          members: (membersByList.get(l.id) || []).map(m => m.user_id),
          items: itemsByList.get(l.id) || [],
          messages: groceryMessagesByList.get(l.id) || []
        };
      });

      const listNameMap = new Map(state.lists.map(l => [l.id, l.name]));
      state.activity = activityRows.map(a => {
        const actor = userForId(a.actor_id);
        const p = activityPresentation({ ...a, actorName: actor?.name || 'User' }, listNameMap.get(a.list_id) || 'Grocery');
        return { id: a.id, listId: a.list_id, ...p, createdAt: a.created_at };
      });

      const participantsByChat = new Map();
      privateMemberRows.forEach(m => {
        if (!participantsByChat.has(m.chat_id)) participantsByChat.set(m.chat_id, []);
        participantsByChat.get(m.chat_id).push(m.user_id);
      });
      const privateMessagesByChat = new Map();
      privateMessageRows.forEach(m => {
        if (!privateMessagesByChat.has(m.chat_id)) privateMessagesByChat.set(m.chat_id, []);
        const sender = userForId(m.sender_id);
        privateMessagesByChat.get(m.chat_id).push({
          id: m.id,
          senderId: m.sender_id,
          senderName: sender?.name || 'User',
          senderPhoto: sender?.photo || null,
          text: m.message,
          createdAt: m.created_at
        });
      });
      state.personalChats = privateChatRows.map(c => ({
        id: c.id,
        participants: participantsByChat.get(c.id) || [],
        messages: privateMessagesByChat.get(c.id) || [],
        updatedAt: c.updated_at,
        createdAt: c.created_at
      }));

      renderAll();
    } catch (error) {
      console.error(error);
      if (!silent) toast(friendlyError(error, 'Could not load Growsharies data'));
    }
  }

  function renderHeader() {
    const h = new Date().getHours();
    $('#greeting').textContent = (h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening') + ', ' + (state.profile ? currentName() : 'Guest');
    $('#avatarInitials').textContent = initials(state.profile ? currentName() : 'Growsharies');
    const img = $('#headerAvatarImage');
    const btn = $('#profileShortcut');
    const photo = state.profile ? avatarUrl(state.profile.avatar_path) : null;
    if (photo) {
      img.src = photo;
      btn.classList.add('has-photo');
    } else {
      img.removeAttribute('src');
      btn.classList.remove('has-photo');
    }
  }

  function renderHome() {
    const active = sortedLists('active');
    const items = active.flatMap(l => l.items);
    const left = items.filter(i => i.status !== 'bought').length;
    const expected = items.reduce((s, i) => s + Number(i.expected || 0), 0);
    const actual = items.filter(i => i.status === 'bought').reduce((s, i) => s + Number(i.actual || 0), 0);
    $('#statLists').textContent = active.length;
    $('#statLeft').textContent = left;
    $('#statExpected').textContent = money(expected);
    $('#statActual').textContent = money(actual);
    $('#overviewSub').textContent = active.length ? `${left} item${left === 1 ? '' : 's'} still to buy` : 'Nothing active right now';
    $('#homeLists').innerHTML = active.length ? active.slice(0, 6).map(list => {
      const t = totals(list);
      return `<button class="list-card" data-open-list="${list.id}"><div><div class="list-title">${esc(list.name)}</div><div class="list-meta">Creator ${esc(list.creatorName)} · Created ${fmtDateTime(list.createdAt)} · Updated ${fmtAgo(list.updatedAt)}</div></div><span class="status-pill">${t.left} left</span></button>`;
    }).join('') : `<div class="empty-state"><b>No active grocery lists</b>Create or join a list when you are ready to shop.</div>`;

    const activity = state.activity.slice(0, 6);
    $('#homeActivity').innerHTML = activity.length ? activity.map(a => {
      const activityIcon = a.type === 'bought' ? 'checkCircle' : a.type === 'message' ? 'message' : a.type === 'created' ? 'bag' : a.type === 'closed' ? 'closeList' : a.type === 'reopened' ? 'reopen' : a.type === 'updated' ? 'edit' : a.type === 'joined' ? 'user' : 'plus';
      return `<div class="activity-row"><div class="activity-icon ${esc(a.type)}">${icon(activityIcon)}</div><div><b>${esc(a.text)}</b><small>${esc(getList(a.listId)?.name || 'Grocery')} · ${esc(a.detail || '')}</small></div><div class="activity-time">${fmtAgo(a.createdAt)}</div></div>`;
    }).join('') : `<div class="empty-state"><b>No activity yet</b>Your latest grocery-list activity will appear here.</div>`;
  }

  function renderGrocery() {
    const mode = state.groceryMode === 'history' ? 'history' : 'active';
    $$('#groceryMode button').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
    const status = mode === 'history' ? 'complete' : 'active';
    const lists = sortedLists(status);
    if (!lists.some(l => l.id === state.selectedListId)) state.selectedListId = lists[0]?.id || null;
    $('#listSelect').innerHTML = lists.length ? lists.map(l => `<option value="${l.id}" ${l.id === state.selectedListId ? 'selected' : ''}>${esc(l.name)}</option>`).join('') : `<option value="">${mode === 'active' ? 'No active lists' : 'No history yet'}</option>`;
    const list = getList(state.selectedListId);
    if (!list) {
      $('#groceryContent').innerHTML = `<div class="empty-state"><b>${mode === 'active' ? 'No active grocery lists' : 'No completed grocery lists'}</b>${mode === 'active' ? 'Create or join a list to start shopping.' : 'Closed lists will appear here.'}</div>`;
      return;
    }
    if (mode === 'history') renderHistoryList(list); else renderActiveList(list);
  }

  function renderActiveList(list) {
    const t = totals(list);
    const pct = t.total ? Math.round((t.bought / t.total) * 100) : 0;
    const creator = isCreator(list);
    const items = list.items.slice().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    const buyers = buyerTotals(list);
    $('#groceryContent').innerHTML = `
      <div class="list-header">
        <div class="list-header-top"><div><h2>${esc(list.name)}</h2><div class="creator-line">Created by ${esc(list.creatorName)}${list.note ? ' · ' + esc(list.note) : ''}</div><div class="creator-line">Created ${fmtDateTime(list.createdAt)}</div><div class="ref-badge">REF ${esc(list.reference)}</div></div><span class="role-badge">${creator ? 'Creator' : 'Member'}</span></div>
        <div class="progress-line"><div style="width:${pct}%"></div></div>
        <div class="list-stats">
          <div class="list-stat"><b>${t.total}</b><span>Items</span></div>
          <div class="list-stat"><b>${t.left}</b><span>Left</span></div>
          <div class="list-stat"><b>${money(t.expected)}</b><span>Expected</span></div>
          <div class="list-stat"><b>${money(t.actual)}</b><span>Actual</span></div>
        </div>
      </div>
      <div class="table-card">
        <div class="table-titlebar"><b>Grocery items</b><span>${t.bought} bought · ${t.left} left</span></div>
        <div class="table-head"><div>${icon('checkCircle')}</div><div>Item</div><div>Expected</div><div>Actual</div><div>Buyer / Store</div></div>
        <div>${items.length ? items.map(item => activeRowHtml(item, creator)).join('') : `<div class="empty-state"><b>No items yet</b>Add the first prepared item for this grocery list.</div>`}</div>
        <div class="table-actions ${creator ? '' : 'two'}">
          <button class="primary-btn btn-with-icon" data-action="add-item">${icon('plus','btn-icon')}<span>Add Item</span></button>
          <button class="secondary-btn btn-with-icon" data-action="share-list">${icon('share','btn-icon')}<span>Share</span></button>
          ${creator ? `<button class="danger-btn btn-with-icon" data-action="complete-list">${icon('closeList','btn-icon')}<span>Close List</span></button>` : ''}
        </div>
        <div class="creator-note">${creator ? 'You can add items, edit items, and close the list. Members can also add items and edit the items they created.' : 'You can add items, edit the items you created, and record actual price/store when you buy an item.'}</div>
      </div>
      <div class="buyer-breakdown"><h3>Buyer totals</h3>${buyers.length ? buyers.map(b => `<div class="buyer-row"><span>${esc(b.name)} · ${b.count} item${b.count === 1 ? '' : 's'}</span><b>${money(b.total)}</b></div>`).join('') : `<div class="buyer-row"><span>No purchases yet</span><b>${money(0)}</b></div>`}<div class="buyer-row"><span>Overall actual total</span><b>${money(t.actual)}</b></div></div>`;
  }

  function activeRowHtml(item, creator) {
    const bought = item.status === 'bought';
    const canEdit = creator || item.createdBy === currentUserId();
    return `<div class="table-row ${bought ? 'bought' : ''}">
      <button class="check ${bought ? 'checked' : ''}" data-action="toggle-item" data-item="${item.id}" aria-label="${bought ? 'Bought' : 'Mark as bought'}">${bought ? icon('check','app-icon') : ''}</button>
      <div class="item-cell"><div class="item-name-line"><b>${esc(item.name)}</b>${canEdit ? `<button class="item-edit-btn" data-action="edit-item" data-item="${item.id}" aria-label="Edit ${esc(item.name)}">${icon('edit')}</button>` : ''}</div><small>${esc(item.qty || '1')}</small><small class="planned-store">Buy at ${esc(item.plannedStore || 'Store not set')}</small></div>
      <div class="expected-cell">${money(item.expected)}</div>
      <div class="actual-cell ${bought ? '' : 'empty'}">${bought ? money(item.actual) : '—'}</div>
      <div class="purchase-cell ${bought ? '' : 'empty'}"><b>${bought ? esc(item.buyer || 'Buyer') : '—'}</b><small>${bought ? esc(item.purchaseStore || 'Store not set') : 'Not bought'}</small></div>
    </div>`;
  }

  function renderHistoryList(list) {
    const t = totals(list);
    const creator = isCreator(list);
    const items = list.items.slice().sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const buyers = buyerTotals(list);
    const fullOpen = state.historyDetailOpenId === list.id;
    const rows = items.length ? `<div class="history-head"><div>Item</div><div>Expected</div><div>Actual</div><div>Buyer / Store</div></div>` + items.map(item => {
      const bought = item.status === 'bought';
      return `<div class="history-item"><div><b>${esc(item.name)}</b><small>${esc(item.qty || '1')} · Buy at ${esc(item.plannedStore || 'Store not set')}</small></div><div class="expected">${money(item.expected)}</div><div class="price">${bought ? money(item.actual) : '—'}</div><div class="purchase"><b>${bought ? esc(item.buyer || '—') : 'Not bought'}</b><small>${bought ? esc(item.purchaseStore || 'Store not set') : '—'}</small></div></div>`;
    }).join('') : `<div class="empty-state"><b>No items recorded</b>This completed list has no grocery items.</div>`;
    $('#groceryContent').innerHTML = `
      <div class="history-card">
        <div class="history-summary"><div class="history-summary-top"><div><h2>${esc(list.name)}</h2><p>Created ${fmtDateTime(list.createdAt)} · Completed ${fmtDateTime(list.completedAt || list.updatedAt)} · Creator ${esc(list.creatorName)}</p></div><span class="status-pill complete">Closed</span></div><div class="history-total"><div><span>Expected expense</span><strong>${money(t.expected)}</strong></div><div><span>Actual expense</span><strong>${money(t.actual)}</strong></div></div></div>
        ${fullOpen ? `<div class="history-items">${rows}</div>` : `<div class="history-preview-note">This list is closed. Only a summary is shown here. Tap <b>Open Full View</b> to see all items, buyer details, and the final spending breakdown.</div><div class="history-preview-actions"><button class="secondary-btn btn-with-icon" data-action="toggle-history-view">${icon('eye','btn-icon')}<span>Open Full View</span></button></div>`}
        ${creator ? `<div class="history-actions"><button class="secondary-btn btn-with-icon" data-action="reopen-list">${icon('reopen','btn-icon')}<span>Reopen List</span></button></div>` : ''}
      </div>
      ${fullOpen && buyers.length ? `<div class="buyer-breakdown"><h3>Final spend by buyer</h3>${buyers.map(b => `<div class="buyer-row"><span>${esc(b.name)} · ${b.count} item${b.count === 1 ? '' : 's'}</span><b>${money(b.total)}</b></div>`).join('')}</div>` : ''}`;
  }

  function messageAvatarHtml(message) {
    const user = userForId(message.senderId);
    const name = user?.name || message.sender || message.senderName || 'User';
    const photo = user?.photo || message.senderPhoto || null;
    return `<span class="msg-avatar">${photo ? `<img src="${esc(photo)}" alt="${esc(name)} profile">` : esc(initials(name))}</span>`;
  }

  function renderChat() {
    $$('#chatMode button').forEach(b => b.classList.toggle('active', b.dataset.chatMode === state.chatMode));
    $('#groceryChatArea').hidden = state.chatMode !== 'grocery';
    $('#personalChatArea').hidden = state.chatMode !== 'personal';
    if (state.chatMode === 'personal') {
      renderPersonalChat();
      hydrateIcons($('#view-chat'));
      return;
    }

    const lists = sortedLists('active');
    if (!lists.some(l => l.id === state.chatListId)) state.chatListId = lists[0]?.id || null;
    const activeList = getList(state.chatListId);
    const panel = $('#groceryChatPanel');
    const form = $('#chatForm');
    $('#chatListPicker').innerHTML = lists.map(l => `<button class="chat-list-chip ${l.id === state.chatListId ? 'active' : ''}" data-chat-list="${l.id}"><b>${esc(l.name)}</b><small>${l.messages.length} message${l.messages.length === 1 ? '' : 's'} · ${esc(l.reference)}</small></button>`).join('');
    panel.classList.toggle('no-active', !activeList);
    form.hidden = !activeList;
    $('#chatInput').disabled = !activeList;
    if (!activeList) {
      $('#chatTitle').textContent = 'No active grocery chat';
      $('#chatSubtitle').textContent = 'Closed grocery lists are removed from group chat.';
      $('#messages').innerHTML = `<div class="chat-empty-state"><div class="chat-empty-icon">${icon('chat')}</div><b>No active conversation</b><span>Create, join, or reopen an active grocery list.</span></div>`;
      return;
    }
    $('#chatTitle').textContent = activeList.name;
    $('#chatSubtitle').textContent = `REF ${activeList.reference} · Creator ${activeList.creatorName} · ${activeList.messages.length} message${activeList.messages.length === 1 ? '' : 's'}`;
    const messages = activeList.messages.slice().sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    $('#messages').innerHTML = messages.length ? messages.map(m => `<div class="msg-row ${m.senderId === currentUserId() ? 'me' : ''}">${messageAvatarHtml(m)}<div class="msg"><small>${esc(m.sender)} · ${new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small><div class="bubble">${esc(m.text)}</div></div></div>`).join('') : `<div class="chat-empty-state"><div class="chat-empty-icon">${icon('chat')}</div><b>No messages yet</b><span>Start the conversation for this grocery list.</span></div>`;
    requestAnimationFrame(() => { $('#messages').scrollTop = $('#messages').scrollHeight; });
  }

  function peerForChat(chat) {
    if (!chat) return null;
    const peerId = chat.participants.find(id => id !== currentUserId());
    return userForId(peerId) || { id: peerId, code: '', name: 'User', photo: null };
  }

  function renderPersonalChat() {
    const chats = state.personalChats.filter(c => c.participants.includes(currentUserId())).sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
    if (!chats.some(c => c.id === state.personalChatId)) state.personalChatId = chats[0]?.id || null;
    $('#personalContacts').innerHTML = chats.map(chat => {
      const peer = peerForChat(chat);
      const avatar = peer?.photo ? `<img src="${esc(peer.photo)}" alt="">` : esc(initials(peer?.name || '?'));
      return `<button class="chat-list-chip ${chat.id === state.personalChatId ? 'active' : ''}" data-personal-chat="${chat.id}"><div class="personal-peer"><span class="peer-avatar">${avatar}</span><span style="min-width:0"><b>${esc(peer?.name || 'User')}</b><small>ID ${esc(peer?.code || '')}</small></span></div></button>`;
    }).join('');
    const chat = getPersonalChat(state.personalChatId);
    const panel = $('#personalChatPanel');
    const form = $('#personalChatForm');
    panel.classList.toggle('no-active', !chat);
    form.hidden = !chat;
    $('#personalChatInput').disabled = !chat;
    if (!chat) {
      $('#personalChatTitle').textContent = 'Private Chat';
      $('#personalChatSubtitle').textContent = `Your User ID: ${currentUserCode()}`;
      $('#personalMessages').innerHTML = `<div class="chat-empty-state"><div class="chat-empty-icon">${icon('search')}</div><b>Find someone by User ID</b><span>Enter their 6-character ID above to start a private conversation.</span></div>`;
      return;
    }
    const peer = peerForChat(chat);
    $('#personalChatTitle').textContent = peer?.name || 'Private Chat';
    $('#personalChatSubtitle').textContent = `User ID ${peer?.code || ''}`;
    const messages = chat.messages.slice().sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    $('#personalMessages').innerHTML = messages.length ? messages.map(m => `<div class="msg-row ${m.senderId === currentUserId() ? 'me' : ''}">${messageAvatarHtml(m)}<div class="msg"><small>${esc(m.senderName)} · ${new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small><div class="bubble">${esc(m.text)}</div></div></div>`).join('') : `<div class="chat-empty-state"><div class="chat-empty-icon">${icon('chat')}</div><b>No messages yet</b><span>Send the first private message.</span></div>`;
    requestAnimationFrame(() => { $('#personalMessages').scrollTop = $('#personalMessages').scrollHeight; });
  }

  function renderSettings() {
    const logged = !!currentUserId();
    $('#settingsName').value = logged ? currentName() : '';
    $('#settingsName').disabled = !logged;
    $('#saveProfile').disabled = !logged;
    $('#profilePhotoInput').disabled = !logged;
    $('#removeProfilePhoto').disabled = !logged;
    const photo = logged ? avatarUrl(state.profile?.avatar_path) : null;
    $('#profilePhotoInitials').textContent = initials(logged ? currentName() : 'Growsharies');
    if (photo) {
      $('#profilePhotoImage').src = photo;
      $('#profilePhotoPreview').classList.add('has-photo');
    } else {
      $('#profilePhotoImage').removeAttribute('src');
      $('#profilePhotoPreview').classList.remove('has-photo');
    }
    if (logged) {
      $('#accountPanel').innerHTML = `<div class="account-status"><div class="account-status-main"><b>${esc(currentName())}</b><small>${esc(state.authUser?.email || '')}</small><div class="account-id-line"><span class="user-id-badge">USER ID ${esc(currentUserCode())}</span><button class="copy-mini" data-action="copy-user-id" aria-label="Copy User ID">${icon('copy')}</button></div></div></div><div class="account-actions one"><button class="secondary-btn btn-with-icon" data-action="logout-account">${icon('logout','btn-icon')}<span>Log Out</span></button></div><div class="notice">Your 6-character User ID lets other Growsharies users find you for private chat.</div>`;
    } else {
      $('#accountPanel').innerHTML = `<div class="account-status"><div class="account-status-main"><b>Not logged in</b><small>Create an account to receive your unique 6-character User ID.</small></div></div><div class="account-actions"><button class="secondary-btn btn-with-icon" data-action="login-account">${icon('login','btn-icon')}<span>Log In</span></button><button class="primary-btn btn-with-icon" data-action="create-account">${icon('userPlus','btn-icon')}<span>Create Account</span></button></div>`;
    }
  }

  function renderAll() {
    renderHeader();
    renderHome();
    renderGrocery();
    renderChat();
    renderSettings();
    hydrateIcons(document);
  }

  function navigate(view) {
    if (!currentUserId() && view !== 'settings') {
      view = 'settings';
      setTimeout(showAccountGate, 40);
    }
    $$('.view').forEach(v => v.classList.toggle('active', v.id === `view-${view}`));
    $$('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.nav === view));
    const activeView = $(`#view-${view}`);
    if (activeView) activeView.scrollTop = 0;
    if (view === 'home') renderHome();
    if (view === 'grocery') renderGrocery();
    if (view === 'chat') renderChat();
    if (view === 'settings') renderSettings();
    hydrateIcons(document);
  }

  function showAccountGate() {
    if (currentUserId()) return;
    openModal(`<div class="account-gate"><div class="account-gate-icon">${icon('userPlus')}</div><h3>Welcome to Growsharies</h3><p>Create an account or log in to use shared grocery lists, join links, and chat.</p><div class="account-gate-actions"><button class="primary-btn btn-with-icon" data-action="gate-create-account">${icon('userPlus','btn-icon')}<span>Create Account</span></button><button class="secondary-btn btn-with-icon" data-action="gate-login-account">${icon('login','btn-icon')}<span>I already have an account</span></button></div></div>`, true);
  }

  function showCreateAccount(required = false) {
    openModal(`<div class="modal-head"><h3>Create Account</h3>${required ? '' : `<button class="icon-btn" data-close aria-label="Close">${icon('x')}</button>`}</div><form id="createAccountForm"><div class="field"><label>DISPLAY NAME</label><input name="name" maxlength="50" required placeholder="Your name"></div><div class="field"><label>EMAIL</label><input name="email" type="email" required autocomplete="email" placeholder="you@example.com"></div><div class="field"><label>PASSWORD</label><input name="password" type="password" minlength="6" required autocomplete="new-password" placeholder="At least 6 characters"></div><div class="field"><label>CONFIRM PASSWORD</label><input name="confirm" type="password" minlength="6" required autocomplete="new-password"></div><div class="actions">${required ? `<button type="button" class="secondary-btn" data-action="back-account-gate">Back</button>` : `<button type="button" class="secondary-btn" data-close>Cancel</button>`}<button class="primary-btn">Create Account</button></div></form>`, required);
    $('#createAccountForm').addEventListener('submit', createAccount);
  }

  async function createAccount(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get('name') || '').trim();
    const email = String(fd.get('email') || '').trim().toLowerCase();
    const password = String(fd.get('password') || '');
    const confirm = String(fd.get('confirm') || '');
    if (password !== confirm) return toast('Passwords do not match');
    const button = e.currentTarget.querySelector('button[type="submit"], .primary-btn:last-child');
    if (button) button.disabled = true;
    try {
      const { data, error } = await db.auth.signUp({
        email,
        password,
        options: { data: { display_name: name }, emailRedirectTo: `${location.origin}${location.pathname}${location.search}` }
      });
      if (error) throw error;
      if (data.session) {
        closeModal(true);
        toast('Account created');
      } else {
        openModal(`<div class="account-gate"><div class="account-gate-icon">${icon('message')}</div><h3>Check your email</h3><p>Confirm your email address, then come back and log in to Growsharies.</p><div class="account-gate-actions"><button class="primary-btn" data-action="gate-login-account">Go to Log In</button></div></div>`, true);
      }
    } catch (error) {
      toast(friendlyError(error));
    } finally {
      if (button) button.disabled = false;
    }
  }

  function showLogin(required = false) {
    openModal(`<div class="modal-head"><h3>Log In</h3>${required ? '' : `<button class="icon-btn" data-close aria-label="Close">${icon('x')}</button>`}</div><form id="loginForm"><div class="field"><label>EMAIL</label><input name="email" type="email" required autocomplete="email" placeholder="you@example.com"></div><div class="field"><label>PASSWORD</label><input name="password" type="password" required autocomplete="current-password"></div><div class="actions">${required ? `<button type="button" class="secondary-btn" data-action="back-account-gate">Back</button>` : `<button type="button" class="secondary-btn" data-close>Cancel</button>`}<button class="primary-btn">Log In</button></div></form>`, required);
    $('#loginForm').addEventListener('submit', loginAccount);
  }

  async function loginAccount(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      const { error } = await db.auth.signInWithPassword({ email: String(fd.get('email') || '').trim().toLowerCase(), password: String(fd.get('password') || '') });
      if (error) throw error;
      closeModal(true);
      toast('Logged in');
    } catch (error) {
      toast(friendlyError(error));
    }
  }

  async function logoutAccount() {
    try {
      const { error } = await db.auth.signOut();
      if (error) throw error;
    } catch (error) {
      toast(friendlyError(error));
    }
  }

  function showNewList() {
    if (!currentUserId()) return showAccountGate();
    openModal(`<div class="modal-head"><h3>New Grocery List</h3><button class="icon-btn" data-close aria-label="Close">${icon('x')}</button></div><div class="choice-grid"><button class="choice-card" data-action="create-list-choice"><span class="choice-icon">${icon('plus')}</span><span><b>Create New List</b><small>Start a list and receive a unique 6-character reference.</small></span></button><button class="choice-card" data-action="join-list-choice"><span class="choice-icon">${icon('link')}</span><span><b>Enter Reference</b><small>Join an active list using its 6-character reference.</small></span></button></div>`);
  }

  function showCreateList() {
    openModal(`<div class="modal-head"><h3>Create Grocery List</h3><button class="icon-btn" data-close aria-label="Close">${icon('x')}</button></div><form id="newListForm"><div class="field"><label>LIST NAME</label><input name="name" maxlength="100" required placeholder="Weekly Groceries"></div><div class="field"><label>NOTE <span style="font-weight:600">(optional)</span></label><input name="note" maxlength="160" placeholder="Saturday shopping"></div><div class="actions"><button type="button" class="secondary-btn" data-close>Cancel</button><button class="primary-btn">Create List</button></div></form>`);
    $('#newListForm').addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      try {
        const { data, error } = await db.from('grocery_lists').insert({
          creator_id: currentUserId(),
          name: String(fd.get('name') || '').trim(),
          note: String(fd.get('note') || '').trim() || null
        }).select('id,reference_code').single();
        if (error) throw error;
        closeModal();
        await loadAppData({ silent: true });
        state.groceryMode = 'active';
        state.selectedListId = data.id;
        state.chatListId = data.id;
        renderAll();
        navigate('grocery');
        toast(`List created · REF ${data.reference_code}`);
      } catch (error) { toast(friendlyError(error)); }
    });
  }

  function showJoinList(prefill = '') {
    openModal(`<div class="modal-head"><h3>Join Grocery List</h3><button class="icon-btn" data-close aria-label="Close">${icon('x')}</button></div><form id="joinListForm"><div class="field"><label>LIST REFERENCE</label><input name="reference" required maxlength="6" minlength="6" value="${esc(prefill)}" placeholder="e.g. K7M2QP" style="text-transform:uppercase;letter-spacing:1.3px;font-weight:800"></div><div class="hint">Enter the 6-character reference shared by the creator.</div><div class="actions"><button type="button" class="secondary-btn" data-close>Cancel</button><button class="primary-btn">Join List</button></div></form>`);
    $('#joinListForm').addEventListener('submit', async e => {
      e.preventDefault();
      const ref = String(new FormData(e.currentTarget).get('reference') || '').trim().toUpperCase();
      await joinByReference(ref, { close: true, navigateAfter: true });
    });
  }

  async function joinByReference(ref, { close = false, navigateAfter = false } = {}) {
    if (!currentUserId()) {
      sessionStorage.setItem('growsharies.pendingJoin', ref);
      navigate('settings');
      showAccountGate();
      return;
    }
    try {
      const { data, error } = await db.rpc('join_grocery_list', { p_reference_code: ref });
      if (error) throw error;
      if (close) closeModal(true);
      await loadAppData({ silent: true });
      state.groceryMode = 'active';
      state.selectedListId = data;
      state.chatListId = data;
      renderAll();
      if (navigateAfter) navigate('grocery');
      toast('Grocery list joined');
      return data;
    } catch (error) {
      toast(friendlyError(error));
      return null;
    }
  }

  async function consumePendingJoin() {
    if (!currentUserId() || state.joinHandled) return;
    const urlRef = new URLSearchParams(location.search).get('join');
    const ref = (urlRef || sessionStorage.getItem('growsharies.pendingJoin') || '').trim().toUpperCase();
    if (!ref) return;
    state.joinHandled = true;
    const id = await joinByReference(ref, { close: true, navigateAfter: true });
    if (id) {
      sessionStorage.removeItem('growsharies.pendingJoin');
      if (urlRef) {
        const clean = `${location.pathname}${location.hash || ''}`;
        history.replaceState({}, '', clean);
      }
    }
  }

  function showAddItem() {
    const list = getList(state.selectedListId);
    if (!list || list.status !== 'active') return toast('Choose an active grocery list first');
    openModal(`<div class="modal-head"><h3>Add Grocery Item</h3><button class="icon-btn" data-close aria-label="Close">${icon('x')}</button></div><form id="addItemForm"><div class="field"><label>ITEM</label><input name="name" maxlength="120" required placeholder="Milk"></div><div class="field"><label>QUANTITY</label><input name="qty" maxlength="40" required value="1" placeholder="2 L"></div><div class="field"><label>EXPECTED PRICE</label><input name="expected" type="number" min="0" step="0.01" required placeholder="8.00"></div><div class="field"><label>STORE / WHERE TO BUY</label><input name="plannedStore" maxlength="100" required placeholder="Pak'nSave"></div><div class="actions"><button type="button" class="secondary-btn" data-close>Cancel</button><button class="primary-btn">Add Item</button></div></form>`);
    $('#addItemForm').addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      try {
        const { error } = await db.from('grocery_items').insert({
          list_id: list.id,
          created_by: currentUserId(),
          name: String(fd.get('name') || '').trim(),
          quantity: String(fd.get('qty') || '1').trim(),
          expected_price: Number(fd.get('expected') || 0),
          planned_store: String(fd.get('plannedStore') || '').trim()
        });
        if (error) throw error;
        closeModal();
        await loadAppData({ silent: true });
        renderAll();
        toast('Item added');
      } catch (error) { toast(friendlyError(error)); }
    });
  }

  function showEditItem(itemId) {
    const list = getList(state.selectedListId);
    const item = list?.items.find(i => i.id === itemId);
    if (!list || !item) return;
    if (!isCreator(list) && item.createdBy !== currentUserId()) return toast('You can only edit items you added');
    openModal(`<div class="modal-head"><h3>Edit Grocery Item</h3><button class="icon-btn" data-close aria-label="Close">${icon('x')}</button></div><form id="editItemForm"><div class="field"><label>ITEM</label><input name="name" maxlength="120" required value="${esc(item.name)}"></div><div class="field"><label>QUANTITY</label><input name="qty" maxlength="40" required value="${esc(item.qty || '1')}"></div><div class="field"><label>EXPECTED PRICE</label><input name="expected" type="number" min="0" step="0.01" required value="${Number(item.expected || 0).toFixed(2)}"></div><div class="field"><label>STORE / WHERE TO BUY</label><input name="plannedStore" maxlength="100" required value="${esc(item.plannedStore || '')}"></div><div class="hint">You can change the intended store anytime if the item is unavailable.</div><div class="actions"><button type="button" class="secondary-btn" data-close>Cancel</button><button class="primary-btn">Save Changes</button></div></form>`);
    $('#editItemForm').addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      try {
        const { error } = await db.from('grocery_items').update({
          name: String(fd.get('name') || '').trim(),
          quantity: String(fd.get('qty') || '1').trim(),
          expected_price: Number(fd.get('expected') || 0),
          planned_store: String(fd.get('plannedStore') || '').trim()
        }).eq('id', item.id);
        if (error) throw error;
        closeModal();
        await loadAppData({ silent: true });
        renderAll();
        toast('Item updated');
      } catch (error) { toast(friendlyError(error)); }
    });
  }

  function toggleItem(itemId) {
    const list = getList(state.selectedListId);
    const item = list?.items.find(i => i.id === itemId);
    if (!list || !item) return;
    if (item.status === 'bought') {
      const allowed = isCreator(list) || item.buyerId === currentUserId();
      if (!allowed) return toast('Only the buyer or creator can undo this purchase');
      openModal(`<div class="modal-head"><h3>Mark Item Unbought?</h3><button class="icon-btn" data-close aria-label="Close">${icon('x')}</button></div><div class="confirm-box"><b>${esc(item.name)}</b><br>Currently bought by ${esc(item.buyer || 'Buyer')} at ${esc(item.purchaseStore || 'Store not set')} for ${money(item.actual)}.</div><div class="actions"><button class="secondary-btn" data-close>Cancel</button><button class="danger-btn" id="confirmUndo">Mark Unbought</button></div>`);
      $('#confirmUndo').addEventListener('click', async () => {
        try {
          const { error } = await db.from('grocery_items').update({ status: 'open', actual_price: null, actual_store: null, bought_by: null, bought_at: null }).eq('id', item.id);
          if (error) throw error;
          closeModal();
          await loadAppData({ silent: true });
          renderAll();
          toast('Item marked unbought');
        } catch (error) { toast(friendlyError(error)); }
      });
      return;
    }

    openModal(`<div class="modal-head"><h3>Mark as Bought</h3><button class="icon-btn" data-close aria-label="Close">${icon('x')}</button></div><div class="confirm-box"><b>${esc(item.name)}</b><br>Expected ${money(item.expected)} · Planned store ${esc(item.plannedStore || 'Not set')}</div><form id="buyItemForm"><div class="field"><label>ACTUAL PRICE</label><input name="actual" type="number" min="0" step="0.01" required value="${Number(item.expected || 0).toFixed(2)}"></div><div class="field"><label>ACTUAL STORE</label><input name="actualStore" maxlength="100" required value="${esc(item.plannedStore || '')}" placeholder="Where did you buy it?"></div><div class="actions"><button type="button" class="secondary-btn" data-close>Cancel</button><button class="primary-btn">Confirm Bought</button></div></form>`);
    $('#buyItemForm').addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      try {
        const { error } = await db.from('grocery_items').update({
          status: 'bought',
          actual_price: Number(fd.get('actual') || 0),
          actual_store: String(fd.get('actualStore') || '').trim(),
          bought_by: currentUserId(),
          bought_at: new Date().toISOString()
        }).eq('id', item.id);
        if (error) throw error;
        closeModal();
        await loadAppData({ silent: true });
        renderAll();
        toast('Item marked bought');
      } catch (error) { toast(friendlyError(error)); }
    });
  }

  function completeList() {
    const list = getList(state.selectedListId);
    if (!list || !isCreator(list)) return toast('Only the creator can close this list');
    const t = totals(list);
    openModal(`<div class="modal-head"><h3>Close Grocery List?</h3><button class="icon-btn" data-close aria-label="Close">${icon('x')}</button></div><div class="confirm-box"><b>${esc(list.name)}</b><br>${t.bought} of ${t.total} items bought · Actual ${money(t.actual)}</div>${t.left ? `<div class="hint"><b>${t.left} item${t.left === 1 ? '' : 's'} are still not bought.</b> You can still close the list and reopen it later.</div>` : ''}<div class="actions"><button class="secondary-btn" data-close>Cancel</button><button class="danger-btn" id="confirmComplete">Close & Move to History</button></div>`);
    $('#confirmComplete').addEventListener('click', async () => {
      try {
        const { error } = await db.from('grocery_lists').update({ status: 'closed', closed_at: new Date().toISOString() }).eq('id', list.id);
        if (error) throw error;
        closeModal();
        state.groceryMode = 'history';
        state.selectedListId = list.id;
        state.historyDetailOpenId = null;
        await loadAppData({ silent: true });
        renderAll();
        navigate('grocery');
        toast('List closed');
      } catch (error) { toast(friendlyError(error)); }
    });
  }

  function reopenList() {
    const list = getList(state.selectedListId);
    if (!list || !isCreator(list)) return toast('Only the creator can reopen this list');
    openModal(`<div class="modal-head"><h3>Reopen Grocery List?</h3><button class="icon-btn" data-close aria-label="Close">${icon('x')}</button></div><div class="confirm-box"><b>${esc(list.name)}</b><br>The list will return to Active Grocery and group chat will be available again.</div><div class="actions"><button class="secondary-btn" data-close>Cancel</button><button class="primary-btn" id="confirmReopen">Reopen List</button></div>`);
    $('#confirmReopen').addEventListener('click', async () => {
      try {
        const { error } = await db.from('grocery_lists').update({ status: 'active', closed_at: null }).eq('id', list.id);
        if (error) throw error;
        closeModal();
        state.groceryMode = 'active';
        state.selectedListId = list.id;
        state.chatListId = list.id;
        state.historyDetailOpenId = null;
        await loadAppData({ silent: true });
        renderAll();
        navigate('grocery');
        toast('List reopened');
      } catch (error) { toast(friendlyError(error)); }
    });
  }

  async function shareList() {
    const list = getList(state.selectedListId);
    if (!list) return;
    const base = `${location.origin}${location.pathname}`;
    const url = `${base}?join=${encodeURIComponent(list.reference)}`;
    const shareData = { title: `Growsharies · ${list.name}`, text: `Join my grocery list. REF ${list.reference}`, url };
    if (navigator.share) {
      try { await navigator.share(shareData); return; } catch (e) { if (e?.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); toast('Join link copied'); }
    catch {
      openModal(`<div class="modal-head"><h3>Share Grocery List</h3><button class="icon-btn" data-close aria-label="Close">${icon('x')}</button></div><div class="join-ref-box"><span>Reference</span><b>${esc(list.reference)}</b></div><div class="confirm-box" style="margin-top:10px">${esc(url)}</div><div class="actions"><button class="primary-btn" data-close>Done</button></div>`);
    }
  }

  async function sendGroceryMessage(e) {
    e.preventDefault();
    const list = getList(state.chatListId);
    const input = $('#chatInput');
    const text = input.value.trim();
    if (!list || !text) return;
    input.value = '';
    try {
      const { error } = await db.from('grocery_messages').insert({ list_id: list.id, sender_id: currentUserId(), message: text });
      if (error) throw error;
      await loadAppData({ silent: true });
      renderChat();
    } catch (error) { input.value = text; toast(friendlyError(error)); }
  }

  async function findPersonalUser(e) {
    e.preventDefault();
    const code = $('#userIdSearch').value.trim().toUpperCase();
    if (code.length !== 6) return toast('Enter a 6-character User ID');
    if (code === currentUserCode()) return toast('That is your own User ID');
    try {
      const { data: found, error: findError } = await db.rpc('find_user_by_code', { p_user_code: code });
      if (findError) throw findError;
      if (!found?.length) return toast('User not found');
      const { data: chatId, error } = await db.rpc('get_or_create_private_chat', { p_user_code: code });
      if (error) throw error;
      $('#userIdSearch').value = '';
      await loadAppData({ silent: true });
      state.personalChatId = chatId;
      renderChat();
      toast(`Chat with ${found[0].display_name} opened`);
    } catch (error) { toast(friendlyError(error)); }
  }

  async function sendPrivateMessage(e) {
    e.preventDefault();
    const chat = getPersonalChat(state.personalChatId);
    const input = $('#personalChatInput');
    const text = input.value.trim();
    if (!chat || !text) return;
    input.value = '';
    try {
      const { error } = await db.from('private_messages').insert({ chat_id: chat.id, sender_id: currentUserId(), message: text });
      if (error) throw error;
      await loadAppData({ silent: true });
      renderChat();
    } catch (error) { input.value = text; toast(friendlyError(error)); }
  }

  async function saveProfile() {
    if (!currentUserId()) return showAccountGate();
    const displayName = $('#settingsName').value.trim();
    if (!displayName) return toast('Enter your display name');
    try {
      const { error } = await db.from('profiles').update({ display_name: displayName }).eq('id', currentUserId());
      if (error) throw error;
      await loadAppData({ silent: true });
      renderAll();
      toast('Profile saved');
    } catch (error) { toast(friendlyError(error)); }
  }

  async function uploadProfilePhoto(file) {
    if (!file || !currentUserId()) return;
    if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) return toast('Choose a JPG, PNG, or WebP image');
    if (file.size > 5 * 1024 * 1024) return toast('Photo must be under 5 MB');
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${currentUserId()}/avatar-${Date.now()}.${ext}`;
    const oldPath = state.profile?.avatar_path || null;
    try {
      const { error: uploadError } = await db.storage.from('avatars').upload(path, file, { cacheControl: '3600', upsert: false });
      if (uploadError) throw uploadError;
      const { error: updateError } = await db.from('profiles').update({ avatar_path: path }).eq('id', currentUserId());
      if (updateError) {
        await db.storage.from('avatars').remove([path]);
        throw updateError;
      }
      if (oldPath && oldPath !== path) await db.storage.from('avatars').remove([oldPath]);
      await loadAppData({ silent: true });
      renderAll();
      toast('Profile photo updated');
    } catch (error) { toast(friendlyError(error)); }
    $('#profilePhotoInput').value = '';
  }

  async function removeProfilePhoto() {
    const oldPath = state.profile?.avatar_path;
    if (!oldPath) return;
    try {
      const { error } = await db.from('profiles').update({ avatar_path: null }).eq('id', currentUserId());
      if (error) throw error;
      await db.storage.from('avatars').remove([oldPath]);
      await loadAppData({ silent: true });
      renderAll();
      toast('Profile photo removed');
    } catch (error) { toast(friendlyError(error)); }
  }

  async function copyUserId() {
    try { await navigator.clipboard.writeText(currentUserCode()); toast('User ID copied'); }
    catch { toast(`User ID: ${currentUserCode()}`); }
  }

  function setupRealtime() {
    if (state.realtimeChannel) db.removeChannel(state.realtimeChannel);
    if (!currentUserId()) { state.realtimeChannel = null; return; }
    let timer;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => loadAppData({ silent: true }), 180);
    };
    state.realtimeChannel = db.channel(`growsharies-${currentUserId()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'grocery_lists' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'grocery_members' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'grocery_items' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'grocery_messages' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_chats' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_chat_members' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_messages' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'activities' }, refresh)
      .subscribe();
  }

  async function applySession(session, { initial = false } = {}) {
    state.session = session || null;
    state.authUser = session?.user || null;
    state.joinHandled = false;
    if (currentUserId()) {
      closeModal(true);
      const hasPendingJoin = Boolean(new URLSearchParams(location.search).get('join') || sessionStorage.getItem('growsharies.pendingJoin'));
      await loadAppData({ silent: true });
      setupRealtime();
      if (hasPendingJoin) await consumePendingJoin();
      else if (!initial) navigate('home');
    } else {
      state.profile = null;
      state.users = new Map();
      state.lists = [];
      state.activity = [];
      state.personalChats = [];
      setupRealtime();
      renderAll();
      navigate('settings');
      setTimeout(showAccountGate, 80);
    }
  }

  document.addEventListener('click', e => {
    const nav = e.target.closest('[data-nav]');
    if (nav) { navigate(nav.dataset.nav); return; }
    const open = e.target.closest('[data-open-list]');
    if (open) { state.selectedListId = open.dataset.openList; state.groceryMode = 'active'; state.historyDetailOpenId = null; navigate('grocery'); return; }
    const chatList = e.target.closest('[data-chat-list]');
    if (chatList) { state.chatListId = chatList.dataset.chatList; renderChat(); return; }
    const personal = e.target.closest('[data-personal-chat]');
    if (personal) { state.personalChatId = personal.dataset.personalChat; renderChat(); return; }
    const mode = e.target.closest('[data-mode]');
    if (mode) { state.groceryMode = mode.dataset.mode; state.selectedListId = null; state.historyDetailOpenId = null; renderGrocery(); return; }
    const chatMode = e.target.closest('[data-chat-mode]');
    if (chatMode) { state.chatMode = chatMode.dataset.chatMode; renderChat(); return; }
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'new-list') showNewList();
    if (action === 'create-list-choice') showCreateList();
    if (action === 'join-list-choice') showJoinList();
    if (action === 'add-item') showAddItem();
    if (action === 'edit-item') showEditItem(target.dataset.item);
    if (action === 'toggle-item') toggleItem(target.dataset.item);
    if (action === 'share-list') shareList();
    if (action === 'complete-list') completeList();
    if (action === 'reopen-list') reopenList();
    if (action === 'toggle-history-view') { state.historyDetailOpenId = state.historyDetailOpenId === state.selectedListId ? null : state.selectedListId; renderGrocery(); }
    if (action === 'create-account') showCreateAccount(false);
    if (action === 'login-account') showLogin(false);
    if (action === 'gate-create-account') showCreateAccount(true);
    if (action === 'gate-login-account') showLogin(true);
    if (action === 'back-account-gate') showAccountGate();
    if (action === 'logout-account') logoutAccount();
    if (action === 'copy-user-id') copyUserId();
  });

  $('#modalBackdrop').addEventListener('click', e => {
    if ($('#modal').dataset.locked === 'true') return;
    if (e.target.id === 'modalBackdrop' || e.target.closest('[data-close]')) closeModal();
  });
  $('#listSelect').addEventListener('change', e => { state.selectedListId = e.target.value; state.historyDetailOpenId = null; renderGrocery(); });
  $('#profileShortcut').addEventListener('click', () => navigate('settings'));
  $('#saveProfile').addEventListener('click', saveProfile);
  $('#profilePhotoInput').addEventListener('change', e => uploadProfilePhoto(e.target.files?.[0]));
  $('#removeProfilePhoto').addEventListener('click', removeProfilePhoto);
  $('#chatForm').addEventListener('submit', sendGroceryMessage);
  $('#userSearchForm').addEventListener('submit', findPersonalUser);
  $('#personalChatForm').addEventListener('submit', sendPrivateMessage);

  async function init() {
    hydrateIcons(document);
    const urlRef = new URLSearchParams(location.search).get('join');
    if (urlRef) sessionStorage.setItem('growsharies.pendingJoin', urlRef.trim().toUpperCase());
    const { data: { session }, error } = await db.auth.getSession();
    if (error) console.error(error);
    await applySession(session, { initial: true });
    db.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'INITIAL_SESSION') return;
      if (event === 'TOKEN_REFRESHED') {
        state.session = nextSession || null;
        state.authUser = nextSession?.user || null;
        return;
      }
      setTimeout(() => applySession(nextSession, { initial: event !== 'SIGNED_IN' }), 0);
    });
  }

  init();
})();
