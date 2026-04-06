// js/training.js
const trainingGenerator = {
    
    // Core Parameters configuration based on user Profile
    getProfileParams(student) {
        let setsBase = 3;
        let repRange = '10-12';
        let restTime = '60s';

        // 1. Goal specifics (Descanso e Repetições)
        if (student.goal === 'emagrecimento') {
            repRange = '12-15';
            restTime = '45s';
        } else if (student.goal === 'hipertrofia') {
            repRange = '8-12';
            restTime = '90s';
            setsBase = 4;
        } else {
            // manutencao
            repRange = '10-12';
            restTime = '60s';
        }

        // 2. Level overrides (Volume e Intensidade)
        let exCountPerLargeGroup = 2;
        let exCountPerSmallGroup = 1;

        if (student.level === 'iniciante') {
            setsBase = Math.max(2, setsBase - 1); // Less sets
            exCountPerLargeGroup = 2;
            exCountPerSmallGroup = 1;
        } else if (student.level === 'intermediario') {
            exCountPerLargeGroup = 3;
            exCountPerSmallGroup = 2;
        } else if (student.level === 'avancado') {
            setsBase = Math.max(4, setsBase);
            exCountPerLargeGroup = 4;
            exCountPerSmallGroup = 3;
            if(student.goal === 'hipertrofia') restTime = '120s'; // Heavy loads
        }

        return { setsBase, repRange, restTime, exCountPerLargeGroup, exCountPerSmallGroup };
    },

    // Shuffle and pick NO-REPEAT logic
    selectExercises(historyUsed, groupId, count) {
        if (!exerciseDB[groupId]) return [];
        let available = exerciseDB[groupId].filter(ex => !historyUsed.includes(ex.name));
        
        // If we ran out of new exercises (rare but possible), reset pool but shuffle
        if (available.length < count) {
             available = [...exerciseDB[groupId]]; 
        }

        let shuffled = available.sort(() => 0.5 - Math.random());
        let selected = shuffled.slice(0, count);
        
        // Add to history
        selected.forEach(s => historyUsed.push(s.name));
        return selected;
    },

    // Main Engine 
    generateRoutine(student) {
        const freq = parseInt(student.frequency);
        const level = student.level; // iniciante, intermediario, avancado
        const params = this.getProfileParams(student);
        
        let routinePlan = [];
        let usedHistory = []; // Tracks exercises across the week to avoid boring repeats
        let splitName = "Plano Customizado";

        // Logic helper to generate a day
        const buildDay = (dayName, muscleGroupsMapping, isVolumeDay = false) => {
            let exercises = [];
            
            muscleGroupsMapping.forEach(g => {
                let isLarge = ['peito', 'costas', 'pernas_quadriceps', 'pernas_posterior', 'ombros'].includes(g.id);
                let targetCount = isLarge ? params.exCountPerLargeGroup : params.exCountPerSmallGroup;
                
                // Adjust for extreme frequencies/FullBody where we don't want 20 exercises a day
                if (level === 'iniciante' && freq >= 3 && targetCount > 1) {
                     targetCount = 1; 
                }

                let selected = this.selectExercises(usedHistory, g.id, targetCount);
                
                selected.forEach((ex, index) => {
                    // Progression mechanics for week variation (Volume day vs Heavy day)
                    let finalSets = params.setsBase;
                    let finalReps = params.repRange;
                    let finalRest = params.restTime;
                    let exName = ex.name;

                    if (level === 'avancado') {
                        // Advanced progression (Drop Sets, Rest Pause for last exercises)
                        if (index === selected.length - 1 && isLarge && student.goal === 'hipertrofia') {
                            exName += " (Última série Drop-Set)";
                            finalReps = "FALHA";
                        }
                    }

                    if (isVolumeDay) {
                        finalReps = "15-20"; // Metabolic stress
                        finalRest = "45s";
                    }

                    exercises.push({
                        group: g.name,
                        name: exName,
                        sets: finalSets,
                        reps: finalReps,
                        rest: finalRest
                    });
                });
            });
            return { day: dayName, exercises };
        };

        // --- INTELLIGENT ROUTING LOGIC ---
        
        if (level === 'iniciante') {
            // Beginner -> Always Full Body (A/B) to master compound movements
            splitName = "Adaptação: Full Body A/B (Corpo Inteiro)";
            let gA = [{id:'peito', name:'Peito'}, {id:'pernas_quadriceps', name:'Pernas'}, {id:'costas', name:'Costas'}, {id:'abdomen', name:'Core'}];
            let gB = [{id:'costas', name:'Costas'}, {id:'pernas_posterior', name:'Pernas'}, {id:'ombros', name:'Ombro'}, {id:'panturrilha', name:'Panturrilha'}];
            
            for(let i=0; i<freq; i++) {
                routinePlan.push(buildDay(`Dia ${i+1} - ${i%2===0?'Geral A':'Geral B'}`, i%2===0 ? gA : gB));
            }
            
        } else if (level === 'intermediario') {
            // Intermediate -> Push/Pull or Upper/Lower A/B
            if (freq <= 3) {
                 splitName = "Upper / Lower (A/B)";
                 let upper = [{id:'peito', name:'Peito'}, {id:'costas', name:'Costas'}, {id:'ombros', name:'Ombros'}, {id:'biceps', name:'Bíceps'}, {id:'triceps', name:'Tríceps'}];
                 let lower = [{id:'pernas_quadriceps', name:'Quadríceps'}, {id:'pernas_posterior', name:'Posterior'}, {id:'panturrilha', name:'Panturrilha'}, {id:'abdomen', name:'Abdômen'}];
                 for(let i=0; i<freq; i++) {
                     routinePlan.push(buildDay(`Dia ${i+1} - ${i%2===0?'Membros Superiores':'Membros Inferiores'}`, i%2===0 ? upper : lower));
                 }
            } else {
                 splitName = "Push / Pull / Legs (A/B/C)";
                 let push = [{id:'peito', name:'Peito'}, {id:'ombros', name:'Ombro'}, {id:'triceps', name:'Tríceps'}];
                 let pull = [{id:'costas', name:'Costas'}, {id:'biceps', name:'Bíceps'}, {id:'abdomen', name:'Abdômen'}];
                 let legs = [{id:'pernas_quadriceps', name:'Quadríceps'}, {id:'pernas_posterior', name:'Posterior'}, {id:'panturrilha', name:'Panturrilha'}];
                 let rotation = [push, pull, legs];
                 for(let i=0; i<freq; i++) {
                     routinePlan.push(buildDay(`Treino ${['A','B','C'][i%3]}`, rotation[i%3]));
                 }
            }

        } else {
            // Avançado -> ABCD or ABCDE High Isolation Volume
            if (freq <= 4) {
                splitName = "ABCD Hipertrofia Específica";
                routinePlan.push(buildDay("Treino A - Peito e Tríceps", [{id:'peito', name:'Peito'}, {id:'triceps', name:'Tríceps'}]));
                routinePlan.push(buildDay("Treino B - Costas e Bíceps", [{id:'costas', name:'Costas'}, {id:'biceps', name:'Bíceps'}, {id:'abdomen', name:'Abdômen'}]));
                if(freq >= 3) routinePlan.push(buildDay("Treino C - Pernas Completo", [{id:'pernas_quadriceps', name:'Quadríceps'}, {id:'pernas_posterior', name:'Posterior de Coxa'}, {id:'panturrilha', name:'Panturrilhas'}]));
                if(freq >= 4) routinePlan.push(buildDay("Treino D - Ombros e Traps", [{id:'ombros', name:'Ombros e Trapézio'}, {id:'abdomen', name:'Core'}]));
            } else {
                splitName = "ABCDE Monomotor (Pro Split)";
                let eA = [{id:'peito', name:'Peitoral'}];
                let eB = [{id:'costas', name:'Dorsais'}];
                let eC = [{id:'pernas_quadriceps', name:'Quadríceps'}, {id:'pernas_posterior', name:'Posterior'}, {id:'panturrilha', name:'Panturrilha'}];
                let eD = [{id:'ombros', name:'Deltoides'}, {id:'abdomen', name:'Abdômen'}];
                let eE = [{id:'biceps', name:'Bíceps'}, {id:'triceps', name:'Tríceps'}];
                let arr = [eA, eB, eC, eD, eE];
                
                for(let i=0; i<freq; i++) {
                    // Se for freq 6, o 6º dia é metabólico pump pro primeiro grupo
                    routinePlan.push(buildDay(`Treino ${['A','B','C','D','E','A (Foco Vascular)'][i]}`, arr[i%5], i===5));
                }
            }
        }

        return { splitName: splitName, routines: routinePlan };
    }
};
