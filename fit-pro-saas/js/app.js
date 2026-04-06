// js/app.js
const app = {
    init() {
        this.cacheDOM();
        this.bindEvents();
        SettingsSystem.init();
        NotificationSystem.init();
        RetentionSystem.init();
        this.checkAuth();
    },

    cacheDOM() {
        this.views = document.querySelectorAll('.view');
        this.navItems = document.querySelectorAll('.nav-item');
        this.sidebar = document.getElementById('sidebar');
        this.loginForm = document.getElementById('loginForm');
        this.studentForm = document.getElementById('studentForm');
        this.logoutBtn = document.getElementById('logoutBtn');
        
        this.studentListBody = document.getElementById('studentListBody');
        this.allStudentListBody = document.getElementById('allStudentListBody');
        
        this.statTotal = document.getElementById('stat-val-1');
        this.statActive = document.getElementById('stat-val-2');
        this.statExtra = document.getElementById('stat-val-3');
    },

    bindEvents() {
        this.navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const view = e.target.closest('.nav-item').dataset.view;
                this.navigate(view);
            });
        });

        if (this.loginForm) {
            this.loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.login();
            });
        }

        if (this.logoutBtn) {
            this.logoutBtn.addEventListener('click', () => {
                this.logout();
            });
        }

        if (this.studentForm) {
            this.studentForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleNewStudent();
            });
        }
    },

    async checkAuth() {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session && session.user) {
            // Fetch extra profile info
            const { data: profile } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', session.user.id)
                .single();

            if (profile) {
                globalStore.currentUser = profile;
                
                // UI setup based on base role
                this.sidebar.classList.remove('hidden');
                document.querySelector('.user-name').textContent = profile.name || 'Usuário';
                const roleLabels = { 'client': 'Assinante', 'affiliate': 'Afiliado Parceiro', 'admin': 'Admin System' };
                document.querySelector('.user-role').textContent = roleLabels[profile.role] || '';

                // Toggle logic based on database roles
                const toggleBtn = document.getElementById('toggleModeBtn');
                if (toggleBtn) toggleBtn.style.display = 'none';

                NotificationSystem.updateBadge(); 
                
                if (profile.role === 'admin') {
                    this.navigate('admin');
                } else {
                    this.navigate('dashboard');
                }
            } else {
                this.sidebar.classList.add('hidden');
                this.navigate('login');
            }
        } else {
            this.sidebar.classList.add('hidden');
            this.navigate('login');
        }
    },

    async login() {
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;

        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email: email,
                password: password
            });

            if (error) {
                alert("Erro ao entrar: " + error.message);
                return;
            }
            
            this.checkAuth();
        } catch(e) {
            alert("Falha: " + e.message);
        }
    },

    toggleRoleMode() {
        if (!globalStore.currentUser || globalStore.currentUser.baseRole !== 'affiliate') return;
        
        if (globalStore.currentUser.role === 'affiliate') {
             globalStore.currentUser.role = 'client';
        } else {
             globalStore.currentUser.role = 'affiliate';
        }

        localStorage.setItem('fitpro_auth_data', JSON.stringify(globalStore.currentUser));
        this.checkAuth();
    },

    async logout() {
        await supabase.auth.signOut();
        globalStore.currentUser = null;
        this.sidebar.classList.add('hidden');
        this.navigate('login');
    },

    navigate(viewId) {
        // Handle Sidebar constraints based on Roles
        const role = globalStore.currentUser.role;
        const gamificationNav = document.getElementById('nav-gamification');
        const adminNav = document.getElementById('nav-admin');
        const settingsNav = document.getElementById('nav-settings');
        
        this.navItems.forEach(nav => {
            nav.style.display = 'none'; // Hide all logically to re-render
        });

        if (role === 'admin') {
            if (adminNav) adminNav.style.display = 'flex';
        } else if (role === 'affiliate') {
            this.navItems.forEach(nav => {
                // Afiliado puro não vê recursos de Treino do Consumidor
                if (nav.dataset.view === 'new-student' || nav.dataset.view === 'students' || nav.dataset.view === 'admin' || nav.dataset.view === 'create-workout' || nav.dataset.view === 'nutrition-table' || nav.dataset.view === 'diet-control') {
                     nav.style.display = 'none';
                } else {
                     nav.style.display = 'flex';
                }
            });
        } else if (role === 'client') {
            this.navItems.forEach(nav => {
                if (nav.dataset.view === 'gamification' || nav.dataset.view === 'admin' || nav.dataset.view === 'new-student') {
                     nav.style.display = 'none';
                } else {
                     nav.style.display = 'flex';
                }
            });
        }

        if (viewId === 'new-student' && role === 'affiliate') {
            const affiliateId = globalStore.currentUser.id;
            const directClientsCount = globalStore.clients.filter(c => c.referredBy === affiliateId).length * 11;
            const unlocked = directClientsCount >= 10;
            
            let message = `Seu link de indicação para CLIENTES: fitpro.app/ref_c/${affiliateId}\n(Gere comissão Nível 1 - 30% = R$14,97 por venda).`;
            if (unlocked) message += `\n\nREDE DESBLOQUEADA!\nSeu link para recrutar AFILIADOS: fitpro.app/ref_a/${affiliateId}\n(Gere comissão Nível 2 indireta - 20% = R$9,98 pela rede).`;
            else message += `\n\nREDE BLOQUEADA (${directClientsCount}/10 clientes).\nAtinja 10 ativos para desbloquear link de rede.`;
            alert(message);
            return;
        }

        this.views.forEach(v => {
            v.classList.remove('active');
            v.classList.add('hidden');
        });

        this.navItems.forEach(nav => {
            nav.classList.remove('active');
            if (nav.dataset.view === viewId) nav.classList.add('active');
        });

        const targetView = document.getElementById(`view-${viewId}`);
        if (targetView) targetView.classList.remove('hidden');
        if (targetView) targetView.classList.add('active');
        
        if (viewId === 'dashboard' || viewId === 'students') this.updateDashboard();
        else if (viewId === 'gamification') GamificationSystem.render();
        else if (viewId === 'settings') SettingsSystem.render();
        else if (viewId === 'notifications') NotificationSystem.render('all');
        else if (viewId === 'admin') AdminSystem.renderInit();
        else if (viewId === 'nutrition-table') WorkoutSystem.renderTable();
        else if (viewId === 'create-workout') {
             if (WorkoutSystem.currentRoutines.length === 0 && globalStore.currentUser && globalStore.currentUser.customWorkout) {
                 WorkoutSystem.currentRoutines = globalStore.currentUser.customWorkout;
             }
             WorkoutSystem.renderWorkoutUI();
        }
        else if (viewId === 'diet-control') DietSystem.render();
    },

    updateDashboard() {
        const role = globalStore.currentUser.role;
        const currentUserId = globalStore.currentUser.id;

        if (role === 'client') {
            document.getElementById('dashboard-subtitle').textContent = "Acompanhe seu progresso e mantenha a consistência";
            document.getElementById('stat-title-1').textContent = "Total de Treinos (Check-ins)";
            document.getElementById('stat-title-2').textContent = "Sequência (Streak)";
            document.getElementById('stat-title-3').textContent = "Status de Ausência";
            
            let records = globalStore.clients.filter(c => c.clientId === currentUserId);
            if(records.length === 0 && globalStore.clients.length > 0) records = globalStore.clients;
            
            // Retention Metrics Rendering
            const habits = RetentionSystem.calculateStats(currentUserId);
            
            this.statTotal.innerHTML = `${habits.total} <br><span style="font-size:0.5em; font-weight:normal; color:#94a3b8">treinos concluídos</span>`;
            
            const streakColor = habits.streak > 0 ? "var(--clr-warning)" : "var(--clr-text-muted)";
            this.statActive.innerHTML = `<span style="color:${streakColor}">${habits.streak} 🔥</span><br><span style="font-size:0.5em; font-weight:normal; color:#94a3b8">dias seguidos</span>`;
            
            if (habits.daysAbsent >= 3) {
                this.statExtra.innerHTML = `<span class="text-danger" style="font-weight:bold"><i class="fa-solid fa-triangle-exclamation"></i> ${habits.daysAbsent} dias ausente</span>`;
            } else if (habits.daysAbsent === 0) {
                this.statExtra.innerHTML = `<span class="text-success" style="font-weight:bold"><i class="fa-solid fa-check"></i> Em dia (Hoje)</span>`;
            } else {
                this.statExtra.innerHTML = `<span class="text-warning"><i class="fa-solid fa-clock"></i> ${habits.daysAbsent} dia(s) ausente</span>`;
            }

            // Repurpose Dashboard Action button to Check-in
            const actionBtn = document.getElementById('btn-dashboard-action');
            if(actionBtn) {
                if (habits.missingToday) {
                    actionBtn.innerHTML = `<i class="fa-solid fa-fire text-warning"></i> Fazer Check-in Hoje`;
                    actionBtn.className = "btn btn-outline";
                    actionBtn.style.borderColor = "var(--clr-warning)";
                    actionBtn.style.color = "var(--clr-warning)";
                    actionBtn.onclick = () => RetentionSystem.doCheckIn();
                } else {
                    actionBtn.innerHTML = `<i class="fa-solid fa-check"></i> Treino Concluído`;
                    actionBtn.className = "btn btn-outline";
                    actionBtn.style.opacity = "0.5";
                    actionBtn.onclick = null;
                }
            }
            
            document.getElementById('recent-list-title').textContent = "Meus Planos Recentes";
            document.getElementById('recentListHead').innerHTML = `<tr><th>Data</th><th>Objetivo</th><th>Nível</th><th>Status</th><th>Ações</th></tr>`;
            document.getElementById('allListHead').innerHTML = `<tr><th>Data / Nome</th><th>Idade</th><th>Objetivo</th><th>Nível</th><th>Ações</th></tr>`;

            this.renderRecordsTable(this.studentListBody, records.slice(0, 5), 'client');
            this.renderRecordsTable(this.allStudentListBody, records, 'client');
            
        } else if (role === 'affiliate') {
            const currentUserId = globalStore.currentUser.id;
            const actionBtn = document.getElementById('btn-dashboard-action');
            if (actionBtn) {
                 actionBtn.innerHTML = `<i class="fa-solid fa-link"></i> Gerar Link de Afiliado`;
                 actionBtn.className = "btn btn-primary";
                 actionBtn.style = "";
                 actionBtn.onclick = () => {
                     const directClientsCount = globalStore.clients.filter(c => c.referredBy === currentUserId).length * 11;
                     const unlocked = directClientsCount >= 10;
                     let message = `Link Venda de Planos:\nfitpro.app/ref_c/${currentUserId}`;
                     if (unlocked) message += `\n\nLink Cativar Afiliados L2:\nfitpro.app/ref_a/${currentUserId}`;
                     else message += `\n\n(L2 bloqueado. Atinja 10 ativos na L1)`;
                     alert(message);
                 };
            }

            document.getElementById('dashboard-subtitle').textContent = "Sua hierarquia de rede e comissões L1 / L2";
            document.getElementById('stat-title-1').textContent = "Clientes Diretos (L1)";
            document.getElementById('stat-title-2').textContent = "Ganhos Mensais (L1 + L2)";
            document.getElementById('stat-title-3').textContent = "Desbloqueio de Rede";
            
            const direct = globalStore.clients.filter(c => c.referredBy === currentUserId);
            const directCount = direct.length * 11;
            const indirectCount = directCount >= 10 ? Math.floor(directCount * 0.4) : 0;
            
            const ticketPrice = 49.90;
            const commissionL1 = ticketPrice * 0.30;
            const commissionL2 = ticketPrice * 0.20;

            const earningsL1 = directCount * commissionL1;
            const earningsL2 = indirectCount * commissionL2;
            const totalMonthly = earningsL1 + earningsL2;

            const unlocked = directCount >= 10;
            const unlockBadge = unlocked 
                ? `<span class="badge badge-manutencao">Desbloqueado</span>` 
                : `<span class="badge badge-avancado" style="color:var(--clr-danger);border-color:var(--clr-danger)">Bloqueado (${directCount}/10)</span>`;

            this.statTotal.innerHTML = `${directCount} <br><span style="font-size:0.5em; font-weight:normal; color:#94a3b8">Sub-afiliados L2: ${indirectCount}</span>`;
            this.statActive.innerHTML = `R$ ${totalMonthly.toFixed(2)}<br><span style="font-size:0.5em; font-weight:normal; color:#94a3b8">Ganhos Totais (All-time): R$ ${(totalMonthly * 3).toFixed(2)}</span>`;
            this.statExtra.innerHTML = unlockBadge;
            
            document.getElementById('recent-list-title').textContent = "Últimas Conversões L1 (Diretos)";
            document.getElementById('recentListHead').innerHTML = `<tr><th>Cliente</th><th>Data</th><th>Tier</th><th>Comissão L1 (30%)</th><th>Status</th></tr>`;
            document.getElementById('allListHead').innerHTML = `<tr><th>Cliente</th><th>Mensalidade</th><th>Hierarquia</th><th>Sua Comissão</th><th>Ações</th></tr>`;

            this.renderRecordsTable(this.studentListBody, direct.slice(0, 5), 'affiliate_recent');
            const mixedTable = [...direct, ...Array.from({length: indirectCount}, (_, i) => ({name: `Rede Nível 2 - #${i}`, date: 'Recente', isIndirect: true}))];
            this.renderRecordsTable(this.allStudentListBody, mixedTable, 'affiliate_all');
        }
    },

    renderRecordsTable(tbody, records, mode) {
        if (!tbody) return;
        tbody.innerHTML = '';
        if (records.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--clr-text-muted)">Nenhum registro encontrado.</td></tr>`;
            return;
        }

        records.forEach((record) => {
            const tr = document.createElement('tr');
            if (mode === 'client') {
                tr.innerHTML = `
                    <td><strong>${record.date}</strong><br><span style="font-size:0.8em; color:gray">${record.planName || '-'}</span></td>
                    <td><span class="badge badge-${record.goal}">${record.goal}</span></td>
                    <td><span class="badge badge-${record.level}">${record.level}</span></td>
                    <td><span class="text-success"><i class="fa-solid fa-circle-check"></i> Ativo</span></td>
                    <td>
                        <button class="btn btn-outline" style="padding: 0.25rem 0.5rem; font-size: 0.75rem;" onclick="app.generateAndShowPlan('${record.id}')">
                            <i class="fa-solid fa-eye"></i> Visualizar
                        </button>
                    </td>
                `;
            } else if (mode === 'affiliate_recent') {
                tr.innerHTML = `
                    <td><strong>${record.name || 'Usuário'}</strong></td>
                    <td>${record.date || 'Hoje'}</td>
                    <td>L1 (Direto)</td>
                    <td class="text-success"><strong>R$ 14,97 / mês</strong></td>
                    <td><span class="badge badge-manutencao">Ativo</span></td>
                `;
            } else if (mode === 'affiliate_all') {
                const comRate = record.isIndirect ? 'R$ 9,98 / mês (20%)' : 'R$ 14,97 / mês (30%)';
                const levelNode = record.isIndirect ? '<span style="color:var(--clr-text-muted)">L2 (Demais)</span>' : '<strong>L1 (Direto)</strong>';
                 tr.innerHTML = `
                    <td><strong>${record.name}</strong><br><span style="font-size:0.8em; color:gray">Aderiu ${record.date}</span></td>
                    <td>R$ 49,90</td>
                    <td>${levelNode}</td>
                    <td class="text-success"><strong>${comRate}</strong></td>
                    <td><button class="btn btn-outline" style="padding:0.25rem 0.5rem; font-size:0.75rem;">Detalhes</button></td>
                `;
            }
            tbody.appendChild(tr);
        });
    },

    handleNewStudent() {
        const trackRef = localStorage.getItem('fitpro_referral_cookie');
        const newRecord = {
            id: Date.now().toString(),
            clientId: globalStore.currentUser.id,
            date: new Date().toLocaleDateString('pt-BR'),
            planName: 'Treino Automático',
            name: document.getElementById('studentName').value,
            age: parseInt(document.getElementById('studentAge').value),
            sex: document.getElementById('studentSex').value,
            weight: parseFloat(document.getElementById('studentWeight').value),
            height: parseInt(document.getElementById('studentHeight').value),
            goal: document.getElementById('studentGoal').value,
            level: document.getElementById('studentLevel').value,
            frequency: document.getElementById('studentFrequency').value,
            referredBy: trackRef || null,
            statusSystem: 'Ativo' // Managed by admin
        };

        globalStore.clients.unshift(newRecord);
        this.studentForm.reset();
        
        if (trackRef && globalStore.currentUser.role === 'client') {
             NotificationSystem.add({
                userId: trackRef,
                title: '💸 Comissão Recebida (Nível 1)',
                text: `O usuário "${newRecord.name}" assinou ativamente via seu link direto.`,
                type: 'commission'
             });
        }
        
        const emailChecked = document.getElementById('profileNotif');
        if (!emailChecked || emailChecked.checked) {
              NotificationSystem.sendEmail(globalStore.currentUser.email, 'Seu Plano FitPro está pronto', `Planos gerado.`);
        }

        this.generateAndShowPlan(newRecord.id);
    },

    generateAndShowPlan(recordId) {
        let record = globalStore.clients.find(c => c.id === recordId);
        if (!record) return;

        const macros = calculator.calculateMacros(record);
        
        document.getElementById('planStudentName').textContent = record.name;
        document.getElementById('planCalories').textContent = macros.calories;
        document.getElementById('planProtein').textContent = `${macros.protein}g`;
        document.getElementById('planCarbs').textContent = `${macros.carbs}g`;
        document.getElementById('planFats').textContent = `${macros.fats}g`;
        document.getElementById('planWater').textContent = macros.water;

        const goalMap = { 'emagrecimento': 'Emagrecimento', 'hipertrofia': 'Hipertrofia Muscular', 'manutencao': 'Manutenção' };
        document.getElementById('planSummaryList').innerHTML = `
            <li><span class="label">Idade:</span> <span class="val">${record.age} anos</span></li>
            <li><span class="label">Peso / Altura:</span> <span class="val">${record.weight} kg / ${record.height} cm</span></li>
            <li><span class="label">Seu Objetivo:</span> <span class="val text-primary" style="font-weight:700">${goalMap[record.goal] || record.goal}</span></li>
            <li><span class="label">Experiência:</span> <span class="val" style="text-transform: capitalize;">${record.level}</span></li>
            <li><span class="label">Disponibilidade:</span> <span class="val">${record.frequency} dias/semana</span></li>
        `;

        const training = trainingGenerator.generateRoutine(record);
        document.getElementById('planSplitType').textContent = training.splitName;

        const routinesContainer = document.getElementById('trainingRoutines');
        routinesContainer.innerHTML = ''; 

        training.routines.forEach(routine => {
            const dayDiv = document.createElement('div');
            dayDiv.className = 'routine-day';
            let htmlStr = `<div class="routine-header"><h4><i class="fa-solid fa-calendar-day"></i> ${routine.day}</h4></div>`;
            htmlStr += `<div class="exercise-list">`;
            routine.exercises.forEach(ex => {
                htmlStr += `
                <div class="exercise-item">
                    <div class="exercise-name">
                        <span style="font-size:0.75rem; color: var(--clr-text-muted); display:block; margin-bottom: 2px;">Foco: ${ex.group}</span>
                        ${ex.name}
                    </div>
                    <div class="exercise-stat">
                        <span class="label">Séries</span>
                        <span class="val">${ex.sets}</span>
                    </div>
                </div>`;
            });
            htmlStr += `</div>`;
            dayDiv.innerHTML = htmlStr;
            routinesContainer.appendChild(dayDiv);
        });

        this.navigate('plan');
    }
};

