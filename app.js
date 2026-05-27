// SIMULAÇÃO DO MODELO DE DOMÍNIO E PERSISTÊNCIA VIA LOCALSTORAGE
const initialProducts = [
    { id: 1, name: "Mini-Frigorífico Vintage 90L", type: "Frigorífico", price: 12, preference: "Estudante Solo", specs: "Dimensões: 85x45x50cm | Eficiência: Classe A+", desc: "Perfeito para quartos individuais. Silencioso e compacto.", available: true },
    { id: 2, name: "Micro-ondas Digital 20L", type: "Micro-ondas", price: 7, preference: "Estudante Solo", specs: "Potência: 800W | 5 Níveis de Aquecimento", desc: "Aquecimento rápido para rotinas académicas exigentes.", available: true },
    { id: 3, name: "Frigorífico Combinado No-Frost", type: "Frigorífico", price: 22, preference: "Casa Partilhada", specs: "Dimensões: 185x60x60cm | Capacidade: 320L", desc: "Ideal para habitações partilhadas por vários estudantes.", available: true },
    { id: 4, name: "Placa de Indução Dupla Portátil", type: "Cozinha", price: 9, preference: "Estudante Solo", specs: "Controlo Táctil | Temporizador Integrado", desc: "Fácil de arrumar, liga-se a qualquer tomada padrão.", available: true },
    { id: 5, name: "Máquina de Café & Pequeno Almoço", type: "Cozinha", price: 5, preference: "Casa Partilhada", specs: "Filtro Permanente | Jarro de Vidro", desc: "Essencial para as épocas de exames e partilha de despesas.", available: true }
];

// Inicialização da Base de Dados Local
if (!localStorage.getItem('unirent_products')) {
    localStorage.setItem('unirent_products', JSON.stringify(initialProducts));
}
if (!localStorage.getItem('unirent_orders')) {
    localStorage.setItem('unirent_orders', JSON.stringify([]));
}
if (!localStorage.getItem('unirent_tickets')) {
    localStorage.setItem('unirent_tickets', JSON.stringify([]));
}

// Estado em Memória da Aplicação
let currentFilterPreference = ""; 

document.addEventListener("DOMContentLoaded", () => {
    renderProducts();
    updateAuthUI();
});

// UC02: FILTRAGEM E PESQUISA DE PRODUTOS
function renderProducts() {
    const products = JSON.parse(localStorage.getItem('unirent_products'));
    const grid = document.getElementById("productsGrid");
    
    const query = document.getElementById("catalogSearch").value.toLowerCase();
    const typeValue = document.getElementById("filterType").value;
    const priceValue = document.getElementById("filterPrice").value;

    grid.innerHTML = "";

    const filtered = products.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(query) || p.desc.toLowerCase().includes(query);
        const matchesType = !typeValue || p.type === typeValue;
        const matchesPrice = !priceValue || p.price <= parseInt(priceValue);
        const matchesPref = !currentFilterPreference || p.preference === currentFilterPreference;
        return matchesSearch && matchesType && matchesPrice && matchesPref;
    });

    // Fluxo de Exceção / Alternativo: Sem Resultados Disponíveis
    if (filtered.length === 0) {
        grid.innerHTML = `<div class="exception-box">
            <strong>Sem resultados disponíveis</strong><br>
            Não encontrámos equipamentos com os filtros aplicados. Tente redefinir.
        </div>`;
        return;
    }

    filtered.forEach(p => {
        const card = document.createElement("div");
        card.className = "product-card";
        card.innerHTML = `
            <h4>${p.name}</h4>
            <p class="product-desc">${p.desc}</p>
            <span class="product-meta-specs">${p.specs}</span>
            <div class="product-footer">
                <span class="price-tag">${p.price}.00€<small>/mês</small></span>
                <button class="btn-action btn-primary" onclick="openDetailsModal(${p.id})">Consultar</button>
            </div>
        `;
        grid.appendChild(card);
    });
}

