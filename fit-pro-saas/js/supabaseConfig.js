// js/supabaseConfig.js

// URL e Chave do Projeto Supabase
const SUPABASE_URL = 'https://ppmuyzlwnvgslttvjwks.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBwbXV5emx3bnZnc2x0dHZqd2tzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0ODYwMjQsImV4cCI6MjA5MTA2MjAyNH0.7LUc5mpfE6OV-Iyd3Bge0MeUnPwX1U4QXrjQVgNAQ4A';

// Inicializa o cliente Supabase globalmente
const supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

console.log("Supabase Client Inicializado com Sucesso!", supabase);

// Para realizar a migração dos dados do LocalStorage para Nuvem, 
// a API e as tabelas devem ser criadas no painel do Supabase.
