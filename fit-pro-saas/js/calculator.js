// js/calculator.js
const calculator = {
    // Calculo de Taxa Metabólica Basal (Equação Mifflin-St Jeor - Maior Precisão)
    calculateBMR(weight, height, age, sex) {
        // Fórmula de Mifflin-St Jeor:
        // Homens: (10 x peso em kg) + (6.25 x altura em cm) - (5 x idade em anos) + 5
        // Mulheres: (10 x peso em kg) + (6.25 x altura em cm) - (5 x idade em anos) - 161
        const weightFactor = 10 * weight;
        const heightFactor = 6.25 * height;
        const ageFactor = 5 * age;

        if (sex === 'male' || sex.toLowerCase() === 'm') {
            return weightFactor + heightFactor - ageFactor + 5;
        } else {
            return weightFactor + heightFactor - ageFactor - 161;
        }
    },

    // Fator de Atividade (Níveis de Atividade Física da OMS)
    getActivityFactor(frequency) {
        const freq = parseInt(frequency);
        if (freq === 0) return 1.2; // Sedentário (pouco ou nenhum exercício)
        if (freq >= 1 && freq <= 3) return 1.375; // Levemente ativo (exercício leve 1 a 3 dias na semana)
        if (freq >= 4 && freq <= 5) return 1.55;  // Moderadamente ativo (exercício moderado 4 a 5 dias)
        if (freq === 6) return 1.725; // Muito ativo (exercício pesado 6 dias)
        return 1.9; // Extra ativo (2x ao dia, atletas)
    },

    // Calcula Necessidades Calóricas e Divisão Refinada de Macronutrientes
    calculateMacros(student) {
        // 1. Calcular a Taxa Metabólica Basal
        const bmr = this.calculateBMR(student.weight, student.height, student.age, student.sex);
        
        // 2. Aplicar Fator de Atividade Física -> TDEE (Gasto Energético Total Diário)
        const activityFactor = this.getActivityFactor(student.frequency);
        let tdee = bmr * activityFactor; 

        // 3. Ajuste Metabólico Direcionado Pelo Objetivo (Déficit ou Superávit Fisiológico)
        if (student.goal === 'emagrecimento') {
            // Déficit Seguro: Reduz 20% do gasto total diário (evita danos metabólicos de défices agressivos flat)
            tdee = tdee * 0.80; 
        } else if (student.goal === 'hipertrofia') {
            // Superávit Consolidado: Adiciona 15% para construção muscular sem excesso de gordura
            tdee = tdee * 1.15; 
        }
        
        tdee = Math.round(tdee);

        // 4. Parâmetros Individuais de Macronutrientes
        let proteinPerKg = 1.8; // Manutenção Baseline
        let fatPercentage = 0.25; // 25% Manutenção

        if (student.goal === 'emagrecimento') {
            proteinPerKg = 2.2; // Proteína alta para segurar massa magra no déficit extremo
            fatPercentage = 0.30; // 30% das calorias totais para saciedade e controle hormonal
        } else if (student.goal === 'hipertrofia') {
            proteinPerKg = 2.0; // Padrão outro clássico para hipertrofia sem sobrecarregar digestão
            fatPercentage = 0.22; // 22% (Menos gordura, sobra espaço para carbo virar glicogênio muscular)
        }

        // 5. Cálculos em Gramas e Calorias da Divisão Isolada (Prot e Fat primeiro)
        const proteinGrams = Math.round(student.weight * proteinPerKg);
        const fatCalsTarget = Math.round(tdee * fatPercentage);
        const fatGrams = Math.round(fatCalsTarget / 9);

        const proteinCals = proteinGrams * 4;
        const fatCals = fatGrams * 9;

        // 6. Carboidratos preenchem o Restante das Calorias Livres
        const remainCals = tdee - (proteinCals + fatCals);
        let carbGrams = Math.round(remainCals / 4);
        
        // Previne anomalias com dietas muito restritas
        if (carbGrams < 0) carbGrams = 0;

        // 7. Cálculo de Hidratação Dinâmico (Aprox 40ml normais, e 45ml em hipertrofia por acúmulo de macro-água intramuscular)
        const waterMultiplier = student.goal === 'hipertrofia' ? 0.045 : 0.040;
        const waterLiters = (student.weight * waterMultiplier).toFixed(1);

        return {
            calories: tdee,
            protein: proteinGrams,
            carbs: carbGrams,
            fats: fatGrams,
            water: waterLiters
        };
    }
};
