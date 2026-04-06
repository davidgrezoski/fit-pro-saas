// js/dietSystem.js

const DietSystem = {
    dailyLogs: [],
    waterConsumed: 0,
    points: 0,
    
    extendedFoods: [
        { name: "arroz branco", protein: 2.5, carbs: 28, fat: 0.3, calories: 130 },
        { name: "arroz integral", protein: 2.6, carbs: 23, fat: 0.9, calories: 112 },
        { name: "feijão", protein: 4.8, carbs: 13.6, fat: 0.5, calories: 76 },
        { name: "frango", protein: 31.5, carbs: 0, fat: 3.6, calories: 165 },
        { name: "ovo", protein: 13, carbs: 1.1, fat: 10.6, calories: 155 },
        { name: "batata doce", protein: 1.6, carbs: 20.1, fat: 0.1, calories: 86 },
        { name: "aveia", protein: 14, carbs: 66, fat: 7, calories: 389 },
        { name: "banana", protein: 1.1, carbs: 22.8, fat: 0.3, calories: 89 },
        { name: "carne", protein: 26, carbs: 0, fat: 15, calories: 250 },
        { name: "leite", protein: 3.2, carbs: 4.8, fat: 3.2, calories: 60 },
        { name: "whey", protein: 80, carbs: 5, fat: 2, calories: 360 }
    ],

    init() {
        this.loadState();
        this.bindEvents();
    },

    loadState() {
        if (!globalStore.currentUser) return;
        const state = JSON.parse(localStorage.getItem(`fitpro_diet_${globalStore.currentUser.id}`) || 'null');
        
        const today = new Date().toLocaleDateString('pt-BR');
        
        if (state && state.date === today) {
            this.dailyLogs = state.logs || [];
            this.waterConsumed = state.water || 0;
            this.points = state.points || 0;
        } else {
            // New day reset
            this.dailyLogs = [];
            this.waterConsumed = 0;
            // points could be cumulative week, but let's keep daily/weekly simple
            // for gamification, let's just make points cumulative
            this.points = state ? (state.points || 0) : 0; 
        }
    },

    saveState() {
        if (!globalStore.currentUser) return;
        const today = new Date().toLocaleDateString('pt-BR');
        const state = {
            date: today,
            logs: this.dailyLogs,
            water: this.waterConsumed,
            points: this.points
        };
        localStorage.setItem(`fitpro_diet_${globalStore.currentUser.id}`, JSON.stringify(state));
    },

    bindEvents() {
        const addFoodBtn = document.getElementById('btnAddFood');
        if (addFoodBtn) {
            addFoodBtn.addEventListener('click', () => this.handleAddFood());
        }
        
        const foodInput = document.getElementById('dietFoodInput');
        if (foodInput) {
            foodInput.addEventListener('keypress', (e) => {
                if(e.key === 'Enter') this.handleAddFood();
            });
        }
    },

    render() {
        if (!globalStore.currentUser || !globalStore.currentUser.nutrition) {
            document.getElementById('diet-feedback-msg').innerHTML = `<div class="text-warning">Para usar o controle de dieta, preencha primeiro seu perfil físico (Cadastro ou Configurações).</div>`;
            return;
        }
        
        this.loadState();
        this.updateGamification();
        this.renderDailyProgress();
        this.renderFoodList();
        this.renderWater();
    },

    handleAddFood() {
        const input = document.getElementById('dietFoodInput').value.trim().toLowerCase();
        if(!input) return;

        // Simple Regex: (number)(grams or ml optionally) (food name)
        const match = input.match(/^(\d+(?:[.,]\d+)?)\s*(?:g|ml|kg)?\s+(.+)$/);
        
        if (!match) {
            alert('Formato inválido. Tente algo como "100g arroz" ou "150 frango".');
            return;
        }

        const qty = parseFloat(match[1].replace(',', '.'));
        const foodSearch = match[2];

        // Find match in db
        let food = this.extendedFoods.find(f => foodSearch.includes(f.name) || f.name.includes(foodSearch));
        
        if (!food) {
            // Fallback mock if not found to not block user flow (in a real app, query API)
            food = { name: foodSearch + ' (Aprox)', protein: 2, carbs: 10, fat: 1, calories: 50 };
            alert(`Alimento '${foodSearch}' não encontrado na base principal. Usando valores genéricos aproximados.`);
        }

        const factor = qty / 100;
        const macros = {
            name: food.name,
            qty: qty,
            protein: Number((food.protein * factor).toFixed(1)),
            carbs: Number((food.carbs * factor).toFixed(1)),
            fat: Number((food.fat * factor).toFixed(1)),
            calories: Number((food.calories * factor).toFixed(1)),
            timestamp: new Date().getTime()
        };

        this.dailyLogs.push(macros);
        this.addPoints(10, `Refeição Registrada (+10)`);
        
        document.getElementById('dietFoodInput').value = '';
        this.saveState();
        this.render();
    },

    addPoints(amount, msg) {
        this.points += amount;
        this.showFeedback(msg, 'success');
        this.saveState();
    },

    addWater(amount) {
        this.waterConsumed += amount;
        const weight = globalStore.currentUser.weight || 70;
        const waterTarget = weight * 35; // 35ml per kg
        
        let msg = `+${amount}ml registrados!`;
        if (this.waterConsumed >= waterTarget && (this.waterConsumed - amount) < waterTarget) {
            this.addPoints(15, `Meta de Água Atingida! Parabéns! (+15 pts)`);
        } else {
            this.showFeedback(msg, 'info');
        }
        
        this.saveState();
        this.renderWater();
    },

    showFeedback(msg, type) {
        const fBox = document.getElementById('diet-feedback-msg');
        if (!fBox) return;
        
        fBox.innerHTML = `<span class="badge badge-${type === 'success' ? 'emagrecimento' : 'manutencao'}"><i class="fa-solid fa-bell"></i> ${msg}</span>`;
        setTimeout(() => { fBox.innerHTML = ''; }, 3000);
    },

    renderDailyProgress() {
        const nutri = globalStore.currentUser.nutrition;
        
        let sumCals = 0, sumPro = 0, sumCarb = 0, sumFat = 0;
        this.dailyLogs.forEach(l => {
            sumCals += l.calories;
            sumPro += l.protein;
            sumCarb += l.carbs;
            sumFat += l.fat;
        });

        const pctCals = Math.min((sumCals / nutri.calories) * 100, 100);
        const pctPro = Math.min((sumPro / nutri.protein) * 100, 100);
        const pctCarb = Math.min((sumCarb / nutri.carbs) * 100, 100);
        const pctFat = Math.min((sumFat / nutri.fat) * 100, 100);

        document.getElementById('dp-cals-text').textContent = `${Math.round(sumCals)} / ${nutri.calories} kcal`;
        document.getElementById('dp-cals-bar').style.width = `${pctCals}%`;

        document.getElementById('dp-pro-text').textContent = `${Math.round(sumPro)}g / ${nutri.protein}g`;
        document.getElementById('dp-pro-bar').style.width = `${pctPro}%`;

        document.getElementById('dp-carb-text').textContent = `${Math.round(sumCarb)}g / ${nutri.carbs}g`;
        document.getElementById('dp-carb-bar').style.width = `${pctCarb}%`;

        document.getElementById('dp-fat-text').textContent = `${Math.round(sumFat)}g / ${nutri.fat}g`;
        document.getElementById('dp-fat-bar').style.width = `${pctFat}%`;

        // Check Goals
        if (pctPro >= 100 && pctPro < 105) {
             // add just once, handled ideally by flag but simplified here
        }
    },

    renderFoodList() {
        const container = document.getElementById('diet-food-list');
        container.innerHTML = '';
        
        if (this.dailyLogs.length === 0) {
            container.innerHTML = '<p style="text-align:center; color:var(--clr-text-muted);">Nenhum alimento registrado hoje.</p>';
            return;
        }

        [...this.dailyLogs].reverse().forEach(log => {
            const timeStr = new Date(log.timestamp).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'});
            container.innerHTML += `
                <div style="display:flex; justify-content:space-between; padding: 10px; border-bottom: 1px solid rgba(255,255,255,0.05);">
                    <div>
                        <strong style="text-transform:capitalize">${log.name}</strong> (${log.qty}g)<br>
                        <small style="color:var(--clr-text-muted)">${timeStr}</small>
                    </div>
                    <div style="text-align:right">
                        <strong>${log.calories} kcal</strong><br>
                        <small style="color:var(--clr-primary)">C:${log.carbs} | P:${log.protein} | G:${log.fat}</small>
                    </div>
                </div>
            `;
        });
    },

    renderWater() {
        const weight = globalStore.currentUser.weight || 70;
        const waterTarget = weight * 35; 
        
        document.getElementById('water-text').textContent = `${this.waterConsumed} / ${waterTarget} ml`;
        
        const pct = Math.min((this.waterConsumed / waterTarget) * 100, 100);
        document.getElementById('water-bar').style.width = `${pct}%`;
        
        if(pct > 80 && pct < 100) {
            document.getElementById('water-msg').textContent = "Você já bebeu mais de 80% da água de hoje. Continue!";
        } else if (pct >= 100) {
            document.getElementById('water-msg').textContent = "Meta de hidratação concluída! 💧";
            document.getElementById('water-bar').style.backgroundColor = 'var(--clr-success)';
        } else {
            document.getElementById('water-msg').textContent = "Mantenha-se hidratado durante o dia.";
        }
    },

    updateGamification() {
        const levelNames = [
            { pts: 0, name: "Iniciante" },
            { pts: 50, name: "Consistente" },
            { pts: 150, name: "Focado" },
            { pts: 300, name: "Atleta" },
            { pts: 500, name: "Elite" }
        ];

        let currentLevel = levelNames[0].name;
        let nextLevelPts = levelNames[1].pts;

        for (let i = 0; i < levelNames.length; i++) {
            if (this.points >= levelNames[i].pts) {
                currentLevel = levelNames[i].name;
                nextLevelPts = levelNames[i+1] ? levelNames[i+1].pts : this.points;
            }
        }

        document.getElementById('diet-rank-name').textContent = currentLevel;
        document.getElementById('diet-pts-value').textContent = this.points;
    }
};

// Hook initialization
document.addEventListener('DOMContentLoaded', () => {
    DietSystem.init();
});