function handleFilterChange() {
    renderProducts();
}

function setPreferenceFilter(pref) {
    currentFilterPreference = pref;
    document.querySelectorAll(".suggestions-pill-box .pill").forEach(el => {
        el.classList.remove("active");
        if(el.textContent === (pref || "Todos")) el.classList.add("active");
    });
    renderProducts();
}

// NAVEGAÇÃO ENTRE ECRÃS (MOBILE FLOW CONTROL)
function switchScreen(screenId, navId) {
    document.querySelectorAll(".app-screen").forEach(s => s.classList.remove("active"));
    document.querySelectorAll(".app-bottom-nav .nav-item").forEach(n => n.classList.remove("active"));
    
    document.getElementById(screenId).classList.add("active");
    document.getElementById(navId).classList.add("active");

    if (screenId === 'screen-rentals') renderRentalsScreen();
    if (screenId === 'screen-admin') renderAdminDashboard();
}

// MODAL DE DETALHES E PROCESSO DE RESERVA (UC03)
function openDetailsModal(id) {
    const products = JSON.parse(localStorage.getItem('unirent_products'));
    const prod = products.find(p => p.id === id);
    const body = document.getElementById("detailsModalBody");
    
    document.getElementById("detailsTitle").textContent = prod.name;
    body.innerHTML = `
        <p style="font-size:0.9rem; margin-bottom:10px;">${prod.desc}</p>
        <p style="font-size:0.8rem; background:#f1f3f5; padding:8px; border-radius:6px; margin-bottom:12px;">${prod.specs}</p>
        
        <div class="form-group">
            <label>Duração do Aluguer (Múltiplos de Períodos Académicos):</label>
            <select id="rentalDuration">
                <option value="6">1 Semestre (6 meses)</option>
                <option value="10">Ano Letivo Completo (10 meses)</option>
                <option value="12">Anual (12 meses)</option>
            </select>
        </div>
        <div class="form-group">
            <label>Agendamento de Entrega Flexível:</label>
            <input type="date" id="deliveryDate" required>
        </div>
        <div style="margin-top:14px; background:#e6f0fa; padding:10px; border-radius:6px; font-size:0.85rem;">
            <strong>BR-01:</strong> A reserva definitiva exige um perfil validado e simulação de pagamento digital seguro.
        </div>
        <button class="btn-block btn-primary btn-action" style="margin-top:12px;" onclick="executeReservation(${prod.id})">Confirmar e Pagar</button>
    `;
    document.getElementById("detailsModal").style.display = "flex";
}

function closeDetailsModal() {
    document.getElementById("detailsModal").style.display = "none";
}

function executeReservation(productId) {
    const user = JSON.parse(localStorage.getItem('unirent_user'));
    if (!user || user.role !== "Estudante") {
        alert("Acesso Recusado (BR-01): Deve estar autenticado como Estudante para realizar alugueres.");
        closeDetailsModal();
        openAuthModal();
        return;
    }

    const products = JSON.parse(localStorage.getItem('unirent_products'));
    const prod = products.find(p => p.id === productId);
    const duration = document.getElementById("rentalDuration").value;
    const date = document.getElementById("deliveryDate").value;

    if(!date) { alert("Por favor selecione uma data válida para a entrega flexível."); return; }

    const orders = JSON.parse(localStorage.getItem('unirent_orders'));
    orders.push({
        orderId: Date.now(),
        userEmail: user.email,
        productName: prod.name,
        price: prod.price,
        duration: duration,
        deliveryDate: date,
        status: "Paga / Agendada"
    });

    localStorage.setItem('unirent_orders', JSON.stringify(orders));
    alert(`Sucesso! Pagamento Processado. O seu equipamento foi reservado e a entrega agendada para ${date}.`);
    closeDetailsModal();
    switchScreen('screen-rentals', 'nav-rentals');
}

