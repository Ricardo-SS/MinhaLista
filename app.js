/**
 * Grocery App Logic
 * Designed for simplicity and accessibility.
 */

const app = {
    data: {
        items: [],
        history: [], // Suggestion Database
        currentTab: 'list', // 'list' or 'cart'
        settings: {
            confirmModal: true,
            theme: 'auto' // 'auto', 'light', 'dark'
        }
    },
    // Not saved in local storage, ephemeral state
    collapsedCategories: new Set(),
    searchQuery: '',

    init() {
        this.loadData();
        this.updateSuggestions(); // Populate datalist
        this.applyTheme(); // Apply saved or default theme
        this.render();

        // Initialize settings UI
        const toggle = document.getElementById('setting-confirm-modal');
        if (toggle) toggle.checked = this.data.settings.confirmModal;

        const themeSelect = document.getElementById('setting-theme');
        if (themeSelect) themeSelect.value = this.data.settings.theme;

        // Listen for system theme changes if auto
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
            if (this.data.settings.theme === 'auto') {
                this.applyTheme();
            }
        });
    },

    loadData() {
        const stored = localStorage.getItem('shoppingList');
        if (stored) {
            this.data.items = JSON.parse(stored);
        } else {
            // Seed with example data if empty
            this.data.items = [
                { id: '1', name: 'Leite Integral', brand: 'Tirol', quantity: 2, packaging: 'lt', category: 'padaria', inCart: false, price: 5.50 },
                { id: '2', name: 'Maçã Gala', brand: '', quantity: 1, packaging: 'kg', category: 'frutas', inCart: false, price: 8.90 }
            ];
        }

        const storedHistory = localStorage.getItem('shoppingHistory');
        if (storedHistory) {
            this.data.history = JSON.parse(storedHistory);
        } else {
            // Seed defaults for a better first experience
            this.data.history = [
                { name: 'leite integral', brand: 'Tirol', category: 'padaria', packaging: 'lt', price: 5.50 },
                { name: 'arroz', brand: 'Tio João', category: 'cereais', packaging: 'pct', price: 28.90 },
                { name: 'café', brand: 'Melitta', category: 'padaria', packaging: 'un', price: 16.00 },
                { name: 'detergente', brand: 'Ypê', category: 'limpeza', packaging: 'un', price: 2.50 }
            ];
        }

        const storedSettings = localStorage.getItem('grocerySettings');
        if (storedSettings) {
            this.data.settings = JSON.parse(storedSettings);
        }
    },

    saveData() {
        localStorage.setItem('shoppingList', JSON.stringify(this.data.items));
        localStorage.setItem('shoppingHistory', JSON.stringify(this.data.history));
        localStorage.setItem('grocerySettings', JSON.stringify(this.data.settings));
        this.render();
    },

    // --- Actions ---

    normalizeText(text) {
        if (!text) return '';
        return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    },

    updateSearch(query) {
        this.searchQuery = this.normalizeText(query);
        this.render();
    },

    toggleCategory(category) {
        if (this.collapsedCategories.has(category)) {
            this.collapsedCategories.delete(category);
        } else {
            this.collapsedCategories.add(category);
        }
        this.render();
    },

    addItem() {
        // Collect Data
        const idInput = document.getElementById('input-id');
        const nameInput = document.getElementById('input-name');
        const brandInput = document.getElementById('input-brand');

        // Get selected category
        const categoryInput = document.querySelector('input[name="category"]:checked');
        const qtyInput = document.getElementById('input-qty');
        const packInput = document.getElementById('input-pack');
        const priceInput = document.getElementById('input-price');

        if (!nameInput.value.trim()) return;

        const itemData = {
            id: idInput.value || Date.now().toString(),
            name: nameInput.value.trim(),
            brand: brandInput.value.trim(),
            category: categoryInput ? categoryInput.value : 'outros',
            quantity: parseFloat(qtyInput.value) || 1,
            packaging: packInput.value,
            price: parseFloat(priceInput.value) || 0,
            // Preserve inCart/timestamp if editing, or set defaults for new
        };

        const existingIndex = this.data.items.findIndex(i => i.id === itemData.id);

        if (existingIndex >= 0) {
            // Update
            const existing = this.data.items[existingIndex];
            this.data.items[existingIndex] = { ...existing, ...itemData };
        } else {
            // Create
            itemData.inCart = false;
            itemData.timestamp = Date.now();
            this.data.items.push(itemData);
        }

        // Save to history for smart suggestions
        this.addToHistory(itemData);

        this.saveData();

        // Reset form and close modal
        document.getElementById('add-item-form').reset();
        document.getElementById('input-id').value = ''; // Clear ID

        // Reset category visual selection
        document.querySelectorAll('.category-option').forEach(el => el.classList.remove('selected'));
        const defaultCat = document.querySelector('.category-option input[value="frutas"]');
        if (defaultCat) {
            defaultCat.checked = true;
            defaultCat.closest('label').classList.add('selected');
        }

        this.closeModal();
    },

    toggleCheck(id) {
        const item = this.data.items.find(i => i.id === id);
        if (item) {
            // If checking (moving to cart) AND confirmModal setting is ON
            if (!item.inCart && this.data.settings.confirmModal) {
                this.openConfirmModal(item);
            } else {
                // Otherwise toggle instantly
                item.inCart = !item.inCart;
                if (navigator.vibrate) navigator.vibrate(50);
                this.saveData();
            }
        }
    },

    // --- Smart Suggestions ---

    updateSuggestions() {
        const datalist = document.getElementById('item-suggestions');
        if (!datalist) return;

        datalist.innerHTML = '';
        // Sort by usage count if we had it, or just name
        const sorted = [...this.data.history].sort((a, b) => a.name.localeCompare(b.name));

        sorted.forEach(item => {
            const option = document.createElement('option');
            option.value = item.name; // Value shown
            // Display price hint if available
            if (item.price > 0) {
                option.label = `R$ ${item.price.toFixed(2)}`;
            }
            datalist.appendChild(option);
        });
    },

    checkSuggestion(value) {
        if (!value) return;
        const normalized = this.normalizeText(value);
        const match = this.data.history.find(h => this.normalizeText(h.name) === normalized);

        if (match) {
            // Auto-fill fields if they are empty or default
            const categoryInputs = document.querySelectorAll('input[name="category"]');
            const catOption = document.querySelector(`.category-option input[value="${match.category}"]`);
            if (catOption) {
                this.selectCategory(catOption.closest('.category-option'), match.category);
                catOption.checked = true;
            }

            const brandInput = document.getElementById('input-brand');
            if (!brandInput.value && match.brand) brandInput.value = match.brand;

            const priceInput = document.getElementById('input-price');
            // Only overwrite price if empty
            if (!priceInput.value && match.price) priceInput.value = match.price;

            const packInput = document.getElementById('input-pack');
            if (match.packaging) packInput.value = match.packaging;
        }
    },

    addToHistory(item) {
        // Remove existing entry for this name to update it (move to top/update price)
        const normalizedName = this.normalizeText(item.name);
        const existingIndex = this.data.history.findIndex(h => this.normalizeText(h.name) === normalizedName);

        if (existingIndex > -1) {
            this.data.history.splice(existingIndex, 1);
        }

        // Add new state to history
        this.data.history.push({
            name: item.name,
            brand: item.brand,
            category: item.category,
            price: item.price,
            packaging: item.packaging
        });

        // Limit history size to e.g. 50 items to keep it snappy
        if (this.data.history.length > 50) {
            this.data.history.shift(); // Remove oldest
        }

        this.updateSuggestions();
    },

    // --- Confirmation Modal Logic ---

    openConfirmModal(item) {
        this.pendingItem = item; // Store reference

        const isEditing = item.inCart;
        document.querySelector('#confirm-modal h2').textContent = isEditing ? 'Editar Item' : 'Confirmar Compra';
        document.querySelector('#confirm-modal button[type="submit"]').textContent = isEditing ? '✔ Salvar Alterações' : '✔ Colocar no Carrinho';

        document.getElementById('confirm-item-name').textContent = item.name;
        document.getElementById('confirm-qty').value = item.quantity;

        // Auto-focus price if it's 0, otherwise show current price
        const priceInput = document.getElementById('confirm-price');
        priceInput.value = item.price > 0 ? item.price : '';

        const modal = document.getElementById('confirm-modal');
        modal.classList.add('open');

        // Focus usually on price as it changes most often
        setTimeout(() => priceInput.focus(), 300);
    },

    closeConfirmModal() {
        document.getElementById('confirm-modal').classList.remove('open');
        this.pendingItem = null;
    },

    confirmCheck() {
        if (!this.pendingItem) return;

        const qtyInput = document.getElementById('confirm-qty');
        const priceInput = document.getElementById('confirm-price');

        // Update item values
        this.pendingItem.quantity = parseFloat(qtyInput.value) || 1;
        this.pendingItem.price = parseFloat(priceInput.value) || 0;
        this.pendingItem.inCart = true; // Always true if confirming, or stays true if editing

        // Feedback
        if (navigator.vibrate) navigator.vibrate(50);

        // Update history with potentially new price
        this.addToHistory(this.pendingItem);

        this.saveData();
        this.closeConfirmModal();
    },

    // --- Restart/Return All Modal Logic ---

    returnAllToList() {
        const cartItems = this.data.items.filter(i => i.inCart);
        if (cartItems.length === 0) {
            alert('O carrinho já está vazio!');
            return;
        }
        document.getElementById('restart-modal').classList.add('open');
    },

    confirmReturnAll() {
        this.data.items.forEach(item => {
            if (item.inCart) {
                item.inCart = false;
            }
        });

        if (navigator.vibrate) navigator.vibrate(50);

        this.saveData();
        this.closeRestartModal();
    },

    closeRestartModal() {
        document.getElementById('restart-modal').classList.remove('open');
    },

    // --- Delete Modal Logic ---

    deleteItem(id) {
        this.itemToDeleteId = id;
        const item = this.data.items.find(i => i.id === id);
        if (item) {
            document.getElementById('delete-item-name').textContent = item.name;
            document.getElementById('delete-modal').classList.add('open');
        }
    },

    confirmDelete() {
        if (this.itemToDeleteId) {
            this.data.items = this.data.items.filter(i => i.id !== this.itemToDeleteId);
            this.saveData();
            this.closeDeleteModal();
            this.closeModal(); // Also close the edit details modal if it's open
        }
    },

    closeDeleteModal() {
        document.getElementById('delete-modal').classList.remove('open');
        this.itemToDeleteId = null;
    },

    // --- Settings ---

    openSettings() {
        document.getElementById('settings-modal').classList.add('open');
    },

    closeSettings() {
        document.getElementById('settings-modal').classList.remove('open');
    },

    toggleSetting(key) {
        if (key === 'confirmModal') {
            this.data.settings.confirmModal = document.getElementById('setting-confirm-modal').checked;
        } else if (key === 'theme') {
            this.data.settings.theme = document.getElementById('setting-theme').value;
            this.applyTheme();
        }
        this.saveData();
    },

    applyTheme() {
        const theme = this.data.settings.theme;
        let effectiveTheme = theme;

        if (theme === 'auto') {
            const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            effectiveTheme = systemDark ? 'dark' : 'light';
        }

        document.documentElement.setAttribute('data-theme', effectiveTheme);

        // Optional: Update meta theme-color for mobile browsers
        const color = effectiveTheme === 'dark' ? '#1E1E1E' : '#E65100'; // Surface or Primary
        let meta = document.querySelector('meta[name="theme-color"]');
        if (!meta) {
            meta = document.createElement('meta');
            meta.name = 'theme-color';
            document.head.appendChild(meta);
        }
        meta.content = color;
    },

    shareList() {
        const itemsToBuy = this.data.items.filter(i => !i.inCart);

        if (itemsToBuy.length === 0) {
            alert('Sua lista de compras está vazia! Adicione itens antes de compartilhar.');
            return;
        }

        let text = "*🛒 Minha Lista de Compras*\n";

        // Group by Category (Reuse reasoning logic or simplify)
        const categories = {};
        itemsToBuy.forEach(item => {
            if (!categories[item.category]) categories[item.category] = [];
            categories[item.category].push(item);
        });

        // Category Dictionary (Reuse)
        const categoryLabels = {
            'frutas': '🍎 Frutas & Verduras',
            'legumes': '🥦 Legumes',
            'carnes': '🥩 Carnes & Frios',
            'padaria': '🍞 Padaria',
            'limpeza': '🧹 Limpeza',
            'cereais': '🌾 Cereais & Grãos',
            'bebidas': '🥤 Bebidas',
            'higiene': '🧴 Higiene Pessoal',
            'congelados': '❄️ Congelados',
            'petshop': '🐾 Pet Shop',
            'temperos': '🌶️ Temperos',
            'outros': '📦 Outros'
        };

        const order = ['frutas', 'legumes', 'carnes', 'padaria', 'cereais', 'bebidas', 'limpeza', 'higiene', 'outros'];
        Object.keys(categories).forEach(cat => { if (!order.includes(cat)) order.push(cat); });

        order.forEach(cat => {
            if (!categories[cat]) return;
            text += `\n*${categoryLabels[cat] || 'Outros'}*\n`;
            categories[cat].forEach(item => {
                const qty = item.quantity > 1 || item.packaging !== 'un'
                    ? ` (${item.quantity}${item.packaging})`
                    : '';
                const brand = item.brand ? ` - ${item.brand}` : '';
                text += `- ${item.name}${qty}${brand}\n`;
            });
        });

        const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
        window.open(url, '_blank');
    },

    adjustFormQty(delta) {
        const input = document.getElementById('input-qty');
        let val = parseFloat(input.value) || 1;

        // If it's a small decimal (e.g. 0.5), we might want to increment by 0.1 or 0.5?
        // For simplicity, let's keep +/- 1 for buttons, but allow manual decimal input.
        // If user typed 0.5 and hits +, it goes to 1.5. Matches standard expectation.

        val += delta;

        // Prevent negative or zero if that's the rule, though 0.5 is valid.
        // Let's set a minimum of 0.001
        if (val < 0.001) val = 1; // Reset to 1 if they go too low or crazy

        // Clean up float precision artifacts if necessary (e.g. 1.00000002)
        // input.value = Math.round(val * 1000) / 1000;
        // But simply setting it should be fine for now:
        input.value = parseFloat(val.toFixed(3)); // Max 3 decimals
    },

    // --- UI State ---

    switchTab(tabName) {
        this.data.currentTab = tabName;

        // Update tab styles
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.getElementById(`tab-${tabName}`).classList.add('active');

        // Show/Hide Summary
        const summary = document.getElementById('cart-summary');
        const searchBar = document.getElementById('search-bar');
        const fab = document.getElementById('main-fab');

        if (tabName === 'cart') {
            summary.style.display = 'flex';
            searchBar.style.display = 'none'; // Hide search in cart for cleaner look
            fab.classList.add('with-footer');

            // Change FAB to Restore Button
            fab.setAttribute('aria-label', 'Voltar tudo para a lista');
            fab.onclick = () => this.returnAllToList();
            fab.innerHTML = `
                <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                    <path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z" />
                </svg>`;
        } else {
            summary.style.display = 'none';
            searchBar.style.display = 'block';
            fab.classList.remove('with-footer');

            // Change FAB back to Add Button
            fab.setAttribute('aria-label', 'Adicionar Novo Item');
            fab.onclick = () => this.openItemModal();
            fab.innerHTML = `
                <svg width="32" height="32" viewBox="0 0 24 24" fill="white">
                    <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
                </svg>`;
        }

        this.render();
    },

    openItemModal(item = null) {
        const modal = document.getElementById('add-modal');
        const title = document.getElementById('modal-title');
        // Note: Button text update handled by verifying its existence if needed, 
        // but easier to just update contextually if purely text. 
        // Since we moved button inside form in HTML, we might invoke text change here.
        const btnSave = document.getElementById('btn-save-item');

        const idInput = document.getElementById('input-id');
        const nameInput = document.getElementById('input-name');
        const brandInput = document.getElementById('input-brand');
        const qtyInput = document.getElementById('input-qty');
        const packInput = document.getElementById('input-pack');
        const priceInput = document.getElementById('input-price');
        const deleteBtn = document.getElementById('btn-delete-modal');

        if (item) {
            this.editingItemId = item.id; // Store editing ID for delete
            // Edit Mode
            if (title) title.textContent = 'Editar Produto';
            if (btnSave) btnSave.textContent = 'Salvar Alterações';
            if (deleteBtn) deleteBtn.style.display = 'block';

            idInput.value = item.id;
            nameInput.value = item.name;
            brandInput.value = item.brand || '';
            qtyInput.value = item.quantity;
            packInput.value = item.packaging;
            priceInput.value = item.price || '';

            // Category Selection
            document.querySelectorAll('.category-option').forEach(el => el.classList.remove('selected'));
            const catEl = document.querySelector(`.category-option input[value="${item.category}"]`);
            if (catEl) {
                catEl.checked = true;
                catEl.closest('label').classList.add('selected');
            }
        } else {
            this.editingItemId = null;
            // Add Mode
            if (title) title.textContent = 'Adicionar Produto';
            if (btnSave) btnSave.textContent = 'Adicionar à Lista';
            if (deleteBtn) deleteBtn.style.display = 'none';

            document.getElementById('add-item-form').reset();
            idInput.value = '';

            // Reset category default
            document.querySelectorAll('.category-option').forEach(el => el.classList.remove('selected'));
            const defaultCat = document.querySelector('.category-option input[value="frutas"]');
            if (defaultCat) {
                defaultCat.checked = true;
                defaultCat.closest('label').classList.add('selected');
            }
        }

        modal.classList.add('open');
        setTimeout(() => nameInput.focus(), 300);
    },

    deleteItemFromModal() {
        if (this.editingItemId) {
            this.deleteItem(this.editingItemId);
        }
    },

    closeModal() {
        document.getElementById('add-modal').classList.remove('open');
        this.editingItemId = null;
    },

    selectCategory(element, value) {
        // Visual update for custom radio implementation
        document.querySelectorAll('.category-option').forEach(el => el.classList.remove('selected'));
        element.classList.add('selected');
        // The radio input inside is automatically handled by browser if we don't prevent default
    },

    // --- Rendering ---

    render() {
        const container = document.getElementById('main-content');
        container.innerHTML = '';

        // Filter items based on tab
        let visibleItems = this.data.items.filter(item => {
            return this.data.currentTab === 'list' ? !item.inCart : item.inCart;
        });

        // Filter by Search Query
        if (this.searchQuery) {
            visibleItems = visibleItems.filter(item => {
                const normalizedQuery = this.normalizeText(this.searchQuery);
                const normalizedName = this.normalizeText(item.name);
                const normalizedBrand = this.normalizeText(item.brand);
                return normalizedName.includes(normalizedQuery) ||
                    (normalizedBrand && normalizedBrand.includes(normalizedQuery));
            });
        }

        // Calculate totals for footer
        const cartItems = this.data.items.filter(i => i.inCart);
        const total = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        document.getElementById('cart-count').textContent = cartItems.length;
        document.getElementById('cart-total').textContent = total.toFixed(2).replace('.', ',');

        // Update Cart Icon (Inline SVG)
        const cartContainer = document.getElementById('cart-icon-container');

        // Define SVGs
        const svgEmpty = `
            <svg width="32" height="32" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="30" cy="90" r="7" fill="#333" />
                <circle cx="80" cy="90" r="7" fill="#333" />
                <path d="M70 90H40L30 50H20" stroke="#78909C" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M25 50L35 90" stroke="#78909C" stroke-width="4" stroke-linecap="round"/>
                <path d="M30 50L35 80H85L95 50H30Z" fill="#B0BEC5" fill-opacity="0.3" stroke="#546E7A" stroke-width="3" stroke-linejoin="round"/>
                <path d="M45 50L48 80M60 50L61 80M75 50L74 80" stroke="#546E7A" stroke-width="2"/>
                <path d="M32 60H92M34 70H88" stroke="#546E7A" stroke-width="2"/>
                <path d="M20 50L13 36H8" stroke="#78909C" stroke-width="6" stroke-linecap="round"/>
                <path d="M8 36H16" stroke="#37474F" stroke-width="6" stroke-linecap="round"/>
            </svg>`;

        const svgFull = `
             <svg width="32" height="32" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                <!-- Items inside -->
                <rect x="40" y="30" width="15" height="40" fill="#FF9800" rx="2" transform="rotate(-10 40 30)"/>
                <circle cx="65" cy="40" r="12" fill="#F44336" />
                <rect x="70" y="25" width="10" height="35" fill="#4CAF50" rx="2" transform="rotate(15 70 25)"/>
                
                <!-- Front of Basket (Semi-transparent to show items) -->
                <circle cx="30" cy="90" r="7" fill="#333" />
                <circle cx="80" cy="90" r="7" fill="#333" />
                <path d="M70 90H40L30 50H20" stroke="#78909C" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M25 50L35 90" stroke="#78909C" stroke-width="4" stroke-linecap="round"/>
                <path d="M30 50L35 80H85L95 50H30Z" fill="#B0BEC5" fill-opacity="0.4" stroke="#546E7A" stroke-width="3" stroke-linejoin="round"/>
                <path d="M45 50L48 80M60 50L61 80M75 50L74 80" stroke="#546E7A" stroke-width="2"/>
                <path d="M32 60H92M34 70H88" stroke="#546E7A" stroke-width="2"/>
                <path d="M20 50L13 36H8" stroke="#78909C" stroke-width="6" stroke-linecap="round"/>
                <path d="M8 36H16" stroke="#37474F" stroke-width="6" stroke-linecap="round"/>
            </svg>`;

        if (cartContainer) {
            cartContainer.innerHTML = cartItems.length > 0 ? svgFull : svgEmpty;
        }

        // Empty State
        if (visibleItems.length === 0) {
            const emptyText = this.searchQuery
                ? 'Nenhum item encontrado na busca.'
                : (this.data.currentTab === 'list' ? 'Adicione itens clicando no botão +' : 'Seu carrinho está vazio!');

            container.innerHTML = `
                <div class="empty-state">
                    <div style="font-size: 64px; margin-bottom: 20px; filter: grayscale(1);">🛒</div>
                    <h3>${this.data.currentTab === 'list' && !this.searchQuery ? 'Sua lista está vazia!' : 'Ops!'}</h3>
                    <p style="margin-top: 8px;">${emptyText}</p>
                </div>
            `;
            return;
        }

        // Category Dictionary
        const categoryLabels = {
            'frutas': '🍎 Frutas & Verduras',
            'legumes': '🥦 Legumes',
            'carnes': '🥩 Carnes & Frios',
            'padaria': '🍞 Padaria',
            'limpeza': '🧹 Limpeza',
            'cereais': '🌾 Cereais & Grãos',
            'bebidas': '🥤 Bebidas',
            'higiene': '🧴 Higiene Pessoal',
            'congelados': '❄️ Congelados',
            'petshop': '🐾 Pet Shop',
            'temperos': '🌶️ Temperos',
            'outros': '📦 Outros'
        };

        // Group Grouping
        const groupedItems = {};
        visibleItems.forEach(item => {
            if (!groupedItems[item.category]) {
                groupedItems[item.category] = [];
            }
            groupedItems[item.category].push(item);
        });

        // Get sorted keys to preserve order (if we iterate predefined list)
        // or just iterate the keys present. Using predefined order is nicer.
        const order = ['frutas', 'legumes', 'carnes', 'padaria', 'cereais', 'bebidas', 'limpeza', 'higiene', 'outros'];

        // Add any weird categories that might exist to the end
        Object.keys(groupedItems).forEach(cat => {
            if (!order.includes(cat)) order.push(cat);
        });

        order.forEach(category => {
            if (!groupedItems[category]) return;

            const items = groupedItems[category];
            // Sort items by name within category
            items.sort((a, b) => a.name.localeCompare(b.name));

            const isCollapsed = this.collapsedCategories.has(category);
            const label = categoryLabels[category] || 'Outros';
            const count = items.length;

            // Header Container
            const catGroup = document.createElement('div');
            catGroup.className = `category-group ${isCollapsed ? 'collapsed' : ''}`;

            // Header Content - Whole row is clickable for better accessibility
            catGroup.innerHTML = `
                <div class="category-header-row" onclick="app.toggleCategory('${category}')">
                    <div class="category-title">
                        ${label} 
                        <span class="category-count">(${count})</span>
                    </div>
                    <button class="category-toggle-btn ${isCollapsed ? 'btn-show' : 'btn-hide'}">
                        ${isCollapsed ? 'Mostrar' : 'Esconder'}
                    </button>
                </div>
            `;

            container.appendChild(catGroup);

            // Hide items if collapsed
            if (isCollapsed) return;

            // Render Items
            items.forEach(item => {
                // Create Card
                const card = document.createElement('div');
                card.className = `item-card category-${item.category} ${item.inCart ? 'checked' : ''}`;

                // Format price
                const priceDisplay = item.price > 0
                    ? `R$ ${(item.price * item.quantity).toFixed(2).replace('.', ',')}`
                    : '';

                // Edit action (now click/swipe on details)

                card.innerHTML = `
                    <button class="checkbox-large" aria-label="${item.inCart ? 'Desmarcar' : 'Marcar'} ${item.name}" onclick="app.toggleCheck('${item.id}')"></button>
                    
                    <div class="item-details" onclick="app.openEdit('${item.id}')">
                        <div class="item-name">${item.name}</div>
                        <div class="item-meta">
                            ${(item.quantity + '').replace('.', ',')}${item.packaging} ${item.brand ? '• ' + item.brand : ''}
                        </div>
                    </div>

                    <div class="item-actions">
                        ${priceDisplay ? `<div class="item-price">${priceDisplay}</div>` : ''}
                        <button class="btn-icon btn-menu" aria-label="Opções" onclick="app.openEdit('${item.id}')">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
                            </svg>
                        </button>
                    </div>
                `;
                container.appendChild(card);
            });
        });
    },

    // Helper for Edit click
    openEdit(id) {
        // Ensure strictly string comparison to avoid type issues
        const item = this.data.items.find(i => String(i.id) === String(id));
        if (!item) return;

        if (item.inCart) {
            this.openConfirmModal(item);
        } else {
            this.openItemModal(item);
        }
    },

    // Swipe Logic Removed
};

// Initialize
app.init();
