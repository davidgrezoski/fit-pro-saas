// js/data.js
const exerciseDB = {
    peito: [
        { name: 'Supino Reto com Barra', type: 'compound' },
        { name: 'Supino Inclinado com Halteres', type: 'compound' },
        { name: 'Crucifixo Reto', type: 'isolation' },
        { name: 'Crossover na Polia', type: 'isolation' },
        { name: 'Peck Deck', type: 'isolation' }
    ],
    costas: [
        { name: 'Puxada Frontal Aberta', type: 'compound' },
        { name: 'Remada Curvada com Barra', type: 'compound' },
        { name: 'Remada Sentada c/ Triângulo', type: 'compound' },
        { name: 'Pulldown no Cross', type: 'isolation' },
        { name: 'Barra Fixa', type: 'compound' }
    ],
    pernas_quadriceps: [
        { name: 'Agachamento Livre', type: 'compound' },
        { name: 'Leg Press 45', type: 'compound' },
        { name: 'Cadeira Extensora', type: 'isolation' },
        { name: 'Passada / Afundo', type: 'compound' },
        { name: 'Hack Machine', type: 'compound' }
    ],
    pernas_posterior: [
        { name: 'Stiff', type: 'compound' },
        { name: 'Mesa Flexora', type: 'isolation' },
        { name: 'Cadeira Flexora', type: 'isolation' },
        { name: 'Elevação Pélvica', type: 'compound' }
    ],
    ombros: [
        { name: 'Desenvolvimento c/ Halteres', type: 'compound' },
        { name: 'Elevação Lateral', type: 'isolation' },
        { name: 'Elevação Frontal', type: 'isolation' },
        { name: 'Crucifixo Inverso', type: 'isolation' }
    ],
    biceps: [
        { name: 'Rosca Direta c/ Barra', type: 'isolation' },
        { name: 'Rosca Alternada', type: 'isolation' },
        { name: 'Rosca Scott', type: 'isolation' },
        { name: 'Rosca Martelo', type: 'isolation' }
    ],
    triceps: [
        { name: 'Tríceps na Polia (Corda)', type: 'isolation' },
        { name: 'Tríceps Testa', type: 'isolation' },
        { name: 'Mergulho nas Paralelas', type: 'compound' },
        { name: 'Tríceps Francês', type: 'isolation' }
    ],
    panturrilha: [
        { name: 'Panturrilha em Pé no Aparelho', type: 'isolation' },
        { name: 'Panturrilha Sentado (Banco Sóleo)', type: 'isolation' }
    ],
    abdomen: [
        { name: 'Abdominal Supra', type: 'isolation' },
        { name: 'Abdominal Infra', type: 'isolation' },
        { name: 'Prancha Isométrica', type: 'isolation' }
    ]
};

// Global Store for Demo Data
const globalStore = {
    // Current logged-in user context
    currentUser: {
        id: 'client_1',
        role: 'client', // 'client' or 'affiliate'
        name: 'Usuário Padrão',
        email: 'cliente@fitpro.com'
    },
    // Affiliate data (for referral tracking)
    affiliates: [
        {
            id: 'aff_parent',
            name: 'Master Network',
            email: 'master@fitpro.com'
        },
        {
            id: 'aff_1',
            parentAffiliateId: 'aff_parent', // level 2 reference
            name: 'CrossFit Beta',
            email: 'personal@fitpro.com',
            link: 'fitpro.app/ref/beta'
        }
    ],
    // Client training history and records
    clients: [
        {
            id: '1',
            clientId: 'client_1',
            date: '2026-03-20',
            planName: 'Treino Hipertrofia A/B/C/D',
            name: 'Eu Mesmo',
            age: 28,
            sex: 'male',
            weight: 82.5,
            height: 180,
            goal: 'hipertrofia',
            level: 'intermediario',
            frequency: '4',
            referredBy: 'aff_1' // Tracks affiliate relation
        },
        {
            id: '2',
            clientId: 'client_2',
            date: '2026-02-15',
            planName: 'Projeto Verão',
            name: 'Visitante',
            age: 24,
            sex: 'female',
            weight: 65,
            height: 165,
            goal: 'emagrecimento',
            level: 'iniciante',
            frequency: '3',
            referredBy: 'aff_1'
        }
    ],
    // Gamification Globals
    rankings: [
        { id: 'rank_1', name: 'Personal Silva', total: 64, level: 'Diamante' },
        { id: 'rank_2', name: 'FitLife Academia', total: 42, level: 'Platina' },
        { id: 'rank_3', name: 'Coach Marcos', total: 31, level: 'Ouro' },
        { id: 'rank_4', name: 'Studio Wellness', total: 27, level: 'Ouro' },
        { id: 'rank_5', name: 'Julia Treinadora', total: 19, level: 'Prata' }
    ],
    // Affiliate Transactions History
    transactions: [
        { id: 'txn_1', affiliateId: 'aff_1', date: '2026-03-20', type: 'Comissão L1', amount: 14.97, status: 'Aprovado' },
        { id: 'txn_2', affiliateId: 'aff_1', date: '2026-03-21', type: 'Comissão L2', amount: 9.98, status: 'Pendente' },
        { id: 'txn_3', affiliateId: 'aff_1', date: '2026-03-20', type: 'Saque PIX', amount: -50.00, status: 'Pago' }
    ],
    // System Notifications Global Box
    notifications: [
        {
            id: 'notif_1',
            userId: 'aff_1', // Can be used to filter by user in a real DB
            title: '🎉 Bem-vindo ao Programa FitPro Affiliates!',
            text: 'Tudo pronto. O seu link de vendas de nível 1 está liberado no dashboard.',
            date: '2026-02-10 09:00',
            type: 'system',
            read: true
        },
        {
            id: 'notif_2',
            userId: 'aff_1',
            title: '💸 Comissão Recebida (Nível 1)',
            text: 'O usuário "Visitante" assinou hoje utilizando seu link principal. R$ 14,97 creditados.',
            date: '2026-02-15 14:32',
            type: 'commission',
            read: false
        }
    ]
};