// UC01: SEGURANÇA E AUTENTICAÇÃO COM LOGICA DE PERMISSÕES
function openAuthModal() {
    document.getElementById("authModal").style.display = "flex";
}
function closeAuthModal() {
    document.getElementById("authModal").style.display = "none";
}
function toggleAuthMode() {
    const mode = document.getElementById("authMode").value;
    if(mode === "login") {
        document.getElementById("authMode").value = "register";
        document.getElementById("modalTitle").textContent = "Criar Nova Conta";
        document.getElementById("modalTogglePrompt").textContent = "Já tem conta? Faça login aqui.";
    } else {
        document.getElementById("authMode").value = "login";
        document.getElementById("modalTitle").textContent = "Entrar na UniRent";
        document.getElementById("modalTogglePrompt").textContent = "Não tem conta? Registe-se aqui.";
    }
}

function handleAuthSubmit(e) {
    e.preventDefault();
    const email = document.getElementById("authEmail").value;
    const role = document.getElementById("authRole").value;

    const userSession = { email, role };
    localStorage.setItem('unirent_user', JSON.stringify(userSession));
    
    closeAuthModal();
    updateAuthUI();
    alert(`Autenticação efetuada com sucesso como: ${role}`);
    location.reload(); 
}

function logout() {
    localStorage.removeItem('unirent_user');
    updateAuthUI();
    location.reload();
}

function updateAuthUI() {
    const user = JSON.parse(localStorage.getItem('unirent_user'));
    const profileArea = document.getElementById("userProfileArea");
    
    // Esconder abas administrativas de forma preventiva (Controlo de Acessos)
    document.getElementById("nav-admin").style.display = "none";
    document.getElementById("nav-partner").style.display = "none";

    if (user) {
        const shortName = user.email.split('@')[0];
        profileArea.innerHTML = `<span style="font-size:0.75rem;margin-right:6px;">(${user.role})</span><button onclick="logout()">Sair</button>`;
        
        // Ativação baseada no modelo UML de papéis de utilizador
        if (user.role === "Admin") {
            document.getElementById("nav-admin").style.display = "flex";
        } else if (user.role === "Parceiro") {
            document.getElementById("nav-partner").style.display = "flex";
        }
    } else {
        profileArea.innerHTML = `<button onclick="openAuthModal()">Entrar</button>`;
    }
}

// GESTÃO DE AVARIAS E COMPONENTES DE ECOSSISTEMA (UC06)
function renderRentalsScreen() {
    const user = JSON.parse(localStorage.getItem('unirent_user'));
    const section = document.getElementById("myRentalsSection");

    if (!user || user.role !== "Estudante") {
        section.innerHTML = `<div class="exception-box">Efetue login como Estudante para gerir os seus alugueres e submeter relatórios de avarias técnicas.</div>`;
        return;
    }

    const orders = JSON.parse(localStorage.getItem('unirent_orders')).filter(o => o.userEmail === user.email);
    const tickets = JSON.parse(localStorage.getItem('unirent_tickets')).filter(t => t.userEmail === user.email);

    if (orders.length === 0) {
        section.innerHTML = `<p style="font-size:0.85rem;color:#6c757d;">Ainda não tem nenhum aluguer ativo para o presente ano letivo.</p>`;
        return;
    }

    let html = `<h3>Os Meus Equipamentos</h3>`;
    orders.forEach(o => {
        html += `
            <div class="service-card" style="border-left-color: var(--success); margin-top:8px;">
                <h4>${o.productName}</h4>
                <p>Contrato: ${o.duration} meses | Estado: <strong>${o.status}</strong></p>
                <div style="margin-top:8px; display:flex; gap:6px;">
                    <button class="btn-icon" onclick="triggerTicketForm('${o.productName}')">🚨 Reportar Avaria</button>
                    <button class="btn-icon" onclick="alert('Pedido de extensão enviado para análise contratual.')">➕ Prolongar</button>
                </div>
            </div>
        `;
    });

    if(tickets.length > 0) {
        html += `<h3 style="margin-top:16px;">Histórico de Manutenções</h3>`;
        tickets.forEach(t => {
            html += `
                <div class="service-card" style="border-left-color: var(--warning);">
                    <p style="font-size:0.75rem; color:#6c757d;">Ref: Ticket #${t.id}</p>
                    <p><strong>${t.equip}</strong> - ${t.desc}</p>
                    <p style="font-size:0.8; margin-top:4px;">Estado do Pedido: <span class="badge neutral">${t.status}</span></p>
                </div>
            `;
        });
    }

    section.innerHTML = html;
}

