// js/nutrition.js

const NutritionModule = (function() {
    // 1. ESTRUTURA DE DADOS
    const foods = [
        {
            id: "arroz",
            name: "Arroz branco",
            base_qty: 100,
            protein: 2.5,
            carbs: 28,
            fat: 0.3,
            calories: 130
        },
        {
            id: "frango",
            name: "Peito de Frango",
            base_qty: 100,
            protein: 31.5,
            carbs: 0.0,
            fat: 3.6,
            calories: 165
        },
        {
            id: "ovo",
            name: "Ovo Cozido",
            base_qty: 100,
            protein: 13.0,
            carbs: 1.1,
            fat: 10.6,
            calories: 155
        },
        {
            id: "feijao",
            name: "Feijão Carioca",
            base_qty: 100,
            protein: 4.8,
            carbs: 13.6,
            fat: 0.5,
            calories: 76
        }
    ];

    // 3. ESTRUTURA DE LOG DE CONSUMO
    const food_logs = [];

    // 2. FUNÇÃO DE CÁLCULO (CORE)
    function calculateMacros(food, quantity) {
        if (!food || typeof food.base_qty !== 'number' || food.base_qty <= 0) {
            console.error("Alimento inválido para cálculo nutricional.");
            return null;
        }

        const factor = quantity / food.base_qty;

        return {
            protein: Number((food.protein * factor).toFixed(2)),
            carbs: Number((food.carbs * factor).toFixed(2)),
            fat: Number((food.fat * factor).toFixed(2)),
            calories: Number((food.calories * factor).toFixed(2))
        };
    }

    function getFoodById(id) {
        return foods.find(f => f.id === id);
    }

    // 4. INTEGRAÇÃO COM O SISTEMA (SEM ALTERAR UI)
    // Função principal de registro, simulando backend/banco de dados
    function registerConsumption(userId, foodId, quantity) {
        const food = getFoodById(foodId);
        
        if (!food) {
            console.warn('Alimento não encontrado na base de dados:', foodId);
            return null;
        }

        const macros = calculateMacros(food, quantity);
        
        const logEntry = {
            user_id: userId,
            food_id: foodId,
            quantity: quantity,
            protein: macros.protein,
            carbs: macros.carbs,
            fat: macros.fat,
            calories: macros.calories,
            date: new Date().toISOString()
        };

        food_logs.push(logEntry);
        console.log("[NutritionModule] Consumo registrado com sucesso:", logEntry);
        
        return logEntry;
    }

    // Listener para reagir a eventos do sistema sem alterar UI diretamente
    // Exemplo de disparo: window.dispatchEvent(new CustomEvent('saveMeal', { detail: { userId: '123', foodId: 'arroz', quantity: 150 } }));
    window.addEventListener('saveMeal', (e) => {
        if (e.detail && e.detail.userId && e.detail.foodId && e.detail.quantity) {
            registerConsumption(e.detail.userId, e.detail.foodId, e.detail.quantity);
        }
    });

    window.addEventListener('addFood', (e) => {
        if (e.detail && e.detail.userId && e.detail.foodId && e.detail.quantity) {
            registerConsumption(e.detail.userId, e.detail.foodId, e.detail.quantity);
        }
    });

    return {
        foods,
        calculateMacros,
        registerConsumption,
        getFoodById,
        getLogs: () => food_logs
    };
})();