const SettingsSystem = {
    init() {
        const profileForm = document.getElementById('profileForm');
        if (profileForm) profileForm.addEventListener('submit', (e) => this.updateProfile(e));
        
        const withdrawForm = document.getElementById('withdrawForm');
        if (withdrawForm) withdrawForm.addEventListener('submit', (e) => this.requestWithdrawal(e));
    },

    render() {
        const user = globalStore.currentUser;
        if(document.getElementById('profileName')) document.getElementById('profileName').value = user.name || '';
        
        const affSection = document.getElementById('settings-affiliate-section');
        if (affSection) {
            if(user.role === 'affiliate') {
                affSection.style.display = 'block';
                this.renderWallet();
            } else affSection.style.display = 'none';
        }
    },

    renderWallet() {
        const currentUserId = globalStore.currentUser.id;
        const directCount = globalStore.clients.filter(c => c.referredBy === currentUserId).length * 11;
        
        let customAdditions = 0;
        let relevantTxns = globalStore.transactions ? globalStore.transactions.filter(t => t.affiliateId === currentUserId) : [];
        
        let withdrawnAmount = 0;
        let pendingWithdrawalAmount = 0;

        relevantTxns.forEach(tx => {
             if(tx.type.includes('Saque')) {
                 if (tx.status === 'Pago') withdrawnAmount += Math.abs(tx.amount);
                 if (tx.status === 'Pendente') pendingWithdrawalAmount += Math.abs(tx.amount);
             } else if (tx.type.includes('Ajuste Manual')) {
                 customAdditions += tx.amount;
             }
        });
        
        const totalEarnedCommissions = (directCount * 14.97) + (directCount >= 10 ? Math.floor(directCount * 0.4) * 9.98 : 0) + customAdditions;
        let availableAmount = totalEarnedCommissions - withdrawnAmount - pendingWithdrawalAmount;
        if(availableAmount < 0) availableAmount = 0;

        document.getElementById('wallet-available').textContent = `R$ ${availableAmount.toFixed(2)}`;
        document.getElementById('wallet-pending').textContent = `R$ ${pendingWithdrawalAmount.toFixed(2)}`;

        const tbody = document.getElementById('wallet-history-body');
        tbody.innerHTML = '';
        
        if (relevantTxns.length === 0) return;

        relevantTxns.forEach(tx => {
            let statusBadge = '';
            if (tx.status === 'Pago' || tx.status === 'Aprovado') statusBadge = 'badge-emagrecimento';
            else if (tx.status === 'Pendente') statusBadge = 'badge-manutencao';
            else statusBadge = 'badge-avancado'; 

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${tx.date}</td>
                <td><strong>${tx.type}</strong></td>
                <td><span class="${tx.amount < 0 ? 'text-danger' : 'text-success'}">${tx.amount < 0 ? '-' : '+'} R$ ${Math.abs(tx.amount).toFixed(2)}</span></td>
                <td><span class="badge ${statusBadge}">${tx.status}</span></td>
            `;
            tbody.appendChild(tr);
        });
    },

    updateProfile(e) {
        e.preventDefault();
        globalStore.currentUser.name = document.getElementById('profileName').value;
        localStorage.setItem('fitpro_auth_data', JSON.stringify(globalStore.currentUser));
        document.querySelector('.user-name').textContent = globalStore.currentUser.name;
        alert('Perfil atualizado com sucesso!');
    },

    requestWithdrawal(e) {
        e.preventDefault();
        const tType = document.getElementById('pixType').value;
        const tAmnt = parseFloat(document.getElementById('withdrawAmount').value);
        if(tAmnt < 50) return alert('Saque mín: R$ 50,00.');

        const maxValue = parseFloat(document.getElementById('wallet-available').innerText.replace('R$ ', ''));
        if(tAmnt > maxValue) return alert('Saldo disponível insuficiente.');

        globalStore.transactions.unshift({
            id: 'txn_w_' + Date.now(),
            affiliateId: globalStore.currentUser.id,
            date: new Date().toLocaleDateString('pt-BR'),
            type: `Saque (PIX ${tType.toUpperCase()})`,
            amount: -tAmnt,
            status: 'Pendente'
        });

        document.getElementById('withdrawForm').reset();
        this.renderWallet();
        alert("Solicitação enviada.");
    }
};

const AdminSystem = {
    currentTab: 'users',

    renderInit() {
        this.calculateOverview();
        this.switchTab('users', document.querySelector('.admin-tab-btn.active') || document.querySelectorAll('.admin-tab-btn')[0]);
    },

    calculateOverview() {
        const totalUsers = globalStore.clients.length;
        const affiliatesList = [...new Set(globalStore.clients.map(c => c.referredBy).filter(Boolean))];
        const mrr = totalUsers * 49.90;
        
        let payouts = 0;
        globalStore.transactions.forEach(t => {
            if (t.type.includes('Saque') && (t.status === 'Pago' || t.status === 'Pendente')) {
                payouts += Math.abs(t.amount);
            }
        });

        document.getElementById('admin-stat-users').textContent = totalUsers;
        document.getElementById('admin-stat-affiliates').textContent = globalStore.rankings.length + affiliatesList.length;
        document.getElementById('admin-stat-mrr').textContent = `R$ ${mrr.toFixed(2)}`;
        document.getElementById('admin-stat-payouts').textContent = `R$ ${payouts.toFixed(2)}`;
    },

    switchTab(tabId, btnElement) {
        this.currentTab = tabId;
        
        // Tab Buttons Active styling
        document.querySelectorAll('.admin-tab-btn').forEach(btn => {
            btn.classList.remove('active');
            btn.style.borderColor = 'transparent';
        });
        if (btnElement) {
           btnElement.classList.add('active');
           btnElement.style.borderColor = 'var(--clr-primary)';
        }

        // Hide all contents and show target class
        document.querySelectorAll('.admin-tab-content').forEach(content => content.classList.add('hidden'));
        document.getElementById(`admin-tab-${tabId}`).classList.remove('hidden');

        // Route specifics
        if (tabId === 'users') this.renderUsers();
        else if (tabId === 'affiliates') this.renderAffiliates();
        else if (tabId === 'finance') this.renderFinance('Pendente');
    },

    renderUsers() {
        const tbody = document.getElementById('admin-users-body');
        tbody.innerHTML = '';
        
        if (globalStore.clients.length === 0) return;

        globalStore.clients.forEach(user => {
            let userSysStatus = user.statusSystem || 'Ativo';
            let colorBadge = userSysStatus === 'Ativo' ? 'badge-emagrecimento' : 'badge-avancado';
            let refName = user.referredBy ? `Affiliate ID: ${user.referredBy}` : 'Orgânico / Direto';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><small>${user.id}</small></td>
                <td><strong>${user.name}</strong><br><small>${user.age} anos, ${user.goal}</small></td>
                <td><span style="color:var(--clr-text-muted)">${refName}</span></td>
                <td><span class="badge ${colorBadge}">${userSysStatus}</span></td>
                <td>
                    <button class="btn btn-outline" style="border-color: ${userSysStatus === 'Ativo' ? 'var(--clr-danger)' : 'var(--clr-success)'}; padding:0.25rem; font-size:0.75rem;" onclick="AdminSystem.toggleUserBlock('${user.id}')">
                        <i class="fa-solid fa-power-off"></i> ${userSysStatus === 'Ativo' ? 'Bloquear Acesso' : 'Reativar Conta'}
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    toggleUserBlock(userId) {
        let user = globalStore.clients.find(c => c.id === userId);
        if(!user) return;
        user.statusSystem = user.statusSystem === 'Ativo' ? 'Bloqueado' : 'Ativo';
        
        NotificationSystem.add({
             userId: user.clientId,
             title: 'Aviso Importante',
             text: `Sua conta foi ${user.statusSystem.toLowerCase()} pelos administradores da plataforma.`,
             type: 'system'
        });
        this.renderUsers();
    },

    renderAffiliates() {
        const tbody = document.getElementById('admin-affiliates-body');
        tbody.innerHTML = '';

        globalStore.rankings.forEach(aff => {
            // Count indirects virtually for stats display
            let l1 = aff.total;
            let l2 = l1 >= 10 ? Math.floor(l1 * 0.4) : 0;
            let unlocked = l1 >= 10;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${aff.name}</strong><br><small>${aff.id}</small></td>
                <td>${l1} Vendas</td>
                <td><span style="color:gray">${l2} Indiretas</span></td>
                <td>${unlocked ? '<span class="text-success"><i class="fa-solid fa-check"></i> Aberta</span>' : '<span class="text-danger"><i class="fa-solid fa-lock"></i> Retida ('+l1+'/10)</span>'}</td>
                <td>
                    <button class="btn btn-outline" style="border-color:var(--clr-warning); padding:0.25rem 0.5rem; font-size:0.75rem;" onclick="AdminSystem.manualBalance('${aff.id}', '${aff.name}')"><i class="fa-solid fa-wallet"></i> Lançar Saldo Manual</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    manualBalance(affId, affName) {
        const valStr = prompt(`Lançamento manual para ${affName}. \nO valor deve ser positivo para bonificação ou negativo para estorno.\nEx: 100.00 ou -50.00`);
        if(!valStr) return;
        const num = parseFloat(valStr.replace(',','.'));
        if(isNaN(num)) return alert("Valor inválido.");

        globalStore.transactions.unshift({
            id: 'txn_sys_' + Date.now(),
            affiliateId: affId,
            date: new Date().toLocaleDateString('pt-BR'),
            type: `Ajuste Manual Admin`,
            amount: num,
            status: 'Aprovado'
        });

        alert(`Saldo ajustado em R$ ${num}. O afiliado receberá notificação.`);
        NotificationSystem.add({
             userId: affId,
             title: '💰 Ajuste de Saldo Administrativo',
             text: `Sua carteira recebeu um lançamento administrativo no valor de R$ ${num.toFixed(2)}.`,
             type: 'commission'
        });
    },

    renderFinance(filterState = 'all') {
        const tbody = document.getElementById('admin-finance-body');
        if (!tbody) return;
        tbody.innerHTML = '';

        let withdrawRequests = globalStore.transactions.filter(t => t.type.includes('Saque'));
        if (filterState === 'Pendente') withdrawRequests = withdrawRequests.filter(t => t.status === 'Pendente');

        if (withdrawRequests.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:gray">Nenhuma operação.</td></tr>`;
            return;
        }

        withdrawRequests.forEach(req => {
            let statusBadge = '';
            if (req.status === 'Pago') statusBadge = 'badge-emagrecimento';
            else if (req.status === 'Pendente') statusBadge = 'badge-manutencao';
            else statusBadge = 'badge-avancado'; 

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>Aff ID:</strong> ${req.affiliateId}</td>
                <td>${req.date}<br><small style="color:gray">${req.id}</small></td>
                <td><small>${req.type}</small></td>
                <td><strong class="text-primary">R$ ${Math.abs(req.amount).toFixed(2)}</strong></td>
                <td><span class="badge ${statusBadge}">${req.status}</span></td>
                <td>
                    ${req.status === 'Pendente' ? `
                        <div style="display:flex; gap:0.5rem;">
                            <button class="btn btn-outline" style="border-color:var(--clr-success); color:var(--clr-success); padding:0.25rem 0.5rem; font-size:0.75rem;" onclick="AdminSystem.processWithdrawal('${req.id}', 'approve')"><i class="fa-solid fa-check"></i> Pago</button>
                            <button class="btn btn-outline" style="border-color:var(--clr-danger); color:var(--clr-danger); padding:0.25rem 0.5rem; font-size:0.75rem;" onclick="AdminSystem.processWithdrawal('${req.id}', 'reject')"><i class="fa-solid fa-xmark"></i> Negar</button>
                        </div>
                    ` : `<span style="color:var(--clr-text-muted); font-size:0.8rem;">Liquidado</span>`}
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    processWithdrawal(id, action) {
        const req = globalStore.transactions.find(t => t.id === id);
        if (!req || req.status !== 'Pendente') return;

        if (action === 'approve') {
            req.status = 'Pago';
            NotificationSystem.add({
                 userId: req.affiliateId,
                 title: '✅ Saque PIX Aprovado',
                 text: `Seu saque R$ ${Math.abs(req.amount).toFixed(2)} foi creditado!`,
                 type: 'withdrawal'
            });
        } else if (action === 'reject') {
            req.status = 'Recusado';
            NotificationSystem.add({
                 userId: req.affiliateId,
                 title: '❌ Saque Recusado',
                 text: `Admin: Saque R$ ${Math.abs(req.amount).toFixed(2)} estornado para sua carteira.`,
                 type: 'system'
            });
        }
        
        this.calculateOverview();
        this.renderFinance('Pendente'); 
    }
};

const RetentionSystem = {
    init() {
        if (!globalStore.checkins) globalStore.checkins = [];
        this.checkAlerts();
    },

    normalizeDate(d) {
        return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    },

    doCheckIn() {
        const userId = globalStore.currentUser.id;
        const today = new Date();
        const normToday = this.normalizeDate(today);

        // Verificando redundancia projeta da
        const hasChecked = globalStore.checkins.find(c => c.userId === userId && this.normalizeDate(new Date(c.timestamp)) === normToday);
        if (hasChecked) return alert("Você já realizou o check-in hoje!");

        globalStore.checkins.push({
            id: 'chk_' + Date.now(),
            userId: userId,
            timestamp: today.getTime()
        });

        // Feedback animado simulado nativo
        alert("🔥 Check-in realizado com sucesso! Hábito mantido.");
        
        NotificationSystem.add({
             userId: userId,
             title: '🔥 Check-in Validado',
             text: `Você marcou a conclusão do seu treino hoje. Continue focado no processo!`,
             type: 'system'
        });

        app.updateDashboard(); // Re-render logic to hide button
    },

    calculateStats(userId) {
        const myCheckins = globalStore.checkins.filter(c => c.userId === userId).sort((a,b) => b.timestamp - a.timestamp);
        const todayNorm = this.normalizeDate(new Date());

        if (myCheckins.length === 0) {
            return { total: 0, streak: 0, daysAbsent: 1, missingToday: true };
        }

        let streak = 0;
        let daysAbsent = 0;
        let missingToday = true;

        const latestCheckinNorm = this.normalizeDate(new Date(myCheckins[0].timestamp));
        const diffLatestDays = Math.floor((todayNorm - latestCheckinNorm) / (1000 * 3600 * 24));

        if (diffLatestDays === 0) {
             missingToday = false;
             daysAbsent = 0;
        } else {
             daysAbsent = diffLatestDays;
        }

        // Streak Count Engine
        let currentIterDate = missingToday ? this.normalizeDate(new Date(todayNorm - 86400000)) : todayNorm; 
        
        for (let i = 0; i < myCheckins.length; i++) {
             let cNorm = this.normalizeDate(new Date(myCheckins[i].timestamp));
             if (cNorm === currentIterDate) {
                 streak++;
                 currentIterDate -= 86400000; // Recua 1 dia loop
             } else if (cNorm > currentIterDate) {
                 continue; // duplicates if any
             } else {
                 break; // Quebrou a sequencia histórica
             }
        }

        return {
             total: myCheckins.length,
             streak: streak,
             daysAbsent: daysAbsent,
             missingToday: missingToday
        };
    },

    checkAlerts() {
        if (!globalStore.currentUser || globalStore.currentUser.role !== 'client') return;
        const stats = this.calculateStats(globalStore.currentUser.id);
        
        if (stats.daysAbsent >= 3) {
            // Check if notification already exists to avoid spamming
            const hasAlert = globalStore.notifications.find(n => n.userId === globalStore.currentUser.id && n.title.includes('Alerta de Abandono') && !n.read);
            if (!hasAlert) {
                 NotificationSystem.add({
                     userId: globalStore.currentUser.id,
                     title: '🚨 Alerta de Abandono',
                     text: `Notamos que você está há ${stats.daysAbsent} dias sem interagir com seu treino. Não jogue seu progresso fora, quebre a inércia hoje!`,
                     type: 'system'
                 });
            }
        }
    }
};

const GamificationSystem = {
    calcLevel(count) {
        if (count <= 10) return { name: 'Bronze', color: '#cd7f32', target: 11 };
        if (count <= 30) return { name: 'Prata', color: '#c0c0c0', target: 31 };
        if (count <= 70) return { name: 'Ouro', color: '#ffd700', target: 71 };
        return { name: 'Diamante', color: '#b9f2ff', target: null };
    },

    calcBonus(count) {
        let b = 0;
        if (count >= 10) b += 100;
        if (count >= 25) b += 300;
        if (count >= 50) b += 800;
        return b;
    },

    render() {
        const direct = globalStore.clients.filter(c => c.referredBy === globalStore.currentUser.id);
        const count = direct.length * 11;

        const nextTarget = Math.ceil((count + 1) / 10) * 10;
        const progressPercent = Math.min((count % 10) / 10 * 100, 100);
        document.getElementById('gamification-month-progress').textContent = `${count}/${nextTarget}`;
        document.getElementById('gamification-progress-bar').style.width = `${progressPercent}%`;

        const currentBonus = this.calcBonus(count);
        document.getElementById('gamification-bonus').textContent = `R$ ${currentBonus.toFixed(2)}`;

        let rankings = [...globalStore.rankings];
        rankings.push({ 
            id: globalStore.currentUser.id, 
            name: globalStore.currentUser.name + " (Você)", 
            total: count, 
            level: this.calcLevel(count).name,
            isSelf: true
        });
        
        rankings.sort((a, b) => b.total - a.total);
        const myIndex = rankings.findIndex(r => r.isSelf);
        document.getElementById('gamification-rank').innerHTML = `#${myIndex + 1} <span style="font-size:0.5em; display:block">Nível ${this.calcLevel(count).name}</span>`;

        const tbody = document.getElementById('gamification-ranking-body');
        tbody.innerHTML = '';
        rankings.slice(0, 5).forEach((r, idx) => {
            const tr = document.createElement('tr');
            if(r.isSelf) {
               tr.style.background = 'rgba(59, 130, 246, 0.1)';
               tr.style.borderLeft = '3px solid var(--clr-primary)';
            }
            tr.innerHTML = `
                <td><strong>#${idx + 1}</strong></td>
                <td>${r.name}</td>
                <td><strong>${r.total}</strong> ativos</td>
                <td><span class="badge ${r.isSelf ? 'badge-hipertrofia' : 'badge-manutencao'}">${r.level}</span></td>
            `;
            tbody.appendChild(tr);
        });

        const badgesContainer = document.getElementById('gamification-badges');
        badgesContainer.innerHTML = '';
        
        const badgesDef = [
            { id: 'first_blood', name: 'Primeiro Cadastrado', icon: 'fa-user-astronaut', color: 'text-success', condition: count >= 1 },
            { id: 'ten_ativos', name: 'Dez Ativos (Libera L2)', icon: 'fa-fire', color: 'text-warning', condition: count >= 10 },
            { id: 'machine', name: 'Máquina (50+)', icon: 'fa-robot', color: 'text-primary', condition: count >= 50 },
            { id: 'century', name: 'Centenário (100)', icon: 'fa-crown', color: 'text-danger', condition: count >= 100 }
        ];

        badgesDef.forEach(b => {
             const div = document.createElement('div');
             div.style.padding = '1rem';
             div.style.borderRadius = 'var(--radius-md)';
             div.style.textAlign = 'center';
             div.style.background = b.condition ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.2)';
             div.style.opacity = b.condition ? '1' : '0.4';
             div.style.border = b.condition ? `1px solid var(--clr-primary)` : '1px solid rgba(255,255,255,0.05)';
             
             div.innerHTML = `
                <i class="fa-solid ${b.icon} ${b.condition ? b.color : 'text-muted'} fa-2x mb-2" style="display:block; margin-bottom:8px;"></i>
                <span style="font-size:0.8rem; font-weight:600">${b.name}</span>
                <span style="font-size:0.65rem; color:var(--clr-text-muted); display:block; margin-top:4px;">${b.condition ? 'Desbloqueado' : 'Bloqueado'}</span>
             `;
             badgesContainer.appendChild(div);
        });
    }
};

const NotificationSystem = {
    init() {
        if (!globalStore.notifications) globalStore.notifications = [];
        this.updateBadge();
    },

    add(payload) {
        const notif = {
            id: 'notif_' + Date.now(),
            date: new Date().toLocaleDateString('pt-BR') + ' ' + new Date().toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'}),
            read: false,
            ...payload
        };
        globalStore.notifications.unshift(notif);
        this.updateBadge();

        const emailChecked = document.getElementById('profileNotif');
        if (!emailChecked || emailChecked.checked) {
            this.sendEmail(globalStore.currentUser.email, payload.title, payload.text);
        }
    },

    sendEmail(targetEmail, subject, text) {
        console.log(`[EMAIL AUTOMÁTICO ENVIADO]\nPara: ${targetEmail}\nAssunto: ${subject}\nMensagem: ${text}`);
    },

    updateBadge() {
        const badgeElement = document.getElementById('nav-badge-notif');
        if (!badgeElement) return;

        const currentUserId = globalStore.currentUser ? globalStore.currentUser.id : null;
        if (!currentUserId) return;

        const unreadCount = globalStore.notifications.filter(n => (!n.userId || n.userId === currentUserId) && !n.read).length;
        if (unreadCount > 0) {
            badgeElement.style.display = 'flex';
            badgeElement.textContent = unreadCount;
        } else {
            badgeElement.style.display = 'none';
        }
    },

    markAsRead(notifId) {
        const notif = globalStore.notifications.find(n => n.id === notifId);
        if (notif) notif.read = true;
        this.updateBadge();
        this.render('unread'); 
    },

    markAllAsRead() {
        const currentUserId = globalStore.currentUser.id;
        globalStore.notifications.forEach(n => {
            if (!n.userId || n.userId === currentUserId) n.read = true;
        });
        this.updateBadge();
        this.render('all');
    },

    render(filter = 'all') {
        const currentUserId = globalStore.currentUser.id;
        const container = document.getElementById('notifications-list');
        if (!container) return;

        container.innerHTML = '';
        let list = globalStore.notifications.filter(n => !n.userId || n.userId === currentUserId);

        if (filter === 'unread') {
            list = list.filter(n => !n.read);
        }

        if (list.length === 0) {
            container.innerHTML = `
                <div style="padding: 2rem; text-align: center; color: var(--clr-text-muted);">
                    <i class="fa-solid fa-bell-slash fa-2x mb-3" style="display:block;"></i>
                    Nenhuma notificação encontrada no momento.
                </div>`;
            return;
        }

        list.forEach(item => {
            const div = document.createElement('div');
            div.style.padding = '1rem';
            div.style.borderRadius = 'var(--radius-md)';
            div.style.background = item.read ? 'rgba(255,255,255,0.02)' : 'rgba(59, 130, 246, 0.1)';
            div.style.border = item.read ? '1px solid rgba(255,255,255,0.05)' : '1px solid var(--clr-primary)';
            
            let iconStr = '<i class="fa-solid fa-envelope text-primary"></i>';
            if (item.type === 'commission') iconStr = '<i class="fa-solid fa-money-bill-wave text-success"></i>';
            if (item.type === 'withdrawal') iconStr = '<i class="fa-solid fa-building-columns text-warning"></i>';

            div.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                    <div style="display: flex; gap: 1rem; align-items: flex-start;">
                        <div style="font-size: 1.5rem; width: 40px; height: 40px; background: rgba(0,0,0,0.2); border-radius: 50%; display: flex; align-items: center; justify-content: center;">
                            ${iconStr}
                        </div>
                        <div>
                            <h4 style="margin:0; font-size:1rem; display:flex; gap:0.5rem; align-items:center;">
                                ${item.title} 
                                ${!item.read ? '<span style="font-size:0.5rem; background:var(--clr-danger); padding:2px 4px; border-radius:4px; color:white;">Nova</span>' : ''}
                            </h4>
                            <p style="margin: 4px 0 0 0; font-size: 0.85rem; color: var(--clr-text-muted);">${item.text}</p>
                            <span style="font-size: 0.7rem; color: gray; margin-top: 8px; display: block;">${item.date}</span>
                        </div>
                    </div>
                    ${!item.read ? `<button class="btn btn-outline" style="padding:0.25rem 0.5rem; font-size:0.75rem;" onclick="NotificationSystem.markAsRead('${item.id}')"><i class="fa-solid fa-check"></i> Lida</button>` : ''}
                </div>
            `;
            container.appendChild(div);
        });
    }
};

const TrackingSystem = {
    init: function() {
        const urlParams = new URLSearchParams(window.location.search);
        const refLinkClient = urlParams.get('ref_c');
        if (refLinkClient) {
            localStorage.setItem('fitpro_referral_cookie', refLinkClient);
        }
    }
};

document.addEventListener('DOMContentLoaded', () => { app.init(); });
