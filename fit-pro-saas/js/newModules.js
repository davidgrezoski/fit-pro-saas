// js/newModules.js

const AuthSystem = {
    init() {
        const registerForm = document.getElementById('registerForm');
        if (registerForm) {
            registerForm.addEventListener('submit', (e) => this.handleRegister(e));
        }
    },

    async handleRegister(e) {
        e.preventDefault();
        
        const name = document.getElementById('regName').value;
        const email = document.getElementById('regEmail').value;
        const password = document.getElementById('regPassword').value;
        const age = parseInt(document.getElementById('regAge').value);
        const weight = parseFloat(document.getElementById('regWeight').value);
        const height = parseFloat(document.getElementById('regHeight').value);
        const sex = document.getElementById('regSex').value;
        const activity = document.getElementById('regActivity').value;
        const goal = document.getElementById('regGoal').value;

        // Calcula a base nutricional
        const nutritionData = this.calculateExactUserNutrition(weight, height, age, sex, activity, goal);

        try {
            // 1. Cadastra na nuvem Supabase (Auth) - isso aciona o trigger do SQL
            const { data, error } = await supabase.auth.signUp({
                email: email,
                password: password,
                options: {
                    data: { name: name }
                }
            });

            if (error) throw error;

            if (data.user) {
                // 2. Aguarda um curtíssimo momento para o trigger SQL criar o "profile"
                setTimeout(async () => {
                    // 3. Atualiza a tabela profiles com os dados físicos
                    const { error: profileError } = await supabase
                        .from('profiles')
                        .update({
                            age: age,
                            weight: weight,
                            height: height,
                            sex: sex,
                            activity: activity,
                            goal: goal,
                            nutrition: nutritionData
                        })
                        .eq('id', data.user.id);
                        
                    if (profileError) console.error("Erro perfil:", profileError);

                    alert('Cadastro consolidado nas nuvens com sucesso! Bem-vindo ao FitPro SaaS.');
                    app.checkAuth();
                }, 1000); // 1 segundo pro Gatilho rodar no Server
            }

        } catch (err) {
            alert('Falha no cadastro: ' + err.message);
        }
    },

    calculateExactUserNutrition(weight, height, age, sex, activity, goal) {
        // 1. Cálculo da TMB (Equação de Mifflin-St Jeor)
        let tmb = 0;
        if (sex === 'male') {
            tmb = (10 * weight) + (6.25 * height) - (5 * age) + 5;
        } else {
            tmb = (10 * weight) + (6.25 * height) - (5 * age) - 161;
        }

        // 2. Multiplicadores
        const activityFactors = {
            'sedentario': 1.2,
            'leve': 1.375,
            'moderado': 1.55,
            'alto': 1.725
        };
        const multiplier = activityFactors[activity] || 1.2;
        let tdee = tmb * multiplier;

        // 3. Ajuste por objetivo
        if (goal === 'emagrecimento') tdee *= 0.8; // -20%
        else if (goal === 'hipertrofia') tdee *= 1.15; // +15%
        else if (goal === 'performance') tdee *= 1.10; // +10%
        // manutencao manter valor

        const totalCalories = Math.round(tdee);

        // 4. Distribuição de Macronutrientes (conforme demanda requerida estrita)
        const proGrams = Math.round(weight * 2.0);
        const fatGrams = Math.round(weight * 0.8);

        const proCals = proGrams * 4;
        const fatCals = fatGrams * 9;

        let remainCals = totalCalories - (proCals + fatCals);
        if (remainCals < 0) remainCals = 0;

        const carbGrams = Math.round(remainCals / 4);

        return {
            calories: totalCalories,
            protein: proGrams,
            fat: fatGrams,
            carbs: carbGrams
        };
    }
};

