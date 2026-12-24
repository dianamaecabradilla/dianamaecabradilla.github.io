/* ============================================================
   FILIPINO COOKBOOK CLIENT — Single-Page Application
   ============================================================ */

(function() {
    'use strict';

    let BASE = 'http://localhost/filipino-cookbook-api/public/api';

function getBase() {
    const custom = $('#baseUrl').value.trim();
    if (custom) return custom;
    return BASE;
}
    const TOKEN = 'demo-token';

    const $ = s => document.querySelector(s);
    const $$ = s => document.querySelectorAll(s);

    let state = { foods: [], categories: [], ingredients: [], origins: [], view: 'table' };

    // ============================================================
    // API
    // ============================================================

    const api = {
        token() { return $('#authToken').value.trim() || TOKEN; },

        baseUrl() { return getBase(); },

        async fetch(endpoint, opts = {}) {
            const h = { 'Authorization': `Bearer ${this.token()}`, 'Accept': 'application/json', ...opts.headers };
            if (opts.body && !(opts.body instanceof FormData)) h['Content-Type'] = 'application/json';
            const r = await fetch(`${this.baseUrl()}${endpoint}`, { ...opts, headers: h });
            const d = await r.json();
            if (!r.ok) throw new Error(d.message || d.error || `HTTP ${r.status}`);
            return d;
        },

        getFoods()       { return this.fetch('/foods'); },
        getFood(id)      { return this.fetch(`/foods/${id}`); },
        searchFoods(q)   { return this.fetch(`/foods/search/${encodeURIComponent(q)}`); },
        getCategories()  { return this.fetch('/categories'); },
        getIngredients() { return this.fetch('/ingredients'); },
        getOrigins()     { return this.fetch('/origins'); },
        addFood(d)       { return this.fetch('/foods', { method: 'POST', body: JSON.stringify(d) }); },
    };

    // ============================================================
    // TOAST
    // ============================================================

    function showToast(msg, type = 'info', duration = 3500) {
        const t = $('#toast');
        t.textContent = msg;
        t.className = `toast ${type}`;
        // Force reflow
        void t.offsetWidth;
        t.classList.add('show');
        clearTimeout(t._timer);
        t._timer = setTimeout(() => t.classList.remove('show'), duration);
    }

    // ============================================================
    // HELPERS
    // ============================================================

    function esc(s) { if (!s) return ''; const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

    function feedback(msg, type) { showToast(msg, type); }

    function statusDot(ok) {
        const d = $('#apiStatus .status-dot');
        d.className = `status-dot ${ok ? 'online' : 'offline'}`;
        $('#statusText').textContent = ok ? 'API Connected' : 'API Offline';
    }

    // ============================================================
    // LOAD ALL
    // ============================================================

    async function loadAll() {
        try {
            const [foods, cats, ings, oris] = await Promise.all([
                api.getFoods(), api.getCategories(), api.getIngredients(), api.getOrigins()
            ]);
            state = { foods, _allFoods: foods, categories: cats, ingredients: ings, origins: oris, view: 'card' };
            renderStats();
            renderFoods(foods);
            renderCategories(cats);
            renderIngredients(ings);
            renderOrigins(oris);
            populateSelects(cats, oris, ings);
            statusDot(true);
        } catch (e) {
            console.error(e);
            statusDot(false);
            $('#foodsContainer').innerHTML =
                `<div class="empty-state"><i class="fas fa-exclamation-circle"></i><h3>Connection Error</h3><p>${esc(e.message)}</p></div>`;
        }
    }

    // ============================================================
    // RENDER STATS
    // ============================================================

    function renderStats() {
        $('#statFoods').textContent = state.foods.length;
        $('#statCats').textContent = state.categories.length;
        $('#statIngs').textContent = state.ingredients.length;
        $('#statOris').textContent = state.origins.length;
    }

    // ============================================================
    // RENDER TABLE
    // ============================================================

    function renderFoods(foods) {
        const c = $('#foodsContainer');
        if (!foods || !foods.length) {
            c.innerHTML = '<div class="empty-state"><i class="fas fa-utensils"></i><h3>No foods found</h3></div>';
            return;
        }
        $('#foodsCount').textContent = `${foods.length} dishes`;
        c.innerHTML = renderTableView(foods) + renderCardView(foods);
        // Attach click events
        c.querySelectorAll('.food-name-link, .table-view-btn, .food-card, .table-row-click').forEach(el =>
            el.addEventListener('click', () => openModal(parseInt(el.dataset.id)))
        );
        applyView();
    }

    function renderTableView(foods) {
        return `<div class="view-table"><div class="table-wrap"><table>
            <thead><tr>
                <th>ID</th><th>Food Name</th><th>Category</th><th>Origin</th><th>Ingredients</th><th>Instructions</th><th></th>
            </tr></thead>
            <tbody>${foods.map(f => `<tr class="table-row-click" data-id="${f.food_id}">
                <td>${f.food_id}</td>
                <td class="food-name-link" data-id="${f.food_id}">${esc(f.food_name)}</td>
                <td><span class="badge-sm blue">${esc(f.category_name)}</span></td>
                <td><span class="badge-sm orange">${esc(f.origin_name)}</span></td>
                <td><div class="pill-group">${(f.ingredients||[]).slice(0,3).map(i => `<span class="pill">${esc(i)}</span>`).join('')}${(f.ingredients||[]).length > 3 ? `<span class="pill">+${f.ingredients.length-3}</span>` : ''}</div></td>
                <td><span class="trunc" title="${esc(f.instructions)}">${esc(f.instructions)}</span></td>
                <td><button class="btn btn-primary btn-sm table-view-btn" data-id="${f.food_id}"><i class="fas fa-eye"></i></button></td>
            </tr>`).join('')}</tbody>
        </table></div></div>`;
    }

    function renderCardView(foods) {
        const icons = ['fa-drumstick-bite','fa-fire','fa-utensils','fa-egg','fa-fish','fa-seedling','fa-pepper-hot','fa-apple-alt'];
        return `<div class="view-card"><div class="food-cards">${foods.map(f => {
            const iconIdx = (f.category_id || 1) % icons.length;
            return `<div class="food-card" data-id="${f.food_id}">
                <div class="food-card-top">
                    <h4><i class="fas ${icons[iconIdx]}" style="color:var(--primary);margin-right:6px"></i>${esc(f.food_name)}</h4>
                </div>
                <div class="food-card-badges">
                    <span class="badge-sm blue">${esc(f.category_name)}</span>
                    <span class="badge-sm orange">${esc(f.origin_name)}</span>
                </div>
                <div class="food-card-ing">${(f.ingredients||[]).slice(0,5).map(i => `<span class="pill">${esc(i)}</span>`).join('')}${(f.ingredients||[]).length > 5 ? `<span class="pill">+${f.ingredients.length-5}</span>` : ''}</div>
                <div class="food-card-instr">${esc(f.instructions)}</div>
                <div class="food-card-footer">
                    <span style="color:var(--primary);font-size:0.75rem;font-weight:600"><i class="fas fa-eye"></i> View Details</span>
                </div>
            </div>`;
        }).join('')}</div></div>`;
    }

    function applyView() {
        document.body.classList.toggle('show-cards', state.view === 'card');
    }

    // ============================================================
    // SEARCH
    // ============================================================

    async function doSearch() {
        const q = $('#searchInput').value.trim();
        const info = $('#searchInfo');
        if (!q) {
            info.textContent = '';
            // Reset to all foods
            renderFoods(state._allFoods || state.foods);
            return;
        }
        info.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Searching...';
        try {
            const res = await api.searchFoods(q);
            if (res.length) {
                info.textContent = `Found ${res.length} result(s) for "${q}"`;
                // Store all foods if not already stored
                if (!state._allFoods) state._allFoods = state.foods;
                renderFoods(res);
            } else {
                info.innerHTML = `No results for "<strong>${esc(q)}</strong>"`;
                renderFoods([]);
            }
        } catch (e) {
            info.textContent = 'Error: ' + e.message;
        }
    }

    // ============================================================
    // CATEGORIES, ORIGINS, INGREDIENTS
    // ============================================================

    function renderCategories(cats) {
        const icons = ['fa-utensils','fa-apple-alt','fa-fire','fa-drumstick-bite','fa-egg','fa-fish','fa-seedling'];
        if (!cats || !cats.length) { $('#catsContainer').innerHTML = '<div class="empty-state"><h3>No categories</h3></div>'; return; }
        $('#catsContainer').innerHTML = `<div class="cat-grid">${cats.map((c,i) =>
            `<div class="cat-item"><i class="fas ${icons[i%icons.length]}"></i><h4>${esc(c.category_name)}</h4></div>`
        ).join('')}</div>`;
    }

    function renderOrigins(oris) {
        const icons = ['fa-map-pin','fa-map-marked-alt','fa-map-signs','fa-globe-asia'];
        if (!oris || !oris.length) { $('#orisContainer').innerHTML = '<div class="empty-state"><h3>No origins</h3></div>'; return; }
        $('#orisContainer').innerHTML = `<div class="ori-grid">${oris.map((o,i) =>
            `<div class="ori-item"><i class="fas ${icons[i%icons.length]}" style="color:var(--accent)"></i><h4>${esc(o.origin_name)}</h4></div>`
        ).join('')}</div>`;
    }

    function renderIngredients(ings) {
        const c = $('#ingsContainer');
        if (!ings || !ings.length) { c.innerHTML = '<div class="empty-state"><h3>No ingredients</h3></div>'; return; }
        $('#ingsCount').textContent = `${ings.length} ingredients`;
        c.innerHTML = `<div class="tag-cloud">${ings.map(i =>
            `<span class="tag"><i class="fas fa-leaf"></i> ${esc(i.ingredient_name)}</span>`
        ).join('')}</div>`;
    }

    // ============================================================
    // FORM
    // ============================================================

    function populateSelects(cats, oris, ings) {
        $('#categoryId').innerHTML = '<option value="">— Select —</option>' +
            cats.map(c => `<option value="${c.category_id}">${esc(c.category_name)}</option>`).join('');
        $('#originId').innerHTML = '<option value="">— Select —</option>' +
            oris.map(o => `<option value="${o.origin_id}">${esc(o.origin_name)}</option>`).join('');
        $('#ingredientIds').innerHTML = ings.map(i =>
            `<label class="ingredient-checkbox"><input type="checkbox" value="${i.ingredient_id}"> ${esc(i.ingredient_name)}</label>`
        ).join('');
        // Click label toggles checked class for visual feedback
        $('#ingredientIds').querySelectorAll('.ingredient-checkbox').forEach(el => {
            el.addEventListener('click', function(e) {
                // Let the checkbox handle its own state, then update visual
                requestAnimationFrame(() => {
                    const cb = this.querySelector('input[type=checkbox]');
                    this.classList.toggle('checked', cb.checked);
                });
            });
        });
    }

    async function addFood(e) {
        e.preventDefault();
        const name = $('#foodName').value.trim();
        const cat = $('#categoryId').value;
        const ori = $('#originId').value;
        const instr = $('#instructions').value.trim();
        const checks = $('#ingredientIds').querySelectorAll('input[type=checkbox]:checked');
        const ids = Array.from(checks).map(cb => parseInt(cb.value));
        if (!name || !cat || !ori || !instr || !ids.length) {
            return feedback('Please fill all required fields and select at least one ingredient.', 'error');
        }
        const btn = $('#submitFoodBtn');
        btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adding...';
        try {
            await api.addFood({ food_name: name, category_id: parseInt(cat), origin_id: parseInt(ori), instructions: instr, ingredient_ids: ids });
            feedback('Dish added successfully! 🎉', 'success');
            $('#addFoodForm').reset();
            $('#addFoodModal').classList.remove('active');
            loadAll();
        } catch (e) { feedback('Failed: ' + e.message, 'error'); }
        finally { btn.disabled = false; btn.innerHTML = '<i class="fas fa-plus"></i> Add Food'; }
    }

    // ============================================================
    // FILTERS
    // ============================================================

    function filterTable() {
        const q = $('#foodsFilter').value.toLowerCase();
        const f = state.foods.filter(x =>
            x.food_name.toLowerCase().includes(q) ||
            x.category_name.toLowerCase().includes(q) ||
            x.origin_name.toLowerCase().includes(q)
        );
        renderFoods(f);
    }

    function filterIngs() {
        const q = $('#ingsFilter').value.toLowerCase();
        const f = state.ingredients.filter(i => i.ingredient_name.toLowerCase().includes(q));
        const c = $('#ingsContainer');
        c.innerHTML = f.length
            ? `<div class="tag-cloud">${f.map(i => `<span class="tag"><i class="fas fa-leaf"></i> ${esc(i.ingredient_name)}</span>`).join('')}</div>`
            : '<div class="empty-state"><h3>No matches</h3></div>';
    }

    // ============================================================
    // MODAL
    // ============================================================

    async function openModal(id) {
        const m = $('#foodModal');
        const b = $('#modalBody');
        const t = $('#modalTitle');
        b.innerHTML = '<div class="loading-state"><i class="fas fa-spinner fa-spin"></i> Loading...</div>';
        m.classList.add('active');
        try {
            let food = state.foods.find(f => f.food_id === id);
            if (!food) food = await api.getFood(id);
            t.textContent = food.food_name;
            b.innerHTML = `<div class="detail-group">
                <div class="detail-item"><div class="dl">Category</div><div class="dv"><span class="badge-sm blue modal-badge">${esc(food.category_name)}</span></div></div>
                <div class="detail-item"><div class="dl">Origin</div><div class="dv"><span class="badge-sm orange modal-badge">${esc(food.origin_name)}</span></div></div>
                <div class="detail-item"><div class="dl">Ingredients (${(food.ingredients||[]).length})</div><div class="dv"><div class="ingredient-tags">${(food.ingredients||[]).map(i => `<span class="tag"><i class="fas fa-leaf"></i> ${esc(i)}</span>`).join('')}</div></div></div>
                <div class="detail-item"><div class="dl">Instructions</div><div class="instructions-block">${esc(food.instructions)}</div></div>
            </div>`;
        } catch (e) { b.innerHTML = `<div class="empty-state"><i class="fas fa-exclamation-circle"></i><h3>Error</h3><p>${esc(e.message)}</p></div>`; }
    }

    // ============================================================
    // CLEAR ALL DATA
    // ============================================================

    function clearAllData() {
        state = { foods: [], _allFoods: [], categories: [], ingredients: [], origins: [], view: 'card' };
        // Stats
        document.querySelectorAll('.stat-num').forEach(el => el.textContent = '—');
        // Foods
        $('#foodsContainer').innerHTML = '<div class="empty-state"><i class="fas fa-plug"></i><h3>API Disconnected</h3><p>Enter a valid token and click Check</p></div>';
        $('#foodsCount').textContent = '';
        // Categories
        $('#catsContainer').innerHTML = '<div class="empty-state"><h3>No data</h3></div>';
        // Origins
        $('#orisContainer').innerHTML = '<div class="empty-state"><h3>No data</h3></div>';
        // Ingredients
        $('#ingsContainer').innerHTML = '<div class="empty-state"><h3>No data</h3></div>';
        $('#ingsCount').textContent = '';
        // Search
        $('#searchInput').value = '';
        $('#searchInfo').textContent = '';
        // Form selects
        $('#categoryId').innerHTML = '<option value="">— Select —</option>';
        $('#originId').innerHTML = '<option value="">— Select —</option>';
        $('#ingredientIds').innerHTML = '';
        // Don't clear form selects here, they get re-populated on loadAll
    }

    // ============================================================
    // CHECK TOKEN
    // ============================================================

    async function checkToken() {
        const btn = $('#checkTokenBtn');
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Checking...';
        try {
            await api.fetch('/categories');
            showToast('✓ Token is valid', 'success');
            statusDot(true);
            loadAll();
        } catch (e) {
            showToast('✗ ' + e.message, 'error', 5000);
            statusDot(false);
            clearAllData();
        }
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-plug"></i> Check';
    }

    // ============================================================
    // INIT
    // ============================================================

    function init() {
        // Check Token
        $('#checkTokenBtn').addEventListener('click', checkToken);
        $('#authToken').addEventListener('keydown', e => { if (e.key === 'Enter') checkToken(); });
        $('#baseUrl').addEventListener('keydown', e => { if (e.key === 'Enter') checkToken(); });

        // Search
        $('#searchBtn').addEventListener('click', doSearch);
        $('#searchInput').addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });

        // Table / Card toggle
        $('#foodsFilter').addEventListener('input', filterTable);

        // View toggle
        $$('.view-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                $$('.view-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.view = btn.dataset.view;
                applyView();
            });
        });

        // Ingredients filter
        $('#ingsFilter').addEventListener('input', filterIngs);

        // Add food form
        $('#addFoodForm').addEventListener('submit', addFood);

        // Add Food modal
        $('#openAddFoodBtn').addEventListener('click', () => {
            $('#addFoodModal').classList.add('active');
        });
        $('#addFoodModalClose').addEventListener('click', () => $('#addFoodModal').classList.remove('active'));
        $('#addFoodModal').addEventListener('click', e => { if (e.target === e.currentTarget) $('#addFoodModal').classList.remove('active'); });

        // Detail Modal
        $('#modalClose').addEventListener('click', () => $('#foodModal').classList.remove('active'));
        $('#foodModal').addEventListener('click', e => { if (e.target === e.currentTarget) $('#foodModal').classList.remove('active'); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape') { $('#foodModal').classList.remove('active'); $('#addFoodModal').classList.remove('active'); } });

        // Load everything
        loadAll();
    }

    document.addEventListener('DOMContentLoaded', init);
})();