function triggerTicketForm(equipName) {
    const desc = prompt(`Descreva sumariamente o problema ou avaria técnica detetada no seu ${equipName}:`);
    if(!desc) return;

    const user = JSON.parse(localStorage.getItem('unirent_user'));
    const tickets = JSON.parse(localStorage.getItem('unirent_tickets'));
    
    tickets.push({
        id: Math.floor(Math.random() * 9000) + 1000,
        userEmail: user.email,
        equip: equipName,
        desc: desc,
        status: "Técnico Notificado / Em Triagem"
    });

    localStorage.setItem('unirent_tickets', JSON.stringify(tickets));
    alert("Ocorrência registada com sucesso. A equipa técnica UniRent entrará em contacto num período máximo de 24 horas.");
    renderRentalsScreen();
}

// CHANGE REQUEST 1: PAINEL DE INDICADORES DA PLATAFORMA (ADMIN DASHBOARD)
function renderAdminDashboard() {
    const filter = document.getElementById("adminTimeFilter").value;
    const box = document.getElementById("adminDashboardContent");

    // Fluxo de Exceção: Período Sem Dados Escolhido pelo Administrador
    if (filter === "vazio") {
        box.innerHTML = `
            <div class="exception-box">
                <strong>Sem dados operacionais para o período</strong><br>
                Não existem registos nem transações guardadas no LocalStorage para o filtro temporal selecionado.
            </div>`;
        return;
    }

    // Faturação fictícia consoante o filtro temporal
    let multiplier = filter === "diario" ? 1 : (filter === "semanal" ? 7 : 30);
    let totalRevenue = (2450 * (multiplier / 7)).toFixed(2);
    let aov = (18.50 * (multiplier / multiplier)).toFixed(2);

    box.innerHTML = `
        <div class="metrics-row">
            <div class="metric-card">
                <h5>Volume Transações</h5>
                <p class="metric-val">${totalRevenue}€</p>
            </div>
            <div class="metric-card">
                <h5>Valor Médio (AOV)</h5>
                <p class="metric-val">${aov}€</p>
            </div>
            <div class="metric-card">
                <h5>Parceiros Ativos</h5>
                <p class="metric-val">14</p>
            </div>
        </div>

        <div class="chart-container-box">
            <div class="chart-title">Receita por Categoria de Produto</div>
            <div class="donut-simulated"></div>
            <div class="chart-legends">
                <span class="legend-item legend-p1">Frigoríficos (55%)</span>
                <span class="legend-item legend-p2">Micro-ondas (25%)</span>
                <span class="legend-item legend-p3">Outros (20%)</span>
            </div>
        </div>

        <div class="chart-container-box">
            <div class="chart-title">Evolução de Reclamações e Devoluções</div>
            <p style="font-size:0.85rem; color:#495057; font-weight:bold;">Taxa de Incidência Atual: <span style="color:var(--danger)">1.4%</span></p>
            <p style="font-size:0.75rem; color:#6c757d; margin-top:2px;">Métrica de consistência com os Requisitos Não-Funcionais de Qualidade do Serviço.</p>
        </div>
    `;
}

// CHANGE REQUEST 2: FERRAMENTAS DE EXPORTAÇÃO E UTILS
function triggerExport(format) {
    alert(`Ação de Benchmarking: Ficheiro 'UniRent_Partner_Report.${format === 'Excel' ? 'xlsx' : 'pdf'}' gerado e descarregado com sucesso a partir dos dados do LocalStorage.`);
}