const WorkoutSystem = {
    currentRoutines: [],

    init() {
        // Nothing heavy needed here, it interacts with DOM dynamically when view opens
    },

    renderTable() {
        const user = globalStore.currentUser;
        if (!user || user.role !== 'client' || !user.nutrition) return;

        const nutri = user.nutrition;
        
        document.getElementById('nutriKcalValue').textContent = nutri.calories;
        document.getElementById('nutriProGrams').textContent = nutri.protein + 'g';
        document.getElementById('nutriCarbGrams').textContent = nutri.carbs + 'g';
        document.getElementById('nutriFatGrams').textContent = nutri.fat + 'g';

        const totalCalsFromMacros = (nutri.protein * 4) + (nutri.carbs * 4) + (nutri.fat * 9);
        if (totalCalsFromMacros > 0) {
            document.getElementById('nutriProPct').textContent = Math.round(((nutri.protein * 4) / totalCalsFromMacros) * 100) + '%';
            document.getElementById('nutriCarbPct').textContent = Math.round(((nutri.carbs * 4) / totalCalsFromMacros) * 100) + '%';
            document.getElementById('nutriFatPct').textContent = Math.round(((nutri.fat * 9) / totalCalsFromMacros) * 100) + '%';
        }
    },

    autoGenerate() {
        const goal = document.getElementById('wkGoal').value || 'hipertrofia';
        const daysStr = document.getElementById('wkDays').value || '3';
        const days = parseInt(daysStr);

        this.currentRoutines = [];
        const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
        
        for(let i = 0; i < days; i++) {
            let routineObj = {
                id: 'rt_' + Date.now() + i,
                name: 'Treino ' + letters[i] + ' - Automático',
                exercises: [
                    { id: 'ex_' + Date.now() + i + '1', name: 'Exercício Base 1', group: 'Peito/Geral', sets: 3, reps: '10-12', rest: '60s' },
                    { id: 'ex_' + Date.now() + i + '2', name: 'Exercício Base 2', group: 'Costas/Geral', sets: 3, reps: '10-12', rest: '60s' },
                    { id: 'ex_' + Date.now() + i + '3', name: 'Exercício Isolado', group: 'Braços/Pernas', sets: 4, reps: '15', rest: '45s' }
                ]
            };
            this.currentRoutines.push(routineObj);
        }

        this.renderWorkoutUI();
    },

    renderWorkoutUI() {
        const container = document.getElementById('workouts-container');
        container.innerHTML = '';

        if(this.currentRoutines.length === 0) {
            container.innerHTML = '<p style="text-align:center; color:var(--clr-text-muted)">Nenhum treino na rotina. Gere automaticamente ou adicione manualmente.</p>';
        }

        this.currentRoutines.forEach((routine, rIdx) => {
            const card = document.createElement('div');
            card.className = 'plan-card premium-border mb-3';
            
            let htmlStr = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 1rem; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 0.5rem;">
                    <h4><i class="fa-solid fa-list-check text-primary"></i> ${routine.name}</h4>
                    <div>
                        <button class="btn btn-outline" style="padding:0.25rem 0.5rem; font-size:0.75rem;" onclick="WorkoutSystem.addExercise(${rIdx})"><i class="fa-solid fa-plus"></i> Novo Exercício</button>
                        <button class="btn btn-outline" style="border-color:var(--clr-danger); color:var(--clr-danger); padding:0.25rem 0.5rem; font-size:0.75rem;" onclick="WorkoutSystem.removeRoutine(${rIdx})"><i class="fa-solid fa-trash"></i> Retirar</button>
                    </div>
                </div>
                <div class="table-responsive">
                    <table class="data-table" style="font-size: 0.85rem;">
                        <thead>
                            <tr>
                                <th>Exercício</th>
                                <th>Grupo</th>
                                <th>Séries</th>
                                <th>Repetições</th>
                                <th>Carga (kg)</th>
                                <th>Descanso</th>
                                <th>Ações</th>
                            </tr>
                        </thead>
                        <tbody>
            `;

            if(routine.exercises.length === 0) {
                htmlStr += `<tr><td colspan="7" style="text-align:center">Nenhum exercício</td></tr>`;
            } else {
                routine.exercises.forEach((ex, eIdx) => {
                    htmlStr += `
                        <tr>
                            <td><input type="text" class="form-control-xs" style="width: 130px;" value="${ex.name}" onchange="WorkoutSystem.updateEx(${rIdx}, ${eIdx}, 'name', this.value)"></td>
                            <td><input type="text" class="form-control-xs" style="width: 100px;" value="${ex.group}" onchange="WorkoutSystem.updateEx(${rIdx}, ${eIdx}, 'group', this.value)"></td>
                            <td><input type="number" class="form-control-xs" style="width: 60px;" value="${ex.sets}" onchange="WorkoutSystem.updateEx(${rIdx}, ${eIdx}, 'sets', this.value)"></td>
                            <td><input type="text" class="form-control-xs" style="width: 80px;" value="${ex.reps}" onchange="WorkoutSystem.updateEx(${rIdx}, ${eIdx}, 'reps', this.value)"></td>
                            <td><input type="text" class="form-control-xs" style="width: 60px;" placeholder="-" value="${ex.load || ''}" onchange="WorkoutSystem.updateEx(${rIdx}, ${eIdx}, 'load', this.value)"></td>
                            <td><input type="text" class="form-control-xs" style="width: 60px;" value="${ex.rest}" onchange="WorkoutSystem.updateEx(${rIdx}, ${eIdx}, 'rest', this.value)"></td>
                            <td>
                                <button class="btn btn-outline" style="padding:0.25rem 0.5rem; font-size:0.7rem; border-color:var(--clr-danger); color:var(--clr-danger)" onclick="WorkoutSystem.removeEx(${rIdx}, ${eIdx})">X</button>
                            </td>
                        </tr>
                    `;
                });
            }

            htmlStr += `</tbody></table></div>`;
            card.innerHTML = htmlStr;
            container.appendChild(card);
        });

        // Add "Add Routine" Button
        const addBtn = document.createElement('button');
        addBtn.className = 'btn btn-outline';
        addBtn.style = "width: 100%; border: 1px dashed var(--clr-primary); color: var(--clr-primary)";
        addBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Adicionar Mais Um Dia (Treino Extra)';
        addBtn.onclick = () => this.addRoutine();
        container.appendChild(addBtn);
    },

    addRoutine() {
        this.currentRoutines.push({
            id: 'rt_' + Date.now(),
            name: 'Treino Personalizado',
            exercises: []
        });
        this.renderWorkoutUI();
    },

    removeRoutine(rIdx) {
        this.currentRoutines.splice(rIdx, 1);
        this.renderWorkoutUI();
    },

    addExercise(rIdx) {
        this.currentRoutines[rIdx].exercises.push({
            id: 'ex_' + Date.now(),
            name: '',
            group: '',
            sets: 3,
            reps: '10',
            load: '',
            rest: '60s'
        });
        this.renderWorkoutUI();
    },

    updateEx(rIdx, eIdx, field, val) {
        this.currentRoutines[rIdx].exercises[eIdx][field] = val;
    },

    removeEx(rIdx, eIdx) {
        this.currentRoutines[rIdx].exercises.splice(eIdx, 1);
        this.renderWorkoutUI();
    },

    async saveCustomWorkout() {
        if(!globalStore.currentUser) return;
        globalStore.currentUser.customWorkout = this.currentRoutines;
        
        try {
            const { error } = await supabase
                .from('profiles')
                .update({ custom_workout: this.currentRoutines })
                .eq('id', globalStore.currentUser.id);
                
            if (error) throw error;
            alert('Seu treino foi salvo com sucesso nos seus registros hospedados na Nuvem!');
        } catch(err) {
            alert('Erro ao salvar na nuvem: ' + err.message);
        }
    }
};

// Hook into app initialization
document.addEventListener('DOMContentLoaded', () => {
    AuthSystem.init();
    WorkoutSystem.init();
});
